import { useTranslation } from "../../../../../../i18n/useTranslation";
import type { PlayerRow } from "../../../../home/HomeTab";

interface ReleasePlayerAlertProps {
  player: PlayerRow;
  formatWage: (w: number) => string;
  onCancel: () => void;
  onConfirm: (playerId: string) => void;
}

export function ReleasePlayerAlert({
  player,
  formatWage,
  onCancel,
  onConfirm,
}: ReleasePlayerAlertProps) {
  const t = useTranslation("career-hub");
  const releaseFee = Math.max(50000, player.wage * 26);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-md rounded-panel border border-red-500/40 bg-surface p-5 shadow-2xl">
        <div className="flex items-center gap-2 text-red-400">
          <span className="text-base font-extrabold">
            {t.releaseAlertTitle ?? "Release Player Warning"}
          </span>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-ink-muted">
          {(t.releaseAlertDesc ??
            "Releasing {name} will immediately terminate their contract and require a compensation fee.")
            .replace("{name}", player.name)}
        </p>

        <div className="mt-4 rounded-menu border border-hairline bg-elevated p-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-ink-muted">{t.colWage ?? "Wage"}</span>
            <span className="tabular font-semibold text-ink">
              {formatWage(player.wage)}
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between border-t border-hairline pt-2">
            <span className="font-semibold text-red-400">
              {t.releaseCostLabel ?? "Compensation Fee"}
            </span>
            <span className="tabular font-extrabold text-red-400">
              €{(releaseFee / 1000).toFixed(0)}K
            </span>
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2 text-xs">
          <button
            type="button"
            onClick={onCancel}
            className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3.5 py-2 font-semibold text-ink hover:bg-surface"
          >
            {t.btnCancel ?? "Cancel"}
          </button>
          <button
            type="button"
            onClick={() => onConfirm(player.id)}
            className="cursor-pointer rounded-menu bg-red-600 px-3.5 py-2 font-bold text-white hover:bg-red-500"
          >
            {t.btnConfirmRelease ?? "Confirm Release"}
          </button>
        </div>
      </div>
    </div>
  );
}
