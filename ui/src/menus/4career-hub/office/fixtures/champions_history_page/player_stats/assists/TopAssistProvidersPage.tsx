import { getActiveLang, useTranslation } from "../../../../../../../i18n/useTranslation";
import { BackButton } from "../../../../../shared/HubCards";
import type { AggregatedPlayerStats } from "../../../../player_stats/playerStatsLogic";

interface TopAssistProvidersPageProps {
  competitionName: string;
  seasonYear: number;
  leaders: AggregatedPlayerStats[];
  loading: boolean;
  error: string | null;
  onBack: () => void;
  onShowGoals: () => void;
}

export function TopAssistProvidersPage({
  competitionName,
  seasonYear,
  leaders,
  loading,
  error,
  onBack,
  onShowGoals,
}: TopAssistProvidersPageProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const locale = getActiveLang() === "id" ? "id-ID" : "en-GB";
  const season = `${seasonYear}/${String(seasonYear + 1).slice(-2)}`;

  return (
    <div className="flex min-h-0 flex-col gap-3">
      <BackButton
        label={t.seasonChampionsTitle ?? "Season Champions"}
        onClick={onBack}
      />
      <section className="min-h-0 flex-1 overflow-y-auto rounded-menu border border-hairline bg-surface p-4">
        <div className="mb-4 border-b border-hairline pb-3">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-ink">
            {t.playerStatsAssists ?? "Assists"}
          </h2>
          <p className="mt-1 text-sm font-bold text-accent-bright">
            {competitionName}
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            {t.seasonLabel ?? "Season"} {season}
          </p>
        </div>

        <div className="mb-4 flex gap-2" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected="false"
            onClick={onShowGoals}
            className="rounded-menu border border-hairline bg-elevated px-3 py-1.5 text-xs font-semibold text-ink-muted hover:border-accent"
          >
            {t.playerStatsGoals ?? "Goals"}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected="true"
            className="rounded-menu border border-accent bg-accent px-3 py-1.5 text-xs font-bold text-canvas"
          >
            {t.playerStatsAssists ?? "Assists"}
          </button>
        </div>

        {error && (
          <p className="mb-3 rounded-menu border border-red-400/30 bg-red-500/10 p-3 text-xs text-red-200" role="alert">
            {error}
          </p>
        )}
        {loading ? (
          <p className="py-8 text-center text-sm text-ink-muted" role="status">
            {t.playerMatchStatsLoading ?? "Loading player statistics…"}
          </p>
        ) : leaders.length === 0 ? (
          <p className="rounded-menu border border-dashed border-hairline p-8 text-center text-sm text-ink-muted">
            {t.playerStatsNoCompetitionAssists ??
              "No assist statistics are recorded for this competition and season."}
          </p>
        ) : (
          <ol className="flex flex-col gap-2">
            {leaders.map((leader, index) => (
              <li
                key={leader.player.id}
                className="flex items-center justify-between gap-3 rounded-menu border border-hairline bg-elevated/50 p-3"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent/15 text-sm font-extrabold text-accent-bright">
                    {index + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-ink">
                      {leader.player.name}
                    </p>
                    <p className="text-[10px] text-ink-muted">
                      {leader.player.position} · {leader.appearances}{" "}
                      {t.playerStatsApps ?? "Apps"}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 text-xl font-extrabold tabular text-emerald-300">
                  {leader.assists.toLocaleString(locale)}
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
