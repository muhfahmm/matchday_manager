import { useTranslation } from "../../../../i18n/useTranslation";

export function PlayerStatsView() {
  const t = useTranslation("career-hub") as unknown as Record<string,string>;
  return (
    <section className="rounded-menu border border-hairline bg-surface p-5">
      <h2 className="mb-3 border-b border-hairline pb-3 text-sm font-bold text-accent-bright">
        {t.playerStatsTitle ?? "Player Stats"}
      </h2>
      <p className="text-xs text-ink-muted">
        {t.playerStatsUnavailable ?? "Statistics aren't available yet as no tournament has started. Check back later for in-depth player stats."}
      </p>
    </section>
  );
}
