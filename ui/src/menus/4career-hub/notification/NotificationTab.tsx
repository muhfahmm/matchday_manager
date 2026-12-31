import { useTranslation } from "../../../i18n/useTranslation";
import {
  markTransferNotificationsRead,
  useTransferCareerStore,
  type TransferNotification,
} from "../transfers/transferStore";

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

export function NotificationTab({ saveId }: { saveId: string }) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const { store, error, update } = useTransferCareerStore(saveId);
  const unreadCount = store.notifications.filter((notice) => !notice.read).length;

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
