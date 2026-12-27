import {
  COMPETITION_RULES_CONFIG,
  EFL_CUP_RULES,
  FA_CUP_RULES,
  type EnglandCupId,
} from "../../../../competitionLogic/england/rulesLogic";
import type { FixtureItem } from "../fixtures/fixturesData";
import { simulateSkippedMatch } from "../fixtures/skipMatchSim";
import {
  getCupRoundLegCount,
  getCupMatchFixtureDate,
  getCupRoundDrawDate,
  getSeasonStartYear,
  shiftCupScheduleDate,
} from "../fixtures/cupSchedule";

export type RegionalZone = "North" | "South" | "Open";

export interface CupDrawMatch {
  id: string;
  roundNumber: number;
  home: string;
  away: string;
  zone: RegionalZone;
  neutralVenue: boolean;
  winner?: string;
  score?: string;
  firstLegScore?: string;
  secondLegScore?: string;
  secondLegPenalties?: { home: number; away: number };
  isBye?: boolean;
}

export interface CupDrawInput {
  competitionId: EnglandCupId;
  roundNumber: number;
  participants: string[];
  seasonSeed: number;
  cityMap?: Record<string, string>;
  byeTeams?: string[];
  northClubNames?: string[];
}

export interface CupDrawCalendarEvent {
  id: string;
  date: string;
  competitionId: EnglandCupId;
  roundNumber: number;
  roundName: string;
}

export interface CupDrawTeamRosterEntry {
  country: string;
  league: string;
  club_name: string;
  ovr: number;
  based_city?: string;
  region?: "NORTH" | "SOUTH" | null;
  regionOverride?: "NORTH" | "SOUTH" | null;
  targetTier7Pool?: string | null;
}

export interface CupScheduleSelection {
  competitionId: EnglandCupId;
  roundNumber: number;
  matchId: string;
}

const CUP_DRAW_STORAGE_KEY = "matchday_cup_draw_v5";
const PREVIOUS_CUP_DRAW_STORAGE_KEY = "matchday_cup_draw_v4";
const LEGACY_CUP_DRAW_STORAGE_KEY = "matchday_cup_draw_v3";
const OLDER_CUP_DRAW_STORAGE_KEY = "matchday_cup_draw_v2";
const OLDEST_CUP_DRAW_STORAGE_KEY = "matchday_cup_draw";
const CUP_DRAW_AUTO_SKIP_STORAGE_KEY = "matchday_cup_draw_auto_skip";
const cupDrawCache = new Map<string, CupDrawMatch[]>();
export const CUP_DRAW_UPDATED_EVENT = "matchday-cup-draw-updated";
export const CUP_DRAW_AUTO_SKIP_UPDATED_EVENT =
  "matchday-cup-draw-auto-skip-updated";

export function getCupDrawAutoSkipCompetitions(): EnglandCupId[] {
  try {
    const saved = sessionStorage.getItem(CUP_DRAW_AUTO_SKIP_STORAGE_KEY);
    if (!saved) return [];
    const parsed: unknown = JSON.parse(saved);
    if (!Array.isArray(parsed)) {
      throw new Error("Saved cup draw preferences must be an array.");
    }
    return parsed.filter(
      (competitionId): competitionId is EnglandCupId =>
        competitionId === "fa_cup" || competitionId === "efl_cup"
    );
  } catch (error) {
    console.error("Could not load cup draw preferences.", error);
    return [];
  }
}

export function setCupDrawAutoSkipCompetitions(
  competitionIds: EnglandCupId[]
): void {
  const uniqueCompetitionIds = [...new Set(competitionIds)];
  try {
    sessionStorage.setItem(
      CUP_DRAW_AUTO_SKIP_STORAGE_KEY,
      JSON.stringify(uniqueCompetitionIds)
    );
  } catch (error) {
    console.error("Could not save cup draw preferences.", error);
    throw new Error("Could not save cup draw preferences.");
  }
  window.dispatchEvent(new Event(CUP_DRAW_AUTO_SKIP_UPDATED_EVENT));
}

export function clearCupDrawAutoSkipCompetitions(): void {
  try {
    sessionStorage.removeItem(CUP_DRAW_AUTO_SKIP_STORAGE_KEY);
  } catch (error) {
    console.error("Could not clear cup draw preferences.", error);
  }
  window.dispatchEvent(new Event(CUP_DRAW_AUTO_SKIP_UPDATED_EVENT));
}

