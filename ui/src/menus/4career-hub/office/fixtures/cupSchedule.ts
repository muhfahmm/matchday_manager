import {
  EFL_CUP_RULES,
  FA_CUP_RULES,
  getDomesticCupRules,
  getEuropeanQualificationRules,
  type CupCompetitionId,
} from "../../../../competitionLogic/england/rulesLogic";
import { getEuropeanMatchdayDateWindow } from "../../../../competitionLogic/europe/europeanScheduleLogic";
import { getEuropeanQualificationRoundSchedule } from "./europeanQualificationSchedule";
export { getEuropeanQualificationRoundSchedule } from "./europeanQualificationSchedule";

const CUP_MATCH_DATES: Record<CupCompetitionId, Record<number, string>> = {
  efl_cup: {
    1: "2026-08-24",
    2: "2026-09-07",
    3: "2026-09-28",
    4: "2026-11-02",
    5: "2026-12-01",
    6: "2027-01-04",
    7: "2027-02-14",
  },
  fa_cup: {
    [-1]: "2026-08-01",
    0: "2026-09-05",
    1: "2026-11-07",
    2: "2026-12-05",
    3: "2027-01-09",
    4: "2027-02-06",
    5: "2027-02-20",
    6: "2027-03-13",
    7: "2027-04-17",
    8: "2027-05-15",
  },
  domestic_cup: {
    1: "2026-10-03",
    2: "2026-11-14",
    3: "2027-01-16",
    4: "2027-03-13",
    5: "2027-04-24",
  },
  ucl_qualifying: {
    1: "2026-08-10",
    2: "2026-08-24",
    3: "2026-09-07",
    4: "2026-09-21",
  },
  uel_qualifying: {
    1: "2026-08-10",
    2: "2026-08-24",
    3: "2026-09-07",
    4: "2026-09-21",
  },
  uecl_qualifying: {
    1: "2026-08-10",
    2: "2026-08-24",
    3: "2026-09-07",
    4: "2026-09-21",
  },
};

const CUP_MATCHDAY_OFFSETS: Record<
  CupCompetitionId,
  Record<number, number[]>
> = {
  efl_cup: {
    1: [1, 2],
    2: [1, 2],
    3: [1, 2],
    4: [1, 2],
    5: [0, 1],
    6: [1, 2],
    7: [0],
  },
  fa_cup: {
    [-1]: [0, 1],
    0: [0, 1],
    1: [-1, 0, 1, 2],
    2: [-1, 0, 1, 2],
    3: [-1, 0, 1, 2],
    4: [-1, 0, 1, 2],
    5: [-1, 0, 1, 2],
    6: [-1, 0, 1, 2],
    7: [0, 1],
    8: [0],
  },
  domestic_cup: {
    1: [-1, 0, 1],
    2: [-1, 0, 1],
    3: [-1, 0, 1],
    4: [-1, 0, 1],
    5: [-1, 0, 1],
  },
  ucl_qualifying: {
    1: [0],
    2: [0],
    3: [0],
    4: [0],
  },
  uel_qualifying: {
    1: [0],
    2: [0],
    3: [0],
    4: [0],
  },
  uecl_qualifying: {
    1: [0],
    2: [0],
    3: [0],
    4: [0],
  },
};

const FIRST_CUP_DRAW_DATES: Record<CupCompetitionId, string> = {
  efl_cup: "2026-07-20",
  fa_cup: "2026-10-19",
  domestic_cup: "2026-09-05",
  ucl_qualifying: "2026-07-20",
  uel_qualifying: "2026-07-20",
  uecl_qualifying: "2026-07-20",
};

const SECOND_LEG_GAP_DAYS = 21;
const UCL_QUALIFYING_SECOND_LEG_GAP_DAYS = 7;

function getSecondLegGapDays(cupId: CupCompetitionId): number {
  return isEuropeanQualificationCupId(cupId)
    ? UCL_QUALIFYING_SECOND_LEG_GAP_DAYS
    : SECOND_LEG_GAP_DAYS;
}

function isEuropeanQualificationCupId(
  cupId: CupCompetitionId
): boolean {
  return (
    cupId === "ucl_qualifying" ||
    cupId === "uel_qualifying" ||
    cupId === "uecl_qualifying"
  );
}

