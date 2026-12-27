import { useTranslation } from "../../../../i18n/useTranslation";

export function MyCareerView() {
  const t = useTranslation("career-hub") as unknown as Record<string,string>;
  return (
    <section className="rounded-menu border border-hairline bg-surface p-5">
      <h2 className="mb-3 border-b border-hairline pb-3 text-sm font-bold text-accent-bright">
        {t.myCareerTitle ?? "My Career"}
      </h2>
      <p className="text-xs text-ink-muted">
        {t.myCareerEmpty ?? "Look back at what you've achieved so far. Your trophies, stats, and records will appear here."}
      </p>
    </section>
  );
}
