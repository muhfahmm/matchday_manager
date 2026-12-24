import { useTranslation } from "../../../../i18n/useTranslation";

export function ScoutingNetworkView() {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;

  return (
    <section className="rounded-menu border border-hairline bg-surface p-5">
      <h2 className="mb-3 border-b border-hairline pb-3 text-sm font-bold text-accent-bright">
        {t.scoutNetwork ?? "Scouting Network"}
      </h2>
      <p className="text-xs text-ink-muted">
        0 / 12 Scouts currently deployed. Assign scouts to regions to discover
        new talent.
      </p>
    </section>
  );
}
