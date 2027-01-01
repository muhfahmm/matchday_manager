import { useTranslation } from "../../../i18n/useTranslation";
import {
  markTransferNotificationsRead,
  useTransferCareerStore,
  type TransferNotification,
} from "../transfers/transferStore";
import { usePlayerInjuries } from "../squad/logic/injuries_logic/usePlayerInjuries";
import { getStaminaRiskBand, usePlayerStamina } from "../squad/logic/stamina_logic";

function notificationMessage(
  notice: TransferNotification,
  t: Record<string, string>
): string {
  return (
    t[`transferNotice_${notice.type}`] ?? "{player} · {club}"
  )
    .replace("{player}", notice.playerName)
    .replace("{club}", notice.clubName);
}

export function NotificationTab({
  saveId,
  currentDate,
}: {
  saveId: string;
  currentDate: string;
}) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const { store, error, update } = useTransferCareerStore(saveId);
  const { worldState: injuryWorldState, error: injuryError } =
    usePlayerInjuries(saveId, currentDate);
  const { worldState: staminaWorldState, error: staminaError } =
    usePlayerStamina(saveId, currentDate);
  const highRiskPlayerCount = Object.values(staminaWorldState?.players ?? {})
    .filter((player) => {
      const riskBand = getStaminaRiskBand(player.currentStamina);
      return riskBand === "high_risk" || riskBand === "critical";
    }).length;
  const unreadCount = store.notifications.filter((notice) => !notice.read).length;
  const medicalUpdates = [
    ...(highRiskPlayerCount > 0
      ? [{
          id: `fatigue:${staminaWorldState?.asOfDate ?? currentDate}`,
          date: staminaWorldState?.asOfDate ?? currentDate,
          message: (t.fatigueSquadWarning ??
            "{count} players are at elevated fatigue risk.")
            .replace("{count}", String(highRiskPlayerCount)),
        }]
      : []),
    ...(injuryWorldState?.injuries
      .filter((injury) => injury.isActive)
      .map((injury) => ({
        id: injury.injuryId,
        date: injury.startsAt,
        message: (t.injuryNotificationMessage ??
          "{name} injured ({injury}) · {days} days remaining")
          .replace("{name}", injury.playerName)
          .replace(
            "{injury}",
            t[`injuryType_${injury.injuryType}`] ??
              injury.injuryType.replace(/_/g, " ")
          )
          .replace("{days}", String(injury.daysRemaining)),
      })) ?? []),
    ...(injuryWorldState?.recoveryLog.map((recovery) => ({
      id: `recovery:${recovery.injuryId}`,
      date: recovery.recoveredAt,
      message: (t.injuryRecoveredNotification ??
        "{name} recovered from {injury}.")
        .replace(
          "{name}",
          injuryWorldState.injuries.find(
            (injury) => injury.injuryId === recovery.injuryId
          )?.playerName ?? recovery.playerId
        )
        .replace(
          "{injury}",
          t[
            `injuryType_${
              injuryWorldState.injuries.find(
                (injury) => injury.injuryId === recovery.injuryId
              )?.injuryType
            }`
          ] ??
            injuryWorldState.injuries.find(
              (injury) => injury.injuryId === recovery.injuryId
            )?.injuryType.replace(/_/g, " ") ??
            "injury"
        ),
    })) ?? []),
  ].sort((first, second) => second.date.localeCompare(first.date)).slice(0, 12);

  return (
    <section className="flex min-h-80 flex-col rounded-menu border border-hairline bg-surface p-5">
      <div className="flex items-center justify-between gap-3 border-b border-hairline pb-3">
        <h2 className="text-sm font-bold text-accent-bright">
          {t.notifications ?? "Notifications"}
        </h2>
        <button
          type="button"
          disabled={unreadCount === 0 || Boolean(error)}
          onClick={() =>
            update((current) => markTransferNotificationsRead(current))
          }
          className="rounded-menu border border-hairline bg-elevated px-3 py-1.5 text-xs font-semibold text-ink-muted hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
        >
          {t.notifMarkAllRead ?? "Mark All Read"}
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-4 text-xs text-red-300">
          {t.transferStoreError ?? "Transfer notifications could not be loaded."} {error}
        </p>
      )}
      {injuryError && (
        <p role="alert" className="mt-3 text-xs text-red-300">
          {t.injuryUpdatesLoadError ?? "Injury updates could not be loaded."} {injuryError}
        </p>
      )}
      {staminaError && (
        <p role="alert" className="mt-3 text-xs text-red-300">
          {t.staminaLoadError ?? "Player stamina data could not be loaded."} {staminaError}
        </p>
      )}
      {medicalUpdates.length > 0 && (
        <section className="mt-4 border-b border-hairline pb-4">
          <h3 className="text-xs font-bold uppercase tracking-wide text-amber-200">
            Medical updates
          </h3>
          <ul className="mt-2 space-y-2">
            {medicalUpdates.map((update) => (
              <li
                key={update.id}
                className="rounded-menu border border-amber-500/20 bg-amber-500/5 p-3"
              >
                <p className="text-xs font-semibold text-ink">{update.message}</p>
                <p className="mt-1 text-[11px] text-ink-muted">{update.date}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
      {store.notifications.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 py-10 text-center">
          <span className="flex size-14 items-center justify-center rounded-full border border-accent/40 bg-accent/10 text-accent-bright">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="size-6"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M10 21h4" />
            </svg>
          </span>
          <p className="text-sm font-bold text-ink">
            {t.notifEmpty ?? "No new notifications."}
          </p>
        </div>
      ) : (
        <ul className="mt-4 space-y-2">
          {store.notifications.map((notice) => (
            <li
              key={notice.id}
              className={`rounded-menu border p-3 ${
                notice.read
                  ? "border-hairline bg-elevated/50"
                  : "border-accent/30 bg-accent/5"
              }`}
            >
              <p className="text-xs font-semibold text-ink">
                {notificationMessage(notice, t)}
              </p>
              <p className="mt-1 text-[11px] text-ink-muted">{notice.date}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
