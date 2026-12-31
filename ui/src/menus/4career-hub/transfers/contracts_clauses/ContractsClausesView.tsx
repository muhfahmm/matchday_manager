import { useEffect, useState } from "react";
import { useTranslation } from "../../../../i18n/useTranslation";
import type { TeamOption } from "../../../2team-picker/TeamPickerScreen";
import type { PlayerRow } from "../../home/HomeTab";
import type {
  ContractRecord,
  ContractTerms,
  TransferNegotiation,
} from "../transferStore";

interface ContractsClausesViewProps {
  team: TeamOption;
  players: PlayerRow[];
  negotiations: TransferNegotiation[];
  contractOverrides: Record<string, ContractRecord>;
  onSaveTerms: (negotiationId: string, terms: ContractTerms) => boolean;
  onComplete: (negotiationId: string) => boolean;
  onRenew: (
    entry: { player: PlayerRow; clubId: string; clubName: string },
    terms: ContractTerms
  ) => boolean;
}

function ContractNegotiationCard({
  negotiation,
  onSaveTerms,
  onComplete,
}: {
  negotiation: TransferNegotiation;
  onSaveTerms: ContractsClausesViewProps["onSaveTerms"];
  onComplete: ContractsClausesViewProps["onComplete"];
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
  negotiations,
  contractOverrides,
  onSaveTerms,
  onComplete,
  onRenew,
}: ContractsClausesViewProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const pendingContracts = negotiations.filter(
    (negotiation) => negotiation.status === "contract_pending"
  );
  const [selectedPlayerId, setSelectedPlayerId] = useState(
    players[0]?.id ?? ""
  );
  const selectedPlayer =
    players.find((player) => player.id === selectedPlayerId) ?? players[0];
  const [weeklyWage, setWeeklyWage] = useState(selectedPlayer?.wage ?? 0);
  const [years, setYears] = useState(
    selectedPlayer
      ? contractOverrides[selectedPlayer.id]?.years ?? 2
      : 2
  );
  const [releaseClause, setReleaseClause] = useState<number | null>(
    selectedPlayer
      ? contractOverrides[selectedPlayer.id]?.releaseClause ?? null
      : null
  );
  const [sellOnPercent, setSellOnPercent] = useState(
    selectedPlayer
      ? contractOverrides[selectedPlayer.id]?.sellOnPercent ?? 0
      : 0
  );
  const [appearanceBonus, setAppearanceBonus] = useState(
    selectedPlayer
      ? contractOverrides[selectedPlayer.id]?.appearanceBonus ?? 0
      : 0
  );

  useEffect(() => {
    if (!selectedPlayer) return;
    const saved = contractOverrides[selectedPlayer.id];
    setWeeklyWage(saved?.weeklyWage ?? selectedPlayer.wage);
    setYears(saved?.years ?? 2);
    setReleaseClause(saved?.releaseClause ?? null);
    setSellOnPercent(saved?.sellOnPercent ?? 0);
    setAppearanceBonus(saved?.appearanceBonus ?? 0);
  }, [selectedPlayerId, selectedPlayer, contractOverrides]);

  const fieldClass =
    "rounded-menu border border-hairline bg-elevated px-2.5 py-2 text-xs text-ink";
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
                  onSaveTerms={onSaveTerms}
                  onComplete={onComplete}
                />
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="border-t border-hairline pt-5">
        <h3 className="mb-3 text-sm font-bold text-ink">
          {t.transferRenewContract ?? "Renew a squad contract"}
        </h3>
        {players.length === 0 || !selectedPlayer ? (
          <p className="text-xs text-ink-muted">
            {t.transferNoSquadPlayers ?? "Squad data is not available."}
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="flex flex-col gap-1 text-[11px] text-ink-muted">
              {t.transferPlayer ?? "Player"}
              <select
                value={selectedPlayer.id}
                onChange={(event) => setSelectedPlayerId(event.target.value)}
                className={fieldClass}
              >
                {players.map((player) => (
                  <option key={player.id} value={player.id}>
                    {player.name}
                  </option>
                ))}
              </select>
            </label>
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
            <button
              type="button"
              onClick={() =>
                onRenew(
                  {
                    player: selectedPlayer,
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
                )
              }
              className="self-end rounded-menu bg-accent px-3 py-2 text-xs font-bold text-canvas hover:bg-accent-bright"
            >
              {t.transferSaveRenewal ?? "Save renewal"}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
