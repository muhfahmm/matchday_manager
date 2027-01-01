import { useEffect, useState } from "react";
import type {
  EuropeanCompetitionId,
} from "../../../../../competitionLogic/europe/europeanScheduleLogic";
import {
  getEuropeanQualificationFixturesForClub,
  normalizeEuropeanClubName,
  type EuropeanQualificationEntries,
} from "../../../../../competitionLogic/europe/europeanSlotsLogic";
import { useTranslation } from "../../../../../i18n/useTranslation";
import {
  getEuropeanQualificationCupId,
  getEuropeanQualificationRoundSchedule,
  isEuropeanQualificationDrawStored,
  isEuropeanQualificationLegDateReached,
} from "../../fixtures/europeanQualificationSchedule";
import {
  CUP_DRAW_UPDATED_EVENT,
  getStoredCupDraw,
} from "../../cup_draw/cupDrawLogic";
import type { BracketRound } from "../shared/standingsData";
import { CupBracketView } from "../shared/CupBracketView";

interface EuropeanQualificationBracketProps {
  competition: EuropeanCompetitionId;
  entries: EuropeanQualificationEntries | null;
  seasonYear: number;
  currentDate: string;
  userClubName?: string;
}

interface QualificationTie {
  id: string;
  matchIndex: number;
  home: string;
  away: string;
  firstLeg?: {
    homeScore: number;
    awayScore: number;
  };
  secondLeg?: {
    home: string;
    homeScore: number;
    awayScore: number;
  };
  penalties?: { home: number; away: number };
  winner?: string;
}

function pairKey(first: string, second: string): string {
  return [normalizeEuropeanClubName(first), normalizeEuropeanClubName(second)]
    .sort()
    .join("|");
}

