import { useTranslation } from "../../../i18n/useTranslation";

export function StandingsTab() {
  const t = useTranslation("career-hub");

  return (
    <section className="rounded-menu border border-hairline bg-surface p-5">
      <h2 className="mb-2 text-sm font-bold text-accent-bright">{t.standings}</h2>
      <p className="text-xs text-ink-muted">League table will appear once matchday 1 begins.</p>
    </section>
  );
}
