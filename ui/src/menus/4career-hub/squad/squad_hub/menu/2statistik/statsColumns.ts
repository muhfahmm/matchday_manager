import type { StatsCategory } from "./StatsFilterBar";

export interface StatColumnDef {
  key: string;
  labelKey: string;
  fallback: string;
  defaultVal: string;
  highlight?: boolean;
}

const COLUMNS_BY_CATEGORY: Record<StatsCategory, StatColumnDef[]> = {
  performance: [
    {
      key: "apps",
      labelKey: "colApp",
      fallback: "Apps (Start/Sub)",
      defaultVal: "0 (0)",
    },
    { key: "mins", labelKey: "colMinutes", fallback: "Minutes", defaultVal: "0" },
    { key: "goals", labelKey: "colGoals", fallback: "Goals", defaultVal: "0" },
    { key: "assists", labelKey: "colAssists", fallback: "Assists", defaultVal: "0" },
    { key: "avg", labelKey: "colAvg", fallback: "Avg Rating", defaultVal: "0.00", highlight: true },
    { key: "form", labelKey: "colForm5", fallback: "Form 5", defaultVal: "—" },
  ],
  attacking: [
    { key: "shots", labelKey: "colShots", fallback: "Shots", defaultVal: "0" },
    { key: "sot", labelKey: "colShotsOnTarget", fallback: "On Target", defaultVal: "0" },
    { key: "xg", labelKey: "colXg", fallback: "xG", defaultVal: "0.00" },
    { key: "xga", labelKey: "colXga", fallback: "xGA", defaultVal: "0.00" },
    { key: "xgDiff", labelKey: "colXgDiff", fallback: "xG Diff", defaultVal: "0.00" },
    { key: "bigChances", labelKey: "colBigChances", fallback: "Big Chances", defaultVal: "0" },
    { key: "conv", labelKey: "colConversion", fallback: "Conv %", defaultVal: "0%", highlight: true },
  ],
  creation: [
    { key: "keyPasses", labelKey: "colKeyPasses", fallback: "Key Passes", defaultVal: "0" },
    { key: "xa", labelKey: "colXa", fallback: "xA", defaultVal: "0.00" },
    { key: "progPasses", labelKey: "colProgPasses", fallback: "Prog. Passes", defaultVal: "0" },
    { key: "passPct", labelKey: "colPassPct", fallback: "Pass %", defaultVal: "0%", highlight: true },
    { key: "crosses", labelKey: "colCrosses", fallback: "Crosses", defaultVal: "0" },
    { key: "throughBalls", labelKey: "colThroughBalls", fallback: "Through Balls", defaultVal: "0" },
  ],
  dribbling: [
    { key: "progCarries", labelKey: "colProgCarries", fallback: "Prog. Carries", defaultVal: "0" },
    { key: "takeOns", labelKey: "colTakeOns", fallback: "Take-ons Won", defaultVal: "0" },
    { key: "finalThird", labelKey: "colFinalThird", fallback: "Final 3rd Entries", defaultVal: "0" },
    { key: "dispossessed", labelKey: "colDispossessed", fallback: "Dispossessed", defaultVal: "0" },
  ],
  defending: [
    { key: "tackles", labelKey: "colTackles", fallback: "Tackles", defaultVal: "0" },
    { key: "interceptions", labelKey: "colInterceptions", fallback: "Interceptions", defaultVal: "0" },
    { key: "clearances", labelKey: "colClearances", fallback: "Clearances", defaultVal: "0" },
    { key: "blocks", labelKey: "colBlocks", fallback: "Blocks", defaultVal: "0" },
    { key: "ppda", labelKey: "colPpda", fallback: "Pressing", defaultVal: "0" },
    { key: "aerials", labelKey: "colAerials", fallback: "Aerials Won", defaultVal: "0" },
  ],
  discipline: [
    { key: "cards", labelKey: "colCards", fallback: "Y/R Cards", defaultVal: "0 / 0" },
    { key: "fouls", labelKey: "colFouls", fallback: "Fouls", defaultVal: "0" },
    { key: "saves", labelKey: "colSaves", fallback: "Saves", defaultVal: "0" },
    { key: "savePct", labelKey: "colSavePct", fallback: "Save %", defaultVal: "0%" },
    { key: "cs", labelKey: "colCleanSheets", fallback: "Clean Sheets", defaultVal: "0" },
    { key: "goalsPrev", labelKey: "colGoalsPrevented", fallback: "Goals Prev.", defaultVal: "0.00", highlight: true },
  ],
};

export function getStatsColumns(category: StatsCategory): StatColumnDef[] {
  return COLUMNS_BY_CATEGORY[category];
}
