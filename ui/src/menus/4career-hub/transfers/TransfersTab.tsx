import { useState } from "react";
import { useTranslation } from "../../../i18n/useTranslation";
import { BackButton, HubGrid } from "../shared/HubCards";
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
        <BackButton label={t.transfers ?? "Transfers"} onClick={() => setSection("hub")} />
        {section === "negotiations" && <ActiveNegotiationsView />}
        {section === "lists" && <TransferListsView />}
        {section === "contracts" && <ContractsClausesView />}
        {section === "history" && <TransferHistoryView />}
      </div>
    );
  }

  return (
    <HubGrid<Exclude<TransferSection, "hub">>
      onOpen={setSection}
      cards={[
        {
          id: "negotiations",
          title: t.trNegotiations ?? "Active Negotiations",
          tag: t.latestOffer ?? "Latest Outgoing Offer",
          desc: t.noNegotiations ?? "No Negotiations",
          action: t.openNegotiations ?? "Open Negotiations",
        },
        {
          id: "lists",
          title: t.trLists ?? "Lists",
          tag: t.shortList ?? "Short List",
          desc: "0 Shortlisted Targets",
          action: t.openLists ?? "Open Lists",
        },
        {
          id: "contracts",
          title: t.trContracts ?? "Contract & Clauses",
          tag: t.contracts ?? "Contracts",
          desc: t.manageDeals ?? "Manage Expiring Deals & Clauses",
          action: t.openContracts ?? "Open Contracts",
        },
        {
          id: "history",
          title: t.trHistory ?? "Transfer History",
          tag: t.worldTransfers ?? "World Transfers",
          desc: t.historyDesc ?? "Check out the latest transfers across the world.",
          action: t.openHistory ?? "Open History",
        },
      ]}
    />
  );
}
