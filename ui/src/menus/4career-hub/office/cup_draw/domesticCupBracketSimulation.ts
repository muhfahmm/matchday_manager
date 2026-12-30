import {
  getCupDrawSeed,
  seededShuffle,
} from "../../../../competitionLogic/england/cupDrawSeed.ts";
import { simulateSkippedMatch } from "../fixtures/skipMatchSim.ts";
import type { FixtureItem } from "../fixtures/fixturesData.ts";

export interface DomesticCupSimulationTeam {
  club_name: string;
  ovr?: number;
}

export interface DomesticCupSimulationRound {
  roundNumber: number;
  name: string;
  matches: {
    id: string;
    home: string;
    away: string;
    isBye?: boolean;
    score?: string;
    firstLegScore?: string;
    secondLegScore?: string;
  }[];
}

function simulateAggregatePenalties(seed: string): {
  home: number;
  away: number;
} {
  let state = 2166136261;
  for (const character of seed) {
    state = Math.imul(state ^ character.charCodeAt(0), 16777619);
  }
  state >>>= 0;
  if (state === 0) state = 1;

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

export function simulateDomesticCupBracket(
  country: string,
  cupName: string,
  seasonYear: number,
  teams: DomesticCupSimulationTeam[],
  twoLegged = false
): DomesticCupSimulationRound[] {
  const teamsByClub = new Map<string, DomesticCupSimulationTeam>();
  for (const team of teams) {
    const clubName = team.club_name.trim();
    if (!clubName) continue;
    const existing = teamsByClub.get(clubName);
    if (!existing || (team.ovr ?? 70) > (existing.ovr ?? 70)) {
      teamsByClub.set(clubName, { ...team, club_name: clubName });
    }
  }
  const participants = [...teamsByClub.values()].sort(
    (first, second) =>
      (second.ovr ?? 70) - (first.ovr ?? 70) ||
      first.club_name.localeCompare(second.club_name)
  );
  if (participants.length < 2) return [];

  let countrySeed = 2166136261;
  for (const character of `${country}|${cupName}`) {
    countrySeed = Math.imul(
      countrySeed ^ character.charCodeAt(0),
      16777619
    );
  }

  const bracketSize = 2 ** Math.floor(Math.log2(participants.length));
  const preliminaryMatchCount = participants.length - bracketSize;
  const rounds: DomesticCupSimulationRound[] = [];
  let roundParticipants = participants;
  let roundNumber = 1;

  const simulateRound = (
    name: string,
    teamsToDraw: DomesticCupSimulationTeam[]
  ): DomesticCupSimulationTeam[] => {
    const roundSeed = getCupDrawSeed(
      "domestic_cup",
      seasonYear,
      countrySeed >>> 0,
      roundNumber
    );
    const shuffled = seededShuffle(teamsToDraw, roundSeed + 7);
    const matches: DomesticCupSimulationRound["matches"] = [];
    const advancingTeams: DomesticCupSimulationTeam[] = [];

    for (let index = 0; index < shuffled.length; index += 2) {
      const home = shuffled[index];
      const away = shuffled[index + 1];
      if (!home || !away) {
        throw new Error(`Invalid ${name} draw for ${cupName}.`);
      }

      const matchNumber = matches.length + 1;
      const id = `${country}-${seasonYear}-domestic-cup-r${roundNumber}-${matchNumber}`;
      const fixture: FixtureItem = {
        id,
        date: `${seasonYear}-01-01`,
        time: "20:00",
        comp: "cup",
        compName: cupName,
        round: name,
        homeTeam: home.club_name,
        awayTeam: away.club_name,
        isHome: true,
        opponent: away.club_name,
        opponentPos: 1,
        venue: `${home.club_name} Stadium`,
        status: "upcoming",
        restDays: 4,
        daysFromNow: 0,
        badges: ["CUP"],
        weather: "Clear 15°C",
      };
      const playLeg = (
        legFixture: FixtureItem,
        legSeed: string,
        homeTeam: DomesticCupSimulationTeam,
        awayTeam: DomesticCupSimulationTeam,
        requiresWinner: boolean
      ) =>
        simulateSkippedMatch(legFixture, {
          saveSeed: `${country}-${cupName}-${seasonYear}-${legSeed}`,
          myRating: homeTeam.ovr ?? 70,
          oppRating: awayTeam.ovr ?? 70,
          requiresWinner,
        });

      let score: string;
      let winner: DomesticCupSimulationTeam | undefined;
      let firstLegScore: string | undefined;
      let secondLegScore: string | undefined;
      if (twoLegged) {
        const firstLeg = playLeg(
          fixture,
          `${id}-leg1`,
          home,
          away,
          false
        );
        const secondLegFixture: FixtureItem = {
          ...fixture,
          id: `${id}-leg2`,
          homeTeam: away.club_name,
          awayTeam: home.club_name,
          opponent: home.club_name,
          venue: `${away.club_name} Stadium`,
        };
        const secondLeg = playLeg(
          secondLegFixture,
          `${id}-leg2`,
          away,
          home,
          false
        );
        const secondLegHomeScore = secondLeg.awayScore;
        const secondLegAwayScore = secondLeg.homeScore;
        const aggregateHome = firstLeg.homeScore + secondLegHomeScore;
        const aggregateAway = firstLeg.awayScore + secondLegAwayScore;
        firstLegScore = `${firstLeg.homeScore}-${firstLeg.awayScore}`;
        secondLegScore = `${secondLegHomeScore}-${secondLegAwayScore}`;
        if (aggregateHome === aggregateAway) {
          const penalties = simulateAggregatePenalties(
            `${id}-${firstLegScore}-${secondLegScore}`
          );
          score = `${aggregateHome}-${aggregateAway} (${penalties.home}-${penalties.away}p)`;
          winner = penalties.home > penalties.away ? home : away;
        } else {
          score = `${aggregateHome}-${aggregateAway}`;
          winner = aggregateHome > aggregateAway ? home : away;
        }
      } else {
        const result = playLeg(fixture, id, home, away, true);
        score = result.penalties
          ? `${result.homeScore}-${result.awayScore} (${result.penalties.home}-${result.penalties.away}p)`
          : `${result.homeScore}-${result.awayScore}`;
        winner =
          result.winner === "home"
            ? home
            : result.winner === "away"
              ? away
              : undefined;
      }
      if (!winner) {
        throw new Error(
          `Could not resolve the winner of ${cupName}: ${home.club_name} vs ${away.club_name}.`
        );
      }

      matches.push({
        id,
        home: home.club_name,
        away: away.club_name,
        score,
        firstLegScore,
        secondLegScore,
      });
      advancingTeams.push(winner);
    }

    rounds.push({ roundNumber, name, matches });
    roundNumber += 1;
    return advancingTeams;
  };

  if (preliminaryMatchCount > 0) {
    const byeCount = participants.length - preliminaryMatchCount * 2;
    const byeTeams = participants.slice(0, byeCount);
    const playInTeams = participants.slice(byeCount);
    const preliminaryWinners = simulateRound("Preliminary Round", playInTeams);
    roundParticipants = [...byeTeams, ...preliminaryWinners];
  }

  let roundSize = bracketSize;
  while (roundSize >= 2) {
    const name =
      roundSize === 2
        ? "Final"
        : roundSize === 4
          ? "Semi-Finals"
          : roundSize === 8
            ? "Quarter-Finals"
            : `Round of ${roundSize}`;
    roundParticipants = simulateRound(name, roundParticipants);
    roundSize /= 2;
  }

  return rounds;
}
