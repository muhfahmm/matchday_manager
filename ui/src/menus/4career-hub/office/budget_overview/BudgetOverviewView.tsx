import { useTranslation } from "../../../../i18n/useTranslation";

export function BudgetOverviewView() {
  const t = useTranslation("career-hub") as unknown as Record<string,string>;
  return (
    <section className="rounded-menu border border-hairline bg-surface p-5">
      <h2 className="mb-3 border-b border-hairline pb-3 text-sm font-bold text-accent-bright">
        {t.budgetTitle ?? "Budget Overview"}
      </h2>
      <p className="text-xs text-ink-muted">
        {t.budgetView ?? "View your current transfer budget, wage allocation, and seasonal spending."}
      </p>
    </section>
  );
}
