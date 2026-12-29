import { useEffect, useState } from "react";
import { useTranslation } from "../../../../i18n/useTranslation";
import {
  getEuropeanKnockoutDrawDate,
  getEuropeanKnockoutMatchDates,
  UCL_LEAGUE_PHASE_RULES,
  type EuropeanCompetitionId,
  type EuropeanKnockoutDrawRound,
} from "../../../../competitionLogic/europe/europeanScheduleLogic";
import type { StandingRow } from "./standingsData";
import { StandingsTable } from "./StandingsTable";
import { ContinentalPlayoffBracket } from "./ContinentalPlayoffBracket";
import { CupBracketView } from "./CupBracketView";
import type { BracketRound } from "./standingsData";
import {
  EUROPEAN_PLAYOFF_RESULT_UPDATED_EVENT,
  getEuropeanPlayoffFixtureId,
  getEuropeanPlayoffPenaltyShootoutScore,
  getRecordedFixtureResult,
  getSeasonStartYear,
  normalizeFixtureClubName,
} from "../fixtures/fixturesData";
import { UserClubMarker } from "../UserClubMarker";
import { getStoredContinentalPlayoffDraw } from "./continentalPlayoffBracketLogic";
import {
  CONTINENTAL_KNOCKOUT_DRAW_UPDATED_EVENT,
  getEuropeanKnockoutFixtureId,
  getStoredContinentalKnockoutDraw,
} from "./continentalKnockoutDrawLogic";

type StandingsView =
  | "league"
  | "round-of-16"
  | "playoffs"
  | "playoff-bracket";

interface ContinentalStandingsPageProps {
  competition: EuropeanCompetitionId;
  rows: StandingRow[];
  userClubName?: string;
  currentDate: string;
}

