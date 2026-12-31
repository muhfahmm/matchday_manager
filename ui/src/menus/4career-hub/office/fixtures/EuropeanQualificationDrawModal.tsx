import { useTranslation } from "../../../../i18n/useTranslation";
import type { CupDrawCalendarEvent } from "../cup_draw/cupDrawLogic";

interface EuropeanQualificationDrawModalProps {
  event: CupDrawCalendarEvent;
  onClose: () => void;
}

export function EuropeanQualificationDrawModal({
  event,
  onClose,
}: EuropeanQualificationDrawModalProps) {
  const t = useTranslation("career-hub");
  const dictionary = t as unknown as Record<string, string>;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="qualification-draw-title"
        className="max-h-[80vh] w-full max-w-xl overflow-hidden rounded-menu border border-hairline bg-surface shadow-2xl"
        onClick={(clickEvent) => clickEvent.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-hairline p-4">
          <div>
            <h2
              id="qualification-draw-title"
              className="font-display text-lg font-extrabold text-ink"
            >
              {event.cupName} · {event.roundName}
            </h2>
            <p className="text-sm text-ink-muted">
              {event.date}
              {event.drawSummary ? ` · ${event.drawSummary}` : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-hairline px-3 py-1 text-sm text-ink-muted hover:text-ink"
          >
            {dictionary.close ?? "Close"}
          </button>
        </div>
        <div className="max-h-[60vh] space-y-2 overflow-y-auto p-4">
          {event.drawDetails ? (
            event.drawDetails.split("\n").map((pairing, index) => (
              <div
                key={`${index}-${pairing}`}
                className="rounded border border-hairline bg-elevated/70 px-3 py-2 text-sm font-semibold text-ink"
              >
                {index + 1}. {pairing}
              </div>
            ))
          ) : (
            <p className="text-sm text-ink-muted">
              {dictionary.europeanNoQualificationDrawMatches ??
                "No pairings were recorded for this round."}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
