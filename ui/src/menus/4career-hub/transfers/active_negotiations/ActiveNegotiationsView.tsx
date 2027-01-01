import { useState } from "react";
import { useTranslation } from "../../../../i18n/useTranslation";
import type {
  NegotiationStatus,
  TransferNegotiation,
} from "../transferStore";
import {
  getPlayerAvailableStamina,
  getPlayerInjuryState,
  type InjuryWorldState,
} from "../../squad/logic/injuries_logic";
import { getStaminaRiskBand } from "../../squad/logic/stamina_logic";
import type { StaminaWorldState } from "../../squad/logic/stamina_logic/types";

interface ActiveNegotiationsViewProps {
  negotiations: TransferNegotiation[];
  onProceed: (id: string) => void;
  onCounter: (id: string, fee: number) => void;
  onClose: (id: string, status: "rejected" | "withdrawn") => void;
  onOpenContracts: () => void;
  injuryWorldState?: InjuryWorldState | null;
  staminaWorldState?: StaminaWorldState | null;
}

type NegotiationGroupId = "purchases" | "incoming" | "contracts";

function formatFee(value: number): string {
  return `€${new Intl.NumberFormat(undefined, {
    maximumFractionDigits: 0,
  }).format(value)}`;
}

function statusLabel(
  status: NegotiationStatus,
  t: Record<string, string>
): string {
  return t[`transferStatus_${status}`] ?? status;
}

function NegotiationCard({
  negotiation,
  onProceed,
  onCounter,
  onClose,
  onOpenContracts,
  injuryStatus,
}: {
  negotiation: TransferNegotiation;
  onProceed: () => void;
  onCounter: (fee: number) => void;
  onClose: (status: "rejected" | "withdrawn") => void;
  onOpenContracts: () => void;
  injuryStatus?: string;
}) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const [counterFee, setCounterFee] = useState(String(negotiation.fee));
  const counterValue = Number(counterFee);
  const isIncoming = negotiation.direction === "incoming";

  return (
    <article className="rounded-menu border border-hairline bg-elevated p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-ink">{negotiation.player.name}</h3>
          <p className="mt-1 text-xs text-ink-muted">
            {negotiation.kind === "loan"
              ? t.transferLoan ?? "Loan"
              : t.transferPermanent ?? "Permanent transfer"}
            {" · "}
            {negotiation.fromClubName} → {negotiation.toClubName}
          </p>
        </div>
        <span className="rounded-full border border-accent/30 bg-accent/10 px-2.5 py-1 text-[11px] font-semibold text-accent-bright">
          {statusLabel(negotiation.status, t)}
        </span>
      </div>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-ink-muted">
        <span>
          {t.transferOfferFee ?? "Offer"}: {formatFee(negotiation.fee)}
        </span>
        <span>
          {t.transferDeadline ?? "Window deadline"}: {negotiation.expiresAt}
        </span>
      </div>
      {injuryStatus && (
        <p className="mt-2 text-xs font-semibold text-amber-200">
          {(t.medicalStatus ?? "Medical status")}: {injuryStatus}
        </p>
      )}
      <div className="mt-4 flex flex-wrap items-end gap-2">
        {negotiation.status !== "contract_pending" && (
          <>
            <label className="flex flex-col gap-1 text-[11px] text-ink-muted">
              {t.transferCounterFee ?? "Counteroffer (€)"}
              <input
                type="number"
                min="0"
                step="50000"
                value={counterFee}
                onChange={(event) => setCounterFee(event.target.value)}
                className="w-40 rounded-menu border border-hairline bg-surface px-2 py-1.5 text-xs text-ink"
              />
            </label>
            <button
              type="button"
              disabled={!Number.isFinite(counterValue) || counterValue < 0}
              onClick={() => {
                onCounter(counterValue);
                setCounterFee(String(counterValue));
              }}
              className="rounded-menu border border-hairline bg-surface px-3 py-2 text-xs font-semibold text-ink hover:border-accent disabled:opacity-50"
            >
              {t.transferCounter ?? "Counter"}
            </button>
            <button
              type="button"
              onClick={onProceed}
              className="rounded-menu bg-accent px-3 py-2 text-xs font-bold text-canvas hover:bg-accent-bright"
            >
              {isIncoming
                ? t.transferAcceptOffer ?? "Accept & proceed to contract"
                : t.transferAgreeOffer ?? "Agree terms & proceed"}
            </button>
            <button
              type="button"
              onClick={() => onClose(isIncoming ? "rejected" : "withdrawn")}
              className="rounded-menu border border-red-500/30 px-3 py-2 text-xs font-semibold text-red-300 hover:bg-red-500/10"
            >
              {isIncoming
                ? t.transferReject ?? "Reject"
                : t.transferWithdraw ?? "Withdraw"}
            </button>
          </>
        )}
        {negotiation.status === "contract_pending" && (
          <button
            type="button"
            onClick={onOpenContracts}
            className="rounded-menu bg-accent px-3 py-2 text-xs font-bold text-canvas hover:bg-accent-bright"
          >
            {t.transferAwaitingContract ?? "Continue in Contract & Clauses."}
          </button>
        )}
      </div>
    </article>
  );
}

