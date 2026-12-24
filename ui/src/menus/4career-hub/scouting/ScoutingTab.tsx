import { useTranslation } from "../../../i18n/useTranslation";

export function ScoutingTab() {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;

  return (
    <section className="rounded-menu border border-hairline bg-surface p-5">
      <h2 className="mb-4 border-b border-hairline pb-3 text-sm font-bold text-accent-bright">
        {t.scouting ?? "Scouting"}
      </h2>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <div className="rounded-menu border border-hairline bg-elevated p-4">
          <div className="text-xs font-bold text-ink">
            {t.scoutNetwork ?? "Scouting Network"}
          </div>
          <p className="mt-1 text-xs text-ink-muted">0 / 12 Scouts</p>
        </div>
        <div className="rounded-menu border border-hairline bg-elevated p-4">
          <div className="text-xs font-bold text-ink">
            {t.scoutShortlist ?? "Shortlist"}
          </div>
          <p className="mt-1 text-xs text-ink-muted">0 Players</p>
        </div>
        <div className="rounded-menu border border-hairline bg-elevated p-4">
          <div className="text-xs font-bold text-ink">
            {t.scoutAssignments ?? "Active Assignments"}
          </div>
          <p className="mt-1 text-xs text-ink-muted">0 Active</p>
        </div>
      </div>
    </section>
  );
}
