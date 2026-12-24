import { useTranslation } from "../../../i18n/useTranslation";

export function OfficeTab() {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;

  return (
    <section className="rounded-menu border border-hairline bg-surface p-5">
      <h2 className="mb-4 border-b border-hairline pb-3 text-sm font-bold text-accent-bright">
        {t.office ?? "Office"}
      </h2>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <div className="rounded-menu border border-hairline bg-elevated p-4">
          <div className="text-xs font-bold text-ink">
            {t.officeBoard ?? "Board & Expectations"}
          </div>
          <p className="mt-1 text-xs text-ink-muted">B+ (78%)</p>
        </div>
        <div className="rounded-menu border border-hairline bg-elevated p-4">
          <div className="text-xs font-bold text-ink">
            {t.officeStaff ?? "Coaching Staff"}
          </div>
          <p className="mt-1 text-xs text-ink-muted">0 / 10 Staff</p>
        </div>
        <div className="rounded-menu border border-hairline bg-elevated p-4">
          <div className="text-xs font-bold text-ink">
            {t.officeFinances ?? "Club Finances"}
          </div>
          <p className="mt-1 text-xs text-ink-muted">Secure</p>
        </div>
      </div>
    </section>
  );
}
