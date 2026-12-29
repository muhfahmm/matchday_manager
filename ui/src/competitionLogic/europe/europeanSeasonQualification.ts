import type { CupDrawTeamRosterEntry } from "../../menus/4career-hub/office/cup_draw/cupDrawLogic";
import {
  getCupRoundParticipants,
  getStoredCupDraw,
  getUclQualifyingEntrants,
} from "../../menus/4career-hub/office/cup_draw/cupDrawLogic";
import {
  getEuropeanAssociationProfile,
  isSingleDivisionAssociation,
  isValidEuropeanClubName,
  type EuropeanCompetition,
} from "./europeanSlotsLogic";
import { getUclEntryRound } from "./europeanAccessList";
import { getCupMatchFixtureDate } from "../../menus/4career-hub/office/fixtures/cupSchedule";

const UCL_LEAGUE_PHASE_TEAM_COUNT = 36;
const UCL_RANKING_STORAGE_PREFIX = "matchday_ucl_qualification_ranking:";
const EUROPEAN_PARTICIPANTS_STORAGE_PREFIX =
  "matchday_european_season_participants:";

export interface EuropeanTitleHolders {
  ucl: string[];
  uel: string[];
  uecl: string[];
}

export interface EuropeanSeasonParticipants {
  ucl: string[];
  uel: string[];
  uecl: string[];
  stageByClub?: Record<string, "league_phase" | "playoff" | "qualifying">;
  titleHolders?: EuropeanTitleHolders;
}

export interface UclSeasonQualification {
  hasQualificationPhase: boolean;
  directTeams: string[];
  qualificationTeams?: string[];
  playoffWinners: string[];
  participants: string[];
  pots: string[][];
  pendingPlayoffSlots: number;
  drawDate?: string;
  leaguePhaseDrawn: boolean;
}

export function normalizeEuropeanSeasonParticipants(
  participants: EuropeanSeasonParticipants
): EuropeanSeasonParticipants {
  const stageByClub = participants.stageByClub ?? {};
  const seen = new Set<string>();
  const normalized: EuropeanSeasonParticipants = {
    ucl: [],
    uel: [],
    uecl: [],
    stageByClub: {},
    titleHolders: {
      ucl: [],
      uel: [],
      uecl: [],
    },
  };
  for (const competition of ["ucl", "uel", "uecl"] as const) {
    for (const club of participants[competition]) {
      if (!isValidEuropeanClubName(club)) continue;
      const key = normalizeClubName(club);
      if (seen.has(key)) continue;
      seen.add(key);
      normalized[competition].push(club.trim());
      normalized.stageByClub![key] =
        stageByClub[key] ?? "league_phase";
    }
  }
  for (const competition of ["ucl", "uel", "uecl"] as const) {
    normalized.titleHolders![competition] = Array.from(
      new Map(
        (participants.titleHolders?.[competition] ?? [])
          .filter(isValidEuropeanClubName)
          .map((club) => [normalizeClubName(club), club.trim()])
      ).values()
    );
  }
  return normalized;
}

