import {
  normalizeEuropeanClubName,
  type EuropeanCompetition,
  type EuropeanQualificationPath,
  type EuropeanQualificationEntries,
} from "../../../../competitionLogic/europe/europeanSlotsLogic.ts";

const EUROPEAN_QUALIFICATION_SCHEDULE = {
  1: {
    drawDate: "2027-06-15",
    firstLegDates: ["2027-07-06", "2027-07-07"],
    secondLegDates: ["2027-07-13", "2027-07-14"],
  },
  2: {
    drawDate: "2027-06-16",
    firstLegDates: ["2027-07-20", "2027-07-21"],
    secondLegDates: ["2027-07-27", "2027-07-28"],
  },
  3: {
    drawDate: "2027-07-19",
    firstLegDates: ["2027-08-03", "2027-08-04"],
    secondLegDates: ["2027-08-10"],
  },
  4: {
    drawDate: "2027-08-02",
    firstLegDates: ["2027-08-17", "2027-08-18"],
    secondLegDates: ["2027-08-24", "2027-08-25"],
  },
} as const;

const EUROPEAN_COMPETITION_NAMES: Record<EuropeanCompetition, string> = {
  ucl: "UEFA Champions League Qualification",
  uel: "UEFA Europa League Qualification",
  uecl: "UEFA Conference League Qualification",
};