export function notifyCupDrawUpdated(): void {
  window.dispatchEvent(new Event(CUP_DRAW_UPDATED_EVENT));
}

function loadCupDraws(): Record<string, CupDrawMatch[]> {
  try {
    const current = sessionStorage.getItem(CUP_DRAW_STORAGE_KEY);
    if (current) {
      return JSON.parse(current) as Record<string, CupDrawMatch[]>;
    }

    const previous = sessionStorage.getItem(PREVIOUS_CUP_DRAW_STORAGE_KEY);
    if (!previous) return {};

    const oldDraws = JSON.parse(previous) as Record<string, CupDrawMatch[]>;
    // The FA Cup entrant path changed; only existing EFL Cup draws are reusable.
    const migratedDraws = Object.fromEntries(
      Object.entries(oldDraws).filter(([key]) => key.startsWith("efl_cup-r"))
    ) as Record<string, CupDrawMatch[]>;
    sessionStorage.setItem(CUP_DRAW_STORAGE_KEY, JSON.stringify(migratedDraws));
    return migratedDraws;
  } catch (error) {
    console.error("Could not load saved cup draws.", error);
    return {};
  }
}

export function getCupDrawCalendarEvents(
  cupCompetitions: string,
  seasonYear = 2026
): CupDrawCalendarEvent[] {
  const cups = cupCompetitions
    .split(/[|,]/)
    .map((cup) => cup.trim().toLowerCase());
  const includesFaCup = cups.some((cup) => cup.includes("fa cup"));
  const includesEflCup = cups.some(
    (cup) => cup.includes("carabao") || cup.includes("efl cup")
  );
  const getCupEvents = (competitionId: EnglandCupId) => {
    const rules = competitionId === "efl_cup" ? EFL_CUP_RULES : FA_CUP_RULES;
    return rules.rounds.map(({ round: roundNumber, name: roundName }) => ({
      id: `${competitionId}-draw-r${roundNumber}`,
      date: getCupRoundDrawDate(competitionId, roundNumber, seasonYear),
      competitionId,
      roundNumber,
      roundName,
    }));
  };

  const events = [
    ...(includesEflCup ? getCupEvents("efl_cup") : []),
    ...(includesFaCup ? getCupEvents("fa_cup") : []),
  ].sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      a.competitionId.localeCompare(b.competitionId)
  );

  const scheduledDates = new Set<string>();
  for (const event of events) {
    if (!scheduledDates.has(event.date)) {
      scheduledDates.add(event.date);
      continue;
    }

    const originalDate = event.date;
    const shiftedDate = [1, 2]
      .map((days) => shiftCupScheduleDate(originalDate, days))
      .find((date) => !scheduledDates.has(date));
    if (!shiftedDate) {
      throw new Error(
        `Could not resolve overlapping cup draws on ${originalDate}.`
      );
    }

    event.date = shiftedDate;
    scheduledDates.add(shiftedDate);
  }

  return events.sort((a, b) => a.date.localeCompare(b.date));
}

function normalizeCupClubName(name: string): string {
  return name
    .toLowerCase()
    .replace(/\bmanchester\b/g, "man")
    .replace(/\bnottingham forest\b/g, "nottm forest")
    .replace(/\bwolverhampton wanderers\b/g, "wolves")
    .replace(/\bbrighton(?:\s*(?:&|and)\s*hove)?(?:\s+albion)?\b/g, "brighton")
    .replace(/\bnewcastle united\b/g, "newcastle")
    .replace(/\btottenham hotspur\b/g, "tottenham")
    .replace(/\bwest ham united\b/g, "west ham")
    .replace(/[^a-z0-9]/g, "");
}