export function EuropeanQualificationBracket({
  competition,
  entries,
  seasonYear,
  currentDate,
  userClubName,
}: EuropeanQualificationBracketProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const [drawRevision, setDrawRevision] = useState(0);
  useEffect(() => {
    const refreshDraw = () => setDrawRevision((revision) => revision + 1);
    window.addEventListener(CUP_DRAW_UPDATED_EVENT, refreshDraw);
    return () => window.removeEventListener(CUP_DRAW_UPDATED_EVENT, refreshDraw);
  }, []);
  void drawRevision;

  const competitionEntries = entries?.[competition] ?? [];
  const qualificationCupId = getEuropeanQualificationCupId(competition);
  const storedDrawMatches = [1, 2, 3, 4].flatMap((roundNumber) =>
    getStoredCupDraw(qualificationCupId, roundNumber, seasonYear)
  );
  const qualificationDrawDate = storedDrawMatches.find(
    (match) => match.drawDate
  )?.drawDate;
  const hasValidDraw = isEuropeanQualificationDrawStored(
    entries,
    competition,
    seasonYear,
    storedDrawMatches
  );
  const tiesByRound = new Map<number, Map<string, QualificationTie>>();
  if (entries) {
    for (const entry of competitionEntries) {
      const clubFixtures = getEuropeanQualificationFixturesForClub(
        entries,
        entry.club
      ).filter((fixture) => fixture.competition === competition);
      for (const fixture of clubFixtures) {
        const key = `${fixture.round}-${fixture.matchIndex}-${pairKey(
          fixture.home,
          fixture.away
        )}`;
        const roundTies = tiesByRound.get(fixture.round) ?? new Map();
        const tie = roundTies.get(key) ?? {
          id: key,
          matchIndex: fixture.matchIndex,
          home: fixture.leg === 1 ? fixture.home : fixture.away,
          away: fixture.leg === 1 ? fixture.away : fixture.home,
        };
        if (fixture.leg === 1 && !tie.firstLeg) {
          tie.home = fixture.home;
          tie.away = fixture.away;
          tie.firstLeg = {
            homeScore: fixture.homeScore,
            awayScore: fixture.awayScore,
          };
        } else if (fixture.leg === 2 && !tie.secondLeg) {
          tie.secondLeg = {
            home: fixture.home,
            homeScore: fixture.homeScore,
            awayScore: fixture.awayScore,
          };
          tie.penalties = fixture.penalties;
        }
        const result = entry.qualificationResults?.find(
          (candidate) =>
            candidate.round === fixture.round &&
            candidate.opponent === fixture.opponent &&
            (candidate.matchIndex ?? 0) === fixture.matchIndex
        );
        if (result) {
          tie.winner = result.result === "W" ? entry.club : result.opponent;
        }
        roundTies.set(key, tie);
        tiesByRound.set(fixture.round, roundTies);
      }
    }
  }

  const roundNames = [
    t.europeanFirstQualifyingRound ?? "First Qualifying Round",
    t.europeanSecondQualifyingRound ?? "Second Qualifying Round",
    t.europeanThirdQualifyingRound ?? "Third Qualifying Round",
    t.europeanQualificationPlayoffRound ?? "Play-off Round",
  ];
  const rounds: BracketRound[] = [1, 2, 3, 4].map((roundNumber) => {
    const schedule = getEuropeanQualificationRoundSchedule(
      roundNumber,
      0,
      seasonYear,
      qualificationDrawDate
    );
    const roundTies = tiesByRound.get(roundNumber) ?? new Map();
    const matches =
      !hasValidDraw ||
      !qualificationDrawDate ||
      currentDate < schedule.drawDate
        ? []
        : Array.from(roundTies.values())
            .sort((first, second) => first.matchIndex - second.matchIndex)
            .map((tie) => {
      const matchSchedule = getEuropeanQualificationRoundSchedule(
        roundNumber,
        tie.matchIndex,
        seasonYear,
        qualificationDrawDate
      );
      const firstLegPlayed = isEuropeanQualificationLegDateReached(
        roundNumber,
        tie.matchIndex,
        seasonYear,
        currentDate,
        1,
        qualificationDrawDate
      );
      const secondLegPlayed = isEuropeanQualificationLegDateReached(
        roundNumber,
        tie.matchIndex,
        seasonYear,
        currentDate,
        2,
        qualificationDrawDate
      );
      const aggregateHome = secondLegPlayed && tie?.firstLeg && tie.secondLeg
        ? tie.firstLeg.homeScore + tie.secondLeg.awayScore
        : undefined;
      const aggregateAway = secondLegPlayed && tie?.firstLeg && tie.secondLeg
        ? tie.firstLeg.awayScore + tie.secondLeg.homeScore
        : undefined;
      let score =
        aggregateHome !== undefined && aggregateAway !== undefined
          ? `${aggregateHome}-${aggregateAway}`
          : undefined;
      if (tie.penalties && tie.firstLeg) {
        const secondLegHostIsFirstLegHome =
          tie.secondLeg &&
          normalizeEuropeanClubName(tie.secondLeg.home) ===
            normalizeEuropeanClubName(tie.home);
        const penaltiesHome = secondLegHostIsFirstLegHome
          ? tie.penalties.home
          : tie.penalties.away;
        const penaltiesAway = secondLegHostIsFirstLegHome
          ? tie.penalties.away
          : tie.penalties.home;
        if (score) score += ` (${penaltiesHome}-${penaltiesAway}p)`;
      }
      return {
        id: tie.id,
        home: tie.home,
        away: tie.away,
        score,
        firstLegScore: firstLegPlayed && tie?.firstLeg
          ? `${tie.firstLeg.homeScore}-${tie.firstLeg.awayScore}`
          : undefined,
        secondLegScore: secondLegPlayed && tie?.secondLeg
          ? `${tie.secondLeg.homeScore}-${tie.secondLeg.awayScore}`
          : undefined,
        date: matchSchedule.firstLegDate,
        secondLegDate: matchSchedule.secondLegDate,
        winner: secondLegPlayed ? tie?.winner : undefined,
      };
    });
    return {
      name: roundNames[roundNumber - 1] ?? `Qualifying Round ${roundNumber}`,
      matches,
    };
  });

  const hasDraws = rounds.some((round) => round.matches.length > 0);
  return hasDraws ? (
    <CupBracketView
      rounds={rounds}
      userClubName={userClubName}
      emptyMessage={t.cupDrawNotMade ?? "Draw not made yet."}
    />
  ) : (
    <p className="text-xs text-ink-muted" role="status">
      {t.europeanQualificationDrawsNotMade ??
        "Qualification draws will appear here after they are conducted."}
    </p>
  );
}
