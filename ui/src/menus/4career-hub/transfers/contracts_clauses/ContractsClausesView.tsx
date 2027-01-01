import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useTranslation } from "../../../../i18n/useTranslation";
import type { TeamOption } from "../../../2team-picker/TeamPickerScreen";
import type { PlayerRow } from "../../home/HomeTab";
import { ContractSourceBadge } from "../ContractSourceBadge";
import {
  getPlayerAvailableStamina,
  getPlayerInjuryState,
} from "../../squad/logic/injuries_logic";
import type { InjuryWorldState } from "../../squad/logic/injuries_logic/types";
import { getStaminaRiskBand } from "../../squad/logic/stamina_logic";
import type { StaminaWorldState } from "../../squad/logic/stamina_logic/types";
import {
  formatContractRemainingDuration,
  getContractRemainingDuration,
} from "../transferPlayerUtils";
import {
  isContractDueForRenewal,
  type ContractRecord,
  type ContractTerms,
  type TransferNegotiation,
} from "../transferStore";

interface ContractsClausesViewProps {
  team: TeamOption;
  players: PlayerRow[];
  currentDate: string;
  negotiations: TransferNegotiation[];
  injuryWorldState?: InjuryWorldState | null;
  staminaWorldState?: StaminaWorldState | null;
  contractOverrides: Record<string, ContractRecord>;
  onSaveTerms: (negotiationId: string, terms: ContractTerms) => boolean;
  onComplete: (negotiationId: string) => boolean;
  onRenew: (
    entry: { player: PlayerRow; clubId: string; clubName: string },
    terms: ContractTerms
  ) => boolean;
}

export function getRenewalCandidates(
  players: PlayerRow[],
  currentDate: string,
  contractOverrides: Record<string, ContractRecord>
): PlayerRow[] {
  return players.filter((player) => {
    const contract = contractOverrides[player.id];
    const expiresAt =
      contract?.contractSource === "renewed"
        ? contract.expiresAt
        : player.contract_expires_at ?? contract?.expiresAt;
    return (
      (!contract?.loanUntil || contract.loanUntil <= currentDate) &&
      isContractDueForRenewal(expiresAt, currentDate)
    );
  });
}

function getPlayerContractExpiry(
  player: PlayerRow,
  contract: ContractRecord | undefined
): string | undefined {
  return contract?.contractSource === "renewed"
    ? contract.expiresAt
    : player.contract_expires_at ?? contract?.expiresAt ?? undefined;
}