export function getCupRoundParticipants(
  competitionId: EnglandCupId,
  roundNumber: number,
  teamRoster: CupDrawTeamRosterEntry[]
): string[] {
  const clubsInLeague = (league: string) =>
    teamRoster
      .filter(
        (team) =>
          team.country === "England" &&
          team.league === league &&
          Boolean(team.club_name)
      )
      .map((team) => team.club_name);
  const hasPreviousRound =
    competitionId === "fa_cup" ? roundNumber >= 0 : roundNumber > 1;
  const previousRoundNumber = roundNumber === 0 ? -1 : roundNumber - 1;
  const previousRoundMatches =
    hasPreviousRound
      ? getStoredCupDraw(competitionId, previousRoundNumber)
      : [];
  const previousRoundWinners =
    previousRoundMatches.length > 0 &&
    previousRoundMatches.every((match) => Boolean(match.winner))
      ? previousRoundMatches.map((match) => match.winner!)
      : [];

  if (competitionId === "fa_cup") {
    if (roundNumber === FA_CUP_RULES.entryRoundByTier?.[6]) {
      return [
        ...clubsInLeague("National League North"),
        ...clubsInLeague("National League South"),
      ];
    }
    if (roundNumber === FA_CUP_RULES.entryRoundByTier?.[5]) {
      if (previousRoundWinners.length === 0) return [];
      return [...previousRoundWinners, ...clubsInLeague("National League")];
    }
    if (roundNumber === 1) {
      if (previousRoundWinners.length === 0) return [];
      return [
        ...clubsInLeague("EFL League Two"),
        ...clubsInLeague("EFL League One"),
        ...previousRoundWinners,
      ];
    }
    if (previousRoundWinners.length === 0) return [];
    if (roundNumber === 2) return previousRoundWinners;
    if (roundNumber === 3) {
      return [
        ...clubsInLeague("Premier League"),
        ...clubsInLeague("EFL Championship"),
        ...previousRoundWinners,
      ];
    }
    return previousRoundWinners;
  }

  if (roundNumber === 1) {
    return [
      ...clubsInLeague("EFL League Two"),
      ...clubsInLeague("EFL League One"),
      ...clubsInLeague("EFL Championship"),
    ];
  }
  if (previousRoundWinners.length === 0) return [];
  const premierLeagueTeams = clubsInLeague("Premier League");
  const europeanTeams = new Set(
    teamRoster
      .filter(
        (team) =>
          team.country === "England" && team.league === "Premier League"
      )
      .sort(
        (a, b) => b.ovr - a.ovr || a.club_name.localeCompare(b.club_name)
      )
      .slice(0, 8)
      .map((team) => normalizeCupClubName(team.club_name))
  );
  if (roundNumber === 2) {
    return [
      ...previousRoundWinners,
      ...premierLeagueTeams.filter(
        (club) => !europeanTeams.has(normalizeCupClubName(club))
      ),
    ];
  }
  if (roundNumber === 3) {
    return [
      ...previousRoundWinners,
      ...premierLeagueTeams.filter((club) =>
        europeanTeams.has(normalizeCupClubName(club))
      ),
    ];
  }
  return previousRoundWinners;
}

export function isCupDrawCompleted(event: CupDrawCalendarEvent): boolean {
  return getStoredCupDraw(event.competitionId, event.roundNumber).length > 0;
}

export function prepareCupRoundParticipants(
  competitionId: EnglandCupId,
  roundNumber: number,
  teamRoster: CupDrawTeamRosterEntry[]
): string[] {
  return getCupRoundParticipants(competitionId, roundNumber, teamRoster);
}

export function getCupRoundDrawOptions(
  competitionId: EnglandCupId,
  roundNumber: number,
  teamRoster: CupDrawTeamRosterEntry[]
): Pick<CupDrawInput, "byeTeams" | "cityMap" | "northClubNames"> {
  const tierSixTeams = teamRoster
    .filter(
      (team) =>
        team.country === "England" &&
        (team.league === "National League North" ||
          team.league === "National League South")
    )
    .sort((a, b) => b.ovr - a.ovr || a.club_name.localeCompare(b.club_name));
  const nationalLeagueTeams = teamRoster
    .filter(
      (team) =>
        team.country === "England" && team.league === "National League"
    )
    .sort((a, b) => b.ovr - a.ovr || a.club_name.localeCompare(b.club_name));
  const tierSixEntryRound = FA_CUP_RULES.entryRoundByTier?.[6];
  const tierSixRoundTeamCount = FA_CUP_RULES.rounds.find(
    (round) => round.round === tierSixEntryRound
  )?.teamsInRound;
  let byeTeams: string[] = [];
  if (
    competitionId === "fa_cup" &&
    roundNumber === tierSixEntryRound &&
    tierSixRoundTeamCount !== undefined &&
    tierSixTeams.length < tierSixRoundTeamCount &&
    tierSixTeams.length >= tierSixRoundTeamCount / 2
  ) {
    const missingEntrants = tierSixRoundTeamCount - tierSixTeams.length;
    byeTeams = tierSixTeams
      .slice(0, missingEntrants)
      .map((team) => team.club_name);
    console.warn(
      `FA Cup Qualifying Round 1 has ${tierSixTeams.length}/${tierSixRoundTeamCount} Tier 6 clubs; ${byeTeams.length} highest-rated available clubs receive byes.`
    );
  } else if (competitionId === "fa_cup" && roundNumber === 0) {
    byeTeams = nationalLeagueTeams.slice(0, 16).map((team) => team.club_name);
  }
  const cityMap = Object.fromEntries(
    teamRoster
      .filter((team) => Boolean(team.based_city))
      .map((team) => [team.club_name, team.based_city!])
  );
  const northClubNames = teamRoster
    .filter(
      (team) =>
        team.country === "England" &&
        team.league === "National League North"
    )
    .map((team) => team.club_name);

  return { byeTeams, cityMap, northClubNames };
}

