import { useTranslation } from "../../../../i18n/useTranslation";

export interface TeamSheetData {
  name: string;
  formation: string;
  savedAt: string;
}

interface TeamSheetsViewProps {
  sheets: (TeamSheetData | null)[];
  onLoadSheet: (slotIdx: number) => void;
  onDeleteSheet: (slotIdx: number) => void;
}

export function TeamSheetsView({
  sheets,
  onLoadSheet,
  onDeleteSheet,
}: TeamSheetsViewProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;

  return (
    <section className="rounded-menu border border-hairline bg-surface p-5">
      <h2 className="mb-4 border-b border-hairline pb-3 text-sm font-bold text-accent-bright">
        {t.teamSheetsSlotsTitle ?? "Team Sheets (5 Slots)"}
      </h2>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
        {sheets.map((sheet, idx) => (
          <div
            key={idx}
            className="flex flex-col justify-between rounded-menu border border-hairline bg-elevated p-4"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-ink">
                  Slot {idx + 1}
                </span>
                {sheet && (
                  <span className="rounded bg-accent/15 px-2 py-0.5 text-[10px] font-bold text-accent-bright">
                    {sheet.formation}
                  </span>
                )}
              </div>

              {sheet ? (
                <div className="mt-2">
                  <div className="text-sm font-bold text-ink">{sheet.name}</div>
                  <div className="mt-0.5 text-[11px] text-ink-muted">
                    {t.savedLabel ?? "Saved"}: {sheet.savedAt}
                  </div>
                </div>
              ) : (
                <div className="my-4 text-xs text-ink-muted">
                  {t.emptySlot ?? "Empty Slot"}
                </div>
              )}
            </div>

            {sheet && (
              <div className="mt-4 flex gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => onLoadSheet(idx)}
                  className="flex-1 cursor-pointer rounded-menu bg-accent px-3 py-1.5 font-bold text-canvas hover:bg-accent-bright"
                >
                  {t.btnLoad ?? "Load"}
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteSheet(idx)}
                  className="cursor-pointer rounded-menu border border-hairline bg-surface px-3 py-1.5 font-semibold text-red-400 hover:border-red-400"
                >
                  {t.btnDelete ?? "Delete"}
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
