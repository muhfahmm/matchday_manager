import { useMemo, useState } from "react";
import { useTranslation } from "../../../i18n/useTranslation";
import type { TeamOption } from "../../2team-picker/TeamPickerScreen";
import type { PlayerRow } from "../home/HomeTab";
import type { InjuryWorldState } from "../squad/logic/injuries_logic/types";
import type { StaminaWorldState } from "../squad/logic/stamina_logic/types";
import { BackButton, HubGrid } from "../shared/HubCards";
import { ActiveNegotiationsView } from "./active_negotiations/ActiveNegotiationsView";
import { TransferListsView } from "./lists/TransferListsView";
import { PlayerSearchView } from "./player_search/PlayerSearchView";
import {
  ContractsClausesView,
  getRenewalCandidates,
} from "./contracts_clauses/ContractsClausesView";
import { TransferHistoryView } from "./transfer_history/TransferHistoryView";
import {
  completeNegotiation,
  counterNegotiation,
  createNegotiation,
  closeNegotiation,
  getTransferWindow,
  getContractExpiryDate,
  proceedToContract,
  renewPlayerContract,
  saveNegotiationTerms,
  setListedPlayer,
  OBJECTIVES_TRANSFER_UPDATED_EVENT,
  type StartNegotiationInput,
  type TransferCareerStore,
  type TransferListCategory,
} from "./transferStore";

type TransferSection =
  | "hub"
  | "negotiations"
  | "lists"
  | "player_search"
  | "contracts"
  | "history";

interface TransfersTabProps {
  saveId: string;
  team: TeamOption;
  clubs: TeamOption[];
  players: PlayerRow[];
  currentDate: string;
  careerStartDate: string;
  transferStore: TransferCareerStore;
  transferStoreError: string | null;
  updateTransferStore: (
    update: (current: TransferCareerStore) => TransferCareerStore
  ) => boolean;
  clearTransferStoreError: () => void;
  injuryWorldState?: InjuryWorldState | null;
  staminaWorldState?: StaminaWorldState | null;
}

export function TransfersTab({
  saveId,
  team,
  clubs,
  players,
  currentDate,
  careerStartDate,
  transferStore: store,
  transferStoreError: error,
  updateTransferStore: update,
  clearTransferStoreError: clearError,
  injuryWorldState,
  staminaWorldState,
}: TransfersTabProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const [section, setSection] = useState<TransferSection>("hub");
  const transferWindow = getTransferWindow(currentDate);
  const availableClubs = [
    team,
    ...clubs.filter((club) => club.id !== team.id),
  ];
  const currentContracts = useMemo(
    () => {
      const signedPlayerIds = new Set(
        store.history
          .filter(
            (record) =>
              record.status === "completed" && record.toClubId === team.id
          )
          .map((record) => record.playerId)
      );
      return Object.fromEntries(
        Object.values(store.contracts)
          .filter(
            (contract) =>
              contract.clubId === team.id &&
              signedPlayerIds.has(contract.playerId)
          )
          .map((contract) => [
            contract.playerId,
            {
              ...contract,
              expiresAt:
                contract.expiresAt ??
                getContractExpiryDate(contract.updatedAt, contract.years),
              contractSource: "renewed" as const,
            },
          ])
      );
    },
    [store.contracts, store.history, team.id]
  );
  const renewalCandidateCount = getRenewalCandidates(
    players,
    currentDate,
    currentContracts
  ).length;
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
            injuryWorldState={injuryWorldState}
            staminaWorldState={staminaWorldState}
            onProceed={(id) => run((current) => proceedToContract(current, id))}
            onCounter={(id, fee) =>
              run((current) => counterNegotiation(current, id, fee, currentDate))
            }
            onClose={(id, status) =>
              run((current) =>
                closeNegotiation(current, id, status, currentDate)
              )
            }
            onOpenContracts={() => setSection("contracts")}
          />
        )}
        {section === "lists" && (
          <TransferListsView
            team={team}
            clubs={availableClubs}
            listItems={store.lists}
            negotiations={store.negotiations}
            history={store.history}
            currentDate={currentDate}
            onList={listPlayer}
            onStartNegotiation={startNegotiation}
            onOpenNegotiations={() => {
              clearError();
              setSection("negotiations");
            }}
          />
        )}
        {section === "player_search" && (
          <PlayerSearchView
            saveId={saveId}
            team={team}
            clubs={availableClubs}
            listItems={store.lists}
            careerStartDate={careerStartDate}
            currentDate={currentDate}
            onShortlist={(entry, listed) =>
              listPlayer(entry, "shortlist", listed)
            }
          />
        )}
        {section === "contracts" && (
          <ContractsClausesView
            team={team}
            players={players}
            currentDate={currentDate}
            negotiations={store.negotiations}
            injuryWorldState={injuryWorldState}
            staminaWorldState={staminaWorldState}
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
            value: String(
              store.negotiations.filter(
                (negotiation) => negotiation.status !== "contract_pending"
              ).length
            ),
          },
          {
            id: "lists",
            title: t.transferShortlist ?? "Shortlist",
            tag: t.transferShortlistTag ?? "Shortlist",
            desc:
              t.transferListsCard ??
              "Review players added from Search Player.",
            action: t.transferOpenShortlist ?? "Open Shortlist",
            value: String(store.lists.length),
          },
          {
            id: "player_search",
            title: t.transferSearchTitle ?? "Search Player",
            tag: t.transferSearchTag ?? "Scouting",
            desc:
              t.transferSearchDescription ??
              "Find players by club, position, rating, and age.",
            action: t.transferSearchAction ?? "Search Players",
          },
          {
            id: "contracts",
            title: t.trContracts ?? "Contract & Clauses",
            tag: t.contracts ?? "Contracts",
            desc: t.manageDeals ?? "Prepare terms, clauses, and renewals.",
            action: t.openContracts ?? "Open Contracts",
            value: String(renewalCandidateCount),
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
