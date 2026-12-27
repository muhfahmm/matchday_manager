import {
  EFL_CUP_RULES,
  FA_CUP_RULES,
  type EnglandCupId,
} from "../../../../competitionLogic/england/rulesLogic";

const CUP_MATCH_DATES: Record<EnglandCupId, Record<number, string>> = {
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
};

const CUP_MATCHDAY_OFFSETS: Record<
  EnglandCupId,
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
};

const FIRST_CUP_DRAW_DATES: Record<EnglandCupId, string> = {
  efl_cup: "2026-07-20",
  fa_cup: "2026-10-19",
};

const SECOND_LEG_GAP_DAYS = 21;

export function shiftCupScheduleDate(date: string, days: number): string {
  const [year, month, day] = date.split("-").map(Number);
  const shifted = new Date(year, month - 1, day + days);
  return `${shifted.getFullYear()}-${String(shifted.getMonth() + 1).padStart(2, "0")}-${String(shifted.getDate()).padStart(2, "0")}`;
}

export function getSeasonStartYear(date: string): number {
  const [year, month] = date.split("-").map(Number);
  return month >= 7 ? year : year - 1;
}

function dateForSeason(date: string, seasonYear: number): string {
  const [year, month, day] = date.split("-").map(Number);
  return `${seasonYear + year - 2026}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function getCupRoundLegCount(
  cupId: EnglandCupId,
  roundNumber: number
): 1 | 2 {
  const rules = cupId === "efl_cup" ? EFL_CUP_RULES : FA_CUP_RULES;
  return rules.rounds.find((round) => round.round === roundNumber)?.legs ?? 1;
}

export function getCupRoundFixtureDate(
  cupId: EnglandCupId,
  roundNumber: number,
  seasonYear = 2026
): string {
  return dateForSeason(
    CUP_MATCH_DATES[cupId][roundNumber] ?? "2027-05-22",
    seasonYear
  );
}

export function getCupMatchFixtureDate(
  cupId: EnglandCupId,
  roundNumber: number,
  matchIndex: number,
  leg: 1 | 2 = 1,
  seasonYear = 2026
): string {
  const offsets = CUP_MATCHDAY_OFFSETS[cupId][roundNumber] ?? [0];
  const offset = offsets[Math.abs(matchIndex) % offsets.length];
  const firstLegDate = shiftCupScheduleDate(
    getCupRoundFixtureDate(cupId, roundNumber, seasonYear),
    offset
  );
  return leg === 2 && getCupRoundLegCount(cupId, roundNumber) === 2
    ? shiftCupScheduleDate(firstLegDate, SECOND_LEG_GAP_DAYS)
    : firstLegDate;
}

export function getCupRoundFixtureDates(
  cupId: EnglandCupId,
  roundNumber: number,
  seasonYear = 2026
): string[] {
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
        shiftCupScheduleDate(date, SECOND_LEG_GAP_DAYS)
      ),
    ])
  );
}

function getCupRoundLastFixtureDate(
  cupId: EnglandCupId,
  roundNumber: number,
  seasonYear: number
): string {
  const offsets = CUP_MATCHDAY_OFFSETS[cupId][roundNumber] ?? [0];
  const lastFirstLegDate = shiftCupScheduleDate(
    getCupRoundFixtureDate(cupId, roundNumber, seasonYear),
    Math.max(...offsets)
  );
  return getCupRoundLegCount(cupId, roundNumber) === 2
    ? shiftCupScheduleDate(lastFirstLegDate, SECOND_LEG_GAP_DAYS)
    : lastFirstLegDate;
}

export function getCupRoundDrawDate(
  cupId: EnglandCupId,
  roundNumber: number,
  seasonYear = 2026
): string {
  if (cupId === "fa_cup" && roundNumber === -1) {
    return dateForSeason("2026-07-20", seasonYear);
  }
  if (roundNumber === 1) {
    return dateForSeason(FIRST_CUP_DRAW_DATES[cupId], seasonYear);
  }
  return shiftCupScheduleDate(
    getCupRoundLastFixtureDate(cupId, roundNumber - 1, seasonYear),
    1
  );
}