export function finalizeEuropeanSeasonParticipants(
  participants: EuropeanSeasonParticipants,
  teamRoster: CupDrawTeamRosterEntry[],
  titleHolders: EuropeanTitleHolders =
    participants.titleHolders ?? { ucl: [], uel: [], uecl: [] }
): EuropeanSeasonParticipants {
  const rosterByName = new Map(
    teamRoster.map((team) => [normalizeClubName(team.club_name), team])
  );
  const stageByClub = {
    ...(participants.stageByClub ?? {}),
  };
  const participantsWithHolders: EuropeanSeasonParticipants = {
    ucl: [...participants.ucl],
    uel: [...participants.uel],
    uecl: [...participants.uecl],
    stageByClub,
    titleHolders,
  };
  for (const competition of ["ucl", "uel", "uecl"] as const) {
    for (const club of titleHolders[competition]) {
      if (!isValidEuropeanClubName(club)) continue;
      const key = normalizeClubName(club);
      if (
        !participantsWithHolders[competition].some(
          (allocated) => normalizeClubName(allocated) === key
        )
      ) {
        participantsWithHolders[competition].push(club);
      }
      stageByClub[key] = "league_phase";
    }
  }
  const titleHolderKeys = {
    ucl: new Set(titleHolders.ucl.map(normalizeClubName)),
    uel: new Set(titleHolders.uel.map(normalizeClubName)),
    uecl: new Set(titleHolders.uecl.map(normalizeClubName)),
  };
  for (const clubs of [
    participantsWithHolders.ucl,
    participantsWithHolders.uel,
    participantsWithHolders.uecl,
  ]) {
    for (const club of clubs) {
      const key = normalizeClubName(club);
      const country = rosterByName.get(key)?.country;
      if (
        country &&
        isSingleDivisionAssociation(country) &&
        !titleHolderKeys.ucl.has(key) &&
        !titleHolderKeys.uel.has(key) &&
        !titleHolderKeys.uecl.has(key) &&
        (!stageByClub[key] || stageByClub[key] === "league_phase")
      ) {
        stageByClub[key] = "qualifying";
      }
    }
  }
  const capped = {
    ucl: [...participantsWithHolders.ucl],
    uel: [...participantsWithHolders.uel],
    uecl: [...participantsWithHolders.uecl],
    stageByClub,
    titleHolders,
  };
  for (const competition of ["ucl", "uel", "uecl"] as const) {
    const retained: string[] = [];
    const directCountByCountry = new Map<string, number>();
    for (const club of capped[competition]) {
      const key = normalizeClubName(club);
      const team = rosterByName.get(key);
      const stage = stageByClub[key] ?? "league_phase";
      if (stage !== "league_phase") {
        retained.push(club);
        continue;
      }
      if (titleHolderKeys[competition].has(key)) {
        retained.push(club);
        continue;
      }
      const country = team?.country;
      const profile = getEuropeanAssociationProfile(country);
      const limit =
        !country || isSingleDivisionAssociation(country)
          ? 0
          : competition === "ucl"
            ? profile?.uclDirectSlots ?? 0
            : competition === "uel"
              ? profile?.uelDirectSlots ?? 0
              : 0;
      const count = directCountByCountry.get(country ?? "") ?? 0;
      if (count >= limit) continue;
      directCountByCountry.set(country ?? "", count + 1);
      retained.push(club);
    }
    capped[competition] = retained;
  }

  let normalized = normalizeEuropeanSeasonParticipants(capped);
  for (const competition of ["uel", "uecl"] as const) {
    const directTeams = normalized[competition].filter(
      (club) =>
        normalized.stageByClub?.[normalizeClubName(club)] === "league_phase"
    );
    const neededFromQualifiers = Math.max(
      0,
      UCL_LEAGUE_PHASE_TEAM_COUNT - directTeams.length
    );
    const targetQualifierCount = neededFromQualifiers * 2;
    const higherPriorityTeams = new Set(
      competition === "uel"
        ? normalized.ucl.map(normalizeClubName)
        : [...normalized.ucl, ...normalized.uel].map(normalizeClubName)
    );
    const existingQualifiers = normalized[competition]
      .filter(
        (club) =>
          normalized.stageByClub?.[normalizeClubName(club)] !==
            "league_phase" &&
          !higherPriorityTeams.has(normalizeClubName(club))
      )
      .filter((club) => {
        const team = rosterByName.get(normalizeClubName(club));
        return Boolean(
          team &&
            isValidEuropeanClubName(team.club_name) &&
            getEuropeanAssociationProfile(team.country) &&
          team.tier === 1
        );
      });
    const qualificationTeams = Array.from(
      new Map(
        existingQualifiers.map((club) => [
          normalizeClubName(club),
          club,
        ])
      ).values()
    );
    if (qualificationTeams.length > targetQualifierCount) {
      qualificationTeams.length = targetQualifierCount;
    }
    const assignedToHigherOrSame = new Set(
      [
        ...higherPriorityTeams,
        ...directTeams.map(normalizeClubName),
        ...qualificationTeams.map(normalizeClubName),
      ]
    );
    const availableTeams = teamRoster
      .filter(
        (team) =>
          team.country !== "England" &&
          team.tier === 1 &&
          isValidEuropeanClubName(team.club_name) &&
          Boolean(getEuropeanAssociationProfile(team.country)) &&
          !assignedToHigherOrSame.has(normalizeClubName(team.club_name))
      )
      .sort((first, second) => {
        const firstRank =
          getEuropeanAssociationProfile(first.country)?.coefficientRank ??
          Number.MAX_SAFE_INTEGER;
        const secondRank =
          getEuropeanAssociationProfile(second.country)?.coefficientRank ??
          Number.MAX_SAFE_INTEGER;
        return (
          firstRank - secondRank ||
          second.ovr - first.ovr ||
          first.club_name.localeCompare(second.club_name)
        );
      });
    for (const team of availableTeams) {
      if (qualificationTeams.length >= targetQualifierCount) break;
      qualificationTeams.push(team.club_name);
    }
    if (qualificationTeams.length !== targetQualifierCount) {
      throw new Error(
        `${competition.toUpperCase()} needs ${targetQualifierCount} qualifying teams for ${neededFromQualifiers} league-phase places, but only ${qualificationTeams.length} eligible teams are available.`
      );
    }

    normalized = {
      ...normalized,
      [competition]: [...directTeams, ...qualificationTeams],
      stageByClub: {
        ...(normalized.stageByClub ?? {}),
        ...Object.fromEntries(
          qualificationTeams.map((club) => [
            normalizeClubName(club),
            "qualifying" as const,
          ])
        ),
      },
    };
    normalized = normalizeEuropeanSeasonParticipants(normalized);
  }

  for (const competition of ["uel", "uecl"] as const) {
    const directCount = normalized[competition].filter(
      (club) =>
        normalized.stageByClub?.[normalizeClubName(club)] === "league_phase"
    ).length;
    const qualifierCount =
      normalized[competition].length - directCount;
    if (
      directCount + qualifierCount / 2 !==
      UCL_LEAGUE_PHASE_TEAM_COUNT
    ) {
      throw new Error(
        `${competition.toUpperCase()} allocation does not produce exactly ${UCL_LEAGUE_PHASE_TEAM_COUNT} league-phase places.`
      );
    }
  }
  return normalized;
}

