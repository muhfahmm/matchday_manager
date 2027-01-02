import assert from "node:assert/strict";
import test from "node:test";
import {
  getPlayoffLeaguesToWaitFor,
  getUnplayedScheduledFixtures,
} from "../../src/menus/4career-hub/office/fixtures/fixtureCompletion.ts";
import {
  formatScoreWithPenalties,
  getCupPenaltyShootoutScore,
  requiresPenaltyShootoutForFixture,
} from "../../src/menus/4career-hub/office/fixtures/cupPenaltyLogic.ts";
import {
  getHeadToHeadOutcome,
  getHeadToHeadSummary,
  getLastFiveHeadToHeadRecords,
  mergeHeadToHeadRecords,
  type HeadToHeadRecord,
} from "../../src/menus/4career-hub/office/fixtures/headToHeadHistory.ts";

test("head-to-head outcomes use the user's perspective and penalty shootout", () => {
  assert.equal(
    getHeadToHeadOutcome(
      { home: "Arsenal", away: "Derby County", score: "2-0" },
      "Arsenal"
    ),
    "win"
  );
  assert.equal(
    getHeadToHeadOutcome(
      { home: "Derby County", away: "Arsenal", score: "0-0 (6-7p)" },
      "Arsenal"
    ),
    "win"
  );
  assert.equal(
    getHeadToHeadOutcome(
      { home: "Arsenal", away: "Derby County", score: "0-0 (6-7p)" },
      "Arsenal"
    ),
    "loss"
  );
  assert.equal(
    getHeadToHeadOutcome(
      { home: "Arsenal", away: "Derby County", score: "1-1" },
      "Arsenal"
    ),
    "draw"
  );
});

test("head-to-head summary totals every meeting and keeps last-five form", () => {
  const history: HeadToHeadRecord[] = [
    { id: "1", date: "2026-08-01", competition: "League", home: "Arsenal", away: "Manchester City", score: "2-0" },
    { id: "2", date: "2026-09-01", competition: "League", home: "Manchester City", away: "Arsenal", score: "1-1" },
    { id: "3", date: "2027-02-01", competition: "Cup", home: "Arsenal", away: "Manchester City", score: "0-1" },
    { id: "4", date: "2027-03-01", competition: "League", home: "Manchester City", away: "Arsenal", score: "0-0" },
    { id: "5", date: "2027-04-01", competition: "League", home: "Arsenal", away: "Manchester City", score: "3-1" },
    { id: "6", date: "2027-10-01", competition: "League", home: "Manchester City", away: "Arsenal", score: "2-1" },
    { id: "7", date: "2028-02-01", competition: "League", home: "Arsenal", away: "Manchester City", score: "1-0" },
  ];
  const summary = getHeadToHeadSummary(
    history,
    "Arsenal",
    "Manchester City"
  );

  assert.deepEqual(summary.first, {
    played: 7,
    wins: 3,
    draws: 2,
    losses: 2,
    form: ["L", "D", "W", "L", "W"],
  });
  assert.deepEqual(summary.second, {
    played: 7,
    wins: 2,
    draws: 2,
    losses: 3,
    form: ["W", "D", "L", "W", "L"],
  });
});

test("head-to-head history retains only the five most recent meetings", () => {
  const matches: HeadToHeadRecord[] = [
    { id: "s1-1", date: "2026-08-01", competition: "League", home: "A", away: "B", score: "1-0" },
    { id: "s1-2", date: "2026-09-01", competition: "Cup", home: "B", away: "A", score: "0-0" },
    { id: "s1-3", date: "2026-10-01", competition: "League", home: "A", away: "B", score: "2-1" },
    { id: "s2-1", date: "2027-08-01", competition: "League", home: "A", away: "B", score: "3-0" },
    { id: "s2-2", date: "2027-09-01", competition: "League", home: "B", away: "A", score: "1-1" },
  ];

  let history = mergeHeadToHeadRecords([], matches);
  history = mergeHeadToHeadRecords(history, [
    { id: "s3-1", date: "2028-08-01", competition: "League", home: "A", away: "B", score: "0-2" },
    { id: "s3-2", date: "2028-09-01", competition: "Cup", home: "B", away: "A", score: "2-1" },
  ]);

  assert.deepEqual(
    getLastFiveHeadToHeadRecords(history, "A", "B").map(({ id }) => id),
    ["s1-3", "s2-1", "s2-2", "s3-1", "s3-2"]
  );
});

test("head-to-head history deduplicates archived results and keeps pairs separate", () => {
  const result: HeadToHeadRecord = {
    id: "fixture-2027-08-01",
    date: "2027-08-01",
    competition: "League",
    home: "Club A",
    away: "Club B",
    score: "1-0",
  };
  const history = mergeHeadToHeadRecords(
    [result],
    [
      result,
      {
        id: "other-pair",
        date: "2027-08-02",
        competition: "League",
        home: "Club C",
        away: "Club D",
        score: "2-0",
      },
    ]
  );

  assert.equal(history.length, 2);
  assert.deepEqual(
    getLastFiveHeadToHeadRecords(history, "Club A", "Club B"),
    [result]
  );
  const manchesterCityRecord: HeadToHeadRecord = {
    id: "manchester-city",
    date: "2027-08-03",
    competition: "League",
    home: "Man City",
    away: "Arsenal",
    score: "2-0",
  };
  assert.deepEqual(
    getLastFiveHeadToHeadRecords(
      [manchesterCityRecord],
      "Manchester City",
      "Arsenal"
    ),
    [manchesterCityRecord]
  );
});

