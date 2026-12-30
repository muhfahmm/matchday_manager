import assert from "node:assert/strict";
import test from "node:test";
import {
  buildEuropeanQualificationEntriesFromRoster,
  buildEuropeanQualificationPlayoffDraw,
  deduplicateEuropeanLeaguePhaseRoster,
  deduplicateEuropeanQualificationEntries,
  getEuropeanQualificationRound,
  isEuropeanLeaguePhaseParticipant,
  validateEuropeanLeaguePhaseCapacity,
  validateEuropeanLeaguePhaseRoster,
  type EuropeanQualificationEntries,
} from "../../src/competitionLogic/europe/europeanSlotsLogic.ts";
import { getEuropeanLeaguePhaseRoundMatches } from "../../src/competitionLogic/europe/europeanLeaguePhaseLogic.ts";
import { isEuropeanLeaguePhaseComplete } from "../../src/competitionLogic/europe/europeanScheduleLogic.ts";

test("knockout qualification waits for all 36 clubs to finish eight matchdays", () => {
  assert.equal(isEuropeanLeaguePhaseComplete([]), false);
  assert.equal(
    isEuropeanLeaguePhaseComplete(
      Array.from({ length: 36 }, () => ({ played: 7 }))
    ),
    false
  );
  assert.equal(
    isEuropeanLeaguePhaseComplete(
      Array.from({ length: 36 }, () => ({ played: 8 }))
    ),
    true
  );
});

test("initial grid includes unflagged qualifying and playoff entrants", () => {
  const entries = buildEuropeanQualificationEntriesFromRoster([
    {
      country: "Denmark",
      league: "Danish Superliga",
      club_name: "Club A",
      ovr: 80,
      tier: 1,
    },
    {
      country: "Denmark",
      league: "Danish Superliga",
      club_name: "Club B",
      ovr: 90,
      tier: 1,
    },
    {
      country: "Denmark",
      league: "Danish Superliga",
      club_name: "Club C",
      ovr: 70,
      tier: 1,
    },
    {
      country: "Denmark",
      league: "Danish Superliga",
      club_name: "Club D",
      ovr: 60,
      tier: 1,
    },
  ]);

  assert.equal(entries.ucl.length, 2);
  assert.equal(entries.ucl[0].club, "Club B");
  assert.equal(entries.ucl[0].stage, "playoff");
  assert.equal(entries.ucl[1].club, "Club A");
  assert.equal(entries.ucl[1].stage, "qualifying");
  assert.ok(entries.uel.some((entry) => entry.stage === "qualifying"));
  assert.ok(entries.uecl.some((entry) => entry.stage === "qualifying"));
});

test("clubs without a saved European place are not League Phase participants", () => {
  assert.equal(
    isEuropeanLeaguePhaseParticipant("ucl", "Man City", []),
    false
  );
  assert.equal(
    isEuropeanLeaguePhaseParticipant("ucl", "Man City", [
      {
        club_name: "Man City",
        country: "England",
        league: "Premier League",
        ovr: 90,
        uel: true,
      },
    ]),
    false
  );
  assert.equal(
    isEuropeanLeaguePhaseParticipant("ucl", "Man City", [
      {
        club_name: "Man City",
        country: "England",
        league: "Premier League",
        ovr: 90,
        ucl: true,
      },
    ]),
    true
  );
});

test("duplicate club assignments keep only their highest-priority competition", () => {
  const roster = deduplicateEuropeanLeaguePhaseRoster([
    { club_name: "Shared Club", uel: true, uecl: true },
    { club_name: "Shared Club", ucl: true },
    { club_name: "Another Club", uel: true, uecl: true },
  ]);

  assert.deepEqual(
    roster.map(({ ucl, uel, uecl }) => [ucl, uel, uecl]),
    [
      [false, false, false],
      [true, false, false],
      [false, true, false],
    ]
  );
});

function playoffEntries(count: number) {
  return Array.from({ length: count }, (_, index) => ({
    country: `Association ${String(index + 1).padStart(2, "0")}`,
    club: `Club ${String(index + 1).padStart(2, "0")}`,
    position: 1,
    stage: "playoff" as const,
  }));
}

