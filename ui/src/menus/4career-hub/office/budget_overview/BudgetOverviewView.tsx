import { useTranslation } from "../../../../i18n/useTranslation";

interface BudgetOverviewProps {
  transferBudget?: string;
  wageAllocation?: string;
  seasonSpending?: string;
}

export function BudgetOverviewView({
  transferBudget,
  wageAllocation,
  seasonSpending,
}: BudgetOverviewProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const stats = [
    { label: t.transferBudget ?? "Transfer budget", value: transferBudget },
    { label: t.wageAllocation ?? "Wage allocation", value: wageAllocation },
    { label: t.seasonSpending ?? "Season spending", value: seasonSpending },
  ];

  return (
    <section className="rounded-menu border border-hairline bg-surface p-5">
      <h2 className="border-b border-hairline pb-3 text-sm font-bold text-accent-bright">
        {t.budgetTitle ?? "Budget Overview"}
      </h2>
      <p className="mt-3 max-w-prose text-xs leading-relaxed text-ink-muted">
        {t.budgetView ?? "View your current transfer budget, wage allocation, and seasonal spending."}
      </p>
      <dl className="mt-4 grid gap-3 sm:grid-cols-3">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-menu border border-hairline bg-elevated p-4">
            <dt className="text-[11px] text-ink-muted">{stat.label}</dt>
            <dd className="tabular mt-1 text-2xl font-extrabold text-ink">{stat.value ?? "—"}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}