import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "../../../../i18n/useTranslation";
import type { CupCompetitionId } from "../../../../competitionLogic/england/rulesLogic";
import type { EuropeanCompetitionId } from "../../../../competitionLogic/europe/europeanScheduleLogic";
import {
  type DrawAutoSkipCompetitionId,
  getCupDrawAutoSkipCompetitions,
  getCupRoundParticipants,
  isCupDrawCompleted,
  setCupDrawAutoSkipCompetitions,
  type CupDrawCalendarEvent,
  type CupDrawTeamRosterEntry,
} from "./cupDrawLogic";

interface SkipCupDrawingModalProps {
  drawEvents: CupDrawCalendarEvent[];
  europeanDrawEvents: {
    date: string;
    competition: EuropeanCompetitionId;
    roundOf16Date?: string;
    quarterFinalDate?: string;
    semiFinalDate?: string;
    playoffDateLabel: string;
    roundOf16DateLabel: string;
    quarterFinalDateLabel: string;
    semiFinalDateLabel: string;
  }[];
  teamRoster: CupDrawTeamRosterEntry[];
  europeanTeamRoster: CupDrawTeamRosterEntry[];
  onClose: () => void;
  onSave: (competitionIds: DrawAutoSkipCompetitionId[]) => void;
}

interface DrawOption {
  id: DrawAutoSkipCompetitionId;
  name: string;
  date: string;
  round: string;
  scheduledDates?: string[];
  participantCount: number;
  waiting: boolean;
}

function getCupRoundName(
  event: CupDrawCalendarEvent,
  dictionary: Record<string, string>
): string {
  if (
    event.competitionId === "domestic_cup" ||
    event.competitionId.endsWith("_qualifying")
  ) {
    return event.roundName;
  }
  return (
    dictionary[
      `${event.competitionId === "fa_cup" ? "cupFaRound" : "cupEflRound"}${event.roundNumber}`
    ] ?? event.roundName
  );
}

