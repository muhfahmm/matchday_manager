import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "../../../../i18n/useTranslation";
import type { EnglandCupId } from "../../../../competitionLogic/england/rulesLogic";
import {
  getCupDrawAutoSkipCompetitions,
  getCupRoundParticipants,
  isCupDrawCompleted,
  type CupDrawCalendarEvent,
  type CupDrawTeamRosterEntry,
} from "./cupDrawLogic";

interface SkipCupDrawingModalProps {
  drawEvents: CupDrawCalendarEvent[];
  teamRoster: CupDrawTeamRosterEntry[];
  onClose: () => void;
  onSave: (competitionIds: EnglandCupId[]) => void;
}

export function SkipCupDrawingModal({
  drawEvents,
  teamRoster,
  onClose,
  onSave,
}: SkipCupDrawingModalProps) {
  const t = useTranslation("career-hub");
  const dictionary = t as unknown as Record<string, string>;
  const competitions = useMemo(
    () =>
      [...new Set(drawEvents.map((event) => event.competitionId))].sort(),
    [drawEvents]
  );
  const availableEvents = useMemo(() => {
    const seenCompetitions = new Set<EnglandCupId>();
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
            teamRoster
          ).length < 2
        ) {
          return false;
        }
        seenCompetitions.add(event.competitionId);
        return true;
      });
  }, [drawEvents, teamRoster]);
  const [selectedCompetitions, setSelectedCompetitions] = useState<
    EnglandCupId[]
  >(() => getCupDrawAutoSkipCompetitions());

  useEffect(() => {
    setSelectedCompetitions((selected) =>
      selected.filter((competitionId) =>
        competitions.includes(competitionId)
      )
    );
  }, [competitions]);

  const competitionName = (competitionId: EnglandCupId) =>
    competitionId === "fa_cup" ? "FA Cup" : "Carabao Cup";
  const roundName = (event: CupDrawCalendarEvent) =>
    dictionary[
      `${event.competitionId === "fa_cup" ? "cupFaRound" : "cupEflRound"}${event.roundNumber}`
    ] ?? event.roundName;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-2xl rounded-panel border border-hairline bg-surface p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-hairline pb-3">
          <div>
            <h4 className="text-base font-extrabold text-ink">
              {dictionary.skipCupDrawingTitle ?? "Pengaturan Lewati Undian"}
            </h4>
            <p className="mt-1 text-xs text-ink-muted">
              {dictionary.skipCupDrawingDescription ??
                "Preferensi ini hanya disimpan. Undian dilakukan otomatis saat Anda melewati tanggal undian."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={dictionary.modalClose ?? "Tutup"}
            className="cursor-pointer rounded-menu border border-hairline bg-elevated px-2.5 py-1 text-xs font-semibold text-ink hover:bg-surface"
          >
            ✕
          </button>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2">
          <h5 className="text-xs font-bold text-ink">
            {dictionary.skipCupDrawingChoose ??
              "Pilih kompetisi untuk dilewati saat skip"}
          </h5>
          <span className="text-[11px] text-ink-muted">
            {(dictionary.skipCupDrawingSelected ?? "{count} dipilih").replace(
              "{count}",
              String(selectedCompetitions.length)
            )}
          </span>
        </div>

        {competitions.length === 0 ? (
          <p className="mt-3 rounded-menu border border-hairline bg-elevated/50 p-3 text-xs text-ink-muted">
            {dictionary.skipCupDrawingNoRounds ??
              "Tidak ada kompetisi cup yang tersedia."}
          </p>
        ) : (
          <div className="mt-2 space-y-2">
            {competitions.map((competitionId) => {
              const event = availableEvents.find(
                (availableEvent) =>
                  availableEvent.competitionId === competitionId
              );
              const isSelected = selectedCompetitions.includes(competitionId);
              const participantCount = event
                ? getCupRoundParticipants(
                    event.competitionId,
                  event.roundNumber,
                  teamRoster
                  ).length
                : 0;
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
                    className="mt-0.5 size-4 accent-blue-500"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold text-ink">
                      {competitionName(competitionId)}
                    </span>
                    <span className="mt-1 block text-xs text-ink-muted">
                      {event
                        ? `${roundName(event)} · ${event.date} · ${participantCount} ${
                            dictionary.skipCupDrawingParticipants ?? "tim peserta"
                          }`
                        : dictionary.skipCupDrawingWaiting ??
                          "Putaran berikutnya belum tersedia."}
                    </span>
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
            {dictionary.btnCancel ?? "Batal"}
          </button>
          <button
            type="button"
            disabled={competitions.length === 0}
            onClick={() => onSave(selectedCompetitions)}
            className="cursor-pointer rounded-menu bg-accent px-4 py-2 text-xs font-bold text-white hover:bg-accent-bright disabled:cursor-not-allowed disabled:opacity-50"
          >
            {dictionary.skipCupDrawingSave ?? "Simpan"}
          </button>
        </div>
      </div>
    </div>
  );
}
