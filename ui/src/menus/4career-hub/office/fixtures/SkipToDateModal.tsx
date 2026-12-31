import { useTranslation } from "../../../../i18n/useTranslation";
import type { FixtureItem } from "./fixturesData";
import type { CupDrawCalendarEvent } from "../cup_draw/cupDrawLogic";
import type {
  EuropeanCompetitionId,
  EuropeanKnockoutDrawRound,
} from "../../../../competitionLogic/europe/europeanScheduleLogic";

interface EuropeanPlayoffDrawEvent {
  date: string;
  competition: EuropeanCompetitionId;
}

interface EuropeanKnockoutDrawEvent {
  date: string;
  competition: EuropeanCompetitionId;
  round: EuropeanKnockoutDrawRound;
}

interface SkipToDateModalProps {
  currentDate: string;
  targetDate: string;
  skippedMatches?: FixtureItem[];
  drawEvents?: CupDrawCalendarEvent[];
  europeanDrawEvent?: EuropeanPlayoffDrawEvent;
  europeanKnockoutDrawEvent?: EuropeanKnockoutDrawEvent;
  onCancel: () => void;
  onConfirm: (targetDate: string) => void;
}

export function SkipToDateModal({
  currentDate,
  targetDate,
  skippedMatches = [],
  drawEvents = [],
  europeanDrawEvent,
  europeanKnockoutDrawEvent,
  onCancel,
  onConfirm,
}: SkipToDateModalProps) {
  const t = useTranslation("career-hub");
  const hasMatches = skippedMatches.length > 0;
  const firstDrawEvent = drawEvents[0];
  const dictionary = t as unknown as Record<string, string>;
  const knockoutDrawRoundName = europeanKnockoutDrawEvent
    ? {
        round_of_16: dictionary.europeanRoundOf16 ?? "Round of 16",
        quarter_final: dictionary.europeanQuarterFinal ?? "Quarter-final",
        semi_final: dictionary.europeanSemiFinal ?? "Semi-final",
      }[europeanKnockoutDrawEvent.round]
    : "";
  const knockoutDrawPauseNotice = europeanKnockoutDrawEvent
    ? (dictionary.europeanKnockoutDrawSkipNotice ??
        "Skipping will stop on {date} for the {competition} {round} draw.")
        .replace("{date}", europeanKnockoutDrawEvent.date)
        .replace(
          "{competition}",
          europeanKnockoutDrawEvent.competition.toUpperCase()
        )
        .replace("{round}", knockoutDrawRoundName)
    : null;
  const drawRoundName = firstDrawEvent
    ? firstDrawEvent.competitionId === "domestic_cup" ||
      firstDrawEvent.competitionId === "ucl_qualifying"
      ? firstDrawEvent.roundName
      : dictionary[
          `${firstDrawEvent.competitionId === "fa_cup" ? "cupFaRound" : "cupEflRound"}${firstDrawEvent.roundNumber}`
        ] ?? firstDrawEvent.roundName
    : "";
  const drawPauseNotice = firstDrawEvent
    ? (t.cupDrawSkipNotice ??
        "Skipping will stop on {date} for the {cup} {round} draw.")
        .replace("{date}", firstDrawEvent.date)
        .replace(
          "{cup}",
          firstDrawEvent.cupName ??
          (firstDrawEvent.competitionId === "fa_cup"
            ? "FA Cup"
            : firstDrawEvent.competitionId === "efl_cup"
              ? "Carabao Cup"
              : "Domestic Cup")
        )
        .replace("{round}", drawRoundName)
    : null;
  const desc = (t.skipDateDesc ?? "Advance calendar from {from} to {to}?")
    .replace("{from}", currentDate)
    .replace("{to}", targetDate);

  if (hasMatches) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
        <div className="w-full max-w-md rounded-panel border border-amber-500/50 bg-surface p-5 shadow-2xl">
          <div className="flex items-center gap-2 text-amber-400">
            <span className="rounded bg-amber-500/20 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider">
              {dictionary.warning ?? "Warning"}
            </span>
            <h4 className="text-sm font-extrabold text-ink">
              {dictionary.matchdaySkipWarningTitle ?? "Matchday Skip Warning"}
            </h4>
          </div>

          <p className="mt-2.5 text-xs leading-relaxed text-ink-muted">
            {(dictionary.matchdaySkipWarningText ??
              "Jumping from {from} to {to} will skip {count} matches.")
              .replace("{from}", currentDate)
              .replace("{to}", targetDate)
              .replace("{count}", String(skippedMatches.length))}
          </p>
          {drawPauseNotice && (
            <p className="mt-2 rounded-menu border border-cyan-500/30 bg-cyan-500/10 p-2 text-xs font-semibold text-cyan-200">
              {drawPauseNotice}
            </p>
          )}
          {(europeanDrawEvent || knockoutDrawPauseNotice) && (
            <div className="mt-2 space-y-2">
              {europeanDrawEvent && (
                <p className="rounded-menu border border-violet-500/30 bg-violet-500/10 p-2 text-xs font-semibold text-violet-200">
                  {(dictionary.europeanPlayoffDrawSkipNotice ??
                    "Skipping will stop on {date} for the {competition} play-off draw.")
                    .replace("{date}", europeanDrawEvent.date)
                    .replace(
                      "{competition}",
                      europeanDrawEvent.competition.toUpperCase()
                    )}
                </p>
              )}
              {knockoutDrawPauseNotice && (
                <p className="rounded-menu border border-violet-500/30 bg-violet-500/10 p-2 text-xs font-semibold text-violet-200">
                  {knockoutDrawPauseNotice}
                </p>
              )}
            </div>
          )}

          <div className="mt-3 flex max-h-36 flex-col gap-1.5 overflow-y-auto rounded-menu border border-hairline bg-elevated/60 p-2.5">
            {skippedMatches.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-2">
                  <span className="tabular text-[11px] text-ink-muted">{m.date}</span>
                  <span className="font-bold text-ink">vs {m.opponent}</span>
                </div>
                <span className="rounded bg-surface px-1.5 py-0.5 text-[10px] font-bold text-sky-300">
                  {m.compName} ({m.isHome
                    ? dictionary.fixtureHomeShort ?? "H"
                    : dictionary.fixtureAwayShort ?? "A"})
                </span>
              </div>
            ))}
          </div>

          <div className="mt-5 flex justify-end gap-2 text-xs">
            <button
              type="button"
              onClick={onCancel}
              className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3.5 py-2 font-semibold text-ink hover:bg-surface"
            >
              {t.btnCancel ?? "Cancel"}
            </button>
            <button
              type="button"
              onClick={() => onConfirm(targetDate)}
              className="cursor-pointer rounded-menu bg-amber-500 px-3.5 py-2 font-extrabold text-slate-950 hover:bg-amber-400"
            >
              {dictionary.simulateAndSkip ?? "Simulate & Skip"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-sm rounded-panel border border-hairline bg-surface p-5 shadow-2xl">
        <h4 className="text-sm font-extrabold text-ink">
          {t.skipDateTitle ?? "Skip to Date"}
        </h4>
        <p className="mt-2 text-xs leading-relaxed text-ink-muted">{desc}</p>
        {drawPauseNotice && (
          <p className="mt-3 rounded-menu border border-cyan-500/30 bg-cyan-500/10 p-2 text-xs font-semibold text-cyan-200">
            {drawPauseNotice}
          </p>
        )}
        {(europeanDrawEvent || knockoutDrawPauseNotice) && (
          <div className="mt-3 space-y-2">
            {europeanDrawEvent && (
              <p className="rounded-menu border border-violet-500/30 bg-violet-500/10 p-2 text-xs font-semibold text-violet-200">
                {(dictionary.europeanPlayoffDrawSkipNotice ??
                  "Skipping will stop on {date} for the {competition} play-off draw.")
                  .replace("{date}", europeanDrawEvent.date)
                  .replace(
                    "{competition}",
                    europeanDrawEvent.competition.toUpperCase()
                  )}
              </p>
            )}
            {knockoutDrawPauseNotice && (
              <p className="rounded-menu border border-violet-500/30 bg-violet-500/10 p-2 text-xs font-semibold text-violet-200">
                {knockoutDrawPauseNotice}
              </p>
            )}
          </div>
        )}

        <div className="mt-5 flex justify-end gap-2 text-xs">
          <button
            type="button"
            onClick={onCancel}
            className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3.5 py-2 font-semibold text-ink hover:bg-surface"
          >
            {t.btnCancel ?? "Cancel"}
          </button>
          <button
            type="button"
            onClick={() => onConfirm(targetDate)}
            className="cursor-pointer rounded-menu bg-accent px-3.5 py-2 font-bold text-canvas hover:bg-accent-bright"
          >
            {t.btnConfirmSkip ?? "Confirm Skip"}
          </button>
        </div>
      </div>
    </div>
  );
}