export function shiftCupScheduleDate(date: string, days: number): string {
  const [year, month, day] = date.split("-").map(Number);
  const shifted = new Date(year, month - 1, day + days);
  return `${shifted.getFullYear()}-${String(shifted.getMonth() + 1).padStart(2, "0")}-${String(shifted.getDate()).padStart(2, "0")}`;
}

const continentalMatchDatesBySeason = new Map<number, Set<string>>();

function getContinentalMatchDates(seasonYear: number): Set<string> {
  const cached = continentalMatchDatesBySeason.get(seasonYear);
  if (cached) return cached;

  const dates = new Set<string>();
  for (const competition of ["ucl", "uel", "uecl"] as const) {
    for (let matchday = 1; matchday <= 8; matchday += 1) {
      const window = getEuropeanMatchdayDateWindow(
        competition,
        matchday,
        seasonYear
      );
      if (!window) continue;
      for (
        let date = window.earliest;
        date <= window.latest;
        date = shiftCupScheduleDate(date, 1)
      ) {
        dates.add(date);
      }
    }
  }

  continentalMatchDatesBySeason.set(seasonYear, dates);
  return dates;
}

export function getSeasonStartYear(date: string): number {
  const [year, month] = (date ?? "").split("-").map(Number);
  if (!Number.isInteger(year) || !Number.isInteger(month)) return 2026;
  return month >= 7 ? year : year - 1;
}

