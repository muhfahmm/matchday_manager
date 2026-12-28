import type { CupDrawTeamRosterEntry } from "../../menus/4career-hub/office/cup_draw/cupDrawLogic";
import {
  getCupRoundParticipants,
  getStoredCupDraw,
} from "../../menus/4career-hub/office/cup_draw/cupDrawLogic";
import type { EuropeanCompetition } from "./europeanSlotsLogic";
import { getCupMatchFixtureDate } from "../../menus/4career-hub/office/fixtures/cupSchedule";

const UCL_LEAGUE_PHASE_TEAM_COUNT = 36;
const UCL_RANKING_STORAGE_PREFIX = "matchday_ucl_qualification_ranking:";
const EUROPEAN_PARTICIPANTS_STORAGE_PREFIX =
  "matchday_european_season_participants:";

export interface EuropeanSeasonParticipants {
  ucl: string[];
  uel: string[];
  uecl: string[];
  stageByClub?: Record<string, "league_phase" | "playoff" | "qualifying">;
}

export interface UclSeasonQualification {
  hasQualificationPhase: boolean;
  directTeams: string[];
  playoffWinners: string[];
  participants: string[];
  pots: string[][];
  pendingPlayoffSlots: number;
  drawDate?: string;
  leaguePhaseDrawn: boolean;
}

export function applyEuropeanSeasonParticipantsToRoster(
  roster: CupDrawTeamRosterEntry[],
  participants: EuropeanSeasonParticipants | undefined
): CupDrawTeamRosterEntry[] {
  if (!participants) return roster;
  const competitionClubs = {
    ucl: new Set(participants.ucl.map(normalizeClubName)),
    uel: new Set(participants.uel.map(normalizeClubName)),
    uecl: new Set(participants.uecl.map(normalizeClubName)),
  };
  const stageByClub = participants.stageByClub ?? {};
  const competitionByClub = new Map<string, EuropeanCompetition>();
  for (const competition of ["ucl", "uel", "uecl"] as const) {
    for (const club of participants[competition]) {
      competitionByClub.set(normalizeClubName(club), competition);
    }
  }
  const leaguePhaseClubs = new Map<EuropeanCompetition, Set<string>>();
  const leaguePhaseOrderByClub = new Map<
    EuropeanCompetition,
    Map<string, number>
  >();
  for (const competition of ["ucl", "uel", "uecl"] as const) {
    const snapshotClubs = participants[competition];
    const directClubs = snapshotClubs.filter((club) => {
      const stage = stageByClub[normalizeClubName(club)] ?? "league_phase";
      return stage === "league_phase";
    });
    const qualifyingClubs = snapshotClubs.filter((club) => {
      const stage = stageByClub[normalizeClubName(club)];
      return stage === "qualifying" || stage === "playoff";
    });
    const qualificationId = `${competition}_qualifying` as const;
    const finalRound = getStoredCupDraw(qualificationId, 4);
    const qualificationComplete =
      qualifyingClubs.length === 0 ||
      (finalRound.length > 0 &&
        finalRound.every((match) => Boolean(match.winner)));
    const admittedClubs = [
      ...directClubs,
      ...(qualificationComplete
        ? finalRound.map((match) => match.winner).filter(
            (club): club is string => Boolean(club)
          )
        : []),
    ];
    leaguePhaseClubs.set(
      competition,
      new Set(admittedClubs.map(normalizeClubName))
    );
    leaguePhaseOrderByClub.set(
      competition,
      new Map(
        admittedClubs.map((club, index) => [
          normalizeClubName(club),
          index,
        ])
      )
    );
  }
  return roster.map((team) => {
    const key = normalizeClubName(team.club_name);
    const competition = competitionByClub.get(key);
    if (!competition) {
      return {
        ...team,
        ucl: false,
        uel: false,
        uecl: false,
        europeanSeasonOrder: undefined,
      };
    }
    const isLeaguePhaseTeam =
      leaguePhaseClubs.get(competition)?.has(key) ?? false;
    return {
      ...team,
      ucl: isLeaguePhaseTeam && competitionClubs.ucl.has(key),
      uel: isLeaguePhaseTeam && competitionClubs.uel.has(key),
      uecl: isLeaguePhaseTeam && competitionClubs.uecl.has(key),
      europeanQualificationCompetition: competition,
      europeanQualificationStage: stageByClub[key] ?? "league_phase",
      europeanSeasonOrder:
        leaguePhaseOrderByClub.get(competition)?.get(key),
    };
  });
}

