import { useTranslation } from "../../../../i18n/useTranslation";
import type { FixtureItem } from "./fixturesData";

interface FixtureModalProps {
  fixture: FixtureItem;
  onClose: () => void;
  onJumpToTactics?: (fixture: FixtureItem) => void;
}

export function FixtureBriefingModal({
  fixture,
  onClose,
}: FixtureModalProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-md rounded-panel border border-hairline bg-surface p-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-hairline pb-3">
          <div>
            <div className="text-[11px] font-bold text-accent-bright">
              {fixture.compName} · {fixture.round}
            </div>
            <h4 className="text-base font-extrabold text-ink">
              {fixture.homeTeam} vs {fixture.awayTeam}
            </h4>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-menu border border-hairline bg-elevated px-2.5 py-1 text-xs font-semibold text-ink hover:bg-surface"
          >
            ✕
          </button>
        </div>

        <div className="mt-4 flex flex-col gap-2 text-xs text-ink-muted">
          <div className="flex justify-between">
            <span>{t.modalDateTime ?? "Date & Time"}</span>
            <span className="font-semibold text-ink">
              {fixture.date} · {fixture.time}
            </span>
          </div>
          <div className="flex justify-between">
            <span>{t.modalVenue ?? "Venue"}</span>
            <span className="font-semibold text-ink">{fixture.venue}</span>
          </div>
          <div className="flex justify-between">
            <span>{t.modalOppRank ?? "Opponent Rank"}</span>
            <span className="font-semibold text-ink">#{fixture.opponentPos}</span>
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-menu bg-accent px-4 py-1.5 text-xs font-bold text-white"
          >
            {t.modalClose ?? "Close"}
          </button>
        </div>
      </div>
    </div>
  );
}

export function MatchReportModal({ fixture, onClose }: FixtureModalProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-md rounded-panel border border-hairline bg-surface p-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-hairline pb-3">
          <div>
            <div className="text-[11px] font-bold text-accent-bright">
              {fixture.compName} · {fixture.round}
            </div>
            <h4 className="text-base font-extrabold text-ink">
              {fixture.homeTeam} {fixture.score ?? "0 - 0"} {fixture.awayTeam}
            </h4>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-menu border border-hairline bg-elevated px-2.5 py-1 text-xs font-semibold text-ink hover:bg-surface"
          >
            ✕
          </button>
        </div>

        <div className="mt-4 rounded-menu border border-hairline bg-elevated p-3 text-xs text-ink-muted">
          <div className="flex justify-between">
            <span>{t.modalVenue ?? "Venue"}</span>
            <span className="font-semibold text-ink">{fixture.venue}</span>
          </div>
          <div className="mt-1.5 flex justify-between">
            <span>{t.modalResult ?? "Result"}</span>
            <span className="font-bold text-accent-bright">
              {fixture.result ?? "—"}
            </span>
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-menu bg-accent px-4 py-1.5 text-xs font-bold text-white"
          >
            {t.modalClose ?? "Close"}
          </button>
        </div>
      </div>
    </div>
  );
}
