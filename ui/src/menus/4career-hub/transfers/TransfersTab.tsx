import { useMemo, useState } from "react";
import { useTranslation } from "../../../i18n/useTranslation";
import type { TeamOption } from "../../2team-picker/TeamPickerScreen";
import type { PlayerRow } from "../home/HomeTab";
import { BackButton, HubGrid } from "../shared/HubCards";
import { ActiveNegotiationsView } from "./active_negotiations/ActiveNegotiationsView";
import { TransferListsView } from "./lists/TransferListsView";
import { ContractsClausesView } from "./contracts_clauses/ContractsClausesView";
import { TransferHistoryView } from "./transfer_history/TransferHistoryView";
import {
  completeNegotiation,
  counterNegotiation,
  createNegotiation,
  closeNegotiation,
  getTransferWindow,
  proceedToContract,
  renewPlayerContract,
  saveNegotiationTerms,
  setListedPlayer,
  useTransferCareerStore,
  OBJECTIVES_TRANSFER_UPDATED_EVENT,
  type StartNegotiationInput,
  type TransferListCategory,
} from "./transferStore";

type TransferSection =
  | "hub"
  | "negotiations"
  | "lists"
  | "contracts"
  | "history";

interface TransfersTabProps {
  saveId: string;
  team: TeamOption;
  clubs: TeamOption[];
  players: PlayerRow[];
  currentDate: string;
}

export function TransfersTab({
  saveId,
  team,
  clubs,
  players,
  currentDate,
}: TransfersTabProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const [section, setSection] = useState<TransferSection>("hub");
  const { store, error, update } = useTransferCareerStore(saveId);
  const transferWindow = getTransferWindow(currentDate);
  const availableClubs = [
    team,
    ...clubs.filter((club) => club.id !== team.id),
  ];
  const currentContracts = useMemo(
    () =>
      Object.fromEntries(
        Object.values(store.contracts)
          .filter((contract) => contract.clubId === team.id)
          .map((contract) => [contract.playerId, contract])
      ),
    [store.contracts, team.id]
  );
  const run = (
    mutation: (current: typeof store) => typeof store,
    objectiveUpdate = false
  ) => {
    const saved = update(mutation);
    if (saved && objectiveUpdate) {
      window.dispatchEvent(new Event(OBJECTIVES_TRANSFER_UPDATED_EVENT));
    }
    return saved;
  };
  const startNegotiation = (input: StartNegotiationInput) =>
    run((current) => createNegotiation(current, input));
  const listPlayer = (
    entry: { player: PlayerRow; clubId: string; clubName: string },
    category: TransferListCategory,
    listed: boolean
  ) =>
    run((current) => setListedPlayer(current, entry, category, listed));

  const windowStatus = (
    <div
      className={`rounded-menu border px-4 py-3 text-xs ${
        transferWindow
          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
          : "border-amber-500/30 bg-amber-500/10 text-amber-200"
      }`}
    >
      <span className="font-bold">
        {transferWindow
          ? t.transferWindowOpen ?? "Transfer window open"
          : t.transferWindowClosed ?? "Transfer window closed"}
      </span>
      {transferWindow && (
        <span className="ml-2">
          {(t.transferWindowCloses ?? "Closes {date}").replace(
            "{date}",
            transferWindow.closesOn
          )}
        </span>
      )}
      {!transferWindow && (
        <span className="ml-2">
          {t.transferWindowSchedule ??
            "Negotiations can be started during July–August and January."}
        </span>
      )}
    </div>
  );

  if (section !== "hub") {
    return (
      <div className="flex flex-col gap-3">
        <BackButton
          label={t.transfers ?? "Transfers"}
          onClick={() => setSection("hub")}
        />
        {windowStatus}
        {error && (
          <p role="alert" className="rounded-menu border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200">
            {t.transferStoreError ?? "Transfer data could not be loaded or saved."} {error}
          </p>
        )}
        {section === "negotiations" && (
          <ActiveNegotiationsView
            negotiations={store.negotiations}
            onProceed={(id) => run((current) => proceedToContract(current, id))}
            onCounter={(id, fee) =>
              run((current) => counterNegotiation(current, id, fee, currentDate))
            }
            onClose={(id, status) =>
              run((current) =>
                closeNegotiation(current, id, status, currentDate)
              )
            }
          />
        )}
        {section === "lists" && (
          <TransferListsView
            saveId={saveId}
            team={team}
            clubs={availableClubs}
            players={players}
            listItems={store.lists}
            transferStore={store}
            currentDate={currentDate}
            onList={listPlayer}
            onStartNegotiation={startNegotiation}
          />
        )}
        {section === "contracts" && (
          <ContractsClausesView
            team={team}
            players={players}
            negotiations={store.negotiations}
            contractOverrides={currentContracts}
            onSaveTerms={(id, terms) =>
              run((current) => saveNegotiationTerms(current, id, terms))
            }
            onComplete={(id) => {
              const saved = run(
                (current) => completeNegotiation(current, id, currentDate),
                true
              );
              return saved;
            }}
            onRenew={(entry, terms) =>
              run((current) =>
                renewPlayerContract(current, entry, terms, currentDate)
              )
            }
          />
        )}
        {section === "history" && (
          <TransferHistoryView history={store.history} />
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {windowStatus}
      {error && (
        <p role="alert" className="rounded-menu border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200">
          {t.transferStoreError ?? "Transfer data could not be loaded or saved."} {error}
        </p>
      )}
      <HubGrid<Exclude<TransferSection, "hub">>
        onOpen={setSection}
        cards={[
          {
            id: "negotiations",
            title: t.trNegotiations ?? "Active Negotiations",
            tag: t.transferLiveDeals ?? "Live deals",
            desc: t.noNegotiations ?? "Negotiations and offers awaiting action.",
            action: t.openNegotiations ?? "Open Negotiations",
            value: String(store.negotiations.length),
          },
          {
            id: "lists",
            title: t.trLists ?? "Lists",
            tag: t.shortList ?? "Shortlist",
            desc: t.transferListsCard ?? "Players listed for sale, loan, or follow-up.",
            action: t.openLists ?? "Open Lists",
            value: String(store.lists.length),
          },
          {
            id: "contracts",
            title: t.trContracts ?? "Contract & Clauses",
            tag: t.contracts ?? "Contracts",
            desc: t.manageDeals ?? "Prepare terms, clauses, and renewals.",
            action: t.openContracts ?? "Open Contracts",
            value: String(
              store.negotiations.filter(
                (negotiation) => negotiation.status === "contract_pending"
              ).length
            ),
          },
          {
            id: "history",
            title: t.trHistory ?? "Transfer History",
            tag: t.worldTransfers ?? "Career transactions",
            desc: t.historyDesc ?? "Review completed and closed deals.",
            action: t.openHistory ?? "Open History",
            value: String(store.history.length),
          },
        ]}
      />
    </div>
  );
}