test("odd playoff pools create deterministic ties and an explicit seeded bye", () => {
  const entries = playoffEntries(7);
  const draw = buildEuropeanQualificationPlayoffDraw("ucl", 2027, entries);
  const secondDraw = buildEuropeanQualificationPlayoffDraw(
    "ucl",
    2027,
    entries
  );
  const coveredClubs = draw.matches.flatMap((match) =>
    match.isBye ? [match.home] : [match.home, match.away]
  );

  assert.equal(draw.matches.filter((match) => !match.isBye).length, 3);
  assert.equal(draw.matches.filter((match) => match.isBye).length, 1);
  assert.equal(new Set(coveredClubs).size, entries.length);
  assert.ok(draw.fallbackReason?.includes("highest-seeded bye"));
  assert.deepEqual(draw.matches, secondDraw.matches);
});

test("a one-team playoff pool records a bye instead of leaving an orphan", () => {
  const draw = buildEuropeanQualificationPlayoffDraw(
    "uel",
    2027,
    playoffEntries(1)
  );

  assert.equal(draw.matches.length, 1);
  assert.equal(draw.matches[0].isBye, true);
  assert.equal(draw.matches[0].winner, draw.matches[0].home);
  assert.ok(draw.matches[0].fallbackReason);
});

test("playoff draws do not create an invalid same-association matchup", () => {
  const sameAssociationEntries = [
    {
      country: "Austria",
      club: "Club A",
      position: 1,
      stage: "playoff" as const,
    },
    {
      country: "Austria",
      club: "Club B",
      position: 2,
      stage: "playoff" as const,
    },
  ];
  const draw = buildEuropeanQualificationPlayoffDraw(
    "ucl",
    2027,
    sameAssociationEntries
  );

  assert.equal(draw.matches.length, 2);
  assert.ok(draw.matches.every((match) => match.isBye));
  assert.ok(draw.fallbackReason?.includes("no eligible cross-association"));
});

test("qualification entries deduplicate each club into its best competition", () => {
  const entries: EuropeanQualificationEntries = {
    ucl: [
      {
        country: "Azerbaijan",
        club: "Zir?",
        position: 1,
        stage: "qualifying",
      },
    ],
    uel: [
      {
        country: "England",
        club: "Zir",
        position: 5,
        stage: "league_phase",
      },
    ],
    uecl: [
      {
        country: "Belgium",
        club: "Different Club",
        position: 3,
        stage: "playoff",
      },
    ],
  };
  const deduplicated = deduplicateEuropeanQualificationEntries(entries);

  assert.deepEqual(deduplicated.ucl.map((entry) => entry.club), ["Zir"]);
  assert.equal(deduplicated.uel.length, 0);
  assert.equal(deduplicated.uecl.length, 1);
});

test(
  "UCL qualifying entrants retain their configured Q1, Q2, or Q3 entry round",
  () => {
    assert.equal(
      getEuropeanQualificationRound("ucl", "Albania", 1, "qualifying"),
      1
    );
    assert.equal(
      getEuropeanQualificationRound("ucl", "Poland", 1, "qualifying"),
      2
    );
    assert.equal(
      getEuropeanQualificationRound("ucl", "Netherlands", 3, "qualifying"),
      3
    );
    assert.equal(
      getEuropeanQualificationRound("ucl", "Austria", 2, "qualifying"),
      2
    );
    assert.equal(
      getEuropeanQualificationRound("uel", "Albania", 1, "qualifying"),
      undefined
    );
  }
);

test("league-phase roster validation requires exactly 36 unique clubs per competition", () => {
  const ucl = Array.from({ length: 36 }, (_, index) => ({
    club_name: `Club ${index + 1}`,
    ucl: true,
  }));
  const uel = Array.from({ length: 36 }, (_, index) => ({
    club_name: `UEL Club ${index + 1}`,
    uel: true,
  }));
  const uecl = Array.from({ length: 36 }, (_, index) => ({
    club_name: `UECL Club ${index + 1}`,
    uecl: true,
  }));

  assert.equal(
    validateEuropeanLeaguePhaseRoster([...ucl, ...uel, ...uecl]).valid,
    true
  );
  assert.equal(
    validateEuropeanLeaguePhaseRoster([
      ...ucl.slice(1),
      ...uel,
      ...uecl,
    ]).valid,
    false
  );
  assert.equal(
    validateEuropeanLeaguePhaseRoster([
      ...ucl,
      ...uel.slice(1),
      { club_name: "Club 1", uel: true },
      ...uecl,
    ]).duplicateCompetitions.length,
    1
  );
  assert.equal(
    validateEuropeanLeaguePhaseRoster([
      ...ucl,
      ...uel,
      ...uecl,
      { club_name: "Club 1", ucl: true },
    ]).valid,
    false
  );
});

