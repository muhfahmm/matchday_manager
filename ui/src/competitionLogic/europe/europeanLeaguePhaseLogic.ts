import type {
  CupDrawTeamRosterEntry,
} from "../../menus/4career-hub/office/cup_draw/cupDrawLogic";
import {
  clearCareerSaveItem,
  getCareerSaveItem,
  setCareerSaveItem,
} from "../../menus/4career-hub/careerStorage.ts";
import { dispatchCareerEvent } from "../../menus/4career-hub/careerEventBatch.ts";

export type EuropeanLeaguePhaseCompetition = "ucl" | "uel" | "uecl";

export interface EuropeanLeaguePhaseOpponent {
  club: string;
  country: string;
  isHome: boolean;
  pot: 1 | 2 | 3 | 4;
}

export interface EuropeanLeaguePhaseMatch {
  home: string;
  away: string;
  homeCountry: string;
  awayCountry: string;
  pot: 1 | 2 | 3 | 4;
}

export const EUROPEAN_LEAGUE_PHASE_DRAW_UPDATED_EVENT =
  "matchday-european-league-phase-draw-updated";

const EUROPEAN_LEAGUE_PHASE_DRAW_STORAGE_KEY =
  "matchday_european_league_phase_draw_v1";

const leaguePhaseScheduleCache =
  new Map<string, EuropeanLeaguePhaseMatch[][]>();
const leaguePhaseSchedulePromises =
  new Map<string, Promise<EuropeanLeaguePhaseMatch[][]>>();

function hashName(name: string): number {
  let hash = 2166136261;
  for (let index = 0; index < name.length; index += 1) {
    hash = Math.imul(hash ^ name.charCodeAt(index), 16777619);
  }
  return hash >>> 0;
}

function seededShuffle<T>(items: T[], seed: number): T[] {
  const shuffled = [...items];
  let state = seed || 1;
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const swapIndex = state % (index + 1);
    [shuffled[index], shuffled[swapIndex]] = [
      shuffled[swapIndex],
      shuffled[index],
    ];
  }
  return shuffled;
}

