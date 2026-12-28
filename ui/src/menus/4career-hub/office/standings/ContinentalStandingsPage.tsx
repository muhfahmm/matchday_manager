import { useEffect, useState } from "react";
import { useTranslation } from "../../../../i18n/useTranslation";
import {
  UCL_LEAGUE_PHASE_RULES,
  type EuropeanCompetitionId,
} from "../../../../competitionLogic/europe/europeanScheduleLogic";
import type { StandingRow } from "./standingsData";
import { StandingsTable } from "./StandingsTable";
import { ContinentalPlayoffBracket } from "./ContinentalPlayoffBracket";
import { ContinentalRoundOf16 } from "./ContinentalRoundOf16";
import { getSeasonStartYear } from "../fixtures/fixturesData";

type StandingsView =
  | "league"
  | "round-of-16"
  | "playoff-bracket";

type ContinentalDrawTargetStage =
  | "playoff"
  | "round_of_16"
  | "quarter_final"
  | "semi_final";

interface ContinentalStandingsPageProps {
  competition: EuropeanCompetitionId;
  rows: StandingRow[];
  userClubName?: string;
  currentDate: string;
  initialView?: StandingsView;
  drawTargetStage?: ContinentalDrawTargetStage;
}

export function ContinentalStandingsPage({
  competition,
  rows,
  userClubName,
  currentDate,
  initialView,
  drawTargetStage,
}: ContinentalStandingsPageProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const [view, setView] = useState<StandingsView>(
    initialView ?? "league"
  );
  useEffect(() => {
    if (initialView) setView(initialView);
  }, [initialView]);
  const rules = UCL_LEAGUE_PHASE_RULES;
  const phaseComplete =
    rows.length === rules.teamCount &&
    rows.every((row) => row.played >= rules.matchdayCount);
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

      {view === "round-of-16" ? (
        <ContinentalRoundOf16
          competition={competition}
          rows={rows}
          userClubName={userClubName}
          currentDate={currentDate}
          seasonYear={getSeasonStartYear(currentDate)}
          drawTargetStage={drawTargetStage}
        />
      ) : view === "playoff-bracket" ? (
        <ContinentalPlayoffBracket
          competition={competition}
          rows={rows}
          userClubName={userClubName}
          currentDate={currentDate}
          seasonYear={getSeasonStartYear(currentDate)}
        />
      ) : (
        <StandingsTable
          rows={rows}
          userClubName={userClubName}
          europeanCompetition={competition}
        />
      )}
    </section>
  );
}