export function performCupDraw(
  event: CupDrawCalendarEvent,
  teamRoster: CupDrawTeamRosterEntry[]
): CupDrawMatch[] | null {
  const participants = prepareCupRoundParticipants(
    event.competitionId,
    event.roundNumber,
    teamRoster
  );
  if (participants.length < 2) return null;

  const drawn = drawCupRound({
    competitionId: event.competitionId,
    roundNumber: event.roundNumber,
    participants,
    seasonSeed: Number(event.date.replace(/-/g, "")),
    ...getCupRoundDrawOptions(
      event.competitionId,
      event.roundNumber,
      teamRoster
    ),
  });
  if (drawn.length === 0) return null;
  saveCupDraw(event.competitionId, event.roundNumber, drawn);
  return drawn;
}

export function saveCupDraw(
  competitionId: EnglandCupId,
  roundNumber: number,
  matches: CupDrawMatch[]
): void {
  const storageKey = `${competitionId}-r${roundNumber}`;
  const draws = loadCupDraws();

  for (const [key, cachedMatches] of cupDrawCache) {
    draws[key] = cachedMatches;
  }

  for (const key of Object.keys(draws)) {
    const storedRound = new RegExp(`^${competitionId}-r(-?\\d+)$`).exec(key);
    if (storedRound && Number(storedRound[1]) > roundNumber) {
      delete draws[key];
      cupDrawCache.delete(key);
    }
  }

  draws[storageKey] = matches;
  cupDrawCache.set(storageKey, matches);

  try {
    sessionStorage.setItem(CUP_DRAW_STORAGE_KEY, JSON.stringify(draws));
  } catch (error) {
    console.error("Could not persist cup draw; keeping it for this session.", error);
  }
  notifyCupDrawUpdated();
}

export function getStoredCupDraw(
  competitionId: EnglandCupId,
  roundNumber: number
): CupDrawMatch[] {
  const key = `${competitionId}-r${roundNumber}`;
  const cachedMatches = cupDrawCache.get(key);
  if (cachedMatches) return cachedMatches;

  const matches = loadCupDraws()[key];
  if (Array.isArray(matches)) {
    const normalizedMatches =
      competitionId === "efl_cup" && roundNumber === 6
        ? matches.map((match) =>
            match.winner &&
            match.score &&
            !match.firstLegScore &&
            !match.secondLegScore
              ? {
                  ...match,
                  firstLegScore: match.score.split(" ")[0],
                  winner: undefined,
                  score: undefined,
                }
              : match
          )
        : matches;
    cupDrawCache.set(key, normalizedMatches);
    return normalizedMatches;
  }
  return [];
}

function parseScore(score: string): { home: number; away: number } {
  const parsed = /^(\d+)-(\d+)/.exec(score);
  if (!parsed) throw new Error(`Invalid cup match score: ${score}`);
  return { home: Number(parsed[1]), away: Number(parsed[2]) };
}

