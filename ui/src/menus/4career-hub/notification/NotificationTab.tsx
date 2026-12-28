import { useTranslation } from "../../../i18n/useTranslation";

export function NotificationTab() {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;

  return (
    <section className="flex min-h-80 flex-col rounded-menu border border-hairline bg-surface p-5">
      <div className="flex items-center justify-between gap-3 border-b border-hairline pb-3">
        <h2 className="text-sm font-bold text-accent-bright">
          {t.notifications ?? "Notifications"}
        </h2>
        {/* Nonaktif selama belum ada notifikasi */}
        <button
          type="button"
          disabled
          className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3 py-1.5 text-xs font-semibold text-ink-muted hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
        >
          {t.notifMarkAllRead ?? "Mark All Read"}
        </button>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center gap-3 py-10 text-center">
        <span className="flex size-14 items-center justify-center rounded-full border border-accent/40 bg-accent/10 text-accent-bright">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M10 21h4" />
          </svg>
        </span>
        <p className="text-sm font-bold text-ink">
          {t.notifEmpty ?? "No new notifications."}
        </p>
      </div>
    </section>
  );
}