export function ActiveNegotiationsView({
  negotiations,
  onProceed,
  onCounter,
  onClose,
  onOpenContracts,
  injuryWorldState,
  staminaWorldState,
}: ActiveNegotiationsViewProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const [activeGroup, setActiveGroup] =
    useState<NegotiationGroupId>("purchases");
  const groups: {
    id: NegotiationGroupId;
    title: string;
    empty: string;
    negotiations: TransferNegotiation[];
  }[] = [
    {
      id: "purchases",
      title:
        t.transferNegotiationPurchasesTitle ??
        "Player purchase negotiations",
      empty:
        t.transferNegotiationPurchasesEmpty ??
        "No player purchase negotiations.",
      negotiations: negotiations.filter(
        (negotiation) =>
          negotiation.direction === "outgoing" &&
          negotiation.status !== "contract_pending"
      ),
    },
    {
      id: "incoming",
      title:
        t.transferNegotiationIncomingTitle ?? "Offers from other clubs",
      empty: t.transferNegotiationIncomingEmpty ?? "No incoming offers.",
      negotiations: negotiations.filter(
        (negotiation) =>
          negotiation.direction === "incoming" &&
          negotiation.status !== "contract_pending"
      ),
    },
    {
      id: "contracts",
      title:
        t.transferNegotiationContractsTitle ?? "Contract negotiations",
      empty:
        t.transferNegotiationContractsEmpty ??
        "No contract negotiations in progress.",
      negotiations: negotiations.filter(
        (negotiation) => negotiation.status === "contract_pending"
      ),
    },
  ];
  const selectedGroup =
    groups.find((group) => group.id === activeGroup) ?? groups[0];

  return (
    <section className="rounded-menu border border-hairline bg-surface p-5">
      <h2 className="mb-4 border-b border-hairline pb-3 text-sm font-bold text-accent-bright">
        {t.trNegotiations ?? "Active Negotiations"}
      </h2>
      <nav
        role="tablist"
        aria-label={t.transferNegotiationTabs ?? "Negotiation type"}
        className="grid grid-cols-3 border-b border-hairline"
      >
        {groups.map((group) => (
          <button
            key={group.id}
            id={`negotiation-tab-${group.id}`}
            type="button"
            role="tab"
            aria-selected={activeGroup === group.id}
            aria-controls="active-negotiation-panel"
            onClick={() => setActiveGroup(group.id)}
            className={`flex min-h-12 items-center justify-center gap-2 border-b-2 px-2 py-3 text-center text-xs font-bold transition sm:text-sm ${
              activeGroup === group.id
                ? "border-accent-bright text-accent-bright"
                : "border-transparent text-ink-muted hover:text-ink"
            }`}
          >
            <span>{group.title}</span>
            <span className="rounded-full bg-elevated px-2 py-0.5 text-[10px]">
              {group.negotiations.length}
            </span>
          </button>
        ))}
      </nav>
      <section
        id="active-negotiation-panel"
        role="tabpanel"
        aria-labelledby={`negotiation-tab-${selectedGroup.id}`}
        className="pt-4"
      >
        {selectedGroup.negotiations.length === 0 ? (
          <p className="rounded-menu border border-dashed border-hairline p-4 text-sm text-ink-muted">
            {selectedGroup.empty}
          </p>
        ) : (
          <ul className="space-y-3">
            {selectedGroup.negotiations.map((negotiation) => (
              <li key={negotiation.id}>
                <NegotiationCard
                  negotiation={negotiation}
                  injuryStatus={(() => {
                    const injury = getPlayerInjuryState(
                      negotiation.player.id,
                      injuryWorldState
                    )?.activeInjury;
                    const injuryLabel = injury
                      ? `${t.injuryUnavailable ?? "Unavailable"} · ${
                          t[`injuryType_${injury.injuryType}`] ??
                          injury.injuryType.replace(/_/g, " ")
                        } · ${(t.injuryDaysRemaining ?? "{days} days remaining").replace(
                          "{days}",
                          String(injury.daysRemaining)
                        )}`
                      : t.injuryAvailable ?? "Available";
                    const stamina = getPlayerAvailableStamina(
                      negotiation.player.id,
                      injuryWorldState,
                      95,
                      staminaWorldState
                    );
                    const riskBand = getStaminaRiskBand(stamina);
                    const riskLabel =
                      t[`staminaRisk_${riskBand}`] ?? riskBand.replace("_", " ");
                    return `${injuryLabel} · ${t.colStamina ?? "Stamina"} ${stamina}% (${riskLabel})`;
                  })()}
                  onProceed={() => onProceed(negotiation.id)}
                  onCounter={(fee) => onCounter(negotiation.id, fee)}
                  onClose={(status) => onClose(negotiation.id, status)}
                  onOpenContracts={onOpenContracts}
                />
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  );
}
