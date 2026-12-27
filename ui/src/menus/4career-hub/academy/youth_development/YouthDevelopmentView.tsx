import { useTranslation } from "../../../../i18n/useTranslation";

export function YouthDevelopmentView() {
  const t = useTranslation("career-hub") as unknown as Record<string,string>;
  return (
    <section className="rounded-menu border border-hairline bg-surface p-5">
      <h2 className="mb-3 border-b border-hairline pb-3 text-sm font-bold text-accent-bright">
        {t.acadDevelopment ?? "Youth Development Plan"}
      </h2>
      <p className="text-xs text-ink-muted">
        {t.youthDevelopmentEmpty ?? "Track individual growth plans and ETA for your academy players."}
      </p>
    </section>
  );
}