function simulateAggregatePenalties(seed: string): {
  home: number;
  away: number;
} {
  let state = hashString(seed) || 1;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  let home = 0;
  let away = 0;
  for (let kick = 0; kick < 5; kick += 1) {
    if (random() < 0.76) home += 1;
    if (random() < 0.76) away += 1;
  }
  let suddenDeathRounds = 0;
  while (home === away && suddenDeathRounds < 10) {
    if (random() < 0.74) home += 1;
    if (random() < 0.74) away += 1;
    suddenDeathRounds += 1;
  }
  if (home === away) away += 1;
  return { home, away };
}

export interface CupMatchCompletion {
  winner: string;
  score: string;
}

export function recordStoredCupDrawWinner(
  fixtureId: string,
  winner: string,
  score: string,
  penalties?: { home: number; away: number }
): CupMatchCompletion | undefined {
  const matchId = /^(efl_cup|fa_cup)-r(-?\d+)-\d+(?:-leg([12]))?$/.exec(
    fixtureId
  );
  if (!matchId) return undefined;

  const competitionId = matchId[1] as EnglandCupId;
  const roundNumber = Number(matchId[2]);
  const matches = [...getStoredCupDraw(competitionId, roundNumber)];
  const matchIndex = matches.findIndex((match) => match.id === fixtureId.replace(/-leg2$/, ""));
  if (matchIndex < 0) return undefined;

  const match = matches[matchIndex];
  if (getCupRoundLegCount(competitionId, roundNumber) === 2) {
    const leg: 1 | 2 = matchId[3] === "2" ? 2 : 1;
    const scoreParts = parseScore(score);
    const drawOrderScore =
      leg === 1
        ? `${scoreParts.home}-${scoreParts.away}`
        : `${scoreParts.away}-${scoreParts.home}`;
    const updatedMatch: CupDrawMatch = {
      ...match,
      firstLegScore:
        leg === 1 ? drawOrderScore : match.firstLegScore,
      secondLegScore:
        leg === 2 ? drawOrderScore : match.secondLegScore,
      secondLegPenalties:
        leg === 2 && penalties
          ? { home: penalties.away, away: penalties.home }
          : match.secondLegPenalties,
      winner: undefined,
      score: undefined,
    };
    let completion: CupMatchCompletion | undefined;

    if (updatedMatch.firstLegScore && updatedMatch.secondLegScore) {
      const firstLeg = parseScore(updatedMatch.firstLegScore);
      const secondLeg = parseScore(updatedMatch.secondLegScore);
      const aggregateHome = firstLeg.home + secondLeg.home;
      const aggregateAway = firstLeg.away + secondLeg.away;
      let aggregateScore = `${aggregateHome}-${aggregateAway}`;
      let aggregateWinner =
        aggregateHome > aggregateAway
          ? match.home
          : aggregateAway > aggregateHome
            ? match.away
            : undefined;

      if (!aggregateWinner) {
        const shootout =
          updatedMatch.secondLegPenalties ??
          simulateAggregatePenalties(
            `${match.id}-${updatedMatch.firstLegScore}-${updatedMatch.secondLegScore}`
          );
        aggregateScore += ` (${shootout.home}-${shootout.away}p)`;
        aggregateWinner =
          shootout.home > shootout.away ? match.home : match.away;
      }

      updatedMatch.winner = aggregateWinner;
      updatedMatch.score = aggregateScore;
      completion = { winner: aggregateWinner, score: aggregateScore };
    }

    matches[matchIndex] = updatedMatch;
    saveCupDraw(competitionId, roundNumber, matches);
    return completion;
  }

  matches[matchIndex] = { ...match, winner, score };
  saveCupDraw(competitionId, roundNumber, matches);
  return { winner, score };
}

