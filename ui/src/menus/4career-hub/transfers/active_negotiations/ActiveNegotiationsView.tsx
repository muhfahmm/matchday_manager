import { useTranslation } from "../../../../i18n/useTranslation";

export function ActiveNegotiationsView() {
 const t=useTranslation("career-hub") as unknown as Record<string,string>;
  return (
    <section className="rounded-menu border border-hairline bg-surface p-5">
      <h2 className="mb-3 border-b border-hairline pb-3 text-sm font-bold text-accent-bright">
        {t.trNegotiations ?? "Active Negotiations"}
      </h2>
      <p className="text-xs text-ink-muted">
        {t.activeNegotiationsEmpty ?? "No active incoming or outgoing transfer negotiations at the moment."}
      </p>
    </section>
  );
}
