import assert from "node:assert/strict";
import test from "node:test";
import type { PlayerRow } from "../../src/menus/4career-hub/home/HomeTab.tsx";
import {
  buildRecentFormRatings,
  calculateExpectedGoals,
  calculateTeamStrengthProfile,
} from "../../src/menus/4career-hub/office/fixtures/skipMatchSim.ts";
import type {
  PlayerMatchAppearance,
  PlayerMatchRecord,
} from "../../src/menus/4career-hub/office/player_stats/playerStatsLogic.ts";

function player(id: string, position: string, ovr: number): PlayerRow {
  return {
    id,
    name: id,
    nationality: "",
    nationality_iso: "",
    position,
    age: 25,
    ovr,
    pot: ovr,
    wage: 0,
  };
}

function appearance(
  id: string,
  position: string,
  ovr: number
): PlayerMatchAppearance {
  return {
    player: player(id, position, ovr),
    position,
    minutes: 90,
    started: true,
  };
}

function matchRecord(
  date: string,
  rating: number,
  minutes = 90
): PlayerMatchRecord {
  return {
    fixtureId: date,
    date,
    seasonYear: 2026,
    teamId: "team",
    competition: "league",
    competitionName: "League",
    opponent: "Opponent",
    isHome: true,
    homeScore: 1,
    awayScore: 0,
    players: [{
      playerId: "player-1",
      name: "Player 1",
      position: "ST",
      ovr: 75,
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
      cleanSheet: true,
      rating,
    }],
  };
}

test("lineup OVR affects attack and defense according to player position", () => {
  const baseline = [
    appearance("gk", "GK", 75),
    ...["LB", "CB", "CB2", "RB"].map((pos, index) =>
      appearance(`def-${index}`, pos, 75)
    ),
    ...["CDM", "CM", "CM2", "CAM"].map((pos, index) =>
      appearance(`mid-${index}`, pos, 75)
    ),
    appearance("lw", "LW", 75),
    appearance("st", "ST", 75),
  ];
  const baselineStrength = calculateTeamStrengthProfile(baseline, 75);
  const strongerAttackers = calculateTeamStrengthProfile(
    baseline.map((entry) =>
      entry.position === "LW" || entry.position === "ST"
        ? { ...entry, player: { ...entry.player, ovr: 90 } }
        : entry
    ),
    75
  );
  const strongerDefenders = calculateTeamStrengthProfile(
    baseline.map((entry) =>
      entry.position === "GK" || entry.position === "CB"
        ? { ...entry, player: { ...entry.player, ovr: 90 } }
        : entry
    ),
    75
  );

  assert.ok(strongerAttackers.attack > baselineStrength.attack);
  assert.ok(
    strongerAttackers.attack - baselineStrength.attack >
      strongerAttackers.defense - baselineStrength.defense
  );
  assert.ok(strongerDefenders.defense > baselineStrength.defense);
  assert.ok(
    strongerDefenders.defense - baselineStrength.defense >
      strongerDefenders.attack - baselineStrength.attack
  );
});

test("recent player ratings influence strength and ignore current/future matches", () => {
  const recentForm = buildRecentFormRatings(
    [
      matchRecord("2026-08-01", 9),
      matchRecord("2026-08-08", 8),
      matchRecord("2026-08-15", 10),
      matchRecord("2026-08-22", 9),
      matchRecord("2026-08-29", 1, 0),
      matchRecord("2026-09-05", 1),
    ],
    "2026-09-01"
  );
  const appearanceList = [appearance("player-1", "ST", 75)];
  const withoutForm = calculateTeamStrengthProfile(appearanceList, 75);
  const withForm = calculateTeamStrengthProfile(
    appearanceList,
    75,
    recentForm
  );

  assert.ok(withForm.attack > withoutForm.attack);
});

test("expected goals respond to quality and venue, and remain bounded", () => {
  const evenHome = calculateExpectedGoals(75, 75, true, 4);
  const evenAway = calculateExpectedGoals(75, 75, false, 4);

  assert.ok(evenHome > evenAway);
  assert.ok(calculateExpectedGoals(90, 75, true, 4) > evenHome);
  assert.ok(calculateExpectedGoals(75, 90, true, 4) < evenHome);
  assert.ok(calculateExpectedGoals(1_000, 1, true, 7) <= 4.2);
  assert.ok(calculateExpectedGoals(1, 1_000, false, 0) >= 0.25);
});
