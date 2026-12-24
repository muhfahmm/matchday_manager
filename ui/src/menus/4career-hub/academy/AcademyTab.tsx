import { useTranslation } from "../../../i18n/useTranslation";

export function AcademyTab() {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;

  return (
    <section className="rounded-menu border border-hairline bg-surface p-5">
      <h2 className="mb-4 border-b border-hairline pb-3 text-sm font-bold text-accent-bright">
        {t.academy ?? "Academy"}
      </h2>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <div className="rounded-menu border border-hairline bg-elevated p-4">
          <div className="text-xs font-bold text-ink">
            {t.academyIntake ?? "Youth Intake"}
          </div>
          <p className="mt-1 text-xs text-ink-muted">March 2027</p>
        </div>
        <div className="rounded-menu border border-hairline bg-elevated p-4">
          <div className="text-xs font-bold text-ink">
            {t.academyU21 ?? "U-21 & U-18 Squad"}
          </div>
          <p className="mt-1 text-xs text-ink-muted">0 Prospects</p>
        </div>
        <div className="rounded-menu border border-hairline bg-elevated p-4">
          <div className="text-xs font-bold text-ink">
            {t.academyFacilities ?? "Academy Facilities"}
          </div>
          <p className="mt-1 text-xs text-ink-muted">Tier 1</p>
        </div>
      </div>
    </section>
  );
}
