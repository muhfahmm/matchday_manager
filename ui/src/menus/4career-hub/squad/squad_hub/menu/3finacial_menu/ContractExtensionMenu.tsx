import { useState } from "react";
import { useTranslation } from "../../../../../../i18n/useTranslation";
import type {
  PlayerContractSource,
  PlayerRow,
} from "../../../../home/HomeTab";
import { ContractSourceBadge } from "../../../../transfers/ContractSourceBadge";
import {
  formatContractRemainingDuration,
  getContractRemainingDuration,
} from "../../../../transfers/transferPlayerUtils";

interface ContractExtensionMenuProps {
  player: PlayerRow;
  initialYears: number;
  currentWage: number;
  currentDate: string;
  contractExpiresAt?: string | null;
  contractSource: PlayerContractSource;
  formatWage: (w: number) => string;
  onBack: () => void;
  onSave: (playerId: string, years: number, wage: number) => void;
}

export function ContractExtensionMenu({
  player,
  initialYears,
  currentWage,
  currentDate,
  contractExpiresAt,
  contractSource,
  formatWage,
  onBack,
  onSave,
}: ContractExtensionMenuProps) {
  const t = useTranslation("career-hub");
  const [years, setYears] = useState(Math.min(5, Math.max(1, initialYears + 1)));
  const [wage, setWage] = useState(Math.round(currentWage * 1.1));
  const remaining = getContractRemainingDuration(contractExpiresAt, currentDate);
  const remainingLabel = formatContractRemainingDuration(remaining, t);

  return (
    <div className="flex flex-col gap-4 rounded-panel border border-hairline bg-surface p-5">
      <div className="flex items-center justify-between border-b border-hairline pb-3">
        <div>
          <h3 className="text-base font-extrabold text-ink">
            {t.extendTitle ?? "Contract Extension"} — {player.name}
          </h3>
          <p className="text-xs text-ink-muted">
            {player.position} · {player.age}y · OVR {player.ovr} / POT {player.pot}
          </p>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3 py-1.5 text-xs font-semibold text-ink hover:bg-surface"
        >
          {t.btnBack ?? "Back"}
        </button>
      </div>

      <dl className="grid gap-3 rounded-menu border border-hairline bg-elevated p-4 text-xs sm:grid-cols-3">
        <div>
          <dt className="text-ink-muted">
            {t.transferPlayerContractExpiry ?? "Contract expiry"}
          </dt>
          <dd className="mt-1 font-semibold text-ink">
            {contractExpiresAt ?? t.transferExpiryNotTracked ?? "Not tracked"}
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
              source={contractSource}
              translations={t}
            />
          </dd>
        </div>
      </dl>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-menu border border-hairline bg-elevated p-4">
          <div className="text-[11px] text-ink-muted">
            {t.extendCurrentWage ?? "Current Weekly Wage"}
          </div>
          <div className="tabular mt-1 text-lg font-extrabold text-ink">
            {formatWage(currentWage)}
          </div>
        </div>

        <div className="rounded-menu border border-hairline bg-elevated p-4">
          <div className="text-[11px] text-ink-muted">
            {t.extendNewWage ?? "Offered Weekly Wage"}
          </div>
          <div className="mt-1 flex items-center gap-3">
            <span className="tabular text-lg font-extrabold text-accent-bright">
              {formatWage(wage)}
            </span>
            <input
              type="range"
              min={Math.max(1000, Math.round(currentWage * 0.8))}
              max={Math.round(currentWage * 2)}
              step={1000}
              value={wage}
              onChange={(e) => setWage(Number(e.target.value))}
              className="w-full accent-accent"
            />
          </div>
        </div>
      </div>

      <div className="rounded-menu border border-hairline bg-elevated p-4">
        <div className="text-[11px] text-ink-muted">
          {t.extendDuration ?? "Contract Duration"}
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          {[1, 2, 3, 4, 5].map((y) => (
            <button
              key={y}
              type="button"
              onClick={() => setYears(y)}
              className={`cursor-pointer rounded-menu px-3.5 py-1.5 text-xs font-bold transition ${years === y
                  ? "bg-accent text-canvas"
                  : "border border-hairline bg-surface text-ink-muted hover:text-ink"
                }`}
            >
              {y} {t.extendYears ?? "Years"}
            </button>
          ))}
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={onBack}
          className="cursor-pointer rounded-menu border border-hairline bg-elevated px-4 py-2 text-xs font-semibold text-ink hover:bg-surface"
        >
          {t.btnCancel ?? "Cancel"}
        </button>
        <button
          type="button"
          onClick={() => onSave(player.id, years, wage)}
          className="cursor-pointer rounded-menu bg-accent px-4 py-2 text-xs font-bold text-canvas hover:bg-accent-bright"
        >
          {t.btnSaveContract ?? "Confirm Extension"}
        </button>
      </div>
    </div>
  );
}