export function settleCupMatchesBeforeDate(
  currentDate: string,
  seasonYear = getSeasonStartYear(currentDate)
): void {
  const competitions: EnglandCupId[] = ["efl_cup", "fa_cup"];

  for (const competitionId of competitions) {
    const rules = competitionId === "efl_cup" ? EFL_CUP_RULES : FA_CUP_RULES;
    for (const round of rules.rounds) {
      const matches = getStoredCupDraw(competitionId, round.round);
      if (round.legs === 2) {
        matches.forEach((match, matchIndex) => {
          if (match.isBye) return;

          for (const leg of [1, 2] as const) {
            const latestMatch =
              getStoredCupDraw(competitionId, round.round)[matchIndex];
            const storedScore =
              leg === 1
                ? latestMatch.firstLegScore
                : latestMatch.secondLegScore;
            const date = getCupMatchFixtureDate(
              competitionId,
              round.round,
              matchIndex,
              leg,
              seasonYear
            );
            if (storedScore || date >= currentDate) continue;

            const home = leg === 1 ? match.home : match.away;
            const away = leg === 1 ? match.away : match.home;
            const fixtureId =
              leg === 1 ? match.id : `${match.id}-leg2`;
            const fixture: FixtureItem = {
              id: fixtureId,
              date,
              time: "20:00",
              comp: "cup",
              compName: "Carabao Cup",
              round: `${round.name} · Leg ${leg}`,
              homeTeam: home,
              awayTeam: away,
              isHome: true,
              opponent: away,
              opponentPos: 1,
              venue: match.neutralVenue ? "Wembley" : `${home} Stadium`,
              status: "upcoming",
              restDays: 4,
              daysFromNow: 0,
              badges: ["CUP"],
              weather: "Clear 15°C",
            };
            const result = simulateSkippedMatch(fixture, {
              saveSeed: `${competitionId}-${fixtureId}`,
            });
            recordStoredCupDrawWinner(
              fixtureId,
              result.winner === "away" ? away : home,
              `${result.homeScore}-${result.awayScore}`,
              result.penalties
            );
          }
        });
        continue;
      }

      let changed = false;

      const settledMatches = matches.map((match, matchIndex) => {
        if (match.isBye) return match;
        const date = getCupMatchFixtureDate(
          competitionId,
          round.round,
          matchIndex,
          1,
          seasonYear
        );
        if (date >= currentDate || (match.winner && match.score)) return match;

        const fixture: FixtureItem = {
          id: match.id,
          date,
          time: "20:00",
          comp: "cup",
          compName: competitionId === "efl_cup" ? "Carabao Cup" : "FA Cup",
          round: round.name,
          homeTeam: match.home,
          awayTeam: match.away,
          isHome: true,
          opponent: match.away,
          opponentPos: 1,
          venue: match.neutralVenue ? "Wembley" : `${match.home} Stadium`,
          status: "upcoming",
          restDays: 4,
          daysFromNow: 0,
          badges: ["CUP"],
          weather: "Clear 15°C",
        };
        const result = simulateSkippedMatch(fixture, {
          saveSeed: `${competitionId}-${match.id}`,
          requiresWinner: true,
        });
        let homeScore = result.homeScore;
        let awayScore = result.awayScore;
        const winner =
          match.winner ??
          (result.winner === "away" ? match.away : match.home);

        if (
          !result.penalties &&
          ((winner === match.home && homeScore < awayScore) ||
            (winner === match.away && awayScore < homeScore))
        ) {
          if (winner === match.home) homeScore = awayScore + 1;
          else awayScore = homeScore + 1;
        }

        changed = true;
        return {
          ...match,
          winner,
          score: `${homeScore}-${awayScore}`,
        };
      });

      if (changed) saveCupDraw(competitionId, round.round, settledMatches);
    }
  }
}

export function clearStoredCupDraws(): void {
  cupDrawCache.clear();
  try {
    sessionStorage.removeItem(CUP_DRAW_STORAGE_KEY);
    sessionStorage.removeItem(PREVIOUS_CUP_DRAW_STORAGE_KEY);
    sessionStorage.removeItem(LEGACY_CUP_DRAW_STORAGE_KEY);
    sessionStorage.removeItem(OLDER_CUP_DRAW_STORAGE_KEY);
    sessionStorage.removeItem(OLDEST_CUP_DRAW_STORAGE_KEY);
  } catch (error) {
    console.error("Could not clear saved cup draws.", error);
  }
  notifyCupDrawUpdated();
}