function normalizeClubName(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, "");
}

export function saveEuropeanSeasonParticipants(
  saveId: string,
  seasonYear: number,
  participants: EuropeanSeasonParticipants
): void {
  if (!saveId || !Number.isInteger(seasonYear)) {
    throw new Error(
      "Save ID and season year are required for European qualification."
    );
  }
  const uniqueNames = (clubs: string[]) =>
    Array.from(
      new Map(
        clubs
          .filter(Boolean)
          .map((club) => [normalizeClubName(club), club])
      ).values()
    );
  const stageByClub = participants.stageByClub
    ? Object.fromEntries(
        Object.entries(participants.stageByClub).map(([club, stage]) => [
          normalizeClubName(club),
          stage,
        ])
      )
    : undefined;
  sessionStorage.setItem(
    `${EUROPEAN_PARTICIPANTS_STORAGE_PREFIX}${saveId}:${seasonYear}`,
    JSON.stringify({
      ucl: uniqueNames(participants.ucl),
      uel: uniqueNames(participants.uel),
      uecl: uniqueNames(participants.uecl),
      ...(stageByClub ? { stageByClub } : {}),
    } satisfies EuropeanSeasonParticipants)
  );
}

export function getEuropeanSeasonParticipants(
  saveId: string,
  seasonYear: number
): EuropeanSeasonParticipants | undefined {
  const raw = sessionStorage.getItem(
    `${EUROPEAN_PARTICIPANTS_STORAGE_PREFIX}${saveId}:${seasonYear}`
  );
  if (!raw) return undefined;
  const stored = JSON.parse(raw) as Partial<EuropeanSeasonParticipants>;
  if (
    !Array.isArray(stored.ucl) ||
    !Array.isArray(stored.uel) ||
    !Array.isArray(stored.uecl) ||
    ![...stored.ucl, ...stored.uel, ...stored.uecl].every(
      (club) => typeof club === "string"
    )
  ) {
    throw new Error(
      `Saved European participants for ${seasonYear} are invalid.`
    );
  }
  if (
    stored.stageByClub !== undefined &&
    (typeof stored.stageByClub !== "object" ||
      stored.stageByClub === null ||
      Array.isArray(stored.stageByClub) ||
      Object.entries(stored.stageByClub).some(
        ([club, stage]) =>
          !club ||
          (stage !== "league_phase" &&
            stage !== "playoff" &&
            stage !== "qualifying")
      ))
  ) {
    throw new Error(
      `Saved European entry stages for ${seasonYear} are invalid.`
    );
  }
  return {
    ucl: stored.ucl,
    uel: stored.uel,
    uecl: stored.uecl,
    stageByClub: stored.stageByClub,
  };
}

export function saveUclQualificationRanking(
  saveId: string,
  seasonYear: number,
  rankedClubs: string[]
): void {
  if (!saveId || !Number.isInteger(seasonYear)) {
    throw new Error("Save ID and season year are required for UCL qualification.");
  }
  const clubs = Array.from(
    new Map(
      rankedClubs
        .filter(Boolean)
        .map((club) => [normalizeClubName(club), club])
    ).values()
  ).slice(0, UCL_LEAGUE_PHASE_TEAM_COUNT);
  if (clubs.length !== UCL_LEAGUE_PHASE_TEAM_COUNT) {
    throw new Error(
      `Cannot save UCL qualification ranking: expected ${UCL_LEAGUE_PHASE_TEAM_COUNT} clubs, received ${clubs.length}.`
    );
  }
  sessionStorage.setItem(
    `${UCL_RANKING_STORAGE_PREFIX}${saveId}:${seasonYear}`,
    JSON.stringify(clubs)
  );
}

