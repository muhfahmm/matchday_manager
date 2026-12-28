import { useState } from "react";
import { useTranslation } from "../../../../../../i18n/useTranslation";
import type { PlayerRow } from "../../../../home/HomeTab";

interface ShirtNumberModalProps {
  player: PlayerRow;
  initialNumber: string;
  onCancel: () => void;
  onSave: (playerId: string, formattedNumber: string) => void;
}

export function ShirtNumberModal({
  player,
  initialNumber,
  onCancel,
  onSave,
}: ShirtNumberModalProps) {
  const t = useTranslation("career-hub");
  const [shirtInput, setShirtInput] = useState(initialNumber);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-xs rounded-panel border border-hairline bg-surface p-5 shadow-2xl">
        <h4 className="text-sm font-extrabold text-ink">
          {t.modalShirtTitle ?? "Change Shirt Number"}
        </h4>
        <p className="mt-1 text-xs text-ink-muted">{player.name}</p>
        <input
          type="number"
          min={1}
          max={99}
          value={shirtInput}
          onChange={(e) => setShirtInput(e.target.value)}
          className="mt-3 w-full rounded-menu border border-hairline bg-elevated px-3 py-2 text-sm font-bold text-ink focus:border-accent focus:outline-none"
        />
        <div className="mt-4 flex justify-end gap-2 text-xs">
          <button
            type="button"
            onClick={onCancel}
            className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3 py-1.5 font-semibold text-ink"
          >
            {t.btnCancel ?? "Cancel"}
          </button>
          <button
            type="button"
            onClick={() => {
              const num = Math.min(99, Math.max(1, Number(shirtInput) || 1));
              onSave(player.id, String(num).padStart(2, "0"));
            }}
            className="cursor-pointer rounded-menu bg-accent px-3 py-1.5 font-bold text-canvas"
          >
            {t.modalSave ?? "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}
