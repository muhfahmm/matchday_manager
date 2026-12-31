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

export function isEuropeanLeaguePhaseComplete(
  rows: ReadonlyArray<{ played: number }>
): boolean {
  return (
    rows.length === UCL_LEAGUE_PHASE_RULES.teamCount &&
    rows.every((row) => row.played >= UCL_LEAGUE_PHASE_RULES.matchdayCount)
  );
}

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

const EUROPEAN_FINAL_BASE_DATES: Record<EuropeanCompetitionId, string> = {
  ucl: "2027-05-29",
  uel: "2027-05-26",
  uecl: "2027-05-27",
};

const UCL_KNOCKOUT_BASE_DATES: Record<
  UclKnockoutRound,
  readonly [string, string?]
> = {
  knockout_playoff: ["2027-02-16", "2027-02-23"],
  round_of_16: ["2027-03-09", "2027-03-16"],
  quarter_final: ["2027-04-06", "2027-04-13"],
  semi_final: ["2027-04-27", "2027-05-04"],
  final: [EUROPEAN_FINAL_BASE_DATES.ucl],
};

const EUROPEAN_KNOCKOUT_SECOND_LEG_DATES: Record<
  EuropeanCompetitionId,
  Record<"round_of_16" | "quarter_final", string>
> = {
  ucl: {
    round_of_16: "2027-03-16",
    quarter_final: "2027-04-13",
  },
  uel: {
    round_of_16: "2027-03-18",
    quarter_final: "2027-04-15",
  },
  uecl: {
    round_of_16: "2027-03-18",
    quarter_final: "2027-04-15",
  },
};

const EUROPEAN_KNOCKOUT_MATCH_DATES: Record<
  EuropeanCompetitionId,
  Record<
    "round_of_16" | "quarter_final" | "semi_final",
    readonly [string, string]
  >
> = {
  ucl: {
    round_of_16: ["2027-03-09", "2027-03-16"],
    quarter_final: ["2027-04-06", "2027-04-13"],
    semi_final: ["2027-04-27", "2027-05-04"],
  },
  uel: {
    round_of_16: ["2027-03-11", "2027-03-18"],
    quarter_final: ["2027-04-08", "2027-04-15"],
    semi_final: ["2027-04-29", "2027-05-06"],
  },
  uecl: {
    round_of_16: ["2027-03-11", "2027-03-18"],
    quarter_final: ["2027-04-08", "2027-04-15"],
    semi_final: ["2027-04-29", "2027-05-06"],
  },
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

export function getEuropeanFinalDate(
  competitionId: EuropeanCompetitionId,
  seasonYear: number
): string {
  return dateForSeason(EUROPEAN_FINAL_BASE_DATES[competitionId], seasonYear);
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
  seasonYear: number
): [string, string] | undefined {
  const finalMatchday = getEuropeanMatchdayDateWindow(
    competitionId,
    8,
    seasonYear
  );
  if (!finalMatchday) return undefined;
  return [
    shiftDate(finalMatchday.latest, 14),
    shiftDate(finalMatchday.latest, 21),
  ];
}

export function getEuropeanKnockoutDrawDate(
  competitionId: EuropeanCompetitionId,
  seasonYear: number,
  round: EuropeanKnockoutDrawRound
): string | undefined {
  if (round === "round_of_16") {
    const playoffDates = getEuropeanPlayoffMatchDates(
      competitionId,
      seasonYear
    );
    return playoffDates ? shiftDate(playoffDates[1], 2) : undefined;
  }

  const completedRound =
    round === "quarter_final" ? "round_of_16" : "quarter_final";
  const secondLegDate =
    EUROPEAN_KNOCKOUT_SECOND_LEG_DATES[competitionId][completedRound];
  const latestClubOffset = competitionId === "ucl" ? 1 : 0;
  return shiftDate(
    shiftDate(dateForSeason(secondLegDate, seasonYear), latestClubOffset),
    2
  );
}

export function getEuropeanKnockoutMatchDates(
  competitionId: EuropeanCompetitionId,
  seasonYear: number,
  round: EuropeanKnockoutDrawRound,
  home: string,
  away: string
): [string, string] {
  const canonicalPair = [home, away]
    .map((club) => club.toLowerCase().replace(/[^a-z0-9]/g, ""))
    .sort()
    .join("__");
  const clubOffset =
    competitionId === "ucl" ? hashName(canonicalPair) % 2 : 0;
  const [firstLegDate, secondLegDate] =
    EUROPEAN_KNOCKOUT_MATCH_DATES[competitionId][round];
  return [
    shiftDate(dateForSeason(firstLegDate, seasonYear), clubOffset),
    shiftDate(dateForSeason(secondLegDate, seasonYear), clubOffset),
  ];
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
