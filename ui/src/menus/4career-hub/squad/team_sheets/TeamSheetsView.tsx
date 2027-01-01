import { useTranslation } from "../../../../i18n/useTranslation";
import type { PlayerRow } from "../../home/HomeTab";
import {
  getPlayerAvailableStamina,
  getPlayerInjuryState,
  usePlayerInjuries,
} from "../logic/injuries_logic";
import { getStaminaRiskBand, usePlayerStamina } from "../logic/stamina_logic";

export interface TeamSheetData {
  name: string;
  formation: string;
  savedAt: string;
}

interface TeamSheetsViewProps {
  sheets: (TeamSheetData | null)[];
  players: PlayerRow[];
  saveId: string;
  currentDate: string;
  onLoadSheet: (slotIdx: number) => void;
  onDeleteSheet: (slotIdx: number) => void;
}

export function TeamSheetsView({
  sheets,
  players,
  saveId,
  currentDate,
  onLoadSheet,
  onDeleteSheet,
}: TeamSheetsViewProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const { worldState: injuryWorldState } = usePlayerInjuries(saveId, currentDate);
  const { worldState: staminaWorldState } = usePlayerStamina(saveId, currentDate);

  return (
    <section className="rounded-menu border border-hairline bg-surface p-5">
      <h2 className="mb-4 border-b border-hairline pb-3 text-sm font-bold text-accent-bright">
        {t.teamSheetsSlotsTitle ?? "Team Sheets (5 Slots)"}
      </h2>

      <section className="mb-5 rounded-menu border border-hairline bg-elevated p-3">
        <h3 className="mb-2 text-xs font-bold text-ink">
          {t.teamSheetHealthTitle ?? "Current squad readiness"}
        </h3>
        <div className="grid max-h-48 grid-cols-1 gap-1 overflow-y-auto sm:grid-cols-2 lg:grid-cols-3">
          {players.map((player) => {
            const injury = getPlayerInjuryState(
              player.id,
              injuryWorldState
            )?.activeInjury;
            const stamina = getPlayerAvailableStamina(
              player.id,
              injuryWorldState,
              95,
              staminaWorldState
            );
            const riskBand = getStaminaRiskBand(stamina);
            const riskLabel =
              t[`staminaRisk_${riskBand}`] ?? riskBand.replace("_", " ");
            return (
              <div
                key={player.id}
                className="flex items-center justify-between gap-2 rounded border border-hairline/60 bg-surface px-2 py-1.5 text-[10px]"
              >
                <span className="min-w-0 truncate font-semibold text-ink">
                  {player.name}
                  {injury &&
                    ` · ${(t.injuryDaysRemaining ?? "{days} days remaining").replace(
                      "{days}",
                      String(injury.daysRemaining)
                    )}`}
                </span>
                <span className="flex shrink-0 items-center gap-1.5">
                  <span className="tabular text-ink">{stamina}%</span>
                  <span
                    className={`rounded px-1 py-0.5 font-bold ${
                      riskBand === "critical" || riskBand === "high_risk"
                        ? "bg-red-500/15 text-red-300"
                        : riskBand === "caution"
                          ? "bg-amber-500/15 text-amber-300"
                          : "bg-emerald-500/15 text-emerald-300"
                    }`}
                  >
                    {riskLabel}
                  </span>
                </span>
              </div>
            );
          })}
        </div>
      </section>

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
