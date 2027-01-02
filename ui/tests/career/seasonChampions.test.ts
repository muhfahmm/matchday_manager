import assert from "node:assert/strict";
import test from "node:test";
import {
  filterSeasonChampionRecords,
  isCompleteLeagueTable,
  loadSeasonChampionRecords,
  saveSeasonChampionRecords,
  type SeasonChampionRecord,
} from "../../src/menus/4career-hub/office/fixtures/champions_history_page/seasonChampions.ts";

function createMemoryStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  };
}

const record: SeasonChampionRecord = {
  seasonYear: 2026,
  competitionId: "league:england:premier-league",
  competitionName: "Premier League",
  competitionType: "league",
  country: "England",
  championClub: "Manchester City",
};

test("season champions persist per save and can be updated by season", () => {
  const storage = createMemoryStorage();
  saveSeasonChampionRecords(storage, "save-a", [record]);
  saveSeasonChampionRecords(storage, "save-a", [
    { ...record, championClub: "Arsenal" },
    {
      seasonYear: 2027,
      competitionId: "continental:ucl",
      competitionName: "UEFA Champions League",
      competitionType: "continental",
      championClub: "Real Madrid",
    },
  ]);

  assert.deepEqual(
    loadSeasonChampionRecords(storage, "save-a").map((item) => [
      item.seasonYear,
      item.championClub,
    ]),
    [
      [2027, "Real Madrid"],
      [2026, "Arsenal"],
    ]
  );
  assert.deepEqual(loadSeasonChampionRecords(storage, "save-b"), []);
});

test("season champion loader rejects malformed stored data", () => {
  const storage = createMemoryStorage();
  storage.setItem("matchday_season_champions_v1:save-a", "not-json");

  assert.throws(() => loadSeasonChampionRecords(storage, "save-a"));
});

test("season champions can be filtered to the active competition", () => {
  const records = [
    record,
    {
      seasonYear: 2026,
      competitionId: "league:spain:la-liga",
      competitionName: "La Liga",
      competitionType: "league" as const,
      country: "Spain",
      championClub: "Real Madrid",
    },
  ];

  assert.deepEqual(
    filterSeasonChampionRecords(records, "league:england:premier-league"),
    [record]
  );
});

test("only complete league tables qualify for champion archiving", () => {
  const completeTable = [
    { played: 4, won: 3, drawn: 1, lost: 0 },
    { played: 4, won: 2, drawn: 1, lost: 1 },
    { played: 4, won: 1, drawn: 1, lost: 2 },
  ];

  assert.equal(isCompleteLeagueTable(completeTable, 3), true);
  assert.equal(isCompleteLeagueTable(completeTable.slice(1), 3), false);
  assert.equal(
    isCompleteLeagueTable(
      [{ played: 4, won: 3, drawn: 1, lost: 1 }, ...completeTable.slice(1)],
      3
    ),
    false
  );
});