export function applyEuropeanSeasonParticipantsToRoster(
  roster: CupDrawTeamRosterEntry[],
  participants: EuropeanSeasonParticipants | undefined,
  seasonYear = 2026
): CupDrawTeamRosterEntry[] {
  if (!participants) return roster;
  participants = normalizeEuropeanSeasonParticipants(participants);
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
    const finalRoundNumber = competition === "ucl" ? 4 : 1;
    const finalRound = getStoredCupDraw(
      qualificationId,
      finalRoundNumber
    );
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
  // Urutan peserta UCL = urutan finis, jadi klub pertama tiap negara
  // diperlakukan sebagai juara dan sisanya lewat jalur liga.
  const countryByClub = new Map(
    roster.map((team) => [normalizeClubName(team.club_name), team.country])
  );
  const placesUsed = new Map<string, number>();
  const entryRoundByClub = new Map<string, 1 | 2 | 3 | 4>();
  for (const club of participants.ucl) {
    const key = normalizeClubName(club);
    const country = countryByClub.get(key);
    if (!country) continue;
    const place = placesUsed.get(country) ?? 0;
    placesUsed.set(country, place + 1);
    const stage = stageByClub[key];
    if (stage !== "qualifying" && stage !== "playoff") continue;
    const rank =
      getEuropeanAssociationProfile(country)?.coefficientRank ??
      Number.MAX_SAFE_INTEGER;
    entryRoundByClub.set(
      key,
      getUclEntryRound(country, rank, place, seasonYear)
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
      europeanQualificationEntryRound: entryRoundByClub.get(key),
    };
  });
}

