import { useTranslation } from "../../../../../../i18n/useTranslation";
import type { PlayerRow } from "../../../../home/HomeTab";

interface PlayerInteractionModalProps {
  player: PlayerRow;
  onCancel: () => void;
  onPraise: (player: PlayerRow) => void;
  onWarn: (player: PlayerRow) => void;
}

export function PlayerInteractionModal({
  player,
  onCancel,
  onPraise,
  onWarn,
}: PlayerInteractionModalProps) {
  const t = useTranslation("career-hub");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-xs rounded-panel border border-hairline bg-surface p-5 shadow-2xl">
        <h4 className="text-sm font-extrabold text-ink">
          {t.ctxInteraction ?? "Player Interaction"}
        </h4>
        <p className="mt-1 text-xs text-ink-muted">{player.name}</p>
        <div className="mt-3 flex flex-col gap-2 text-xs">
          <button
            type="button"
            onClick={() => onPraise(player)}
            className="cursor-pointer rounded-menu border border-emerald-500/40 bg-emerald-600/20 px-3 py-2 text-left font-semibold text-emerald-300 hover:bg-emerald-600/30"
          >
            {t.interactionPraise ?? "Praise Performance"}
          </button>
          <button
            type="button"
            onClick={() => onWarn(player)}
            className="cursor-pointer rounded-menu border border-amber-500/40 bg-amber-600/20 px-3 py-2 text-left font-semibold text-amber-300 hover:bg-amber-600/30"
          >
            {t.interactionWarn ?? "Warn Discipline"}
          </button>
        </div>
        <div className="mt-3 flex justify-end">
          <button
            type="button"
            onClick={onCancel}
            className="cursor-pointer text-xs text-ink-muted hover:text-ink"
          >
            {t.btnCancel ?? "Cancel"}
          </button>
        </div>
      </div>
    </div>
  );
}