function dateForSeason(date: string, seasonYear: number): string {
  const [year, month, day] = date.split("-").map(Number);
  return `${seasonYear + year - 2027}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function shiftQualificationDate(date: string, days: number): string {
  const [year, month, day] = date.split("-").map(Number);
  const shifted = new Date(Date.UTC(year, month - 1, day + days));
  return `${shifted.getUTCFullYear()}-${String(
    shifted.getUTCMonth() + 1
  ).padStart(2, "0")}-${String(shifted.getUTCDate()).padStart(2, "0")}`;
}

function getEntryPath(
  entry: EuropeanQualificationEntries[EuropeanCompetition][number]
): EuropeanQualificationPath {
  return entry.qualificationPath ?? (entry.position === 1 ? "champions" : "league");
}

export function matchesEuropeanQualificationDraw(
  stored: {
    id: string;
    roundNumber: number;
    matchIndex?: number;
    home: string;
    away: string;
    path?: EuropeanQualificationPath;
    homeFromMatchId?: string;
    awayFromMatchId?: string;
    isBye?: boolean;
    winner?: string;
  }[],
  precomputed?: {
    id: string;
    roundNumber: number;
    matchIndex?: number;
    home: string;
    away: string;
    path?: EuropeanQualificationPath;
    homeFromMatchId?: string;
    awayFromMatchId?: string;
    isBye?: boolean;
    winner?: string;
  }[]
): boolean {
  if (!precomputed) return true;
  if (stored.length !== precomputed.length) return false;

  const storedById = new Map(stored.map((match) => [match.id, match]));
  return precomputed.every((match) => {
    const saved = storedById.get(match.id);
    return (
      saved !== undefined &&
      saved.roundNumber === match.roundNumber &&
      saved.matchIndex === match.matchIndex &&
      normalizeEuropeanClubName(saved.home) ===
        normalizeEuropeanClubName(match.home) &&
      normalizeEuropeanClubName(saved.away) ===
        normalizeEuropeanClubName(match.away) &&
      saved.path === match.path &&
      saved.homeFromMatchId === match.homeFromMatchId &&
      saved.awayFromMatchId === match.awayFromMatchId &&
      Boolean(saved.isBye) === Boolean(match.isBye) &&
      (!match.isBye || saved.winner === match.winner)
    );
  });
}

export function getEuropeanQualificationRoundSchedule(
  roundNumber: number,
  matchIndex: number,
  seasonYear: number,
  actualDrawDate?: string
): {
  drawDate: string;
  firstLegDate: string;
  secondLegDate: string;
} {
  const schedule =
    EUROPEAN_QUALIFICATION_SCHEDULE[
      roundNumber as keyof typeof EUROPEAN_QUALIFICATION_SCHEDULE
    ];
  if (!schedule) {
    throw new Error(`No European qualification schedule for round ${roundNumber}.`);
  }
  const index = Math.abs(matchIndex) % schedule.firstLegDates.length;
  const scheduledFirstLegDate = dateForSeason(
    schedule.firstLegDates[index],
    seasonYear
  );
  const scheduledSecondLegDate = dateForSeason(
    schedule.secondLegDates[
      Math.abs(matchIndex) % schedule.secondLegDates.length
    ],
    seasonYear
  );
  if (!actualDrawDate) {
    return {
      drawDate: dateForSeason(schedule.drawDate, seasonYear),
      firstLegDate: scheduledFirstLegDate,
      secondLegDate: scheduledSecondLegDate,
    };
  }

  const minimumFirstLegDate =
    roundNumber === 1
      ? shiftQualificationDate(actualDrawDate, 3 + index)
      : shiftQualificationDate(
          getEuropeanQualificationRoundSchedule(
            roundNumber - 1,
            EUROPEAN_QUALIFICATION_SCHEDULE[
              (roundNumber - 1) as keyof typeof EUROPEAN_QUALIFICATION_SCHEDULE
            ].firstLegDates.length - 1,
            seasonYear,
            actualDrawDate
          ).secondLegDate,
          3 + index
        );
  const firstLegDate =
    scheduledFirstLegDate >= minimumFirstLegDate
      ? scheduledFirstLegDate
      : minimumFirstLegDate;
  const minimumSecondLegDate = shiftQualificationDate(firstLegDate, 7);
  return {
    drawDate: actualDrawDate,
    firstLegDate,
    secondLegDate:
      scheduledSecondLegDate >= minimumSecondLegDate
        ? scheduledSecondLegDate
        : minimumSecondLegDate,
  };
}

export function isEuropeanQualificationLegDateReached(
  roundNumber: number,
  matchIndex: number,
  seasonYear: number,
  currentDate: string,
  leg: 1 | 2,
  actualDrawDate?: string
): boolean {
  const schedule = getEuropeanQualificationRoundSchedule(
    roundNumber,
    matchIndex,
    seasonYear,
    actualDrawDate
  );
  return (
    currentDate >
    (leg === 1 ? schedule.firstLegDate : schedule.secondLegDate)
  );
}

export interface EuropeanQualificationDrawCalendarEvent {
  id: string;
  date: string;
  seasonYear: number;
  competitionId: "ucl_qualifying";
  competition: EuropeanCompetition;
  cupName: string;
  roundNumber: number;
  roundName: string;
  drawSummary?: string;
  drawDetails?: string;
  drawMatches: {
    id: string;
    roundNumber: number;
    matchIndex: number;
    home: string;
    away: string;
    path: EuropeanQualificationPath;
    homeFromMatchId?: string;
    awayFromMatchId?: string;
    isBye?: boolean;
    winner?: string;
    score?: string;
    firstLegScore?: string;
    secondLegScore?: string;
  }[];
  scheduleOnly: true;
}

export function getEuropeanQualificationDrawCalendarEvents(
  entries: EuropeanQualificationEntries | null | undefined,
  clubName: string,
  seasonYear: number,
  isSecondSeason: boolean
): EuropeanQualificationDrawCalendarEvent[] {
  if (!isSecondSeason || !entries) return [];
  const clubKey = normalizeEuropeanClubName(clubName);
  if (!clubKey) return [];

  const roundNames = [
    "First Qualifying Round",
    "Second Qualifying Round",
    "Third Qualifying Round",
    "Play-off Round",
  ];
  const competitions = ["ucl", "uel", "uecl"] as const;
  return competitions.flatMap((competitionId) => {
    const userParticipatesInCompetition = entries[competitionId].some(
      (entry) => normalizeEuropeanClubName(entry.club) === clubKey
    );
    if (!userParticipatesInCompetition) return [];

    const roundPairings = new Map<
      number,
      Map<
        string,
        EuropeanQualificationDrawCalendarEvent["drawMatches"][number]
      >
    >();
    for (const candidate of entries[competitionId]) {
      for (const result of candidate.qualificationResults ?? []) {
        const home =
          result.isHome === false ? result.opponent : candidate.club;
        const away =
          result.isHome === false ? candidate.club : result.opponent;
        const homeEntry =
          result.isHome === false
            ? entries[competitionId].find(
                (entry) =>
                  normalizeEuropeanClubName(entry.club) ===
                  normalizeEuropeanClubName(home)
              )
            : candidate;
        const path = result.path ?? getEntryPath(homeEntry ?? candidate);
        const key = [
          path,
          normalizeEuropeanClubName(home),
          normalizeEuropeanClubName(away),
        ]
          .sort()
          .join("|");
        const pairings =
          roundPairings.get(result.round) ??
          new Map<
            string,
            EuropeanQualificationDrawCalendarEvent["drawMatches"][number]
          >();
        const pairing = pairings.get(key) ?? {
          id:
            result.matchId ??
            `${seasonYear}-${competitionId}-qualification-r${result.round}-${path}-${key}`,
          roundNumber: result.round,
          matchIndex: result.matchIndex ?? Number.MAX_SAFE_INTEGER,
          home,
          away,
          path,
        };
        if (result.isHome === false) {
          pairing.awayFromMatchId = result.fromMatchId;
        } else {
          pairing.homeFromMatchId = result.fromMatchId;
        }
        pairings.set(key, pairing);
        roundPairings.set(result.round, pairings);
      }
      for (const bye of candidate.qualificationByes ?? []) {
        const path = getEntryPath(candidate);
        const pairings =
          roundPairings.get(bye.round) ??
          new Map<
            string,
            EuropeanQualificationDrawCalendarEvent["drawMatches"][number]
          >();
        pairings.set(`bye|${normalizeEuropeanClubName(candidate.club)}`, {
          id: bye.id,
          roundNumber: bye.round,
          matchIndex: Number.MAX_SAFE_INTEGER,
          home: candidate.club,
          away: "",
          path,
          homeFromMatchId: bye.fromMatchId,
          isBye: true,
          winner: candidate.club,
        });
        roundPairings.set(bye.round, pairings);
      }
    }

    const matchesByRound = new Map(
      Array.from(roundPairings.entries()).map(([roundNumber, pairings]) => [
        roundNumber,
        Array.from(pairings.values()).sort(
          (first, second) =>
            first.matchIndex - second.matchIndex ||
            first.path.localeCompare(second.path) ||
            `${first.home} vs ${first.away}`.localeCompare(`${second.home} vs ${second.away}`)
        ),
      ])
    );
    const drawMatches = Array.from(matchesByRound.values()).flat();
    if (drawMatches.length === 0) return [];

    return [1, 2, 3, 4].map((roundNumber) => {
      const schedule = getEuropeanQualificationRoundSchedule(
        roundNumber,
        0,
        seasonYear
      );
      const roundMatches = matchesByRound.get(roundNumber) ?? [];
      const tieCount = roundMatches.filter((match) => !match.isBye).length;
      const byeCount = roundMatches.length - tieCount;
      return {
        id: `${seasonYear}-${competitionId}-qualification-draw-r${roundNumber}`,
        date: schedule.drawDate,
        seasonYear,
        competitionId: "ucl_qualifying" as const,
        competition: competitionId,
        cupName: EUROPEAN_COMPETITION_NAMES[competitionId],
        roundNumber,
        roundName: roundNames[roundNumber - 1] ?? `Qualifying Round ${roundNumber}`,
        drawSummary: [
          tieCount > 0 ? `${tieCount} ties` : undefined,
          byeCount > 0 ? `${byeCount} byes` : undefined,
        ]
          .filter(Boolean)
          .join(", ") || undefined,
        drawMatches,
        scheduleOnly: true as const,
      };
    });
  });
}

export function getEuropeanQualificationDrawMatches(
  entries: EuropeanQualificationEntries | null | undefined,
  competition: EuropeanCompetition,
  seasonYear: number
): EuropeanQualificationDrawCalendarEvent["drawMatches"] {
  const clubName = entries?.[competition]?.find(
    (entry) => entry.stage === "qualifying"
  )?.club;
  if (!clubName) return [];

  const drawEvent = getEuropeanQualificationDrawCalendarEvents(
    entries,
    clubName,
    seasonYear,
    true
  ).find((event) => event.cupName === EUROPEAN_COMPETITION_NAMES[competition]);
  return drawEvent?.drawMatches ?? [];
}

export function getEuropeanQualificationCupId(
  competition: EuropeanCompetition
): "ucl_qualifying" | "uel_qualifying" | "uecl_qualifying" {
  switch (competition) {
    case "ucl":
      return "ucl_qualifying";
    case "uel":
      return "uel_qualifying";
    case "uecl":
      return "uecl_qualifying";
  }
}

export function isEuropeanQualificationDrawStored(
  entries: EuropeanQualificationEntries | null | undefined,
  competition: EuropeanCompetition,
  seasonYear: number,
  storedMatches: Parameters<typeof matchesEuropeanQualificationDraw>[0]
): boolean {
  const expectedMatches = getEuropeanQualificationDrawMatches(
    entries,
    competition,
    seasonYear
  );
  return (
    expectedMatches.length > 0 &&
    matchesEuropeanQualificationDraw(storedMatches, expectedMatches)
  );
}