export function SkipCupDrawingModal({
  drawEvents,
  europeanDrawEvents,
  teamRoster,
  europeanTeamRoster,
  onClose,
  onSave,
}: SkipCupDrawingModalProps) {
  const t = useTranslation("career-hub");
  const dictionary = t as unknown as Record<string, string>;
  const availableEvents = useMemo(() => {
    const seenCompetitions = new Set<CupCompetitionId>();
    return [...drawEvents]
      .sort(
        (a, b) =>
          a.date.localeCompare(b.date) ||
          a.competitionId.localeCompare(b.competitionId)
      )
      .filter((event) => {
        if (
          seenCompetitions.has(event.competitionId) ||
          isCupDrawCompleted(event) ||
          getCupRoundParticipants(
            event.competitionId,
            event.roundNumber,
            event.competitionId.endsWith("_qualifying")
              ? europeanTeamRoster
              : teamRoster
          ).length <
            (event.competitionId.endsWith("_qualifying") ? 1 : 2)
        ) {
          return false;
        }
        seenCompetitions.add(event.competitionId);
        return true;
      });
  }, [drawEvents, teamRoster, europeanTeamRoster]);
  const options = useMemo<DrawOption[]>(() => {
    const cupCompetitionIds = [
      ...new Set(drawEvents.map((event) => event.competitionId)),
    ].sort();
    const cupOptions = cupCompetitionIds.map((competitionId) => {
      const event = availableEvents.find(
        (availableEvent) =>
          availableEvent.competitionId === competitionId
      );
      return {
        id: competitionId,
        name:
          drawEvents.find(
            (drawEvent) => drawEvent.competitionId === competitionId
          )?.cupName ??
          (competitionId === "fa_cup"
            ? "FA Cup"
            : competitionId === "efl_cup"
              ? "Carabao Cup"
              : "Domestic Cup"),
        date: event?.date ?? "",
        round: event ? getCupRoundName(event, dictionary) : "",
        participantCount: event
          ? getCupRoundParticipants(
              event.competitionId,
              event.roundNumber,
              event.competitionId.endsWith("_qualifying")
                ? europeanTeamRoster
                : teamRoster
            ).length
          : 0,
        waiting: !event,
      };
    });
    const europeanOptions = europeanDrawEvents.map((event) => {
      const competitionName =
        event.competition === "ucl"
          ? dictionary.europeanUclName ?? "UEFA Champions League"
          : event.competition === "uel"
            ? dictionary.europeanUelName ?? "UEFA Europa League"
            : dictionary.europeanUeclName ?? "UEFA Conference League";
      return {
        id: `european_${event.competition}` as const,
        name: competitionName,
        date: event.date,
        round:
          dictionary.europeanDrawsLabel ??
          "European knockout draws",
        scheduledDates: [
          event.playoffDateLabel.replace("{date}", event.date),
          event.roundOf16Date
            ? event.roundOf16DateLabel.replace("{date}", event.roundOf16Date)
            : undefined,
          event.quarterFinalDate
            ? event.quarterFinalDateLabel.replace(
                "{date}",
                event.quarterFinalDate
              )
            : undefined,
          event.semiFinalDate
            ? event.semiFinalDateLabel.replace(
                "{date}",
                event.semiFinalDate
              )
            : undefined,
        ].filter((date): date is string => Boolean(date)),
        participantCount: europeanTeamRoster.filter(
          (team) => team[event.competition] === true
        ).length,
        waiting: false,
      };
    });
    return [...cupOptions, ...europeanOptions];
  }, [
    availableEvents,
    dictionary,
    drawEvents,
    europeanDrawEvents,
    europeanTeamRoster,
    teamRoster,
  ]);
  const [selectedCompetitions, setSelectedCompetitions] = useState<
    DrawAutoSkipCompetitionId[]
  >(() => getCupDrawAutoSkipCompetitions());
  const [preferenceError, setPreferenceError] = useState<string | null>(null);
  const optionIds = options.map((option) => option.id).join("|");

  useEffect(() => {
    setSelectedCompetitions((selected) => {
      const availableIds = new Set(optionIds.split("|"));
      const filtered = selected.filter((competitionId) =>
        availableIds.has(competitionId) ||
        competitionId === "european_ucl" ||
        competitionId === "european_uel" ||
        competitionId === "european_uecl"
      );
      return filtered.length === selected.length ? selected : filtered;
    });
  }, [optionIds]);
  const visibleSelectedCount = options.filter((option) =>
    selectedCompetitions.includes(option.id)
  ).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-2xl rounded-menu border border-hairline bg-surface p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-hairline pb-3">
          <div>
            <h4 className="text-base font-extrabold text-ink">
              {dictionary.skipCupDrawingTitle ?? "Skip Draw Settings"}
            </h4>
            <p className="mt-1 text-xs text-ink-muted">
              {dictionary.skipCupDrawingDescription ??
                "Draws will happen automatically when you skip past their scheduled dates."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={dictionary.modalClose ?? "Close"}
            className="cursor-pointer rounded-menu border border-hairline bg-elevated px-2.5 py-1 text-xs font-semibold text-ink hover:bg-surface"
          >
            ✕
          </button>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2">
          <h5 className="text-xs font-bold text-ink">
            {dictionary.skipCupDrawingChoose ??
              "Choose competitions to draw automatically when skipped"}
          </h5>
          <span className="text-[11px] text-ink-muted">
            {(dictionary.skipCupDrawingSelected ?? "{count} selected").replace(
              "{count}",
              String(visibleSelectedCount)
            )}
          </span>
        </div>

        {options.length === 0 ? (
          <p className="mt-3 rounded-menu border border-hairline bg-elevated/50 p-3 text-xs text-ink-muted">
            {dictionary.skipCupDrawingNoRounds ??
              "No cup competitions are available."}
          </p>
        ) : (
          <div className="mt-2 space-y-2">
            {options.map((option) => {
              const isSelected = selectedCompetitions.includes(option.id);
              return (
                <label
                  key={option.id}
                  className={`flex cursor-pointer items-start gap-3 rounded-menu border p-3 transition ${
                    isSelected
                      ? "border-accent bg-accent/10"
                      : "border-hairline bg-elevated/50 hover:border-accent/50"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={(change) => {
                      const nextSelection = change.target.checked
                        ? selectedCompetitions.includes(option.id)
                          ? selectedCompetitions
                          : [...selectedCompetitions, option.id]
                        : selectedCompetitions.filter(
                            (id) => id !== option.id
                          );
                      try {
                        setCupDrawAutoSkipCompetitions(nextSelection);
                        setSelectedCompetitions(nextSelection);
                        setPreferenceError(null);
                      } catch (error: unknown) {
                        console.error(
                          "Could not save skip-draw preferences.",
                          error
                        );
                        setPreferenceError(
                          error instanceof Error
                            ? error.message
                            : dictionary.skipCupDrawingSaveError ??
                                "Could not save skip-draw preferences."
                        );
                      }
                    }}
                    className="mt-0.5 size-4 accent-accent"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold text-ink">
                      {option.name}
                    </span>
                    <span className="mt-1 block text-xs text-ink-muted">
                      {!option.waiting
                        ? `${option.round} · ${
                            option.scheduledDates?.join(" · ") ?? option.date
                          } · ${option.participantCount} ${
                              dictionary.skipCupDrawingParticipants ?? "participating teams"
                            }`
                        : dictionary.skipCupDrawingWaiting ??
                          "The next round is not available yet."}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        )}
        {preferenceError && (
          <p className="mt-2 text-xs text-red-300" role="alert">
            {preferenceError}
          </p>
        )}

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3.5 py-2 text-xs font-semibold text-ink hover:bg-surface"
          >
            {dictionary.btnCancel ?? "Cancel"}
          </button>
          <button
            type="button"
            disabled={options.length === 0}
            onClick={() => onSave(selectedCompetitions)}
            className="cursor-pointer rounded-menu bg-accent px-4 py-2 text-xs font-bold text-canvas hover:bg-accent-bright disabled:cursor-not-allowed disabled:opacity-50"
          >
            {dictionary.skipCupDrawingSave ?? "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}