function dateForSeason(date: string, seasonYear: number): string {
  const [year, month, day] = date.split("-").map(Number);
  return `${seasonYear + year - 2026}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function getCupRoundLegCount(
  cupId: CupCompetitionId,
  roundNumber: number
): 1 | 2 {
  const rules =
    cupId === "efl_cup"
      ? EFL_CUP_RULES
      : cupId === "fa_cup"
        ? FA_CUP_RULES
        : isEuropeanQualificationCupId(cupId)
          ? getEuropeanQualificationRules(110)
          : getDomesticCupRules("Domestic Cup", 18);
  return rules.rounds.find((round) => round.round === roundNumber)?.legs ?? 1;
}

export function getCupRoundFixtureDate(
  cupId: CupCompetitionId,
  roundNumber: number,
  seasonYear = 2026
): string {
  if (
    cupId === "ucl_qualifying" ||
    cupId === "uel_qualifying" ||
    cupId === "uecl_qualifying"
  ) {
    return getEuropeanQualificationRoundSchedule(
      roundNumber,
      0,
      seasonYear
    ).firstLegDate;
  }
  const baseDate = getBaseCupRoundFixtureDate(cupId, roundNumber, seasonYear);
  const advanceDays = getCupRoundAdvanceDays(cupId, roundNumber, seasonYear);
  return shiftCupScheduleDate(baseDate, -advanceDays);
}

function getBaseCupRoundFixtureDate(
  cupId: CupCompetitionId,
  roundNumber: number,
  seasonYear: number
): string {
  if (cupId === "domestic_cup" && roundNumber >= 1) {
    const firstLegDate = "2026-10-03";
    return dateForSeason(
      shiftCupScheduleDate(firstLegDate, (roundNumber - 1) * 42),
      seasonYear
    );
  }
  return dateForSeason(
    CUP_MATCH_DATES[cupId][roundNumber] ?? "2027-05-22",
    seasonYear
  );
}

function getCupRoundAdvanceDays(
  cupId: CupCompetitionId,
  roundNumber: number,
  seasonYear: number
): number {
  if (isEuropeanQualificationCupId(cupId)) return 0;

  const baseDate = getBaseCupRoundFixtureDate(cupId, roundNumber, seasonYear);
  const offsets = CUP_MATCHDAY_OFFSETS[cupId][roundNumber] ?? [0];
  const hasSecondLeg = getCupRoundLegCount(cupId, roundNumber) === 2;
  const continentalDates = getContinentalMatchDates(seasonYear);

  for (let advanceDays = 0; ; advanceDays += 1) {
    const hasConflict = offsets.some((offset) => {
      const firstLegDate = shiftCupScheduleDate(
        baseDate,
        offset - advanceDays
      );
      return (
        continentalDates.has(firstLegDate) ||
        (hasSecondLeg &&
          continentalDates.has(
            shiftCupScheduleDate(
              firstLegDate,
              getSecondLegGapDays(cupId)
            )
          ))
      );
    });
    if (!hasConflict) return advanceDays;
  }
}

export function getCupMatchFixtureDate(
  cupId: CupCompetitionId,
  roundNumber: number,
  matchIndex: number,
  leg: 1 | 2 = 1,
  seasonYear = 2026,
  qualificationDrawDate?: string
): string {
  if (
    cupId === "ucl_qualifying" ||
    cupId === "uel_qualifying" ||
    cupId === "uecl_qualifying"
  ) {
    const schedule = getEuropeanQualificationRoundSchedule(
      roundNumber,
      matchIndex,
      seasonYear,
      qualificationDrawDate
    );
    return leg === 1 ? schedule.firstLegDate : schedule.secondLegDate;
  }
  const offsets = CUP_MATCHDAY_OFFSETS[cupId][roundNumber] ?? [0];
  const offset = offsets[Math.abs(matchIndex) % offsets.length];
  const firstLegDate = shiftCupScheduleDate(
    getCupRoundFixtureDate(cupId, roundNumber, seasonYear),
    offset
  );
  return leg === 2 && getCupRoundLegCount(cupId, roundNumber) === 2
    ? shiftCupScheduleDate(firstLegDate, getSecondLegGapDays(cupId))
    : firstLegDate;
}

export function getCupRoundFixtureDates(
  cupId: CupCompetitionId,
  roundNumber: number,
  seasonYear = 2026
): string[] {
  if (isEuropeanQualificationCupId(cupId)) {
    return Array.from({ length: 2 }, (_, matchIndex) => {
      const schedule = getEuropeanQualificationRoundSchedule(
        roundNumber,
        matchIndex,
        seasonYear
      );
      return [schedule.firstLegDate, schedule.secondLegDate];
    })
      .flat()
      .filter((date, index, dates) => dates.indexOf(date) === index);
  }
  const offsets = CUP_MATCHDAY_OFFSETS[cupId][roundNumber] ?? [0];
  const firstLegDates = offsets.map((offset) =>
    shiftCupScheduleDate(
      getCupRoundFixtureDate(cupId, roundNumber, seasonYear),
      offset
    )
  );
  if (getCupRoundLegCount(cupId, roundNumber) !== 2) {
    return Array.from(new Set(firstLegDates));
  }
  return Array.from(
    new Set([
      ...firstLegDates,
      ...firstLegDates.map((date) =>
        shiftCupScheduleDate(date, getSecondLegGapDays(cupId))
      ),
    ])
  );
}

function getCupRoundLastFixtureDate(
  cupId: CupCompetitionId,
  roundNumber: number,
  seasonYear: number
): string {
  if (isEuropeanQualificationCupId(cupId)) {
    const secondLegDates = Array.from({ length: 2 }, (_, matchIndex) =>
      getEuropeanQualificationRoundSchedule(
        roundNumber,
        matchIndex,
        seasonYear
      ).secondLegDate
    ).sort();
    return secondLegDates[secondLegDates.length - 1]!;
  }
  const offsets = CUP_MATCHDAY_OFFSETS[cupId][roundNumber] ?? [0];
  const lastFirstLegDate = shiftCupScheduleDate(
    getCupRoundFixtureDate(cupId, roundNumber, seasonYear),
    Math.max(...offsets)
  );
  return getCupRoundLegCount(cupId, roundNumber) === 2
    ? shiftCupScheduleDate(lastFirstLegDate, getSecondLegGapDays(cupId))
    : lastFirstLegDate;
}

export function getCupRoundDrawDate(
  cupId: CupCompetitionId,
  roundNumber: number,
  seasonYear = 2026
): string {
  if (isEuropeanQualificationCupId(cupId)) {
    return getEuropeanQualificationRoundSchedule(
      roundNumber,
      0,
      seasonYear
    ).drawDate;
  }
  if (cupId === "fa_cup" && roundNumber === -1) {
    return dateForSeason("2026-07-20", seasonYear);
  }
  if (roundNumber === 1) {
    return dateForSeason(FIRST_CUP_DRAW_DATES[cupId], seasonYear);
  }
  if (cupId === "domestic_cup") {
    const previousRoundLastLeg =
      getCupRoundLastFixtureDate(cupId, roundNumber - 1, seasonYear);
    return shiftCupScheduleDate(previousRoundLastLeg, 7);
  }
  return shiftCupScheduleDate(
    getCupRoundLastFixtureDate(cupId, roundNumber - 1, seasonYear),
    1
  );
}
