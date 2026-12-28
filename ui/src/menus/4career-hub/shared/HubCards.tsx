export interface HubCardItem<K extends string> {
  id: K;
  title: string;
  tag: string;
  value?: string;
  desc: string;
  action: string;
  wide?: boolean;
}

export function HubGrid<K extends string>({
  cards,
  onOpen,
}: {
  cards: HubCardItem<K>[];
  onOpen: (id: K) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => (
        <button
          key={card.id}
          type="button"
          onClick={() => onOpen(card.id)}
          className={`group flex min-h-56 cursor-pointer flex-col rounded-menu border border-hairline bg-surface p-5 text-left shadow-lg shadow-black/20 transition hover:border-accent/70 hover:bg-elevated/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-bright motion-safe:hover:-translate-y-0.5 ${
            card.wide ? "xl:col-span-2" : ""
          }`}
        >
          <span className="block text-lg font-extrabold text-ink">
            {card.title}
          </span>
          <span className="mt-0.5 block text-xs font-semibold text-accent-bright">
            {card.tag}
          </span>
          <span className="my-4 flex flex-1 flex-col justify-center">
            {card.value && (
              <span className="text-3xl font-extrabold tabular-nums text-ink">
                {card.value}
              </span>
            )}
            <span className="text-xs leading-relaxed text-ink-muted">
              {card.desc}
            </span>
          </span>
          <span className="block rounded-menu bg-accent/15 py-2.5 text-center text-xs font-bold text-accent-bright transition group-hover:bg-accent group-hover:text-canvas">
            {card.action}
          </span>
        </button>
      ))}
    </div>
  );
}

export function BackButton({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="shrink-0 cursor-pointer self-start rounded-menu border border-hairline bg-elevated px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-accent focus-visible:outline-2 focus-visible:outline-accent-bright"
    >
      ← {label}
    </button>
  );
}
