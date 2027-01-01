// Run from the ui directory: node scripts/apply-player-stats-fix.mjs
// All anchors are checked first; no file is written if any of them fails.
import { readFileSync, writeFileSync } from "node:fs";

const HUB_PATH = "src/menus/4career-hub/CareerHubScreen.tsx";
const LOGIC_PATH =
  "src/menus/4career-hub/office/player_stats/playerStatsLogic.ts";

const edits = [
  {
    path: LOGIC_PATH,
    find: /import \{ buildLineup \} from "[^"]+";\n/,
    replace: (match) =>
      `${match}import { decodePlayerMatchRecords } from "./playerStatsCodec.ts";\n`,
  },
  {
    path: LOGIC_PATH,
    find: /const parsed: unknown = JSON\.parse\(raw\);/,
    replace: () =>
      "const parsed: unknown = decodePlayerMatchRecords(JSON.parse(raw));",
  },
  {
    path: HUB_PATH,
    find: /\} from "\.\/office\/player_stats\/playerStatsLogic";\n/,
    replace: (match) =>
      `${match}import {\n  findFixtureIdsWithoutStats,\n  serializePlayerMatchRecords,\n} from "./office/player_stats/playerStatsCodec";\n`,
  },
  {
    path: HUB_PATH,
    find: /window\.localStorage\.setItem\(key, JSON\.stringify\(mergedRecords\)\);/,
    replace: () =>
      "window.localStorage.setItem(\n              key,\n              serializePlayerMatchRecords(mergedRecords)\n            );",
  },
  {
    path: HUB_PATH,
    find: /JSON\.stringify\(upsertPlayerMatchRecord\(existing, record\)\)/,
    replace: () =>
      "serializePlayerMatchRecords(\n                      upsertPlayerMatchRecord(existing, record)\n                    )",
  },
  {
    // Verify before the backend transition, which cannot be undone from here.
    path: HUB_PATH,
    find: /( +)const api = window\.matchdayApi;\n +if \(!api\?\.applySeasonTransition/,
    replace: (match, indent) =>
      [
        "await playerStatsBackfillRef.current?.();",
        "const fixtureIdsWithoutStats = findFixtureIdsWithoutStats(",
        "  seasonFixtures,",
        "  parsePlayerMatchRecords(",
        "    window.localStorage.getItem(`matchday_player_stats_v1:${saveId}`)",
        "  ),",
        "  careerTeam.id,",
        "  seasonYear",
        ");",
        "if (fixtureIdsWithoutStats.length > 0) {",
        "  throw new Error(",
        "    `Player statistics are missing for ${fixtureIdsWithoutStats.length} played fixtures. Season transition was not applied.`",
        "  );",
        "}",
      ]
        .map((line) => `${indent}${line}\n`)
        .join("") + match,
  },
  {
    path: HUB_PATH,
    find: /\n +await playerStatsBackfillRef\.current\?\.\(\);(?=\n +resetCareerMatchData\(\);)/,
    replace: () => "",
  },
];

const files = new Map();
for (const { path, find, replace } of edits) {
  if (!files.has(path)) {
    const source = readFileSync(path, "utf8");
    files.set(path, {
      usesCrlf: source.includes("\r\n"),
      text: source.replace(/\r\n/g, "\n"),
    });
  }
  const file = files.get(path);
  const matchCount = file.text.match(new RegExp(find.source, "g"))?.length ?? 0;
  if (matchCount !== 1) {
    console.error(
      `[ERROR] ${path}: expected 1 match for ${find.source}, found ${matchCount}. Nothing was written.`
    );
    process.exit(1);
  }
  file.text = file.text.replace(find, replace);
}

for (const [path, { text, usesCrlf }] of files) {
  writeFileSync(path, usesCrlf ? text.replace(/\n/g, "\r\n") : text);
  process.stdout.write(`[INFO] Updated ${path}\n`);
}