function ContractRenewalDialog({
  player,
  team,
  currentDate,
  contract,
  onClose,
  onRenew,
}: {
  player: PlayerRow;
  team: TeamOption;
  currentDate: string;
  contract?: ContractRecord;
  onClose: () => void;
  onRenew: ContractsClausesViewProps["onRenew"];
}) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [weeklyWage, setWeeklyWage] = useState(
    contract?.weeklyWage ?? player.weekly_wage_eur ?? player.wage
  );
  const [years, setYears] = useState(contract?.years ?? 2);
  const [releaseClause, setReleaseClause] = useState<number | null>(
    contract ? contract.releaseClause : player.release_clause_eur ?? null
  );
  const [sellOnPercent, setSellOnPercent] = useState(
    contract?.sellOnPercent ?? player.sell_on_pct ?? 0
  );
  const [appearanceBonus, setAppearanceBonus] = useState(
    contract?.appearanceBonus ?? player.appearance_bonus_eur ?? 0
  );
  const expiry = getPlayerContractExpiry(player, contract);
  const remainingLabel = formatContractRemainingDuration(
    getContractRemainingDuration(expiry, currentDate),
    t
  );
  const fieldClass =
    "w-full rounded-menu border border-hairline bg-elevated px-2.5 py-2 text-xs text-ink";

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-label={`${t.transferRenewContract ?? "Renew a squad contract"}: ${player.name}`}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="m-auto w-[min(820px,calc(100vw-24px))] overflow-hidden rounded-menu border border-hairline bg-surface p-0 text-ink backdrop:bg-black/70"
    >
      <div className="max-h-[90vh] overflow-y-auto p-5">
        <div className="mb-4 flex items-start justify-between gap-3 border-b border-hairline pb-3">
          <div>
            <h2 className="text-base font-extrabold">
              {t.transferRenewContract ?? "Renew a squad contract"}
            </h2>
            <p className="mt-1 text-xs text-ink-muted">
              {player.name} · {player.position} · {player.age}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.transferSearchCancel ?? "Close"}
            className="h-9 w-9 shrink-0 rounded-menu border border-hairline bg-elevated text-sm hover:border-accent"
          >
            ✕
          </button>
        </div>
        <dl className="mb-4 grid gap-3 rounded-menu border border-hairline bg-elevated p-3 text-xs sm:grid-cols-3">
          <div>
            <dt className="text-ink-muted">
              {t.transferPlayerContractExpiry ?? "Contract expiry"}
            </dt>
            <dd className="mt-1 font-semibold text-ink">
              {expiry ?? t.transferExpiryNotTracked ?? "Not tracked"}
            </dd>
          </div>
          <div>
            <dt className="text-ink-muted">
              {t.transferContractRemaining ?? "Time remaining"}
            </dt>
            <dd className="mt-1 font-semibold text-ink">{remainingLabel}</dd>
          </div>
          <div>
            <dt className="text-ink-muted">
              {t.transferContractSource ?? "Data source"}
            </dt>
            <dd className="mt-1">
              <ContractSourceBadge
                source={contract?.contractSource ?? player.contract_source}
                translations={t}
              />
            </dd>
          </div>
        </dl>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="flex flex-col gap-1 text-[11px] text-ink-muted">
            {t.transferWeeklyWage ?? "Weekly wage (€)"}
            <input
              type="number"
              min="0"
              value={weeklyWage}
              onChange={(event) => setWeeklyWage(Number(event.target.value))}
              className={fieldClass}
            />
          </label>
          <label className="flex flex-col gap-1 text-[11px] text-ink-muted">
            {t.transferContractYears ?? "Contract years"}
            <input
              type="number"
              min="1"
              max="5"
              value={years}
              onChange={(event) => setYears(Number(event.target.value))}
              className={fieldClass}
            />
          </label>
          <label className="flex flex-col gap-1 text-[11px] text-ink-muted">
            {t.transferReleaseClause ?? "Release clause (€)"}
            <input
              type="number"
              min="0"
              value={releaseClause ?? ""}
              onChange={(event) =>
                setReleaseClause(
                  event.target.value === "" ? null : Number(event.target.value)
                )
              }
              className={fieldClass}
            />
          </label>
          <label className="flex flex-col gap-1 text-[11px] text-ink-muted">
            {t.transferSellOnClause ?? "Sell-on clause (%)"}
            <input
              type="number"
              min="0"
              max="100"
              value={sellOnPercent}
              onChange={(event) =>
                setSellOnPercent(Number(event.target.value))
              }
              className={fieldClass}
            />
          </label>
          <label className="flex flex-col gap-1 text-[11px] text-ink-muted">
            {t.transferAppearanceBonus ?? "Appearance bonus (€)"}
            <input
              type="number"
              min="0"
              value={appearanceBonus}
              onChange={(event) =>
                setAppearanceBonus(Number(event.target.value))
              }
              className={fieldClass}
            />
          </label>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-menu border border-hairline bg-elevated px-4 py-2 text-xs font-semibold hover:border-accent"
          >
            {t.transferSearchCancel ?? "Cancel"}
          </button>
          <button
            type="button"
            onClick={() => {
              const saved = onRenew(
                {
                  player,
                  clubId: team.id,
                  clubName: team.club_name,
                },
                {
                  weeklyWage,
                  years,
                  releaseClause,
                  sellOnPercent,
                  appearanceBonus,
                  loanMonths: 0,
                }
              );
              if (saved) onClose();
            }}
            className="rounded-menu bg-accent px-4 py-2 text-xs font-bold text-canvas hover:bg-accent-bright"
          >
            {t.transferSaveRenewal ?? "Save renewal"}
          </button>
        </div>
      </div>
    </dialog>
  );
}