function loadUclQualificationRanking(
  saveId: string,
  seasonYear: number,
  fallbackTeams: CupDrawTeamRosterEntry[]
): string[] {
  const raw = sessionStorage.getItem(
    `${UCL_RANKING_STORAGE_PREFIX}${saveId}:${seasonYear}`
  );
  if (raw) {
    const stored = JSON.parse(raw) as unknown;
    if (
      Array.isArray(stored) &&
      stored.length === UCL_LEAGUE_PHASE_TEAM_COUNT &&
      stored.every((club) => typeof club === "string")
    ) {
      return stored;
    }
    throw new Error(
      `Saved UCL qualification ranking for ${seasonYear} is invalid.`
    );
  }
  return fallbackTeams
    .filter((team) => team.ucl && team.club_name)
    .sort((a, b) => b.ovr - a.ovr || a.club_name.localeCompare(b.club_name))
    .slice(0, UCL_LEAGUE_PHASE_TEAM_COUNT)
    .map((team) => team.club_name);
}

function makeLeaguePhaseRoster(
  names: string[],
  roster: CupDrawTeamRosterEntry[]
): CupDrawTeamRosterEntry[] {
  const namesByKey = new Set(names.map(normalizeClubName));
  const seen = new Set<string>();
  return roster.flatMap((team) => {
    const key = normalizeClubName(team.club_name);
    if (!namesByKey.has(key) || seen.has(key)) return [];
    seen.add(key);
    return [{ ...team, ucl: true }];
  });
}

function getPots(
  participants: string[],
  roster: CupDrawTeamRosterEntry[]
): string[][] {
  const ratingByClub = new Map(
    roster.map((team) => [normalizeClubName(team.club_name), team.ovr])
  );
  const ordered = [...participants].sort(
    (first, second) =>
      (ratingByClub.get(normalizeClubName(second)) ?? 0) -
        (ratingByClub.get(normalizeClubName(first)) ?? 0) ||
      first.localeCompare(second)
  );
  return Array.from({ length: 4 }, (_, potIndex) =>
    ordered.slice(potIndex * 9, potIndex * 9 + 9)
  );
}