function normalizeClubName(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function getPot(
  index: number
): 1 | 2 | 3 | 4 {
  if (index < 9) return 1;
  if (index < 18) return 2;
  if (index < 27) return 3;
  return 4;
}

function getParticipants(
  competition: EuropeanLeaguePhaseCompetition,
  teamRoster: CupDrawTeamRosterEntry[]
): CupDrawTeamRosterEntry[] {
  return teamRoster
    .filter(
      (team) =>
        (competition === "ucl"
          ? team.ucl === true
          : competition === "uel"
            ? team.uel === true
            : team.uecl === true) &&
        Boolean(team.club_name) &&
        Boolean(team.country)
    )
    .filter(
      (team, index, teams) =>
        teams.findIndex(
          (candidate) =>
            normalizeClubName(candidate.club_name) ===
            normalizeClubName(team.club_name)
        ) === index
    )
    .sort(
      (a, b) =>
        b.ovr - a.ovr ||
        a.club_name.localeCompare(b.club_name)
    );
}

export function getEuropeanLeaguePhaseParticipantCount(
  competition: EuropeanLeaguePhaseCompetition,
  teamRoster: CupDrawTeamRosterEntry[]
): number {
  return getParticipants(competition, teamRoster).length;
}

export function getEuropeanLeaguePhasePots(
  competition: EuropeanLeaguePhaseCompetition,
  teamRoster: CupDrawTeamRosterEntry[]
): CupDrawTeamRosterEntry[][] {
  const participants = getParticipants(competition, teamRoster);
  if (participants.length !== 36) {
    throw new Error(
      `${competition.toUpperCase()} requires exactly 36 league-phase participants; found ${participants.length}.`
    );
  }
  return [0, 1, 2, 3].map((pot) => participants.slice(pot * 9, pot * 9 + 9));
}

function isValidLeaguePhaseSchedule(
  schedule: EuropeanLeaguePhaseMatch[][],
  participants: CupDrawTeamRosterEntry[]
): boolean {
  if (schedule.length !== 8 || schedule.some((round) => round.length !== 18)) {
    return false;
  }
  const participantNames = new Set(
    participants.map((team) => normalizeClubName(team.club_name))
  );
  return schedule.every((round) => {
    const clubs = new Set<string>();
    return round.every((match) => {
      const home = normalizeClubName(match.home);
      const away = normalizeClubName(match.away);
      if (
        !participantNames.has(home) ||
        !participantNames.has(away) ||
        home === away ||
        clubs.has(home) ||
        clubs.has(away)
      ) {
        return false;
      }
      clubs.add(home);
      clubs.add(away);
      return true;
    }) && clubs.size === 36;
  });
}

export function getStoredEuropeanLeaguePhaseSchedule(
  competition: EuropeanLeaguePhaseCompetition,
  teamRoster: CupDrawTeamRosterEntry[],
  seasonYear: number
): EuropeanLeaguePhaseMatch[][] | undefined {
  const participants = getParticipants(competition, teamRoster);
  if (participants.length !== 36 || typeof sessionStorage === "undefined") {
    return undefined;
  }
  try {
    const stored = getCareerSaveItem(EUROPEAN_LEAGUE_PHASE_DRAW_STORAGE_KEY);
    if (!stored) return undefined;
    const draws = JSON.parse(stored) as Record<
      string,
      { rosterKey: string; schedule: EuropeanLeaguePhaseMatch[][] }
    >;
    const draw = draws[`${competition}:${seasonYear}`];
    if (
      !draw ||
      draw.rosterKey !== getScheduleCacheKey(competition, seasonYear, participants) ||
      !Array.isArray(draw.schedule) ||
      !isValidLeaguePhaseSchedule(draw.schedule, participants)
    ) {
      return undefined;
    }
    return draw.schedule;
  } catch (error) {
    console.error("Could not load European League Phase draw.", error);
    return undefined;
  }
}

export function saveEuropeanLeaguePhaseSchedule(
  competition: EuropeanLeaguePhaseCompetition,
  teamRoster: CupDrawTeamRosterEntry[],
  seasonYear: number,
  schedule: EuropeanLeaguePhaseMatch[][]
): void {
  const participants = getParticipants(competition, teamRoster);
  if (
    participants.length !== 36 ||
    !isValidLeaguePhaseSchedule(schedule, participants)
  ) {
    throw new Error(
      `Cannot save an invalid ${competition.toUpperCase()} League Phase draw.`
    );
  }
  if (typeof sessionStorage === "undefined") {
    throw new Error("Session storage is unavailable for the European draw.");
  }
  const stored = getCareerSaveItem(EUROPEAN_LEAGUE_PHASE_DRAW_STORAGE_KEY);
  const draws = stored
    ? (JSON.parse(stored) as Record<
        string,
        { rosterKey: string; schedule: EuropeanLeaguePhaseMatch[][] }
      >)
    : {};
  draws[`${competition}:${seasonYear}`] = {
    rosterKey: getScheduleCacheKey(competition, seasonYear, participants),
    schedule,
  };
  setCareerSaveItem(
    EUROPEAN_LEAGUE_PHASE_DRAW_STORAGE_KEY,
    JSON.stringify(draws)
  );
  leaguePhaseScheduleCache.set(
    getScheduleCacheKey(competition, seasonYear, participants),
    schedule
  );
  dispatchCareerEvent(new Event(EUROPEAN_LEAGUE_PHASE_DRAW_UPDATED_EVENT));
}

export function clearEuropeanLeaguePhaseDraws(): void {
  leaguePhaseScheduleCache.clear();
  try {
    clearCareerSaveItem(EUROPEAN_LEAGUE_PHASE_DRAW_STORAGE_KEY);
  } catch (error) {
    console.error("Could not clear European League Phase draws.", error);
  }
  dispatchCareerEvent(new Event(EUROPEAN_LEAGUE_PHASE_DRAW_UPDATED_EVENT));
}

function getScheduleCacheKey(
  competition: EuropeanLeaguePhaseCompetition,
  seasonYear: number,
  participants: CupDrawTeamRosterEntry[]
): string {
  const rosterKey = participants
    .map(
      (team) =>
        `${normalizeClubName(team.club_name)}:${team.country}:${team.ovr}`
    )
    .sort()
    .join("|");
  return `${competition}:${seasonYear}:${rosterKey}`;
}

export function getEuropeanLeaguePhaseScheduleAsync(
  competition: EuropeanLeaguePhaseCompetition,
  teamRoster: CupDrawTeamRosterEntry[],
  seasonYear: number
): Promise<EuropeanLeaguePhaseMatch[][]> {
  const participants = getParticipants(competition, teamRoster);
  if (participants.length !== 36) {
    return Promise.reject(
      new Error(
        `${competition.toUpperCase()} requires exactly 36 league-phase participants; found ${participants.length}.`
      )
    );
  }

  const cacheKey = getScheduleCacheKey(competition, seasonYear, participants);
  const storedSchedule = getStoredEuropeanLeaguePhaseSchedule(
    competition,
    teamRoster,
    seasonYear
  );
  if (storedSchedule) return Promise.resolve(storedSchedule);
  const cached = leaguePhaseScheduleCache.get(cacheKey);
  if (cached) return Promise.resolve(cached);

  const pending = leaguePhaseSchedulePromises.get(cacheKey);
  if (pending) return pending;

  const schedulePromise = new Promise<EuropeanLeaguePhaseMatch[][]>(
    (resolve, reject) => {
      const worker = new Worker(
        new URL("./europeanLeaguePhase.worker.ts", import.meta.url),
        { type: "module" }
      );
      worker.onmessage = (
        event: MessageEvent<EuropeanLeaguePhaseMatch[][]>
      ) => {
        leaguePhaseScheduleCache.set(cacheKey, event.data);
        leaguePhaseSchedulePromises.delete(cacheKey);
        worker.terminate();
        resolve(event.data);
      };
      worker.onerror = (event) => {
        leaguePhaseSchedulePromises.delete(cacheKey);
        worker.terminate();
        reject(new Error(event.message || "European schedule worker failed."));
      };
      worker.postMessage({ competition, teamRoster: participants, seasonYear });
    }
  );
  leaguePhaseSchedulePromises.set(cacheKey, schedulePromise);
  return schedulePromise;
}

export async function ensureEuropeanLeaguePhaseSchedule(
  competition: EuropeanLeaguePhaseCompetition,
  teamRoster: CupDrawTeamRosterEntry[],
  seasonYear: number
): Promise<EuropeanLeaguePhaseMatch[][]> {
  const storedSchedule = getStoredEuropeanLeaguePhaseSchedule(
    competition,
    teamRoster,
    seasonYear
  );
  if (storedSchedule) return storedSchedule;

  const generatedSchedule = await getEuropeanLeaguePhaseScheduleAsync(
    competition,
    teamRoster,
    seasonYear
  );
  const concurrentlyStoredSchedule = getStoredEuropeanLeaguePhaseSchedule(
    competition,
    teamRoster,
    seasonYear
  );
  if (concurrentlyStoredSchedule) return concurrentlyStoredSchedule;

  saveEuropeanLeaguePhaseSchedule(
    competition,
    teamRoster,
    seasonYear,
    generatedSchedule
  );
  return generatedSchedule;
}

export function getEuropeanLeaguePhaseOpponents(
  competition: EuropeanLeaguePhaseCompetition,
  clubName: string,
  teamRoster: CupDrawTeamRosterEntry[],
  seasonYear: number
): EuropeanLeaguePhaseOpponent[] {
  const participants = getParticipants(competition, teamRoster);
  const selectedClub = participants.find(
    (team) =>
      normalizeClubName(team.club_name) === normalizeClubName(clubName)
  );
  if (participants.length === 0) return [];
  if (participants.length !== 36) {
    throw new Error(
      `${competition.toUpperCase()} requires exactly 36 league-phase participants; found ${participants.length}.`
    );
  }
  if (!selectedClub) return [];
  const schedule = getStoredEuropeanLeaguePhaseSchedule(
    competition,
    teamRoster,
    seasonYear
  );
  if (!schedule) return [];

  return Array.from({ length: 8 }, (_, roundIndex) => {
    const match = schedule[roundIndex]?.find(
      (candidate) =>
        normalizeClubName(candidate.home) ===
          normalizeClubName(selectedClub.club_name) ||
        normalizeClubName(candidate.away) ===
          normalizeClubName(selectedClub.club_name)
    );
    if (!match) return undefined;
    const opponentName =
      normalizeClubName(match.home) ===
      normalizeClubName(selectedClub.club_name)
        ? match.away
        : match.home;
    const opponent = participants.find(
      (team) =>
        normalizeClubName(team.club_name) ===
        normalizeClubName(opponentName)
    );
    if (!opponent) return undefined;
    const opponentIndex = participants.findIndex(
      (team) =>
        normalizeClubName(team.club_name) ===
        normalizeClubName(opponentName)
    );
    return {
      club: opponent.club_name,
      country: opponent.country,
      isHome:
        normalizeClubName(match.home) ===
        normalizeClubName(selectedClub.club_name),
      pot: getPot(opponentIndex),
    };
  }).filter(
    (opponent): opponent is EuropeanLeaguePhaseOpponent =>
      opponent !== undefined
  );
}

function pairKey(home: string, away: string): string {
  return [normalizeClubName(home), normalizeClubName(away)]
    .sort()
    .join("__");
}

export function getEuropeanLeaguePhaseFixtureId(
  competition: EuropeanLeaguePhaseCompetition,
  seasonYear: number,
  matchday: number,
  home: string,
  away: string
): string {
  return `fix-euro-${competition}-${seasonYear}-md${matchday}-${pairKey(home, away)}`;
}

export function getEuropeanLeaguePhaseScore(
  date: string,
  home: string,
  away: string,
  homeRating = 75,
  awayRating = 75
): { homeScore: number; awayScore: number } {
  let seed = 2166136261;
  for (const character of `${date}-${home}-${away}-${homeRating}-${awayRating}`) {
    seed = Math.imul(seed ^ character.charCodeAt(0), 16777619) >>> 0;
  }
  let state = seed || 1;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const ratingDifference = homeRating - awayRating;
  const homeXg = Math.max(0.35, Math.min(3.2, 1.35 + ratingDifference * 0.045 + 0.2));
  const awayXg = Math.max(0.35, Math.min(3.2, 1.2 - ratingDifference * 0.045));
  const sampleGoals = (expectedGoals: number) => {
    const limit = Math.exp(-expectedGoals);
    let probability = 1;
    let goals = 0;
    do {
      goals += 1;
      probability *= random();
    } while (probability > limit && goals < 8);
    return goals - 1;
  };
  const homeScore = sampleGoals(homeXg);
  const awayScore = sampleGoals(awayXg);
  return { homeScore, awayScore };
}

function assignHomeAway(
  schedule: EuropeanLeaguePhaseMatch[][],
  participants: CupDrawTeamRosterEntry[]
): EuropeanLeaguePhaseMatch[][] {
  const matches = schedule.flat();
  const source = 0;
  const matchOffset = 1;
  const clubOffset = matchOffset + matches.length;
  const sink = clubOffset + participants.length;
  const nodeCount = sink + 1;
  const graph: Array<
    Array<{ to: number; reverse: number; capacity: number }>
  > = Array.from({ length: nodeCount }, () => []);
  const addEdge = (from: number, to: number, capacity: number) => {
    const forward = { to, reverse: graph[to].length, capacity };
    const reverse = { to: from, reverse: graph[from].length, capacity: 0 };
    graph[from].push(forward);
    graph[to].push(reverse);
  };
  const clubIndex = new Map(
    participants.map((team, index) => [
      normalizeClubName(team.club_name),
      clubOffset + index,
    ])
  );
  const matchClubEdges: Array<
    { matchIndex: number; clubKey: string; edge: { capacity: number } }
  > = [];

  matches.forEach((match, matchIndex) => {
    const matchNode = matchOffset + matchIndex;
    addEdge(source, matchNode, 1);
    for (const clubKey of [
      normalizeClubName(match.home),
      normalizeClubName(match.away),
    ]) {
      const clubNode = clubIndex.get(clubKey);
      if (clubNode === undefined) continue;
      const edgeIndex = graph[matchNode].length;
      addEdge(matchNode, clubNode, 1);
      matchClubEdges.push({
        matchIndex,
        clubKey,
        edge: graph[matchNode][edgeIndex],
      });
    }
  });
  participants.forEach((team, index) => {
    addEdge(clubOffset + index, sink, 4);
  });

  let flow = 0;
  while (flow < matches.length) {
    const parentNode = Array(nodeCount).fill(-1);
    const parentEdge = Array(nodeCount).fill(-1);
    const queue = [source];
    parentNode[source] = source;
    for (let cursor = 0; cursor < queue.length; cursor += 1) {
      const node = queue[cursor];
      for (let edgeIndex = 0; edgeIndex < graph[node].length; edgeIndex += 1) {
        const edge = graph[node][edgeIndex];
        if (edge.capacity <= 0 || parentNode[edge.to] !== -1) continue;
        parentNode[edge.to] = node;
        parentEdge[edge.to] = edgeIndex;
        queue.push(edge.to);
        if (edge.to === sink) break;
      }
      if (parentNode[sink] !== -1) break;
    }
    if (parentNode[sink] === -1) break;
    let node = sink;
    while (node !== source) {
      const previous = parentNode[node];
      const edge = graph[previous][parentEdge[node]];
      edge.capacity -= 1;
      graph[node][edge.reverse].capacity += 1;
      node = previous;
    }
    flow += 1;
  }
  if (flow !== matches.length) return schedule;

  const homeByMatch = new Map<number, string>();
  for (const selection of matchClubEdges) {
    if (selection.edge.capacity === 0) {
      homeByMatch.set(
        selection.matchIndex,
        participants.find(
          (team) =>
            normalizeClubName(team.club_name) === selection.clubKey
        )!.club_name
      );
    }
  }

  return schedule.map((roundMatches) =>
    roundMatches.map((match) => {
      const matchIndex = matches.indexOf(match);
      const home = homeByMatch.get(matchIndex);
      if (!home) return match;
      const away = home === match.home ? match.away : match.home;
      const homeTeam = participants.find(
        (team) =>
          normalizeClubName(team.club_name) === normalizeClubName(home)
      )!;
      const awayTeam = participants.find(
        (team) =>
          normalizeClubName(team.club_name) === normalizeClubName(away)
      )!;
      return {
        ...match,
        home,
        away,
        homeCountry: homeTeam.country,
        awayCountry: awayTeam.country,
      };
    })
  );
}

export function getEuropeanLeaguePhaseRoundMatches(
  competition: EuropeanLeaguePhaseCompetition,
  matchday: number,
  teamRoster: CupDrawTeamRosterEntry[],
  seasonYear: number
): EuropeanLeaguePhaseMatch[] {
  const participants = getParticipants(competition, teamRoster);
  if (participants.length !== 36) {
    throw new Error(
      `${competition.toUpperCase()} requires exactly 36 league-phase participants; found ${participants.length}.`
    );
  }
  const cacheKey = getScheduleCacheKey(competition, seasonYear, participants);
  let schedule = leaguePhaseScheduleCache.get(cacheKey);
  if (!schedule) {
    schedule = getEuropeanLeaguePhaseSchedule(
      competition,
      participants,
      seasonYear
    );
    leaguePhaseScheduleCache.set(cacheKey, schedule);
  }
  return schedule[matchday - 1] ?? [];
}

function getEuropeanLeaguePhaseSchedule(
  competition: EuropeanLeaguePhaseCompetition,
  participants: CupDrawTeamRosterEntry[],
  seasonYear: number
): EuropeanLeaguePhaseMatch[][] {
  const clubByName = new Map(
    participants.map((team) => [normalizeClubName(team.club_name), team])
  );
  const potByClub = new Map(
    participants.map((team, index) => [
      normalizeClubName(team.club_name),
      getPot(index),
    ])
  );

  for (let attempt = 0; attempt < 200; attempt += 1) {
    const usedPairs = new Set<string>();
    const potCounts = new Map<
      string,
      Record<1 | 2 | 3 | 4, number>
    >();
    for (const team of participants) {
      potCounts.set(normalizeClubName(team.club_name), {
        1: 0,
        2: 0,
        3: 0,
        4: 0,
      });
    }
    const schedule: EuropeanLeaguePhaseMatch[][] = [];

    const findRoundMatching = (
      round: number,
      roundPairs: EuropeanLeaguePhaseMatch[]
    ): boolean => {
      const matched = new Set<string>();
      const orderedClubs = seededShuffle(
        participants.map((team) => normalizeClubName(team.club_name)),
        hashName(`${competition}-${seasonYear}-${attempt}-${round}`)
      );

      const matchClub = (): boolean => {
        let selectedClubKey: string | undefined;
        let selectedCandidates: CupDrawTeamRosterEntry[] = [];
        for (const clubKey of orderedClubs) {
          if (matched.has(clubKey)) continue;
          const club = clubByName.get(clubKey)!;
          const clubCounts = potCounts.get(clubKey)!;
          const clubPot = potByClub.get(clubKey)!;
          const candidates = participants.filter((candidate) => {
            const candidateKey = normalizeClubName(candidate.club_name);
            if (
              matched.has(candidateKey) ||
              candidate.country === club.country ||
              usedPairs.has(pairKey(club.club_name, candidate.club_name))
            ) {
              return false;
            }
            const candidatePot = potByClub.get(candidateKey)!;
            return (
              clubCounts[candidatePot] < 2 &&
              potCounts.get(candidateKey)![clubPot] < 2
            );
          });
          if (
            selectedClubKey === undefined ||
            candidates.length < selectedCandidates.length
          ) {
            selectedClubKey = clubKey;
            selectedCandidates = candidates;
          }
        }
        if (selectedClubKey === undefined) return true;
        if (selectedCandidates.length === 0) return false;

        const club = clubByName.get(selectedClubKey)!;
        const clubCounts = potCounts.get(selectedClubKey)!;
        const clubPot = potByClub.get(selectedClubKey)!;
        const candidates = seededShuffle(
          selectedCandidates,
          hashName(
            `${competition}-${seasonYear}-${attempt}-${round}-${club.club_name}`
          )
        );

        for (const candidate of candidates) {
          const candidateKey = normalizeClubName(candidate.club_name);
          const candidatePot = potByClub.get(candidateKey)!;
          const home =
            hashName(
              `${competition}-${seasonYear}-${attempt}-${round}-${pairKey(club.club_name, candidate.club_name)}`
            ) % 2 === 0
              ? club.club_name
              : candidate.club_name;
          const away =
            home === club.club_name ? candidate.club_name : club.club_name;
          matched.add(selectedClubKey);
          matched.add(candidateKey);
          roundPairs.push({
            home,
            away,
            homeCountry:
              home === club.club_name ? club.country : candidate.country,
            awayCountry:
              home === club.club_name ? candidate.country : club.country,
            pot: candidatePot,
          });
          clubCounts[candidatePot] += 1;
          potCounts.get(candidateKey)![clubPot] += 1;
          if (matchClub()) return true;
          potCounts.get(candidateKey)![clubPot] -= 1;
          clubCounts[candidatePot] -= 1;
          roundPairs.pop();
          matched.delete(selectedClubKey);
          matched.delete(candidateKey);
        }
        return false;
      };

      return matchClub();
    };

    let valid = true;
    for (let round = 0; round < 8; round += 1) {
      const roundPairs: EuropeanLeaguePhaseMatch[] = [];
      if (!findRoundMatching(round, roundPairs)) {
        valid = false;
        break;
      }
      for (const match of roundPairs) {
        usedPairs.add(pairKey(match.home, match.away));
      }
      schedule.push(roundPairs);
    }
    if (
      valid &&
      [...potCounts.values()].every((counts) =>
        (Object.values(counts) as number[]).every((count) => count === 2)
      )
    ) {
      return assignHomeAway(schedule, participants);
    }
  }

  throw new Error(
    `Could not generate a valid ${competition.toUpperCase()} league-phase schedule after 200 attempts.`
  );
}
