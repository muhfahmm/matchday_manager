import { useTranslation } from "../../../i18n/useTranslation";

export function FixturesTab() {
  const t = useTranslation("career-hub");

  return (
    <section className="rounded-menu border border-hairline bg-surface p-5">
      <h2 className="mb-2 text-sm font-bold text-accent-bright">{t.fixtures}</h2>
      <p className="text-xs text-ink-muted">{t.nextMatchEmpty}</p>
    </section>
  );
}
