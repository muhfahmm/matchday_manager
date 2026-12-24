export function ActiveNegotiationsView() {
  return (
    <section className="rounded-menu border border-hairline bg-surface p-5">
      <h2 className="mb-3 border-b border-hairline pb-3 text-sm font-bold text-accent-bright">
        Active Negotiations
      </h2>
      <p className="text-xs text-ink-muted">
        No active incoming or outgoing transfer negotiations at the moment.
      </p>
    </section>
  );
}
