import { useTranslation } from "../../../i18n/useTranslation";

export function NotificationTab() {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;

  return (
    <section className="rounded-menu border border-hairline bg-surface p-5">
      <div className="mb-3 flex items-center justify-between border-b border-hairline pb-3">
        <h2 className="text-sm font-bold text-accent-bright">
          {t.notifications ?? "Notifications"}
        </h2>
        <button
          type="button"
          className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3 py-1 text-xs font-semibold text-ink-muted hover:text-ink"
        >
          {t.notifMarkAllRead ?? "Mark All Read"}
        </button>
      </div>
      <p className="text-xs text-ink-muted">
        {t.notifEmpty ?? "No new notifications."}
      </p>
    </section>
  );
}
