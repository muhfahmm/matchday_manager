export interface HeadToHeadRecord {
  id: string;
  date: string;
  competition: string;
  home: string;
  away: string;
  score: string;
}

export type HeadToHeadOutcome = "win" | "draw" | "loss";

export interface HeadToHeadSummary {
  played: number;
  wins: number;
  draws: number;
  losses: number;
  form: ("W" | "D" | "L")[];
}

const MAX_HEAD_TO_HEAD_RECORDS = 5;

function normalizeClub(name: string): string {
  return name
    .toLowerCase()
    .replace(/\bmanchester\b/g, "man")
    .replace(/\bnottingham forest\b/g, "nottm forest")
    .replace(/\bwolverhampton wanderers\b/g, "wolves")
    .replace(/\bbrighton(?:\s*(?:&|and)\s*hove)?(?:\s+albion)?\b/g, "brighton")
    .replace(/\bnewcastle united\b/g, "newcastle")
    .replace(/\btottenham hotspur\b/g, "tottenham")
    .replace(/\bwest ham united\b/g, "west ham")
    .replace(/[^a-z0-9]/g, "");
}

function pairKey(home: string, away: string): string {
  return [normalizeClub(home), normalizeClub(away)].sort().join(":");
}

export function getHeadToHeadOutcome(
  fixture: { home: string; away: string; score?: string },
  trackedClub: string
): HeadToHeadOutcome | null {
  const isHomeClub = normalizeClub(fixture.home) === normalizeClub(trackedClub);
  if (!isHomeClub && normalizeClub(fixture.away) !== normalizeClub(trackedClub)) {
    return null;
  }
  const score = fixture.score?.match(
    /^\s*(\d+)-(\d+)(?:\s*\((\d+)-(\d+)p\))?/
  );
  if (!score) return null;

  const homeScore = Number(score[1]);
  const awayScore = Number(score[2]);
  const homePenaltyScore =
    score[3] === undefined ? undefined : Number(score[3]);
  const awayPenaltyScore =
    score[4] === undefined ? undefined : Number(score[4]);
  if (
    homeScore === awayScore &&
    homePenaltyScore !== undefined &&
    awayPenaltyScore !== undefined &&
    homePenaltyScore !== awayPenaltyScore
  ) {
    const userWonPenalties = isHomeClub
      ? homePenaltyScore > awayPenaltyScore
      : awayPenaltyScore > homePenaltyScore;
    return userWonPenalties ? "win" : "loss";
  }
  if (homeScore === awayScore) return "draw";
  const userWon = isHomeClub
    ? homeScore > awayScore
    : awayScore > homeScore;
  return userWon ? "win" : "loss";
}

function compareRecords(
  first: HeadToHeadRecord,
  second: HeadToHeadRecord
): number {
  return first.date.localeCompare(second.date) || first.id.localeCompare(second.id);
}

export function mergeHeadToHeadRecords(
  existing: HeadToHeadRecord[],
  additions: HeadToHeadRecord[]
): HeadToHeadRecord[] {
  const recordsByPair = new Map<string, HeadToHeadRecord[]>();
  for (const record of mergeFullHeadToHeadRecords(existing, additions)) {
    const pair = pairKey(record.home, record.away);
    const records = recordsByPair.get(pair) ?? [];
    records.push(record);
    recordsByPair.set(pair, records);
  }
  return [...recordsByPair.values()]
    .flatMap((records) => records.slice(-MAX_HEAD_TO_HEAD_RECORDS))
    .sort(compareRecords);
}

export function mergeFullHeadToHeadRecords(
  existing: HeadToHeadRecord[],
  additions: HeadToHeadRecord[]
): HeadToHeadRecord[] {
  const recordsByPair = new Map<string, Map<string, HeadToHeadRecord>>();
  for (const record of [...existing, ...additions]) {
    const key = pairKey(record.home, record.away);
    const records = recordsByPair.get(key) ?? new Map<string, HeadToHeadRecord>();
    records.set(record.id, record);
    recordsByPair.set(key, records);
  }

  return [...recordsByPair.values()]
    .flatMap((records) => [...records.values()])
    .sort(compareRecords);
}

export function getHeadToHeadSummary(
  records: HeadToHeadRecord[],
  firstClub: string,
  secondClub: string
): { first: HeadToHeadSummary; second: HeadToHeadSummary } {
  const targetPair = pairKey(firstClub, secondClub);
  const meetings = records
    .filter((record) => pairKey(record.home, record.away) === targetPair)
    .sort(compareRecords);
  const createSummary = (club: string): HeadToHeadSummary => {
    const outcomes = meetings.map((record) =>
      getHeadToHeadOutcome(record, club)
    );
    const form = outcomes
      .flatMap((outcome): ("W" | "D" | "L")[] =>
        outcome === "win"
          ? ["W"]
          : outcome === "draw"
            ? ["D"]
            : outcome === "loss"
              ? ["L"]
              : []
      )
      .slice(-MAX_HEAD_TO_HEAD_RECORDS);
    return {
      played: outcomes.filter(Boolean).length,
      wins: outcomes.filter((outcome) => outcome === "win").length,
      draws: outcomes.filter((outcome) => outcome === "draw").length,
      losses: outcomes.filter((outcome) => outcome === "loss").length,
      form,
    };
  };
  return {
    first: createSummary(firstClub),
    second: createSummary(secondClub),
  };
}

export function getLastFiveHeadToHeadRecords(
  records: HeadToHeadRecord[],
  firstClub: string,
  secondClub: string
): HeadToHeadRecord[] {
  const targetPair = pairKey(firstClub, secondClub);
  return records
    .filter((record) => pairKey(record.home, record.away) === targetPair)
    .sort(compareRecords)
    .slice(-MAX_HEAD_TO_HEAD_RECORDS);
}
