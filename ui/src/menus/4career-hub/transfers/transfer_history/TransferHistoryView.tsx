import { useMemo, useState } from "react";
import { useTranslation } from "../../../../i18n/useTranslation";
import type { TransferRecord } from "../transferStore";

type HistoryFilter = "all" | "incoming" | "outgoing" | "loans" | "failed";

interface TransferHistoryViewProps {
  history: TransferRecord[];
}

function formatFee(value: number): string {
  return `€${new Intl.NumberFormat(undefined, {
    maximumFractionDigits: 0,
  }).format(value)}`;
}

export function TransferHistoryView({ history }: TransferHistoryViewProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const [filter, setFilter] = useState<HistoryFilter>("all");
  const filteredHistory = useMemo(
    () =>
      history.filter((record) => {
        if (filter === "incoming") return record.direction === "incoming";
        if (filter === "outgoing") return record.direction === "outgoing";
        if (filter === "loans") return record.kind === "loan";
        if (filter === "failed") return record.status !== "completed";
        return true;
      }),
    [filter, history]
  );
  const filters: { id: HistoryFilter; label: string }[] = [
    { id: "all", label: t.transferFilterAll ?? "All" },
    { id: "incoming", label: t.transferFilterIncoming ?? "Incoming" },
    { id: "outgoing", label: t.transferFilterOutgoing ?? "Outgoing" },
    { id: "loans", label: t.transferFilterLoans ?? "Loans" },
    { id: "failed", label: t.transferFilterFailed ?? "Failed" },
  ];

  return (
    <section className="rounded-menu border border-hairline bg-surface p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-3">
        <h2 className="text-sm font-bold text-accent-bright">
          {t.trHistory ?? "Transfer History"}
        </h2>
        <label className="sr-only" htmlFor="transfer-history-filter">
          {t.transferHistoryFilter ?? "Filter history"}
        </label>
        <select
          id="transfer-history-filter"
          value={filter}
          onChange={(event) => setFilter(event.target.value as HistoryFilter)}
          className="rounded-menu border border-hairline bg-elevated px-3 py-2 text-xs text-ink"
        >
          {filters.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
      {filteredHistory.length === 0 ? (
        <p className="rounded-menu border border-dashed border-hairline p-4 text-xs text-ink-muted">
          {history.length === 0
            ? t.historyEmpty ?? "Transfer history will appear here."
            : t.transferNoHistoryMatch ?? "No transfers match this filter."}
        </p>
      ) : (
        <ul className="space-y-2">
          {filteredHistory.map((record) => (
            <li
              key={record.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-menu border border-hairline bg-elevated p-3"
            >
              <div>
                <p className="text-xs font-bold text-ink">
                  {record.player.name}
                  {record.kind === "contract" && (
                    <span className="ml-2 font-normal text-ink-muted">
                      {t.transferRenewal ?? "Contract renewal"}
                    </span>
                  )}
                </p>
                <p className="mt-1 text-[11px] text-ink-muted">
                  {record.fromClubName} → {record.toClubName} · {record.date}
                  {record.loanUntil
                    ? ` · ${t.transferReturns ?? "Returns"} ${record.loanUntil}`
                    : ""}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs font-semibold text-ink">
                  {record.kind === "contract"
                    ? t.transferNoFee ?? "No fee"
                    : formatFee(record.fee)}
                </p>
                <p
                  className={`mt-1 text-[11px] font-semibold ${
                    record.status === "completed"
                      ? "text-emerald-300"
                      : "text-amber-200"
                  }`}
                >
                  {t[`transferRecord_${record.status}`] ?? record.status}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-4 text-[11px] text-ink-muted">
        {t.transferFinanceNotBooked ??
          "Transfer fees are recorded in this career only and are not posted to club finances."}
      </p>
    </section>
  );
}