export function ContinentalStandingsPage({
  competition,
  rows,
  userClubName,
  currentDate,
}: ContinentalStandingsPageProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const [view, setView] = useState<StandingsView>("league");
  const [, setPlayoffResultRevision] = useState(0);
  useEffect(() => {
    const refreshPlayoffResults = () =>
      setPlayoffResultRevision((revision) => revision + 1);
    window.addEventListener(
      EUROPEAN_PLAYOFF_RESULT_UPDATED_EVENT,
      refreshPlayoffResults
    );
    window.addEventListener(
      CONTINENTAL_KNOCKOUT_DRAW_UPDATED_EVENT,
      refreshPlayoffResults
    );
    return () =>
      {
        window.removeEventListener(
          EUROPEAN_PLAYOFF_RESULT_UPDATED_EVENT,
          refreshPlayoffResults
        );
        window.removeEventListener(
          CONTINENTAL_KNOCKOUT_DRAW_UPDATED_EVENT,
          refreshPlayoffResults
        );
      };
  }, []);
  const rules = UCL_LEAGUE_PHASE_RULES;
  const phaseComplete =
    rows.length === rules.teamCount &&
    rows.every((row) => row.played >= rules.matchdayCount);
  const filteredRows = rows.filter((row) => {
    if (view === "round-of-16") {
      return row.pos <= rules.directRoundOf16Positions;
    }
    if (view === "playoffs") {
      return (
        row.pos > rules.directRoundOf16Positions &&
        row.pos <= rules.knockoutPlayoffPositions
      );
    }
    return true;
  });
  const directRoundOf16Rows = rows.filter(
    (row) => row.pos <= rules.directRoundOf16Positions
  );
  const playoffDraw = getStoredContinentalPlayoffDraw(
    competition,
    getSeasonStartYear(currentDate)
  );
  const playoffWinnerRows = (playoffDraw?.ties ?? []).flatMap((tie) => {
    const firstLeg = getRecordedFixtureResult(
      getEuropeanPlayoffFixtureId(
        competition,
        getSeasonStartYear(currentDate),
        tie.id,
        1
      )
    );
    const secondLeg = getRecordedFixtureResult(
      getEuropeanPlayoffFixtureId(
        competition,
        getSeasonStartYear(currentDate),
        tie.id,
        2
      )
    );
    if (!firstLeg || !secondLeg) return [];
    const firstScore = /^(\d+)-(\d+)/.exec(firstLeg.score);
    const secondScore = /^(\d+)-(\d+)/.exec(secondLeg.score);
    if (!firstScore || !secondScore) return [];
    const seededGoals = Number(firstScore[2]) + Number(secondScore[1]);
    const unseededGoals = Number(firstScore[1]) + Number(secondScore[2]);
    const secondLegShootout =
      /\((\d+)-(\d+)p\)/.exec(secondLeg.score);
    const shootout = secondLegShootout
      ? {
          home: Number(secondLegShootout[1]),
          away: Number(secondLegShootout[2]),
        }
      : getEuropeanPlayoffPenaltyShootoutScore(
          getEuropeanPlayoffFixtureId(
            competition,
            getSeasonStartYear(currentDate),
            tie.id,
            2
          )
        );
    const winner =
      seededGoals === unseededGoals
        ? shootout.home > shootout.away
          ? tie.seededTeam.club
          : tie.unseededTeam.club
        : seededGoals > unseededGoals
          ? tie.seededTeam.club
          : tie.unseededTeam.club;
    return rows.filter(
      (row) =>
        normalizeFixtureClubName(row.club) ===
        normalizeFixtureClubName(winner)
    );
  });
  const roundOf16Rows = [...directRoundOf16Rows, ...playoffWinnerRows];
  const roundOf16DrawDate =
    roundOf16Rows.length === rules.directRoundOf16Positions * 2
      ? getEuropeanKnockoutDrawDate(
          competition,
          getSeasonStartYear(currentDate),
          "round_of_16"
        )
      : undefined;
  const roundOf16Slots = Array.from(
    { length: rules.directRoundOf16Positions * 2 },
    (_, index) => {
      const row = roundOf16Rows[index];
      return {
        position: index + 1,
        club: row?.club,
        isDirectQualifier: index < rules.directRoundOf16Positions,
      };
    }
  );
  const season = getSeasonStartYear(currentDate);
  const knockoutRounds: {
    round: Exclude<EuropeanKnockoutDrawRound, "final">;
    label: string;
    tieCount: number;
  }[] = [
    {
      round: "round_of_16",
      label: t.europeanRoundOf16 ?? "Round of 16",
      tieCount: 8,
    },
    {
      round: "quarter_final",
      label: t.europeanQuarterFinal ?? "Quarter-finals",
      tieCount: 4,
    },
    {
      round: "semi_final",
      label: t.europeanSemiFinal ?? "Semi-finals",
      tieCount: 2,
    },
  ];
  const getKnockoutBracketMatches = (
    round: Exclude<EuropeanKnockoutDrawRound, "final">,
    tieCount: number
  ): BracketRound["matches"] => {
    const draw = getStoredContinentalKnockoutDraw(competition, season, round);
    if (!draw) {
      return Array.from({ length: tieCount }, (_, index) => ({
        id: `${competition}-${season}-${round}-${index + 1}`,
        home: "TBA",
        away: "TBA",
      }));
    }
    return draw.ties.map((tie) => {
      const firstLeg = getRecordedFixtureResult(
        getEuropeanKnockoutFixtureId(
          competition,
          season,
          round,
          tie.id,
          1
        )
      );
      const secondLeg = getRecordedFixtureResult(
        getEuropeanKnockoutFixtureId(
          competition,
          season,
          round,
          tie.id,
          2
        )
      );
      const firstScore = firstLeg && /^(\d+)-(\d+)/.exec(firstLeg.score);
      const secondScore = secondLeg && /^(\d+)-(\d+)/.exec(secondLeg.score);
      const seededGoals =
        (firstScore ? Number(firstScore[2]) : 0) +
        (secondScore ? Number(secondScore[1]) : 0);
      const unseededGoals =
        (firstScore ? Number(firstScore[1]) : 0) +
        (secondScore ? Number(secondScore[2]) : 0);
      const penaltyScore =
        secondLeg && /\((\d+)-(\d+)p\)/.exec(secondLeg.score);
      const score =
        firstScore || secondScore
          ? `${seededGoals}-${unseededGoals}${
              penaltyScore
                ? ` (${penaltyScore[1]}-${penaltyScore[2]}p)`
                : ""
            }`
          : undefined;
      const [date, secondLegDate] = getEuropeanKnockoutMatchDates(
        competition,
        season,
        round,
        tie.seededTeam.club,
        tie.unseededTeam.club
      );
      return {
        id: tie.id,
        home: tie.seededTeam.club,
        away: tie.unseededTeam.club,
        score,
        firstLegScore: firstLeg?.score,
        secondLegScore: secondLeg?.score,
        date,
        secondLegDate,
      };
    });
  };
  const knockoutDraw = getStoredContinentalKnockoutDraw(
    competition,
    season,
    "round_of_16"
  );
  const knockoutBracketRounds: BracketRound[] = [
    ...knockoutRounds.map(({ round, label, tieCount }) => ({
      name: label,
      matches: getKnockoutBracketMatches(round, tieCount),
    })),
    {
      name: t.europeanFinal ?? "Final",
      matches: [
        {
          id: `${competition}-${getSeasonStartYear(currentDate)}-final`,
          home: "TBA",
          away: "TBA",
        },
      ],
    },
  ];
  const renderTeamCards = (
    teams: StandingRow[],
    badge: string,
    badgeStyle: string
  ) => (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
      {teams.map((row) => {
        const isUserClub =
          Boolean(userClubName) &&
          normalizeFixtureClubName(row.club) ===
            normalizeFixtureClubName(userClubName ?? "");
        return (
          <article
            key={row.club}
            className={`flex items-center justify-between gap-2 rounded-menu border border-hairline bg-elevated/50 px-3 py-3 ${
              isUserClub ? "ring-1 ring-accent/60" : ""
            }`}
          >
            <span className="flex min-w-0 items-center gap-3">
              <span className="tabular text-xs text-ink-muted">
                {row.pos}.
              </span>
              <span
                className={`truncate text-sm font-extrabold ${
                  isUserClub ? "text-accent-bright" : "text-ink"
                }`}
              >
                {row.club}
              </span>
              {isUserClub && (
                <UserClubMarker label={t.cupDrawUserTeam ?? "Your club"} />
              )}
            </span>
            <span className={`shrink-0 text-xs font-extrabold ${badgeStyle}`}>
              {badge}
            </span>
          </article>
        );
      })}
    </div>
  );
  const tabs: { key: StandingsView; label: string }[] = [
    {
      key: "league",
      label: t.europeanLeaguePhase ?? "League Phase",
    },
    {
      key: "round-of-16",
      label: t.europeanRoundOf16 ?? "Round of 16",
    },
    {
      key: "playoffs",
      label: t.europeanKnockoutPlayoffs ?? "Knockout Play-offs",
    },
    {
      key: "playoff-bracket",
      label: t.europeanPlayoffBracket ?? "Play-off Bracket",
    },
  ];

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-1.5" role="tablist">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={view === tab.key}
            onClick={() => setView(tab.key)}
            className={`cursor-pointer rounded-menu px-3 py-1.5 text-xs font-semibold transition ${
              view === tab.key
                ? "bg-accent text-canvas"
                : "border border-hairline bg-elevated text-ink-muted hover:text-ink"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-ink-muted">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm bg-emerald-400" />
          {t.europeanDirectQualification ?? "1–8: Direct to Round of 16"}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm bg-amber-400" />
          {t.europeanPlayoffQualification ?? "9–24: Knockout play-offs"}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm bg-red-400" />
          {t.europeanEliminatedRange ?? "25–36: Eliminated"}
        </span>
      </div>

      {!phaseComplete && (
        <p className="text-[11px] text-ink-muted" role="status">
          {t.europeanProvisionalStandings ??
            "Positions are provisional until all 8 matchdays are complete."}
        </p>
      )}

      {view === "playoff-bracket" ? (
        <ContinentalPlayoffBracket
          competition={competition}
          rows={rows}
          userClubName={userClubName}
          currentDate={currentDate}
          seasonYear={getSeasonStartYear(currentDate)}
        />
      ) : view === "round-of-16" ? (
        knockoutDraw ? (
          <CupBracketView
            rounds={knockoutBracketRounds}
            userClubName={userClubName}
            emptyMessage={t.europeanTeamToBeAnnounced ?? "TBA"}
          />
        ) : (
        <>
          <div className="flex flex-col gap-1">
            <h3 className="text-sm font-extrabold text-emerald-300">
              {t.europeanDirectRoundOf16Title ?? "Direct to Round of 16"}
            </h3>
            <p className="text-[11px] text-ink-muted">
              {t.europeanDirectRoundOf16Description ??
                "Direct qualifiers and confirmed play-off winners are listed as results are recorded."}
            </p>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
            {roundOf16Slots.map((slot) => {
              const isUserClub =
                Boolean(slot.club && userClubName) &&
                normalizeFixtureClubName(slot.club ?? "") ===
                  normalizeFixtureClubName(userClubName ?? "");
              return (
                <article
                  key={slot.position}
                  className={`flex items-center justify-between gap-2 rounded-menu border px-3 py-3 ${
                    slot.club
                      ? "border-emerald-500/35 bg-elevated/50"
                      : "border-dashed border-hairline bg-elevated/20"
                  } ${isUserClub ? "ring-1 ring-accent/60" : ""}`}
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <span className="tabular text-xs text-ink-muted">
                      {slot.position}.
                    </span>
                    <span
                      className={`truncate text-sm font-extrabold ${
                        isUserClub ? "text-accent-bright" : "text-ink"
                      }`}
                    >
                      {slot.club ??
                        (t.europeanTeamToBeAnnounced ?? "TBA")}
                    </span>
                    {isUserClub && (
                      <UserClubMarker
                        label={t.cupDrawUserTeam ?? "Your club"}
                      />
                    )}
                  </span>
                  <span
                    className={`shrink-0 text-xs font-extrabold ${
                      slot.isDirectQualifier
                        ? "text-emerald-300"
                        : slot.club
                          ? "text-accent-bright"
                          : "text-ink-muted"
                    }`}
                  >
                    {slot.isDirectQualifier
                      ? t.europeanR16Badge ?? "R16"
                      : slot.club
                        ? t.europeanPlayoffWinner ?? "PLAY-OFF WINNER"
                        : t.europeanTeamToBeAnnounced ?? "TBA"}
                  </span>
                </article>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-menu border border-hairline bg-elevated/40 px-4 py-3">
            <div>
              <p className="text-xs font-bold text-ink">
                {t.europeanRoundOf16DrawDate ?? "Round of 16 draw date"}:{" "}
                <span className="tabular text-accent-bright">
                  {roundOf16DrawDate ?? "—"}
                </span>
              </p>
              <p className="mt-1 text-[11px] text-ink-muted">
                {t.europeanRoundOf16DrawWait ??
                  "Opponent pairings will be available after the play-off round."}
              </p>
            </div>
          </div>
        </>
        )
      ) : view === "playoffs" ? (
        <>
          <div className="flex flex-col gap-1">
            <h3 className="text-sm font-extrabold text-amber-300">
              {t.europeanKnockoutPlayoffs ?? "Knockout Play-offs"}
            </h3>
            <p className="text-[11px] text-ink-muted">
              {t.europeanPlayoffParticipantsDescription ??
                "Teams ranked 9–24 enter the knockout play-offs."}
            </p>
          </div>
          {renderTeamCards(
            filteredRows,
            t.europeanPlayoffBadge ?? "PLAY-OFF",
            "text-amber-300"
          )}
        </>
      ) : (
        <StandingsTable
          rows={filteredRows}
          userClubName={userClubName}
          europeanCompetition={competition}
        />
      )}
    </section>
  );
}