function ContractNegotiationCard({
  negotiation,
  onSaveTerms,
  onComplete,
  injuryStatus,
}: {
  negotiation: TransferNegotiation;
  onSaveTerms: ContractsClausesViewProps["onSaveTerms"];
  onComplete: ContractsClausesViewProps["onComplete"];
  injuryStatus?: string;
}) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const [terms, setTerms] = useState<ContractTerms>(negotiation.terms);
  const [dirty, setDirty] = useState(!negotiation.termsSaved);
  const updateTerm = <K extends keyof ContractTerms>(
    key: K,
    value: ContractTerms[K]
  ) => {
    setTerms((current) => ({ ...current, [key]: value }));
    setDirty(true);
  };
  const fieldClass =
    "w-full rounded-menu border border-hairline bg-elevated px-2.5 py-2 text-xs text-ink";

  return (
    <article className="rounded-menu border border-hairline bg-elevated p-4">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-ink">{negotiation.player.name}</h3>
          <p className="mt-1 text-xs text-ink-muted">
            {negotiation.fromClubName} → {negotiation.toClubName} · €
            {new Intl.NumberFormat(undefined, {
              maximumFractionDigits: 0,
            }).format(negotiation.fee)}
          </p>
        </div>
        <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold text-amber-200">
          {t.transferContractPending ?? "Contract pending"}
        </span>
      </div>
      {injuryStatus && (
        <p className="mb-3 text-xs font-semibold text-amber-200">
          {(t.medicalStatus ?? "Medical status")}: {injuryStatus}
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label className="flex flex-col gap-1 text-[11px] text-ink-muted">
          {t.transferWeeklyWage ?? "Weekly wage (€)"}
          <input
            type="number"
            min="0"
            value={terms.weeklyWage}
            onChange={(event) =>
              updateTerm("weeklyWage", Number(event.target.value))
            }
            className={fieldClass}
          />
        </label>
        <label className="flex flex-col gap-1 text-[11px] text-ink-muted">
          {t.transferContractYears ?? "Contract years"}
          <input
            type="number"
            min="1"
            max="5"
            value={terms.years}
            onChange={(event) => updateTerm("years", Number(event.target.value))}
            className={fieldClass}
          />
        </label>
        {negotiation.kind === "loan" && (
          <label className="flex flex-col gap-1 text-[11px] text-ink-muted">
            {t.transferLoanMonths ?? "Loan length (months)"}
            <input
              type="number"
              min="1"
              max="24"
              value={terms.loanMonths}
              onChange={(event) =>
                updateTerm("loanMonths", Number(event.target.value))
              }
              className={fieldClass}
            />
          </label>
        )}
        <label className="flex flex-col gap-1 text-[11px] text-ink-muted">
          {t.transferReleaseClause ?? "Release clause (€)"}
          <input
            type="number"
            min="0"
            value={terms.releaseClause ?? ""}
            onChange={(event) =>
              updateTerm(
                "releaseClause",
                event.target.value === "" ? null : Number(event.target.value)
              )
            }
            className={fieldClass}
          />
        </label>
        <label className="flex flex-col gap-1 text-[11px] text-ink-muted">
          {t.transferSellOnClause ?? "Sell-on clause (%)"}
          <input
            type="number"
            min="0"
            max="100"
            value={terms.sellOnPercent}
            onChange={(event) =>
              updateTerm("sellOnPercent", Number(event.target.value))
            }
            className={fieldClass}
          />
        </label>
        <label className="flex flex-col gap-1 text-[11px] text-ink-muted">
          {t.transferAppearanceBonus ?? "Appearance bonus (€)"}
          <input
            type="number"
            min="0"
            value={terms.appearanceBonus}
            onChange={(event) =>
              updateTerm("appearanceBonus", Number(event.target.value))
            }
            className={fieldClass}
          />
        </label>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            if (onSaveTerms(negotiation.id, terms)) setDirty(false);
          }}
          className="rounded-menu border border-hairline bg-surface px-3 py-2 text-xs font-semibold text-ink hover:border-accent"
        >
          {t.transferSaveTerms ?? "Save terms"}
        </button>
        <button
          type="button"
          disabled={!negotiation.termsSaved || dirty}
          onClick={() => onComplete(negotiation.id)}
          className="rounded-menu bg-accent px-3 py-2 text-xs font-bold text-canvas hover:bg-accent-bright disabled:cursor-not-allowed disabled:opacity-50"
        >
          {t.transferSignComplete ?? "Sign & complete"}
        </button>
        {negotiation.termsSaved && !dirty && (
          <span className="text-xs text-emerald-300">
            {t.transferTermsSaved ?? "Terms saved"}
          </span>
        )}
      </div>
    </article>
  );
}

