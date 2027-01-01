import assert from "node:assert/strict";
import test from "node:test";
import type { PlayerRow } from "../../src/menus/4career-hub/home/HomeTab.ts";
import {
  buildPlayerMatchLines,
  type PlayerMatchRecord,
} from "../../src/menus/4career-hub/office/player_stats/playerStatsLogic.ts";
import { buildLineup } from "../../src/menus/match_menu/matchLineup.ts";
import type { PlayerTally } from "../../src/menus/match_menu/logic/ratingMemory.ts";
import { simulateQuickSubstitutions } from "../../src/menus/match_menu/rotation_squad/aiSubstitutions.ts";
import { buildWeeklyRotatedLineup } from "../../src/menus/match_menu/rotation_squad/weeklyRotation.ts";
import { simulateSkippedMatch } from "../../src/menus/4career-hub/office/fixtures/skipMatchSim.ts";

const positions = [
  "GK", "LB", "CB", "CB", "RB", "CM", "CDM", "CM", "LW", "ST", "RW",
];

function makeSquad(teamId: string, reserveOvr = 82): PlayerRow[] {
  return positions.flatMap((position, index) => [
    makePlayer(`${teamId}-starter-${index}`, position, 88 - index),
    makePlayer(`${teamId}-reserve-${index}`, position, reserveOvr - index),
  ]);
}

function makePlayer(id: string, position: string, ovr: number): PlayerRow {
  return {
    id,
    name: id,
    nationality: "",
    nationality_iso: "",
    position,
    primary_position: position,
    age: 25,
    ovr,
    pot: ovr,
    wage: 0,
  };
}

function matchRecord(
  teamId: string,
  playerId: string,
  date: string,
  minutes: number
): PlayerMatchRecord {
  return {
    fixtureId: `${teamId}-${date}`,
    date,
    seasonYear: 2026,
    teamId,
    competition: "league",
    competitionName: "League",
    opponent: "Other",
    isHome: true,
    homeScore: 0,
    awayScore: 0,
    players: [{
      playerId,
      name: playerId,
      position: "GK",
      ovr: 80,
      minutes,
      started: true,
      goals: 0,
      ownGoals: 0,
      assists: 0,
      shots: 0,
      saves: 0,
      goalsConceded: 0,
      tackles: 0,
      interceptions: 0,
      passesCompleted: 0,
      passesLost: 0,
      fouls: 0,
      yellowCards: 0,
      redCards: 0,
      cleanSheet: false,
      rating: 6.5,
    }],
  };
}

function makeTally(seconds: number): PlayerTally {
  return {
    goals: 0,
    ownGoals: 0,
    assists: 0,
    teamGoals: 0,
    teamConceded: 0,
    saves: 0,
    tackles: 0,
    interceptions: 0,
    shots: 0,
    passesCompleted: 0,
    passesLost: 0,
    fouls: 0,
    yellowCards: 0,
    redCards: 0,
    blunders: 0,
    distance: 0,
    seconds,
    isKeeper: false,
    isDefender: false,
    role: "MF",
    microScore: 0,
  };
}

test("weekly rotation rests a heavily used starter for a compatible reserve", () => {
  const players = makeSquad("club");
  const records = [
    matchRecord("club", "club-starter-5", "2026-09-03", 90),
    matchRecord("club", "club-starter-5", "2026-09-07", 90),
  ];

  const lineup = buildWeeklyRotatedLineup(
    players,
    "4-3-3",
    records,
    "2026-09-10"
  );

  assert.ok(
    lineup.starters.some((entry) => entry.player.id === "club-reserve-5")
  );
  assert.ok(
    !lineup.starters.some((entry) => entry.player.id === "club-starter-5")
  );
});

test("weekly rotation does not select a reserve more than seven OVR below", () => {
  const players = makeSquad("club", 72);
  const records = [
    matchRecord("club", "club-starter-5", "2026-09-03", 90),
    matchRecord("club", "club-starter-5", "2026-09-07", 90),
  ];

  const lineup = buildWeeklyRotatedLineup(
    players,
    "4-3-3",
    records,
    "2026-09-10"
  );

  assert.ok(
    lineup.starters.some((entry) => entry.player.id === "club-starter-5")
  );
});

test("quick simulation uses a useful number of substitutes and stays within five", () => {
  const lineup = buildLineup(makeSquad("club"), "4-3-3");
  const recentMinutes = new Map(
    lineup.starters.map((entry) => [entry.player.id, 180])
  );

  const result = simulateQuickSubstitutions(lineup, "fixture-seed", recentMinutes);

  assert.ok(result.substitutions.length >= 3);
  assert.ok(result.substitutions.length <= 5);
  assert.equal(
    new Set(result.substitutions.map((substitution) => substitution.inPlayerId)).size,
    result.substitutions.length
  );
});

test("live match stats distinguish starting players from substitutes", () => {
  const starter = makePlayer("starter", "CM", 80);
  const substitute = makePlayer("substitute", "CM", 75);
  const lines = buildPlayerMatchLines(
    [starter, substitute],
    0,
    new Map([
      ["0-starter", makeTally(75)],
      ["0-substitute", makeTally(20)],
    ]),
    new Map(),
    new Set([starter.id])
  );

  assert.equal(lines.find((line) => line.playerId === starter.id)?.started, true);
  assert.equal(
    lines.find((line) => line.playerId === substitute.id)?.started,
    false
  );
});

test("quick skipped-match simulation substitutes both teams deterministically", () => {
  const fixture = {
    id: "fixture-rotation",
    date: "2026-09-10",
    time: "15:00",
    comp: "league" as const,
    compName: "League",
    round: "1",
    homeTeam: "Home",
    awayTeam: "Away",
    isHome: true,
    opponent: "Away",
    opponentPos: 0,
    venue: "",
    status: "upcoming" as const,
    restDays: 4,
    daysFromNow: 0,
    badges: [],
    weather: "clear",
  };
  const first = simulateSkippedMatch(fixture, { saveSeed: "stable" });
  const second = simulateSkippedMatch(fixture, { saveSeed: "stable" });

  assert.deepEqual(first, second);
  assert.ok(first.substitutions.my >= 3 && first.substitutions.my <= 5);
  assert.ok(first.substitutions.opponent >= 3 && first.substitutions.opponent <= 5);
});

test("quick skipped-match records starters and substitutes with played minutes", () => {
  const fixture = {
    id: "fixture-player-stats",
    date: "2026-09-10",
    time: "15:00",
    comp: "league" as const,
    compName: "League",
    round: "1",
    homeTeam: "Home",
    awayTeam: "Away",
    isHome: true,
    opponent: "Away",
    opponentPos: 0,
    venue: "",
    status: "upcoming" as const,
    restDays: 4,
    daysFromNow: 0,
    badges: [],
    weather: "clear",
  };
  const result = simulateSkippedMatch(fixture, {
    saveSeed: "stats",
    myTeamId: "home-id",
    myPlayers: makeSquad("home"),
  });
  const record = result.playerMatchRecord;

  assert.ok(record);
  assert.equal(record.teamId, "home-id");
  assert.equal(record.players.filter((line) => line.started).length, 11);
  assert.equal(
    record.players.reduce((total, line) => total + line.minutes, 0),
    11 * 90
  );
  assert.equal(
    record.players.filter((line) => !line.started).length,
    result.substitutions.my
  );
  assert.ok(
    record.players
      .filter((line) => !line.started)
      .every((line) => line.minutes === 15 || line.minutes === 30)
  );
});