export function getUclSeasonQualification(input: {
  saveId: string;
  seasonYear: number;
  isSecondSeason: boolean;
  currentDate: string;
  teamRoster: CupDrawTeamRosterEntry[];
}): UclSeasonQualification {
  const { saveId, seasonYear, isSecondSeason, currentDate, teamRoster } = input;
  if (!isSecondSeason) {
    const participants = teamRoster
      .filter((team) => team.ucl && team.club_name)
      .map((team) => team.club_name)
      .slice(0, UCL_LEAGUE_PHASE_TEAM_COUNT);
    return {
      hasQualificationPhase: false,
      directTeams: participants,
      playoffWinners: [],
      participants,
      pots: getPots(participants, teamRoster),
      pendingPlayoffSlots: 0,
      leaguePhaseDrawn: true,
    };
  }

  const ranking = loadUclQualificationRanking(saveId, seasonYear, teamRoster);
  const savedParticipants = getEuropeanSeasonParticipants(saveId, seasonYear);
  const savedDirectTeams = (savedParticipants?.ucl ?? []).filter(
    (club) =>
      (savedParticipants?.stageByClub?.[normalizeClubName(club)] ??
        "league_phase") === "league_phase"
  );
  const savedQualifyingTeams = new Set(
    (savedParticipants?.ucl ?? [])
      .filter(
        (club) =>
          savedParticipants?.stageByClub?.[normalizeClubName(club)] ===
          "qualifying"
      )
      .map(normalizeClubName)
  );
  const qualificationCandidates = getCupRoundParticipants(
    "ucl_qualifying",
    1,
    teamRoster
  );
  const predictedFinalists = Math.ceil(
    Math.ceil(
      Math.ceil(qualificationCandidates.length / 2) / 2
    ) / 2
  );
  const predictedWinnerCount = Math.ceil(predictedFinalists / 2);
  const finalRound = getStoredCupDraw("ucl_qualifying", 4);
  const winnerCount = finalRound.length || predictedWinnerCount;
  const completed = finalRound.length === winnerCount &&
    finalRound.length > 0 &&
    finalRound.every((match) => Boolean(match.winner));
  const playoffWinners = completed
    ? Array.from(
        new Map(
          finalRound
            .map((match) => match.winner!)
            .map((club) => [normalizeClubName(club), club])
        ).values()
      )
    : [];
  if (completed && playoffWinners.length !== winnerCount) {
    throw new Error(
      `UCL qualification produced ${playoffWinners.length} distinct winners; expected ${winnerCount}.`
    );
  }
  const winnerKeys = new Set(playoffWinners.map(normalizeClubName));
  const directTeams: string[] = [];
  const seen = new Set<string>();
  const directTeamCount = UCL_LEAGUE_PHASE_TEAM_COUNT - winnerCount;
  for (const club of [...savedDirectTeams, ...ranking]) {
    const key = normalizeClubName(club);
    if (
      winnerKeys.has(key) ||
      savedQualifyingTeams.has(key) ||
      seen.has(key)
    ) continue;
    seen.add(key);
    directTeams.push(club);
    if (directTeams.length === directTeamCount) {
      break;
    }
  }
  const participants = [...directTeams, ...playoffWinners];
  if (completed) {
    for (const club of [...savedDirectTeams, ...ranking]) {
      const key = normalizeClubName(club);
      if (
        savedQualifyingTeams.has(key) ||
        participants.some(
          (participant) => normalizeClubName(participant) === key
        )
      ) {
        continue;
      }
      participants.push(club);
      if (participants.length === UCL_LEAGUE_PHASE_TEAM_COUNT) break;
    }
    if (participants.length !== UCL_LEAGUE_PHASE_TEAM_COUNT) {
      throw new Error(
        `UCL league phase has ${participants.length} participants; expected ${UCL_LEAGUE_PHASE_TEAM_COUNT}.`
      );
    }
  }

  const drawDate = completed
    ? (() => {
        const lastLegDates = finalRound.map((_, index) =>
          getCupMatchFixtureDate(
            "ucl_qualifying",
            4,
            index,
            2,
            seasonYear
          )
        );
        const sortedDates = lastLegDates.sort();
        const lastPlayoffDate = sortedDates[sortedDates.length - 1];
        if (!lastPlayoffDate) return undefined;
        const [year, month, day] = lastPlayoffDate.split("-").map(Number);
        const date = new Date(year, month - 1, day + 2);
        return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
      })()
    : undefined;
  const leaguePhaseDrawn =
    completed &&
    participants.length === UCL_LEAGUE_PHASE_TEAM_COUNT &&
    Boolean(drawDate && currentDate >= drawDate);

  return {
    hasQualificationPhase: true,
    directTeams,
    playoffWinners,
    participants,
    pots: getPots(participants, teamRoster),
    pendingPlayoffSlots: completed
      ? 0
      : winnerCount,
    drawDate,
    leaguePhaseDrawn,
  };
}

export function getUclLeaguePhaseRoster(
  state: UclSeasonQualification,
  teamRoster: CupDrawTeamRosterEntry[]
): CupDrawTeamRosterEntry[] {
  if (
    !state.leaguePhaseDrawn ||
    state.participants.length !== UCL_LEAGUE_PHASE_TEAM_COUNT
  ) {
    return [];
  }
  const participants = makeLeaguePhaseRoster(state.participants, teamRoster);
  if (participants.length !== UCL_LEAGUE_PHASE_TEAM_COUNT) {
    throw new Error(
      `UCL league phase roster contains ${participants.length} database teams; expected ${UCL_LEAGUE_PHASE_TEAM_COUNT}.`
    );
  }
  return participants;
}