export function ContractsClausesView({
  team,
  players,
  currentDate,
  negotiations,
  injuryWorldState,
  staminaWorldState,
  contractOverrides,
  onSaveTerms,
  onComplete,
  onRenew,
}: ContractsClausesViewProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const pendingContracts = negotiations.filter(
    (negotiation) => negotiation.status === "contract_pending"
  );
  const renewalPlayers = useMemo(
    () => getRenewalCandidates(players, currentDate, contractOverrides),
    [contractOverrides, currentDate, players]
  );
  const renewalPlayerIds = useMemo(
    () => new Set(renewalPlayers.map((player) => player.id)),
    [renewalPlayers]
  );
  const contractRows = useMemo(
    () =>
      players.slice().sort((first, second) => {
        const firstExpiry = getPlayerContractExpiry(
          first,
          contractOverrides[first.id]
        );
        const secondExpiry = getPlayerContractExpiry(
          second,
          contractOverrides[second.id]
        );
        if (!firstExpiry && !secondExpiry) {
          return first.name.localeCompare(second.name);
        }
        if (!firstExpiry) return 1;
        if (!secondExpiry) return -1;
        return firstExpiry.localeCompare(secondExpiry);
      }),
    [contractOverrides, players]
  );
  const [editingPlayerId, setEditingPlayerId] = useState("");
  const editingPlayer = players.find(
    (player) => player.id === editingPlayerId
  );
  return (
    <section className="rounded-menu border border-hairline bg-surface p-5">
      <h2 className="mb-4 border-b border-hairline pb-3 text-sm font-bold text-accent-bright">
        {t.trContracts ?? "Contract & Clauses"}
      </h2>
      <p className="mb-5 rounded-menu border border-dashed border-hairline p-3 text-xs text-ink-muted">
        {t.transferFinanceNotBooked ??
          "Contract wages and fees are saved to this career, but are not posted to club finances."}
      </p>

      <div>
        <h3 className="mb-3 text-sm font-bold text-ink">
          {t.transferPendingContracts ?? "Agreed deals"}
        </h3>
        {pendingContracts.length === 0 ? (
          <p className="mb-5 rounded-menu border border-dashed border-hairline p-4 text-xs text-ink-muted">
            {t.transferNoPendingContracts ??
              "Accept a negotiation first to prepare contract terms."}
          </p>
        ) : (
          <ul className="mb-5 space-y-3">
            {pendingContracts.map((negotiation) => (
              <li key={negotiation.id}>
                <ContractNegotiationCard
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
                  onSaveTerms={onSaveTerms}
                  onComplete={onComplete}
                />
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="border-t border-hairline pt-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-ink">
            {t.transferRenewContract ?? "Renew a squad contract"}
          </h3>
          <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[10px] font-semibold text-amber-200">
            {renewalPlayers.length}{" "}
            {t.transferContractsDue ?? "due for renewal"}
          </span>
        </div>
        {players.length === 0 ? (
          <p className="text-xs text-ink-muted">
            {t.transferNoSquadPlayers ?? "Squad data is not available."}
          </p>
        ) : (
          <>
            <p className="mb-3 text-xs text-ink-muted">
              {t.transferContractRenewalHint ??
                "Contracts nearing expiry are highlighted. Select Renew to edit terms."}
            </p>
            <div className="overflow-x-auto rounded-menu border border-hairline">
              <table className="w-full min-w-[940px] text-left text-xs">
                <thead>
                  <tr className="border-b border-hairline bg-elevated/70 text-[11px] text-ink-muted">
                    <th className="px-3 py-3">{t.colNo ?? "No."}</th>
                    <th className="px-3 py-3">{t.colPos ?? "Pos"}</th>
                    <th className="px-3 py-3">{t.colName ?? "Name"}</th>
                    <th className="px-3 py-3 text-center">
                      {t.colAge ?? "Age"}
                    </th>
                    <th className="px-3 py-3 text-right">
                      {t.transferWeeklyWage ?? "Weekly wage (€)"}
                    </th>
                    <th className="px-3 py-3">
                      {t.transferPlayerContractExpiry ?? "Contract expiry"}
                    </th>
                    <th className="px-3 py-3">
                      {t.transferContractRemaining ?? "Time remaining"}
                    </th>
                    <th className="px-3 py-3">
                      {t.transferContractSource ?? "Data source"}
                    </th>
                    <th className="px-3 py-3 text-right">
                      {t.transferContractAction ?? "Action"}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {contractRows.map((player, index) => {
                    const contract = contractOverrides[player.id];
                    const expiresAt = getPlayerContractExpiry(player, contract);
                    const remaining = getContractRemainingDuration(
                      expiresAt,
                      currentDate
                    );
                    const isDue = renewalPlayerIds.has(player.id);
                    const weeklyWage =
                      contract?.weeklyWage ??
                      player.weekly_wage_eur ??
                      player.wage;
                    const formattedWage = new Intl.NumberFormat(undefined, {
                      maximumFractionDigits: 0,
                    }).format(weeklyWage);
                    return (
                      <tr
                        key={player.id}
                        className={`border-b border-hairline/50 last:border-b-0 ${
                          isDue ? "bg-amber-500/5" : "hover:bg-elevated/50"
                        }`}
                      >
                        <td className="tabular px-3 py-3 text-ink-muted">
                          {player.id.split("-")[1] ??
                            String(index + 1).padStart(2, "0")}
                        </td>
                        <td className="px-3 py-3 text-ink-muted">
                          {player.position}
                        </td>
                        <td className="px-3 py-3 font-semibold text-ink">
                          {player.name}
                        </td>
                        <td className="tabular px-3 py-3 text-center text-ink-muted">
                          {player.age}
                        </td>
                        <td className="tabular px-3 py-3 text-right font-semibold text-ink">
                          €{formattedWage}
                        </td>
                        <td className="tabular px-3 py-3 text-ink">
                          {expiresAt ??
                            t.transferExpiryNotTracked ??
                            "Not tracked"}
                        </td>
                        <td
                          className={`tabular px-3 py-3 ${
                            isDue
                              ? "font-semibold text-amber-200"
                              : "text-ink-muted"
                          }`}
                        >
                          {formatContractRemainingDuration(remaining, t)}
                        </td>
                        <td className="px-3 py-3">
                          <ContractSourceBadge
                            source={
                              contract?.contractSource ??
                              player.contract_source
                            }
                            translations={t}
                          />
                        </td>
                        <td className="px-3 py-3 text-right">
                          {isDue ? (
                            <button
                              type="button"
                              onClick={() =>
                                setEditingPlayerId(player.id)
                              }
                              className="rounded-menu border border-accent/40 bg-accent/10 px-3 py-1.5 text-[11px] font-bold text-accent-bright hover:border-accent"
                            >
                              {t.transferRenewNow ?? "Renew"}
                            </button>
                          ) : (
                            <span className="text-ink-muted">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
      {editingPlayer && renewalPlayerIds.has(editingPlayer.id) && (
        <ContractRenewalDialog
          key={editingPlayer.id}
          player={editingPlayer}
          team={team}
          currentDate={currentDate}
          contract={contractOverrides[editingPlayer.id]}
          onRenew={onRenew}
          onClose={() => setEditingPlayerId("")}
        />
      )}
    </section>
  );
}
