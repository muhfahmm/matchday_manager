import { useTranslation } from "../../../../../i18n/useTranslation";
import type { PlayerRow } from "../../../home/HomeTab";
import type { InjuryRecord } from "../../logic/injuries_logic/types";

export interface ActiveSquadInjury {
  player: PlayerRow;
  injury: InjuryRecord;
}

interface InjuriesSuspensionsMenuProps {
  injuries: ActiveSquadInjury[];
  onClose: () => void;
}

export function InjuriesSuspensionsMenu({
  injuries,
  onClose,
}: InjuriesSuspensionsMenuProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-4"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="injuries-suspensions-title"
        className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-menu border border-hairline bg-surface text-ink shadow-2xl"
      >
        <header className="flex items-start justify-between gap-4 border-b border-hairline p-5">
          <div>
            <h2
              id="injuries-suspensions-title"
              className="text-base font-extrabold text-accent-bright"
            >
              {t.injurySuspensionMenuTitle ?? "Injuries & Suspensions"}
            </h2>
            <p className="mt-1 text-xs text-ink-muted">
              {t.injurySuspensionMenuDescription ??
                "Review player availability and expected recovery dates."}
            </p>
          </div>
          <button
            type="button"
            autoFocus
            onClick={onClose}
            aria-label={t.btnClose ?? "Close"}
            className="rounded-menu border border-hairline bg-elevated px-3 py-1.5 text-xs font-semibold text-ink hover:border-accent"
          >
            {t.btnClose ?? "Close"}
          </button>
        </header>

        <div className="grid grid-cols-2 gap-3 p-5 pb-0">
          <div className="rounded-menu border border-amber-500/30 bg-amber-500/10 p-3">
            <span className="block text-[10px] text-ink-muted">
              {t.injuredPlayersLabel ?? "Injured players"}
            </span>
            <span className="tabular mt-1 block text-lg font-extrabold text-amber-200">
              {injuries.length}
            </span>
          </div>
          <div className="rounded-menu border border-hairline bg-elevated p-3">
            <span className="block text-[10px] text-ink-muted">
              {t.suspendedPlayersLabel ?? "Suspended players"}
            </span>
            <span className="tabular mt-1 block text-lg font-extrabold text-ink">
              0
            </span>
          </div>
        </div>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-5">
          <h3 className="text-xs font-bold uppercase tracking-wide text-ink-muted">
            {t.injuryUnavailableThrough ?? "Unavailable through injury"}
          </h3>
          {injuries.length === 0 ? (
            <p className="rounded-menu border border-dashed border-hairline p-4 text-sm text-ink-muted">
              {t.injuryNoActivePlayers ?? "There are no injured players."}
            </p>
          ) : (
            <ul className="space-y-2">
              {injuries.map(({ player, injury }) => (
                <li
                  key={injury.injuryId}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-menu border border-amber-500/25 bg-amber-500/5 p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-ink">
                      {player.name}
                    </p>
                    <p className="mt-1 text-xs text-ink-muted">
                      {t[`injuryType_${injury.injuryType}`] ??
                        injury.injuryType.replace(/_/g, " ")}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full border border-amber-500/30 px-2.5 py-1 text-[10px] font-bold text-amber-200">
                    {(t.injuryDaysRemaining ?? "{days} days remaining").replace(
                      "{days}",
                      String(injury.daysRemaining)
                    )}
                  </span>
                </li>
              ))}
            </ul>
          )}

          <section className="rounded-menu border border-hairline bg-elevated p-3">
            <h3 className="text-xs font-bold text-ink">
              {t.suspendedPlayersLabel ?? "Suspended players"}
            </h3>
            <p className="mt-1 text-xs text-ink-muted">
              {t.suspensionTrackingUnavailable ??
                "Suspension records are not available yet."}
            </p>
          </section>
        </div>
      </section>
    </div>
  );
}
