import { useTranslation } from "../../../../i18n/useTranslation";
import type { TeamSheetData } from "./TeamSheetsView";

interface SaveTeamSheetModalProps {
  formation: string;
  sheets: (TeamSheetData | null)[];
  onCancel: () => void;
  onSelectSlot: (slotIdx: number) => void;
}

export function SaveTeamSheetModal({
  formation,
  sheets,
  onCancel,
  onSelectSlot,
}: SaveTeamSheetModalProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-sm rounded-panel border border-hairline bg-surface p-5 shadow-2xl">
        <h4 className="text-sm font-extrabold text-ink">
          {t.saveToTeamSheet ?? "Save to Team Sheet"}
        </h4>
        <p className="mt-1 text-xs text-ink-muted">
          <span className="font-bold text-accent-bright">{formation}</span>
        </p>

        <div className="mt-4 flex flex-col gap-2">
          {sheets.map((sheet, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => onSelectSlot(idx)}
              className="flex cursor-pointer items-center justify-between rounded-menu border border-hairline bg-elevated px-3.5 py-2.5 text-left text-xs transition-colors duration-100 hover:border-accent"
            >
              <div>
                <div className="font-bold text-ink">Slot {idx + 1}</div>
                <div className="text-[11px] text-ink-muted">
                  {sheet
                    ? `${sheet.name} (${sheet.formation})`
                    : t.emptySlot ?? "Empty Slot"}
                </div>
              </div>
              <span className="rounded bg-accent/15 px-2 py-0.5 text-[10px] font-bold text-accent-bright">
                {sheet ? t.btnOverwrite ?? "Overwrite" : t.btnSave ?? "Save"}
              </span>
            </button>
          ))}
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={onCancel}
            className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3.5 py-1.5 text-xs font-semibold text-ink hover:bg-surface"
          >
            {t.btnCancel ?? "Cancel"}
          </button>
        </div>
      </div>
    </div>
  );
}
