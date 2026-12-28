export type EuropeanCompetitionId = "ucl" | "uel" | "uecl";

export interface EuropeanScheduleSlot {
  date: string;
  time: "21:00";
  timezone: "Europe";
  day: "Tuesday" | "Wednesday" | "Thursday" | "Saturday";
}

export type UclKnockoutRound =
  | "knockout_playoff"
  | "round_of_16"
  | "quarter_final"
  | "semi_final"
  | "final";

export type EuropeanKnockoutDrawRound =
  | "round_of_16"
  | "quarter_final"
  | "semi_final";

export type UclKnockoutEntry =
  | "round_of_16"
  | "knockout_playoff"
  | "eliminated";

export const UCL_LEAGUE_PHASE_RULES = {
  teamCount: 36,
  matchdayCount: 8,
  directRoundOf16Positions: 8,
  knockoutPlayoffPositions: 24,
} as const;

export function getUclKnockoutEntry(
  leaguePhasePosition: number
): UclKnockoutEntry {
  if (
    leaguePhasePosition >= 1 &&
    leaguePhasePosition <= UCL_LEAGUE_PHASE_RULES.directRoundOf16Positions
  ) {
    return "round_of_16";
  }
  if (
    leaguePhasePosition > UCL_LEAGUE_PHASE_RULES.directRoundOf16Positions &&
    leaguePhasePosition <= UCL_LEAGUE_PHASE_RULES.knockoutPlayoffPositions
  ) {
    return "knockout_playoff";
  }
  return "eliminated";
}

export interface UclKnockoutScheduleSlot
  extends EuropeanScheduleSlot {
  round: UclKnockoutRound;
  leg: 1 | 2 | null;
}

const MATCHDAY_BASE_DATES: Record<
  EuropeanCompetitionId,
  readonly string[]
