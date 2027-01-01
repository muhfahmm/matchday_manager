import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "../../../../i18n/useTranslation";
import type { CupCompetitionId } from "../../../../competitionLogic/england/rulesLogic";
import type { EuropeanCompetitionId } from "../../../../competitionLogic/europe/europeanScheduleLogic";
import {
  getCupDrawAutoSkipCompetitions,
  getCupRoundParticipants,
  isCupDrawCompleted,
  type AutoSkipDrawCompetitionId,
  type CupDrawCalendarEvent,
  type CupDrawTeamRosterEntry,
} from "./cupDrawLogic";
import { getStoredContinentalPlayoffDraw } from "../standings/continental/continentalPlayoffBracketLogic";

interface SkipCupDrawingModalProps {
  drawEvents: CupDrawCalendarEvent[];
  teamRoster: CupDrawTeamRosterEntry[];
  europeanTeamRoster: CupDrawTeamRosterEntry[];
  europeanDrawEvents: {
    date: string;
    competition: EuropeanCompetitionId;
    seasonYear: number;
  }[];
  onClose: () => void;
  onSave: (competitionIds: AutoSkipDrawCompetitionId[]) => void;
}

export function SkipCupDrawingModal({
  drawEvents,
  teamRoster,
  europeanTeamRoster,
  europeanDrawEvents,
  onClose,
  onSave,
}: SkipCupDrawingModalProps) {
  const t = useTranslation("career-hub");
  const dictionary = t as unknown as Record<string, string>;
  const uclDrawEvent = europeanDrawEvents.find(
    (event) => event.competition === "ucl"
  );
  const competitions = useMemo(() => {
    const ids: AutoSkipDrawCompetitionId[] = [
      ...new Set(drawEvents.map((event) => event.competitionId)),
    ];
    if (uclDrawEvent) ids.push("ucl_playoff");
    return [...new Set(ids)].sort();
  }, [drawEvents, uclDrawEvent]);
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
            event.competitionId === "ucl_qualifying"
              ? europeanTeamRoster
              : teamRoster,
            event.seasonYear
          ).length < 2
        ) {
          return false;
        }
        seenCompetitions.add(event.competitionId);
        return true;
      });
  }, [drawEvents, teamRoster, europeanTeamRoster]);
  const [selectedCompetitions, setSelectedCompetitions] =
    useState<AutoSkipDrawCompetitionId[]>(() =>
      getCupDrawAutoSkipCompetitions()
    );

  useEffect(() => {
    setSelectedCompetitions((selected) =>
      selected.filter((competitionId) =>
        competitions.includes(competitionId)
      )
    );
  }, [competitions]);

  const competitionName = (competitionId: CupCompetitionId) =>
    drawEvents.find((event) => event.competitionId === competitionId)?.cupName ??
    (competitionId === "fa_cup"
      ? "FA Cup"
      : competitionId === "efl_cup"
        ? "Carabao Cup"
        : "Domestic Cup");
  const roundName = (event: CupDrawCalendarEvent) =>
    event.competitionId === "domestic_cup" ||
    event.competitionId === "ucl_qualifying"
      ? event.roundName
      : dictionary[
          `${event.competitionId === "fa_cup" ? "cupFaRound" : "cupEflRound"}${event.roundNumber}`
        ] ?? event.roundName;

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
              String(selectedCompetitions.length)
            )}
          </span>
        </div>

        {competitions.length === 0 ? (
          <p className="mt-3 rounded-menu border border-hairline bg-elevated/50 p-3 text-xs text-ink-muted">
            {dictionary.skipCupDrawingNoRounds ??
              "No cup competitions are available."}
          </p>
        ) : (
          <div className="mt-2 space-y-2">
            {competitions.map((competitionId) => {
              const event = availableEvents.find(
                (availableEvent) =>
                  availableEvent.competitionId === competitionId
              );
              const isUclPlayoff = competitionId === "ucl_playoff";
              const playoffEvent = isUclPlayoff ? uclDrawEvent : undefined;
              const isSelected = selectedCompetitions.includes(competitionId);
              const participantCount = playoffEvent
                ? europeanTeamRoster.filter((club) => club.ucl === true).length
                : event
                  ? getCupRoundParticipants(
                      event.competitionId,
                      event.roundNumber,
                      event.competitionId === "ucl_qualifying"
                        ? europeanTeamRoster
                        : teamRoster,
                      event.seasonYear
                    ).length
                  : 0;
              const playoffDrawCompleted = playoffEvent
                ? Boolean(
                    getStoredContinentalPlayoffDraw(
                      "ucl",
                      playoffEvent.seasonYear
                    )
                  )
                : false;
              return (
                <label
                  key={competitionId}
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
                      setSelectedCompetitions((selected) =>
                        change.target.checked
                          ? selected.includes(competitionId)
                            ? selected
                            : [...selected, competitionId]
                          : selected.filter((id) => id !== competitionId)
                      );
                    }}
                    className="mt-0.5 size-4 accent-accent"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold text-ink">
                      {isUclPlayoff
                        ? dictionary.skipCupDrawingUcl ??
                          "UCL knockout draws"
                        : competitionName(competitionId)}
                    </span>
                    <span className="mt-1 block text-xs text-ink-muted">
                      {playoffEvent
                        ? playoffDrawCompleted
                          ? dictionary.europeanPlayoffDrawCompleted ??
                            `Play-off draw completed (${playoffEvent.date}).`
                          : `${dictionary.europeanPlayoffDrawLabel ?? "Play-off draw"} · ${playoffEvent.date} · ${participantCount} ${
                              dictionary.skipCupDrawingParticipants ??
                              "participating teams"
                            }`
                        : event
                        ? `${roundName(event)} · ${event.date} · ${participantCount} ${
                            dictionary.skipCupDrawingParticipants ?? "participating teams"
                          }`
                        : dictionary.skipCupDrawingWaiting ??
                          "The next round is not available yet."}
                    </span>
                    {isUclPlayoff && (
                      <span className="mt-1 block text-[11px] text-ink-muted">
                        {dictionary.skipCupDrawingUclScope ??
                          "Applies to the play-off, Round of 16, quarter-final, and semi-final draws."}
                      </span>
                    )}
                  </span>
                </label>
              );
            })}
          </div>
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
            disabled={competitions.length === 0}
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
