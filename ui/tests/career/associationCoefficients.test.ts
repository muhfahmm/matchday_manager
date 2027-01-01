import assert from "node:assert/strict";
import test from "node:test";
import type { TeamOption } from "../../src/menus/2team-picker/TeamPickerScreen.ts";
import type { EuropeanQualificationEntries } from "../../src/competitionLogic/europe/europeanSlotsLogic.ts";
import type { StandingRow } from "../../src/menus/4career-hub/office/standings/shared/standingsData.ts";
import {
  archiveAssociationCoefficientSeason,
  getAssociationCoefficientRows,
  getAssociationSeasonLabels,
  loadArchivedAssociationCoefficientSeasons,
} from "../../src/menus/4career-hub/office/league_coefficients/associationCoefficients.ts";
import type { RecordedEuropeanFixtureResult } from "../../src/menus/4career-hub/office/fixtures/fixturesData.ts";

const teams = [
  { club_name: "England A", country: "England" },
  { club_name: "England B", country: "England" },
  { club_name: "Spain A", country: "Spain" },
] as TeamOption[];

const entries: EuropeanQualificationEntries = {
  ucl: [
    { country: "England", club: "England A", position: 1, stage: "league_phase" },
    { country: "Spain", club: "Spain A", position: 1, stage: "league_phase" },
  ],
  uel: [
    { country: "England", club: "England B", position: 2, stage: "league_phase" },
  ],
  uecl: [],
};

test("coefficient window rolls forward while a new 2026 season starts blank", () => {
  assert.deepEqual(getAssociationSeasonLabels(2026), [
    "22/23",
    "23/24",
    "24/25",
    "25/26",
    "26/27",
  ]);
  assert.deepEqual(getAssociationSeasonLabels(2027), [
    "23/24",
    "24/25",
    "25/26",
    "26/27",
    "27/28",
  ]);
  const rows = getAssociationCoefficientRows(2026, teams, [], entries, []);
  const england = rows.find((row) => row.country === "England");
  assert.equal(england?.seasons[4], null);
  assert.equal(england?.participatingClubs, 2);
  assert.equal(rows.length, 55);
});

test("live association average uses match points, league-phase bonus, and club count", () => {
  const results: RecordedEuropeanFixtureResult[] = [
    {
      fixtureId: "fix-euro-ucl-2026-md1-england-a__spain-a",
      result: {
        score: "2-0",
        result: "W",
        comp: "continental",
        continentalCompetition: "ucl",
        homeClub: "England A",
        awayClub: "Spain A",
        homeScore: 2,
        awayScore: 0,
      },
    },
  ];
  const rows = getAssociationCoefficientRows(2026, teams, [], entries, results);
  const england = rows.find((row) => row.country === "England");
  const spain = rows.find((row) => row.country === "Spain");
  assert.equal(england?.seasons[4], 1.5);
  assert.equal(spain?.seasons[4], 1);

  const nextSeasonRows = getAssociationCoefficientRows(
    2027,
    teams,
    [],
    entries,
    results
  );
  const nextSeasonEngland = nextSeasonRows.find(
    (row) => row.country === "England"
  );
  assert.equal(nextSeasonEngland?.seasons[0], 17.375);
  assert.equal(nextSeasonEngland?.seasons[3], 3);
  assert.equal(nextSeasonEngland?.seasons[4], 0);

  const unarchivedNextSeason = getAssociationCoefficientRows(
    2027,
    teams,
    [],
    entries,
    []
  );
  assert.equal(
    unarchivedNextSeason.find((row) => row.country === "Russia")?.seasons[3],
    4.333
  );
  assert.equal(
    unarchivedNextSeason.find((row) => row.country === "Russia")?.seasons[4],
    0
  );
  assert.equal(
    unarchivedNextSeason.find((row) => row.country === "Montenegro")?.seasons[3],
    0
  );
  assert.ok(unarchivedNextSeason.every((row) => row.seasons[3] !== null));
  assert.ok(unarchivedNextSeason.every((row) => row.seasons[4] === 0));

  const persisted = new Map<string, string>();
  const storage = {
    getItem: (key: string) => persisted.get(key) ?? null,
    setItem: (key: string, value: string) => persisted.set(key, value),
  };
  archiveAssociationCoefficientSeason(
    storage,
    "save-1",
    2026,
    teams,
    [],
    entries,
    results
  );
  const archived = loadArchivedAssociationCoefficientSeasons(
    storage,
    "save-1"
  );
  const afterMatchDataReset = getAssociationCoefficientRows(
    2027,
    teams,
    [],
    entries,
    [],
    archived
  );
  assert.equal(
    afterMatchDataReset.find((row) => row.country === "England")?.seasons[3],
    1.5
  );
  assert.equal(
    afterMatchDataReset.find((row) => row.country === "England")?.seasons[4],
    0
  );
});

