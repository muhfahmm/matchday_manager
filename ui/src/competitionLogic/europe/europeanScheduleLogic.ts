export type EuropeanCompetitionId = "ucl" | "uel" | "uecl";

export interface EuropeanScheduleSlot {
  date: string;
  time: "21:00";
  timezone: "Europe";
  day: "Tuesday" | "Wednesday" | "Thursday";
}

const MATCHDAY_BASE_DATES: Record<
  EuropeanCompetitionId,
  readonly string[]
> = {
  ucl: [
    "2026-09-15",
    "2026-09-29",
    "2026-10-20",
    "2026-11-03",
    "2026-11-24",
    "2026-12-09",
    "2027-01-20",
    "2027-01-28",
  ],
  uel: [
    "2026-09-23",
    "2026-10-01",
    "2026-10-22",
    "2026-11-05",
    "2026-11-26",
    "2026-12-10",
    "2027-01-21",
    "2027-01-28",
  ],
  uecl: [
    "2026-10-08",
    "2026-10-29",
    "2026-11-12",
    "2026-12-03",
    "2026-12-17",
    "2027-01-14",
    "2027-02-04",
    "2027-02-18",
  ],
};

function hashName(name: string): number {
  let hash = 2166136261;
  for (let index = 0; index < name.length; index += 1) {
    hash = Math.imul(hash ^ name.charCodeAt(index), 16777619);
  }
  return hash >>> 0;
}

function dateForSeason(date: string, seasonYear: number): string {
  const [year, month, day] = date.split("-").map(Number);
  return `${seasonYear + year - 2026}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function shiftDate(date: string, days: number): string {
  const [year, month, day] = date.split("-").map(Number);
  const shifted = new Date(year, month - 1, day + days);
  return `${shifted.getFullYear()}-${String(shifted.getMonth() + 1).padStart(2, "0")}-${String(shifted.getDate()).padStart(2, "0")}`;
}

export function getEuropeanCompetitionId(
  competitionName: string
): EuropeanCompetitionId | undefined {
  const normalized = competitionName.toLowerCase();
  if (/champions|ucl/.test(normalized)) return "ucl";
  if (/europa|uel/.test(normalized)) return "uel";
  if (/conference|uecl/.test(normalized)) return "uecl";
  return undefined;
}

export function getEuropeanScheduleSlot(
  competitionId: EuropeanCompetitionId,
  matchday: number,
  seasonYear: number,
  clubName: string
): EuropeanScheduleSlot {
  const baseDate =
    MATCHDAY_BASE_DATES[competitionId][matchday - 1] ??
    MATCHDAY_BASE_DATES[competitionId][
      MATCHDAY_BASE_DATES[competitionId].length - 1
    ];
  const clubOffset = hashName(clubName) % (
    competitionId === "ucl" && matchday === 1
      ? 3
      : competitionId === "uel" && matchday === 1
        ? 2
        : competitionId === "ucl"
          ? 2
          : 1
  );
  const date = shiftDate(
    dateForSeason(baseDate, seasonYear),
    clubOffset
  );
  const day =
    competitionId === "ucl"
      ? (["Tuesday", "Wednesday", "Thursday"] as const)[clubOffset]
      : competitionId === "uel"
        ? matchday === 1
          ? (["Wednesday", "Thursday"] as const)[clubOffset]
          : "Thursday"
        : "Thursday";
  return {
    date,
    time: "21:00",
    timezone: "Europe",
    day,
  };
}
