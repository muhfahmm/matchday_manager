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