const NORTH_CLUBS = new Set([
  "Burnley",
  "Blackburn Rovers",
  "Bolton Wanderers",
  "Preston North End",
  "Middlesbrough",
  "Sheffield United",
  "Sheffield Wednesday",
  "Leeds United",
  "Liverpool",
  "Everton",
  "Man City",
  "Man United",
  "Newcastle",
  "Sunderland",
  "Bradford City",
  "Barnsley",
  "Blackpool",
  "Huddersfield Town",
  "Doncaster Rovers",
  "Stockport County",
  "Wigan Athletic",
  "Accrington Stanley",
  "Chesterfield",
  "Crewe Alexandra",
  "Fleetwood Town",
  "Grimsby Town",
  "Oldham Athletic",
  "Port Vale",
  "Rochdale",
  "Rotherham United",
  "Salford City",
  "Tranmere Rovers",
  "York City",
  "Wrexham",
  "Carlisle United",
  "Harrogate Town",
  "AFC Fylde",
  "Halifax Town",
  "Barrow",
  "Forest Green Rovers",
  "Hartlepool United",
  "Kidderminster Harriers",
  "Solihull Moors",
  "Tamworth F.C.",
  "Boston United",
  "Scunthorpe United",
]);

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seededShuffle<T>(items: T[], seed: number): T[] {
  const arr = [...items];
  let s = seed || 1;
  for (let i = arr.length - 1; i > 0; i--) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = s % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Lazy deterministic cup draw for a single round.
 * EFL Cup R1-R2 uses regional pools; later rounds use an open draw.
 */
export function drawCupRound(input: CupDrawInput): CupDrawMatch[] {
  const { competitionId, roundNumber, participants, seasonSeed, cityMap } = input;
  const config = COMPETITION_RULES_CONFIG[competitionId];
  const rules = competitionId === "efl_cup" ? EFL_CUP_RULES : FA_CUP_RULES;
  const roundMeta = rules.rounds.find((r) => r.round === roundNumber);
  const neutralVenue = roundMeta?.neutralVenue ?? false;
  const isRegional = config.regional_draw_rounds.includes(roundNumber);
  const baseSeed = hashString(`${seasonSeed}-${competitionId}-${roundNumber}`);

  const matches: CupDrawMatch[] = [];
  const usedHomeCities = new Set<string>();
  const byeTeamSet = new Set(input.byeTeams ?? []);
  const byeTeams =
    competitionId === "fa_cup"
      ? participants.filter((club) => byeTeamSet.has(club))
      : [];
  if (
    competitionId === "fa_cup" &&
    roundNumber === 0 &&
    (participants.length !== roundMeta?.teamsInRound ||
      byeTeams.length !== 16)
  ) {
    throw new Error("FA Cup qualifying round 2 requires 48 teams and 16 seeded byes.");
  }
  if (new Set(participants).size !== participants.length) {
    throw new Error(`Cannot draw ${competitionId} round ${roundNumber} with duplicate teams.`);
  }
  const teamsToDraw =
    byeTeams.length > 0
      ? participants.filter((club) => !byeTeamSet.has(club))
      : participants;

  const pairPool = (pool: string[], zone: RegionalZone, seedOffset: number) => {
    const shuffled = seededShuffle(pool, baseSeed + seedOffset);
    for (let i = 0; i + 1 < shuffled.length; i += 2) {
      let home = shuffled[i];
      let away = shuffled[i + 1];
      if (!neutralVenue && cityMap) {
        const homeCity = cityMap[home];
        if (homeCity && usedHomeCities.has(homeCity)) {
          [home, away] = [away, home];
        }
        if (cityMap[home]) usedHomeCities.add(cityMap[home]);
      }
      matches.push({
        id: `${competitionId}-r${roundNumber}-${matches.length}`,
        roundNumber,
        home,
        away,
        zone,
        neutralVenue,
      });
    }
  };

  if (teamsToDraw.length % 2 !== 0) {
    throw new Error(
      `Cannot draw ${competitionId} round ${roundNumber} with an odd number of match participants.`
    );
  }

  if (isRegional) {
    const northClubNames = new Set([
      ...NORTH_CLUBS,
      ...(input.northClubNames ?? []),
    ]);
    const north = teamsToDraw.filter((c) => northClubNames.has(c));
    const south = teamsToDraw.filter((c) => !northClubNames.has(c));
    if (north.length % 2 === 1 && south.length % 2 === 1) {
      south.push(north.pop()!);
    }
    pairPool(north, "North", 11);
    pairPool(south, "South", 29);
  } else {
    pairPool(teamsToDraw, "Open", 7);
  }

  byeTeams.forEach((club, index) => {
    matches.push({
      id: `${competitionId}-r${roundNumber}-bye-${index}`,
      roundNumber,
      home: club,
      away: "BYE",
      zone: "Open",
      neutralVenue: false,
      winner: club,
      isBye: true,
    });
  });

  return matches;
}
