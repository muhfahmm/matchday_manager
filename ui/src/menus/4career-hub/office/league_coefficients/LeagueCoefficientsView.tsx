import { useEffect, useMemo, useState } from "react";
import {
  CAREER_STORAGE_READY_EVENT,
  careerStorage,
} from "../../careerStorage.ts";
import { useTranslation } from "../../../../i18n/useTranslation";
import type { TeamOption } from "../../../2team-picker/TeamPickerScreen";
import type { CupDrawTeamRosterEntry } from "../cup_draw/cupDrawLogic";
import type { EuropeanQualificationEntries } from "../../../../competitionLogic/europe/europeanSlotsLogic";
import {
  ASSOCIATION_COEFFICIENTS_UPDATED_EVENT,
  getEuropeanCoefficientStandings,
  loadArchivedAssociationCoefficientSeasons,
  getAssociationCoefficientRows,
  getAssociationSeasonLabels,
  type ArchivedAssociationCoefficientSeasons,
} from "./associationCoefficients";
import { getRecordedEuropeanFixtureResults } from "../fixtures/fixturesData";
import { LEAGUE_STANDINGS_UPDATED_EVENT } from "../standings/shared/standingsData";

interface LeagueCoefficientsViewProps {
  saveId: string;
  seasonYear: number;
  isSeasonComplete: boolean;
  teams: TeamOption[];
  europeanRoster: CupDrawTeamRosterEntry[];
  qualificationEntries: EuropeanQualificationEntries | null;
}

function formatCoefficient(value: number | null): string {
  return value === null ? "—" : value.toFixed(3);
}

export function LeagueCoefficientsView({
  saveId,
  seasonYear,
  isSeasonComplete,
  teams,
  europeanRoster,
  qualificationEntries,
}: LeagueCoefficientsViewProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const [resultsVersion, setResultsVersion] = useState(0);
  const [history, setHistory] = useState<ArchivedAssociationCoefficientSeasons>(
    {}
  );
  const [historyError, setHistoryError] = useState<string | null>(null);

  useEffect(() => {
    const refresh = () => {
      try {
        setHistory(loadArchivedAssociationCoefficientSeasons(
          careerStorage,
          saveId
        ));
        setHistoryError(null);
      } catch (error) {
        setHistoryError(
          error instanceof Error
            ? error.message
            : "Could not load association coefficient history."
        );
      }
      setResultsVersion((version) => version + 1);
    };
    refresh();
    window.addEventListener(LEAGUE_STANDINGS_UPDATED_EVENT, refresh);
    window.addEventListener(ASSOCIATION_COEFFICIENTS_UPDATED_EVENT, refresh);
    window.addEventListener(CAREER_STORAGE_READY_EVENT, refresh);
    return () => {
      window.removeEventListener(LEAGUE_STANDINGS_UPDATED_EVENT, refresh);
      window.removeEventListener(
        ASSOCIATION_COEFFICIENTS_UPDATED_EVENT,
        refresh
      );
      window.removeEventListener(CAREER_STORAGE_READY_EVENT, refresh);
    };
  }, [saveId]);

  const rows = useMemo(
    () =>
      getAssociationCoefficientRows(
        seasonYear,
        teams,
        europeanRoster,
        qualificationEntries,
        getRecordedEuropeanFixtureResults(),
        history,
        getEuropeanCoefficientStandings(europeanRoster),
        isSeasonComplete
      ),
    [
      seasonYear,
      isSeasonComplete,
      teams,
      europeanRoster,
      qualificationEntries,
      resultsVersion,
      history,
    ]
  );
  const seasonLabels = getAssociationSeasonLabels(seasonYear);
  const currentLabel = seasonLabels[seasonLabels.length - 1];

  return (
    <div className="min-h-0 flex-1 overflow-y-auto rounded-menu border border-hairline bg-surface p-4 text-ink sm:p-6">
      <header className="mb-5">
        <h2 className="text-xl font-extrabold">
          {t.coefficientsTitle ?? "League Coefficients"}
        </h2>
        <p className="mt-1 max-w-3xl text-sm leading-relaxed text-ink-muted">
          {(t.coefficientsSubtitle ??
            "Association rankings are based on the rolling five-season European record. The current season grows as matches are recorded.")?.replace(
            "{season}",
            currentLabel ?? ""
          )}
        </p>
        <p className="mt-2 text-xs text-ink-muted">
          {t.coefficientsScoring ??
            "Match points: win 2, draw 1 (qualifying: 1 and 0.5). League Phase entry and knockout progression add game-model bonuses."}
        </p>
      </header>

      {historyError && (
        <p
          role="alert"
          className="mb-3 rounded-menu border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200"
        >
          {historyError}
        </p>
      )}

      <div className="overflow-x-auto rounded-menu border border-hairline">
        <table className="w-full min-w-[760px] border-collapse text-left text-xs">
          <thead className="sticky top-0 z-10 bg-elevated text-ink-muted">
            <tr>
              <th className="px-3 py-3 font-semibold">{t.coefficientsRank ?? "Rank"}</th>
              <th className="px-3 py-3 font-semibold">{t.coefficientsNation ?? "Association"}</th>
              {seasonLabels.map((label, index) => (
                <th
                  key={label}
                  className={`px-3 py-3 text-right font-semibold ${
                    index === seasonLabels.length - 1 ? "text-accent-bright" : ""
                  }`}
                >
                  {label}
                </th>
              ))}
              <th className="px-3 py-3 text-right font-semibold text-ink">
                {t.coefficientsTotal ?? "5-season total"}
              </th>
              <th className="px-3 py-3 text-right font-semibold">
                {t.coefficientsClubs ?? "Clubs"}
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.country}
                className="border-t border-hairline/70 odd:bg-canvas/30 hover:bg-accent/5"
              >
                <td className="px-3 py-2.5 font-bold tabular-nums">{row.rank}</td>
                <td className="px-3 py-2.5 font-semibold">{row.country}</td>
                {row.seasons.map((value, index) => (
                  <td
                    key={`${row.country}-${seasonLabels[index]}`}
                    className={`px-3 py-2.5 text-right tabular-nums ${
                      index === row.seasons.length - 1
                        ? "font-semibold text-accent-bright"
                        : "text-ink-muted"
                    }`}
                  >
                    {formatCoefficient(value)}
                  </td>
                ))}
                <td className="px-3 py-2.5 text-right font-bold tabular-nums">
                  {row.total.toFixed(3)}
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums text-ink-muted">
                  {row.participatingClubs || "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-xs leading-relaxed text-ink-muted">
        {t.coefficientsFooter ??
          "Historical columns use the supplied reference figures. The current-season column stays blank until a European match result is recorded, then updates from the participating clubs' average."}
      </p>
    </div>
  );
}