function normalizeClubName(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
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
    JSON.stringify(
      normalizeEuropeanSeasonParticipants({
        ...participants,
        ...(stageByClub ? { stageByClub } : {}),
      })
    )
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
  if (
    stored.titleHolders !== undefined &&
    (typeof stored.titleHolders !== "object" ||
      stored.titleHolders === null ||
      !["ucl", "uel", "uecl"].every((competition) => {
        const clubs =
          stored.titleHolders?.[
            competition as keyof EuropeanTitleHolders
          ];
        return (
          Array.isArray(clubs) &&
          clubs.every((club) => typeof club === "string")
        );
      }))
  ) {
    throw new Error(
      `Saved European title holders for ${seasonYear} are invalid.`
    );
  }
  return normalizeEuropeanSeasonParticipants({
    ucl: stored.ucl,
    uel: stored.uel,
    uecl: stored.uecl,
    stageByClub: stored.stageByClub,
    titleHolders: stored.titleHolders,
  });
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
        .filter(isValidEuropeanClubName)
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
      stored.every(
        (club) =>
          typeof club === "string" &&
          isValidEuropeanClubName(club)
      )
    ) {
      return stored;
    }
    throw new Error(
      `Saved UCL qualification ranking for ${seasonYear} is invalid.`
    );
  }
  return fallbackTeams
    .filter(
      (team) => team.ucl && isValidEuropeanClubName(team.club_name)
    )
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
      .filter(
        (team) => team.ucl && isValidEuropeanClubName(team.club_name)
      )
      .map((team) => team.club_name)
      .slice(0, UCL_LEAGUE_PHASE_TEAM_COUNT);
    return {
      hasQualificationPhase: false,
      directTeams: participants,
      qualificationTeams: [],
      playoffWinners: [],
      participants,
      pots: getPots(participants, teamRoster),
      pendingPlayoffSlots: 0,
      leaguePhaseDrawn: true,
    };
  }

  const savedParticipants = getEuropeanSeasonParticipants(saveId, seasonYear);
  if (!savedParticipants) {
    return {
      hasQualificationPhase: true,
      directTeams: [],
      qualificationTeams: [],
      playoffWinners: [],
      participants: [],
      pots: [[], [], [], []],
      pendingPlayoffSlots: UCL_LEAGUE_PHASE_TEAM_COUNT,
      leaguePhaseDrawn: false,
    };
  }
  const ranking = loadUclQualificationRanking(saveId, seasonYear, teamRoster);
  const lowerCompetitionTeams = new Set(
    [...(savedParticipants?.uel ?? []), ...(savedParticipants?.uecl ?? [])]
      .map(normalizeClubName)
  );
  const uclTitleHolderKeys = new Set(
    (savedParticipants.titleHolders?.ucl ?? []).map(normalizeClubName)
  );
  const teamByName = new Map(
    teamRoster.map((team) => [normalizeClubName(team.club_name), team])
  );
  const savedDirectTeams = (savedParticipants?.ucl ?? []).filter(
    (club) =>
      !lowerCompetitionTeams.has(normalizeClubName(club)) &&
      (savedParticipants?.stageByClub?.[normalizeClubName(club)] ??
        "league_phase") === "league_phase"
  );
  const savedQualifyingTeams = new Set(
    (savedParticipants?.ucl ?? [])
      .filter(
        (club) =>
          !uclTitleHolderKeys.has(normalizeClubName(club)) &&
          (savedParticipants?.stageByClub?.[normalizeClubName(club)] ===
            "qualifying" ||
            savedParticipants?.stageByClub?.[normalizeClubName(club)] ===
              "playoff")
      )
      .map(normalizeClubName)
  );
  const entrants = getUclQualifyingEntrants(teamRoster);
  const qualificationCandidates = entrants.map((entrant) => entrant.club);
  // Tiap ronde: pemenang sebelumnya + klub yang baru masuk, lalu dibagi dua.
  const predictedWinnerCount = [1, 2, 3, 4].reduce(
    (survivors, round) =>
      Math.ceil(
        (survivors +
          entrants.filter((entrant) => entrant.entryRound === round).length) /
          2
      ),
    0
  );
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
  const directCountByCountry = new Map<string, number>();
  const directTeamCount = UCL_LEAGUE_PHASE_TEAM_COUNT - winnerCount;
  const supplementalCandidates = teamRoster
    .filter(
      (team) =>
        team.tier === 1 &&
        isValidEuropeanClubName(team.club_name) &&
        getEuropeanAssociationProfile(team.country) &&
        (!team.europeanQualificationStage ||
          team.europeanQualificationStage === "league_phase") &&
        !lowerCompetitionTeams.has(normalizeClubName(team.club_name)) &&
        !savedQualifyingTeams.has(normalizeClubName(team.club_name))
    )
    .sort((first, second) => {
      const firstRank =
        getEuropeanAssociationProfile(first.country)?.coefficientRank ??
        Number.MAX_SAFE_INTEGER;
      const secondRank =
        getEuropeanAssociationProfile(second.country)?.coefficientRank ??
        Number.MAX_SAFE_INTEGER;
      return (
        firstRank - secondRank ||
        second.ovr - first.ovr ||
        first.club_name.localeCompare(second.club_name)
      );
    })
    .map((team) => team.club_name);
  for (const club of [
    ...(savedParticipants.titleHolders?.ucl ?? []),
    ...savedDirectTeams,
    ...ranking,
    ...supplementalCandidates,
  ]) {
    const key = normalizeClubName(club);
    const team = teamByName.get(key);
    const country = team?.country;
    const profile = getEuropeanAssociationProfile(country);
    const countryDirectLimit = uclTitleHolderKeys.has(key)
      ? Number.MAX_SAFE_INTEGER
      : !country || isSingleDivisionAssociation(country)
        ? 0
        : profile?.uclSlots ?? 0;
    const countryDirectCount = directCountByCountry.get(country ?? "") ?? 0;
    if (
      !team ||
      !isValidEuropeanClubName(club) ||
      winnerKeys.has(key) ||
      savedQualifyingTeams.has(key) ||
      lowerCompetitionTeams.has(key) ||
      countryDirectCount >= countryDirectLimit ||
      seen.has(key)
    ) continue;
    seen.add(key);
    if (!uclTitleHolderKeys.has(key)) {
      directCountByCountry.set(country ?? "", countryDirectCount + 1);
    }
    directTeams.push(club);
    if (directTeams.length === directTeamCount) {
      break;
    }
  }
  if (directTeams.length < directTeamCount) {
    for (const club of [
      ...(savedParticipants.titleHolders?.ucl ?? []),
      ...savedDirectTeams,
      ...ranking,
      ...supplementalCandidates,
    ]) {
      const key = normalizeClubName(club);
      if (
        seen.has(key) ||
        winnerKeys.has(key) ||
        savedQualifyingTeams.has(key) ||
        lowerCompetitionTeams.has(key)
      ) {
        continue;
      }
      const team = teamByName.get(key);
      if (!team || !isValidEuropeanClubName(club)) continue;
      seen.add(key);
      directTeams.push(club);
      if (directTeams.length === directTeamCount) break;
    }
  }
  if (directTeams.length !== directTeamCount) {
    throw new Error(
      `UCL needs ${directTeamCount} direct teams after qualification rebalancing, but only ${directTeams.length} eligible teams are available.`
    );
  }
  const participants = [...directTeams, ...playoffWinners];
  if (completed) {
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
    qualificationTeams: qualificationCandidates,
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

export function getEuropeanCompetitionQualification(input: {
  competition: "uel" | "uecl";
  saveId: string;
  seasonYear: number;
  isSecondSeason: boolean;
  currentDate: string;
  teamRoster: CupDrawTeamRosterEntry[];
}): UclSeasonQualification {
  const {
    competition,
    saveId,
    seasonYear,
    isSecondSeason,
    currentDate,
    teamRoster,
  } = input;
  if (!isSecondSeason) {
    const participants = teamRoster
      .filter(
        (team) =>
          team[competition] &&
          isValidEuropeanClubName(team.club_name)
      )
      .map((team) => team.club_name)
      .slice(0, UCL_LEAGUE_PHASE_TEAM_COUNT);
    return {
      hasQualificationPhase: false,
      directTeams: participants,
      qualificationTeams: [],
      playoffWinners: [],
      participants,
      pots: getPots(participants, teamRoster),
      pendingPlayoffSlots: 0,
      leaguePhaseDrawn: true,
    };
  }

  const savedParticipants = getEuropeanSeasonParticipants(saveId, seasonYear);
  const saved = savedParticipants ?? { ucl: [], uel: [], uecl: [] };
  const savedClubs = saved[competition];
  const stageByClub = saved.stageByClub ?? {};
  const rosterClubs = teamRoster.filter(
    (team) => team.europeanQualificationCompetition === competition
  );
  const participantsByName = new Map<string, string>();
  for (const club of [
    ...savedClubs,
    ...rosterClubs.map((team) => team.club_name),
  ]) {
    if (club && isValidEuropeanClubName(club)) {
      participantsByName.set(normalizeClubName(club), club);
    }
  }
  const allocatedDirectTeams = Array.from(participantsByName.values()).filter(
    (club) => {
      const key = normalizeClubName(club);
      const stage =
        stageByClub[key] ??
        rosterClubs.find(
          (team) => normalizeClubName(team.club_name) === key
        )?.europeanQualificationStage ??
        "league_phase";
      return stage === "league_phase";
    }
  );
  const qualifyingTeams = Array.from(participantsByName.values()).filter(
    (club) => {
      const key = normalizeClubName(club);
      const stage =
        stageByClub[key] ??
        rosterClubs.find(
          (team) => normalizeClubName(team.club_name) === key
        )?.europeanQualificationStage;
      return stage === "qualifying" || stage === "playoff";
    }
  );

  const qualificationCup =
    `${competition}_qualifying` as const;
  const candidates = getCupRoundParticipants(
    qualificationCup,
    1,
    teamRoster
  );
  if (
    qualifyingTeams.length > 0 &&
    candidates.length !== qualifyingTeams.length
  ) {
    throw new Error(
      `${competition.toUpperCase()} has ${qualifyingTeams.length} saved qualifiers but ${candidates.length} draw participants.`
    );
  }
  const qualifierCount = candidates.length;
  const winnerCount = Math.ceil(qualifierCount / 2);
  const directTeamCount = Math.max(
    0,
    UCL_LEAGUE_PHASE_TEAM_COUNT - winnerCount
  );
  const directTeams = Array.from(
    new Map(
      [
        ...(savedParticipants?.titleHolders?.[competition] ?? []),
        ...allocatedDirectTeams,
      ]
        .filter(isValidEuropeanClubName)
        .map((club) => [normalizeClubName(club), club])
    ).values()
  ).slice(0, directTeamCount);
  const finalRound = getStoredCupDraw(qualificationCup, 1);
  const qualificationComplete =
    Boolean(savedParticipants) &&
    (winnerCount === 0 ||
      (finalRound.length === winnerCount &&
        finalRound.every((match) => Boolean(match.winner))));
  const playoffWinners = qualificationComplete
    ? Array.from(
        new Map(
          finalRound
            .map((match) => match.winner)
            .filter((club): club is string => Boolean(club))
            .map((club) => [normalizeClubName(club), club])
        ).values()
      )
    : [];
  if (
    qualificationComplete &&
    playoffWinners.length !== winnerCount
  ) {
    throw new Error(
      `${competition.toUpperCase()} qualification produced ${playoffWinners.length} distinct winners; expected ${winnerCount}.`
    );
  }
  const participants = Array.from(
    new Map(
      [...directTeams, ...playoffWinners].map((club) => [
        normalizeClubName(club),
        club,
      ])
    ).values()
  );
  if (
    qualificationComplete &&
    participants.length !== UCL_LEAGUE_PHASE_TEAM_COUNT
  ) {
    throw new Error(
      `${competition.toUpperCase()} league phase has ${participants.length} participants; expected ${UCL_LEAGUE_PHASE_TEAM_COUNT}.`
    );
  }
  const finalRoundDates = Array.from(
    { length: winnerCount },
    (_, index) =>
      getCupMatchFixtureDate(qualificationCup, 1, index, 2, seasonYear)
  ).sort();
  const lastPlayoffDate = finalRoundDates[finalRoundDates.length - 1];
  const drawDate = lastPlayoffDate
    ? (() => {
        const [year, month, day] = lastPlayoffDate.split("-").map(Number);
        const date = new Date(year, month - 1, day + 2);
        return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
      })()
    : undefined;
  const hasQualificationPhase =
    qualifierCount > 0 ||
    qualifyingTeams.length > 0 ||
    directTeams.length < UCL_LEAGUE_PHASE_TEAM_COUNT;
  const pendingPlayoffSlots = qualificationComplete
    ? Math.max(0, UCL_LEAGUE_PHASE_TEAM_COUNT - participants.length)
    : qualifierCount > 0
      ? winnerCount
      : Math.max(0, UCL_LEAGUE_PHASE_TEAM_COUNT - directTeams.length);
  const leaguePhaseDrawn =
    qualificationComplete &&
    participants.length === UCL_LEAGUE_PHASE_TEAM_COUNT &&
    (!drawDate || currentDate >= drawDate);

  return {
    hasQualificationPhase,
    directTeams,
    qualificationTeams: qualifyingTeams,
    playoffWinners,
    participants,
    pots: getPots(participants, teamRoster),
    pendingPlayoffSlots: hasQualificationPhase ? pendingPlayoffSlots : 0,
    drawDate,
    leaguePhaseDrawn,
  };
}