import assert from "node:assert/strict";
import test from "node:test";
import type { TeamOption } from "../../src/menus/2team-picker/TeamPickerScreen";
import type { FixtureItem } from "../../src/menus/4career-hub/office/fixtures/fixturesData";
import type { StandingRow } from "../../src/menus/4career-hub/office/standings/shared/standingsData";
import {
  calculateObjectivesOverview,
  getBoardLeagueTarget,
} from "../../src/menus/4career-hub/office/objectives/objectivesLogic.ts";

function createTeam(
  overrides: Partial<TeamOption> = {}
): TeamOption {
  return {
    id: "club-1",
    country: "England",
    league: "Premier League",
    tier: 1,
    club_name: "Test Club",
    shortname: "TST",
    ovr: 75,
    transfer_budget: 1_000_000,
    stadium_name: "Test Ground",
    kit_home_style: "solid",
    kit_away_style: "solid",
    ucl: false,
    uel: false,
    uecl: false,
    board_expectation: "Finish in the top four",
    ...overrides,
  };
}

function createFixture(
  id: string,
  comp: FixtureItem["comp"],
  status: FixtureItem["status"],
  result?: FixtureItem["result"]
): FixtureItem {
  return {
    id,
    date: "2027-01-01",
    time: "15:00",
    comp,
    compName: comp,
    round: "Round 1",
    homeTeam: "Test Club",
    awayTeam: "Opponent",
    isHome: true,
    opponent: "Opponent",
    opponentPos: 2,
    venue: "Test Ground",
    status,
    result,
    restDays: 7,
    daysFromNow: 0,
    badges: [],
    weather: "Clear",
  };
}

function createTable(clubPosition: number, teamCount = 20): StandingRow[] {
  return Array.from({ length: teamCount }, (_, index) => {
    const pos = index + 1;
    return {
      pos,
      club: pos === clubPosition ? "Test Club" : `Club ${pos}`,
      played: 10,
      won: 3,
      drawn: 2,
      lost: 5,
      gf: 10,
      ga: 12,
      gd: -2,
      pts: teamCount - pos,
    };
  });
}

test("board expectation resolves to a league position target", () => {
  assert.equal(getBoardLeagueTarget("Challenge for the title", 20), 1);
  assert.equal(getBoardLeagueTarget("Finish in the top four", 20), 4);
  assert.equal(getBoardLeagueTarget("Avoid relegation", 20), 18);
  assert.equal(getBoardLeagueTarget("Not set", 20), null);
});

test("league objective reflects current table position and final result", () => {
  const team = createTeam();
  const inSeasonFixtures = Array.from({ length: 10 }, (_, index) =>
    createFixture(`league-${index}`, "league", "played", "L")
  );
  const inSeason = calculateObjectivesOverview(
    team,
    createTable(5),
    inSeasonFixtures,
    "2027-01-01",
    "2027-06-30"
  );
  assert.equal(inSeason.objectives[0]?.status, "at_risk");

  const completed = calculateObjectivesOverview(
    team,
    createTable(3),
    [],
    "2027-06-30",
    "2027-06-30"
  );
  assert.equal(completed.objectives[0]?.status, "completed");
  assert.equal(completed.completedObjectives, 1);

  const missed = calculateObjectivesOverview(
    team,
    createTable(8),
    [],
    "2027-06-30",
    "2027-06-30"
  );
  assert.equal(missed.objectives[0]?.status, "failed");
  assert.equal(missed.security, "pressure");
});

test("cup and European objectives use recorded fixture results", () => {
  const overview = calculateObjectivesOverview(
    createTeam({ ucl: true }),
    createTable(1),
    [
      createFixture("cup-win", "cup", "played", "W"),
      createFixture("europe-loss", "continental", "played", "L"),
    ],
    "2027-01-01",
    "2027-06-30"
  );

  assert.equal(
    overview.objectives.find((objective) => objective.id === "cup")?.status,
    "completed"
  );
  assert.equal(
    overview.objectives.find((objective) => objective.id === "europe")?.status,
    "failed"
  );
});
