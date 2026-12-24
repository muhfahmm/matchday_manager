import { useTranslation } from "../../../../i18n/useTranslation";

export function AssignmentsView() {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;

  return (
    <section className="rounded-menu border border-hairline bg-surface p-5">
      <h2 className="mb-3 border-b border-hairline pb-3 text-sm font-bold text-accent-bright">
        {t.scoutAssignments ?? "Active Assignments"}
      </h2>
      <p className="text-xs text-ink-muted">
        No active scouting assignments. Create a new assignment to track
        specific positions or leagues.
      </p>
    </section>
  );
}