test("all three competitions generate complete league-phase schedules", () => {
  const countries = [
    "England",
    "Spain",
    "Italy",
    "Germany",
    "France",
    "Netherlands",
    "Portugal",
    "Belgium",
    "Turkey",
    "Czechia",
    "Scotland",
    "Austria",
    "Switzerland",
    "Norway",
    "Denmark",
    "Greece",
    "Israel",
    "Poland",
  ];
  const roster = (["ucl", "uel", "uecl"] as const).flatMap(
    (competition) =>
      Array.from({ length: 36 }, (_, index) => {
        const country =
          countries[
            (index * 7 +
              Math.floor(index / 4) +
              (competition === "uel" ? 3 : competition === "uecl" ? 6 : 0)) %
              countries.length
          ];
        const team = {
          club_name: `${competition.toUpperCase()} Club ${String(index + 1).padStart(2, "0")}`,
          country,
          league: `${country} League`,
          ovr: 99 - index,
        };
        return competition === "ucl"
          ? { ...team, ucl: true }
          : competition === "uel"
            ? { ...team, uel: true }
            : { ...team, uecl: true };
      })
  );

  for (const competition of ["ucl", "uel", "uecl"] as const) {
    const competitionRoster = roster.filter((team) => team[competition]);
    const participants = competitionRoster
      .sort(
        (a, b) =>
          b.ovr - a.ovr || a.club_name.localeCompare(b.club_name)
      );
    const potByClub = new Map(
      participants.map((team, index) => [
        team.club_name,
        Math.floor(index / 9) + 1,
      ])
    );
    let appearances = new Map<string, number>();
    const opponentsByClub = new Map<
      string,
      Map<number, number>
    >();
    const playedPairs = new Set<string>();
    const homeGames = new Map<string, number>();

    for (let matchday = 1; matchday <= 8; matchday += 1) {
      const matches = getEuropeanLeaguePhaseRoundMatches(
        competition,
        matchday,
        competitionRoster
      );
      assert.equal(matches.length, 18);
      appearances = new Map();
      for (const match of matches) {
        assert.notEqual(match.homeCountry, match.awayCountry);
        for (const [club, opponent] of [
          [match.home, match.away],
          [match.away, match.home],
        ]) {
          appearances.set(club, (appearances.get(club) ?? 0) + 1);
          const opponentPot = potByClub.get(opponent);
          assert.ok(opponentPot);
          const opponentCounts =
            opponentsByClub.get(club) ?? new Map<number, number>();
          opponentCounts.set(
            opponentPot,
            (opponentCounts.get(opponentPot) ?? 0) + 1
          );
          opponentsByClub.set(club, opponentCounts);
        }
        const pair = [match.home, match.away].sort().join("|");
        assert.equal(playedPairs.has(pair), false);
        playedPairs.add(pair);
        homeGames.set(match.home, (homeGames.get(match.home) ?? 0) + 1);
      }
      assert.equal(appearances.size, 36);
      assert.ok([...appearances.values()].every((count) => count === 1));
    }

    assert.equal(playedPairs.size, 144);
    assert.ok(
      [...opponentsByClub.values()].every(
        (counts) =>
          [1, 2, 3, 4].every((pot) => counts.get(pot) === 2)
      )
    );
    assert.ok(
      participants.every((team) => homeGames.get(team.club_name) === 4)
    );
  }
});

test("slot allocation capacity rejects duplicates even when unique count is 36", () => {
  const allocation = {
    ucl: [...Array.from({ length: 36 }, (_, index) => `Club ${index + 1}`), "Club 1"],
    uel: [],
    uecl: [],
    stageByClub: {},
  };

  assert.deepEqual(validateEuropeanLeaguePhaseCapacity([allocation]), {
    valid: false,
    clubCount: 37,
    uniqueClubCount: 36,
  });
});