test("season catch-up ignores fixtures already shown as played", () => {
  const fixtures = [
    { id: "stored-score", date: "2027-06-10", status: "played" as const },
    { id: "not-recorded", date: "2027-06-11", status: "upcoming" as const },
    { id: "future", date: "2027-07-01", status: "upcoming" as const },
  ];

  const unplayed = getUnplayedScheduledFixtures(
    fixtures,
    "2027-06-30",
    () => false
  );

  assert.deepEqual(unplayed.map((fixture) => fixture.id), ["not-recorded"]);
});

test("season catch-up ignores overdue fixtures with a recorded result", () => {
  const fixtures = [
    { id: "recorded", date: "2027-06-11", status: "upcoming" as const },
  ];

  assert.deepEqual(
    getUnplayedScheduledFixtures(fixtures, "2027-06-30", (id) => id === "recorded"),
    []
  );
});

test("end-season waits only for playoff leagues present in the career roster", () => {
  const rules = [
    { name: "Premier League", playoffPositions: [] },
    { name: "EFL Championship", playoffPositions: [3, 4, 5, 6] },
    { name: "EFL League One", playoffPositions: [3, 4, 5, 6] },
  ];
  const rosters = [
    { country: "England", leagueName: "EFL Championship" },
  ];

  assert.deepEqual(
    getPlayoffLeaguesToWaitFor(rules, rosters, "Premier League", "England"),
    ["EFL Championship"]
  );
  assert.deepEqual(
    getPlayoffLeaguesToWaitFor(rules, [], "Premier League", "England"),
    []
  );
});

test("single-leg cup fixtures require penalties while two-leg ties do not per leg", () => {
  assert.equal(
    requiresPenaltyShootoutForFixture({
      comp: "cup",
    }),
    true
  );
  assert.equal(
    requiresPenaltyShootoutForFixture({
      comp: "cup",
      cupLeg: 1,
    }),
    false
  );
  assert.equal(
    requiresPenaltyShootoutForFixture({
      comp: "continental",
      europeanKnockoutRound: "round_of_16",
    }),
    false
  );
  assert.equal(
    requiresPenaltyShootoutForFixture({
      comp: "continental",
      europeanKnockoutRound: "final",
    }),
    true
  );
});

test("a drawn single-leg cup result records a penalty score", () => {
  const penalties = getCupPenaltyShootoutScore({
    fixtureId: "fa_cup-r1-0",
    cupId: "fa_cup",
    seasonYear: 2026,
    roundLegCount: 1,
    homeScore: 1,
    awayScore: 1,
  });
  assert.ok(penalties);
  assert.match(
    formatScoreWithPenalties("1-1", penalties),
    /^1-1 \(\d+-\d+p\)$/
  );
  assert.equal(
    getCupPenaltyShootoutScore({
      fixtureId: "fa_cup-r1-0",
      cupId: "fa_cup",
      seasonYear: 2026,
      roundLegCount: 1,
      homeScore: 1,
      awayScore: 0,
    }),
    undefined
  );
});

test("a tied two-leg cup aggregate records penalties only after leg two", () => {
  assert.equal(
    getCupPenaltyShootoutScore({
      fixtureId: "efl_cup-r6-0",
      cupId: "efl_cup",
      seasonYear: 2026,
      roundLegCount: 2,
      leg: 1,
      homeScore: 1,
      awayScore: 0,
      homeClub: "Home",
      awayClub: "Away",
    }),
    undefined
  );
  const penalties = getCupPenaltyShootoutScore({
    fixtureId: "efl_cup-r6-0-leg2",
    cupId: "efl_cup",
    seasonYear: 2026,
    roundLegCount: 2,
    leg: 2,
    homeScore: 1,
    awayScore: 0,
    homeClub: "Away",
    awayClub: "Home",
    firstLeg: {
      homeClub: "Home",
      awayClub: "Away",
      homeScore: 1,
      awayScore: 0,
    },
  });
  assert.ok(penalties);
  assert.notEqual(penalties.home, penalties.away);
});

test("a drawn second-leg score does not trigger penalties when aggregate is decided", () => {
  assert.equal(
    getCupPenaltyShootoutScore({
      fixtureId: "efl_cup-r6-1-leg2",
      cupId: "efl_cup",
      seasonYear: 2026,
      roundLegCount: 2,
      leg: 2,
      homeScore: 1,
      awayScore: 1,
      homeClub: "Away",
      awayClub: "Home",
      firstLeg: {
        homeClub: "Home",
        awayClub: "Away",
        homeScore: 2,
        awayScore: 0,
      },
    }),
    undefined
  );
});
