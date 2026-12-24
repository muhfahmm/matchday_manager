import { useState } from "react";
import { useTranslation } from "../../../i18n/useTranslation";
import { ActiveNegotiationsView } from "./active_negotiations/ActiveNegotiationsView";
import { TransferListsView } from "./lists/TransferListsView";
import { ContractsClausesView } from "./contracts_clauses/ContractsClausesView";
import { TransferHistoryView } from "./transfer_history/TransferHistoryView";

type TransferSection =
  | "hub"
  | "negotiations"
  | "lists"
  | "contracts"
  | "history";

export function TransfersTab() {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const [section, setSection] = useState<TransferSection>("hub");

  if (section !== "hub") {
    return (
      <div className="flex flex-col gap-3">
        <div>
          <button
            type="button"
            onClick={() => setSection("hub")}
            className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3 py-1.5 text-xs font-semibold text-ink hover:border-accent"
          >
            ← {t.transfers ?? "Transfers"}
          </button>
        </div>
        {section === "negotiations" && <ActiveNegotiationsView />}
        {section === "lists" && <TransferListsView />}
        {section === "contracts" && <ContractsClausesView />}
        {section === "history" && <TransferHistoryView />}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
      <button
        type="button"
        onClick={() => setSection("negotiations")}
        className="flex cursor-pointer flex-col justify-between rounded-panel border border-hairline bg-surface p-6 text-left transition hover:border-accent hover:bg-elevated/40"
      >
        <div className="text-center">
          <h3 className="text-lg font-extrabold text-ink">
            {t.trNegotiations ?? "Active Negotiations"}
          </h3>
          <p className="mt-1 text-xs font-semibold text-emerald-400">
            Latest Outgoing Offer
          </p>
        </div>
        <div className="my-8 text-center text-xs text-ink-muted">
          No Negotiations
        </div>
        <div className="text-center text-xs font-bold text-accent-bright">
          Open Negotiations →
        </div>
      </button>

      <button
        type="button"
        onClick={() => setSection("lists")}
        className="flex cursor-pointer flex-col justify-between rounded-panel border border-hairline bg-surface p-6 text-left transition hover:border-accent hover:bg-elevated/40"
      >
        <div className="text-center">
          <h3 className="text-lg font-extrabold text-ink">
            {t.trLists ?? "Lists"}
          </h3>
          <p className="mt-1 text-xs font-semibold text-emerald-400">
            Short List
          </p>
        </div>
        <div className="my-8 text-center text-xs text-ink-muted">
          0 Shortlisted Targets
        </div>
        <div className="text-center text-xs font-bold text-accent-bright">
          Open Lists →
        </div>
      </button>

      <button
        type="button"
        onClick={() => setSection("contracts")}
        className="flex cursor-pointer flex-col justify-between rounded-panel border border-hairline bg-surface p-6 text-left transition hover:border-accent hover:bg-elevated/40"
      >
        <div className="text-center">
          <h3 className="text-lg font-extrabold text-ink">
            {t.trContracts ?? "Contract & Clauses"}
          </h3>
          <p className="mt-1 text-xs font-semibold text-emerald-400">
            Contracts
          </p>
        </div>
        <div className="my-8 text-center text-xs text-ink-muted">
          Manage Expiring Deals &amp; Clauses
        </div>
        <div className="text-center text-xs font-bold text-accent-bright">
          Open Contracts →
        </div>
      </button>

      <button
        type="button"
        onClick={() => setSection("history")}
        className="flex cursor-pointer flex-col justify-between rounded-panel border border-hairline bg-surface p-6 text-left transition hover:border-accent hover:bg-elevated/40"
      >
        <div className="text-center">
          <h3 className="text-lg font-extrabold text-ink">
            {t.trHistory ?? "Transfer History"}
          </h3>
          <p className="mt-1 text-xs font-semibold text-emerald-400">
            World Transfers
          </p>
        </div>
        <p className="my-8 text-center text-xs leading-relaxed text-ink-muted">
          Check out the latest transfers across the world.
        </p>
        <div className="text-center text-xs font-bold text-accent-bright">
          Open History →
        </div>
      </button>
    </div>
  );
}