test("knockout and final fixtures contribute to a completed season", () => {
  const rows = getAssociationCoefficientRows(
    2027,
    teams,
    [],
    entries,
    [
      {
        fixtureId:
          "fix-euro-knockout-ucl-2027-quarter_final-tie-1-leg2",
        result: {
          score: "0-2",
          result: "L",
          comp: "continental",
          continentalCompetition: "ucl",
          europeanKnockoutTieId: "tie-1",
          homeClub: "Spain A",
          awayClub: "England A",
          homeScore: 0,
          awayScore: 2,
          winnerClub: "England A",
        },
      },
    ]
  );
  assert.equal(
    rows.find((row) => row.country === "England")?.seasons[4],
    1.5
  );
});

test("saved European standings contribute even when fixture result logs are absent", () => {
  const phaseStandings = {
    ucl: [
      {
        pos: 1,
        club: "England A",
        played: 8,
        won: 4,
        drawn: 1,
        lost: 3,
        gf: 12,
        ga: 10,
        gd: 2,
        pts: 13,
      },
      {
        pos: 2,
        club: "Spain A",
        played: 8,
        won: 2,
        drawn: 0,
        lost: 6,
        gf: 8,
        ga: 14,
        gd: -6,
        pts: 6,
      },
    ],
    uel: [
      {
        pos: 1,
        club: "England B",
        played: 8,
        won: 3,
        drawn: 0,
        lost: 5,
        gf: 9,
        ga: 12,
        gd: -3,
        pts: 9,
      },
    ],
    uecl: [],
  };
  const rows = getAssociationCoefficientRows(
    2027,
    teams,
    [],
    entries,
    [],
    {},
    phaseStandings
  );
  assert.equal(rows.find((row) => row.country === "England")?.seasons[4], 8.5);
  assert.equal(rows.find((row) => row.country === "Spain")?.seasons[4], 5);
});

test("completed season uses saved qualifying tie scores for Wales and Kosovo", () => {
  const completedEntries: EuropeanQualificationEntries = {
    ucl: [],
    uel: [
      {
        country: "Wales",
        club: "Wales Club",
        position: 1,
        stage: "qualifying",
        qualificationResults: [
          {
            round: 1,
            matchId: "wales-kosovo-tie",
            matchIndex: 0,
            opponent: "Kosovo Club",
            score: "2-2",
            result: "W",
            isHome: true,
            firstLegScore: "2-1",
            secondLegScore: "0-1",
          },
        ],
      },
      {
        country: "Kosovo",
        club: "Kosovo Club",
        position: 1,
        stage: "qualifying",
        qualificationResults: [
          {
            round: 1,
            matchId: "wales-kosovo-tie",
            matchIndex: 0,
            opponent: "Wales Club",
            score: "2-2",
            result: "L",
            isHome: false,
            firstLegScore: "1-2",
            secondLegScore: "1-0",
          },
        ],
      },
    ],
    uecl: [],
  };
  const rows = getAssociationCoefficientRows(
    2026,
    [],
    [],
    completedEntries,
    [],
    {},
    { ucl: [], uel: [], uecl: [] },
    true
  );
  assert.equal(rows.find((row) => row.country === "Wales")?.seasons[4], 1);
  assert.equal(rows.find((row) => row.country === "Kosovo")?.seasons[4], 1);
});

test("completed season simulates missing qualification records for 36-team pools", () => {
  const countries = [
    "England",
    "Italy",
    "Spain",
    "Germany",
    "Wales",
    "Kosovo",
    "France",
    "Portugal",
    "Belgium",
    "Netherlands",
    "Türkiye",
    "Greece",
    "Czech Republic",
    "Denmark",
    "Poland",
    "Norway",
    "Cyprus",
    "Switzerland",
    "Austria",
    "Hungary",
    "Scotland",
    "Croatia",
    "Sweden",
    "Romania",
    "Ukraine",
    "Azerbaijan",
    "Israel",
    "Slovenia",
    "Bulgaria",
    "Slovakia",
    "Russia",
    "Serbia",
    "Iceland",
    "Ireland",
    "Armenia",
    "Latvia",
    "Bosnia-Herzegovina",
    "Finland",
    "Kazakhstan",
    "Liechtenstein",
    "Albania",
    "Moldova",
    "Faroe Islands",
    "North Macedonia",
    "Andorra",
    "Belarus",
    "Lithuania",
    "Gibraltar",
  ];
  const competitionEntries = (
    competition: string,
    directCount: number
  ) =>
    countries.map((country, index) => ({
      country,
      club: `${competition} ${country}`,
      position: index + 1,
      stage:
        index < directCount
          ? ("league_phase" as const)
          : ("qualifying" as const),
    }));
  const entriesWithNoSavedQualificationResults: EuropeanQualificationEntries = {
    ucl: competitionEntries("UCL", 4),
    uel: competitionEntries("UEL", 2),
    uecl: competitionEntries("UECL", 1),
  };
  const rows = getAssociationCoefficientRows(
    2026,
    [],
    [],
    entriesWithNoSavedQualificationResults,
    [],
    {},
    { ucl: [], uel: [], uecl: [] },
    true
  );
  for (const country of ["Wales", "Kosovo"]) {
    const association = rows.find((row) => row.country === country);
    assert.ok(typeof association?.seasons[4] === "number");
  }
});
