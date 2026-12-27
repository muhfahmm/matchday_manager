import { useTranslation } from "../../../../i18n/useTranslation";

export function YouthScoutsView() {
  const t=useTranslation("career-hub") as unknown as Record<string,string>;
  return (
    <section className="rounded-menu border border-hairline bg-surface p-5">
      <h2 className="mb-3 border-b border-hairline pb-3 text-sm font-bold text-accent-bright">
        {t.acadScouts ?? "Youth Scouts"}
      </h2>
      <p className="text-xs text-ink-muted">
        {t.youthScoutsEmpty ?? "Assign youth scouts to discover high-potential academy players."}
      </p>
    </section>
  );
}