> = {
  ucl: [
    "2026-09-08",
    "2026-09-29",
    "2026-10-20",
    "2026-11-03",
    "2026-11-24",
    "2026-12-09",
    "2027-01-19",
    "2027-01-27",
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

const UCL_KNOCKOUT_BASE_DATES: Record<
  UclKnockoutRound,
  readonly [string, string?]
> = {
  knockout_playoff: ["2027-02-16", "2027-02-23"],
  round_of_16: ["2027-03-09", "2027-03-16"],
  quarter_final: ["2027-04-06", "2027-04-13"],
  semi_final: ["2027-04-27", "2027-05-04"],
  final: ["2027-05-29"],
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

export function getEuropeanMatchdayDateWindow(
  competitionId: EuropeanCompetitionId,
  matchday: number,
  seasonYear: number
): { earliest: string; latest: string } | undefined {
  const baseDate = MATCHDAY_BASE_DATES[competitionId][matchday - 1];
  if (!baseDate) return undefined;
  const maxClubOffset =
    competitionId === "ucl" && matchday === 1
      ? 2
      : competitionId === "uel" && matchday === 1
        ? 1
        : competitionId === "ucl"
          ? 1
          : 0;
  const seasonDate = dateForSeason(baseDate, seasonYear);
  return {
    earliest: seasonDate,
    latest: shiftDate(seasonDate, maxClubOffset),
  };
}

export function getEuropeanPlayoffDrawDate(
  competitionId: EuropeanCompetitionId,
  seasonYear: number
): string | undefined {
  const finalMatchday = getEuropeanMatchdayDateWindow(
    competitionId,
    8,
    seasonYear
  );
  return finalMatchday
    ? shiftDate(finalMatchday.latest, 2)
    : undefined;
}

export function getEuropeanPlayoffMatchDates(
  competitionId: EuropeanCompetitionId,
  seasonYear: number,
  homeClub?: string,
  awayClub?: string
): [string, string] | undefined {
  const finalMatchday = getEuropeanMatchdayDateWindow(
    competitionId,
    8,
    seasonYear
  );
  if (!finalMatchday) return undefined;
  const dates: [string, string] = [
    shiftDate(finalMatchday.latest, 14),
    shiftDate(finalMatchday.latest, 21),
  ];
  if (!homeClub || !awayClub) return dates;

  const leaguePhaseSlot = getEuropeanMatchScheduleSlot(
    competitionId,
    8,
    seasonYear,
    homeClub,
    awayClub
  );
  const weekdayIndex: Record<EuropeanScheduleSlot["day"], number> = {
    Tuesday: 2,
    Wednesday: 3,
    Thursday: 4,
    Saturday: 6,
  };
  return dates.map((date) => {
    const [year, month, day] = date.split("-").map(Number);
    const currentWeekday = new Date(year, month - 1, day).getDay();
    const targetWeekday = weekdayIndex[leaguePhaseSlot.day];
    const forwardOffset = (targetWeekday - currentWeekday + 7) % 7;
    return shiftDate(date, forwardOffset === 0 ? 0 : forwardOffset - 7);
  }) as [string, string];
}

export function getEuropeanRoundOf16DrawDate(
  competitionId: EuropeanCompetitionId,
  seasonYear: number,
  playoffPairs: ReadonlyArray<{ homeClub: string; awayClub: string }>
): string | undefined {
  if (playoffPairs.length === 0) return undefined;
  let latestSecondLeg: string | undefined;
  for (const pair of playoffPairs) {
    const dates = getEuropeanPlayoffMatchDates(
      competitionId,
      seasonYear,
      pair.homeClub,
      pair.awayClub
    );
    if (!dates) return undefined;
    if (!latestSecondLeg || dates[1] > latestSecondLeg) {
      latestSecondLeg = dates[1];
    }
  }
  return latestSecondLeg ? shiftDate(latestSecondLeg, 2) : undefined;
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

export function getEuropeanMatchScheduleSlot(
  competitionId: EuropeanCompetitionId,
  matchday: number,
  seasonYear: number,
  home: string,
  away: string
): EuropeanScheduleSlot {
  const canonicalPair = [home, away]
    .map((club) => club.toLowerCase().replace(/[^a-z0-9]/g, ""))
    .sort()
    .join("__");
  return getEuropeanScheduleSlot(
    competitionId,
    matchday,
    seasonYear,
    canonicalPair
  );
}

export function getUclKnockoutScheduleSlots(
  seasonYear: number,
  clubName: string
): UclKnockoutScheduleSlot[] {
  const slots: UclKnockoutScheduleSlot[] = [];
  const clubOffset = hashName(clubName) % 2;

  for (const round of Object.keys(UCL_KNOCKOUT_BASE_DATES) as UclKnockoutRound[]) {
    const dates = UCL_KNOCKOUT_BASE_DATES[round];
    const legs = round === "final" ? [null] : ([1, 2] as const);
    legs.forEach((leg, index) => {
      const baseDate = dates[index];
      if (!baseDate) return;
      const date = shiftDate(
        dateForSeason(baseDate, seasonYear),
        round === "final" ? 0 : clubOffset
      );
      slots.push({
        round,
        leg,
        date,
        time: "21:00",
        timezone: "Europe",
        day:
          round === "final"
            ? "Saturday"
            : (["Tuesday", "Wednesday"] as const)[clubOffset],
      });
    });
  }

  return slots;
}

export function getEuropeanKnockoutDrawDate(
  seasonYear: number,
  round: "quarter_final" | "semi_final"
): string {
  const completedRound =
    round === "quarter_final" ? "round_of_16" : "quarter_final";
  const secondLegDate = UCL_KNOCKOUT_BASE_DATES[completedRound][1];
  if (!secondLegDate) {
    throw new Error(`Missing second-leg date for ${completedRound}.`);
  }
  return shiftDate(
    shiftDate(dateForSeason(secondLegDate, seasonYear), 1),
    2
  );
}
