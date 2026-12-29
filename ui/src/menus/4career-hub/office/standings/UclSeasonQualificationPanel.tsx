import type { CupDrawTeamRosterEntry } from "../cup_draw/cupDrawLogic";
import type { UclSeasonQualification } from "../../../../competitionLogic/europe/europeanSeasonQualification";
import type { EuropeanCompetition } from "../../../../competitionLogic/europe/europeanSlotsLogic";
import { useTranslation } from "../../../../i18n/useTranslation";

interface EuropeanSeasonQualificationPanelProps {
  competition: EuropeanCompetition;
  state: UclSeasonQualification;
  teamRoster: CupDrawTeamRosterEntry[];
}

export function EuropeanSeasonQualificationPanel({
  competition,
  state,
  teamRoster,
}: EuropeanSeasonQualificationPanelProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const competitionName = competition.toUpperCase();
  const teamsByName = new Map(
    teamRoster.map((team) => [team.club_name.toLowerCase(), team])
  );
  const panelTitle = state.pendingPlayoffSlots > 0
    ? competition === "ucl"
      ? t.uclQualificationWaitingTitle ?? "UCL league phase · awaiting qualification"
      : `${competitionName} league phase · awaiting qualification`
    : competition === "ucl"
      ? t.uclQualificationPotTitle ?? "UCL league phase draw"
      : `${competitionName} league phase draw`;
  const waitingDescription =
    (competition === "ucl" && t.uclQualificationWaitingDescription) ||
    "{count} teams are confirmed directly; {qualifiers} teams enter qualification. Remaining places stay TBA until the play-offs are complete.";
  const potDescription =
    (competition === "ucl" && t.uclQualificationPotDescription) ||
    "The 36 qualified teams are sorted into four pots. The league-phase match draw is scheduled for {date}.";

  return (
    <section className="space-y-4 rounded-menu border border-hairline bg-surface p-4">
      <header className="space-y-1">
        <h3 className="text-sm font-extrabold text-ink">{panelTitle}</h3>
        <div className="flex flex-wrap gap-2 text-[10px] font-semibold text-ink-muted">
          <span>Direct: {state.directTeams.length}</span>
          <span>
            Qualifiers: {state.qualificationTeams?.length ?? 0}
          </span>
          <span>League phase slots: 36</span>
          <span>TBA: {state.pendingPlayoffSlots}</span>
        </div>
        {state.pendingPlayoffSlots > 0 ? (
          <p className="text-xs text-ink-muted">
            {waitingDescription.replace(
              "{count}",
              String(state.directTeams.length)
            ).replace(
              "{qualifiers}",
              String(state.qualificationTeams?.length ?? 0)
            )}
          </p>
        ) : (
          <p className="text-xs text-ink-muted">
            {potDescription.replace("{date}", state.drawDate ?? "")}
          </p>
        )}
      </header>

      {state.qualificationTeams && state.qualificationTeams.length > 0 && (
        <section className="space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wide text-amber-200">
            Teams entering qualification
          </h4>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {state.qualificationTeams.map((club) => (
              <div
                key={`${competition}-qualifying-${club}`}
                className="truncate rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-2 text-xs font-semibold text-ink"
                title={club}
              >
                {club}
              </div>
            ))}
          </div>
        </section>
      )}

      {state.pendingPlayoffSlots > 0 ? (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {state.directTeams.map((club) => (
            <div
              key={club}
              className="truncate rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-2 text-xs font-semibold text-ink"
              title={club}
            >
              {club}
            </div>
          ))}
          {Array.from({ length: state.pendingPlayoffSlots }, (_, index) => (
            <div
              key={`${competition}-tba-${index}`}
              className="rounded-lg border border-dashed border-amber-500/50 bg-amber-500/10 px-2.5 py-2 text-xs font-bold text-amber-200"
            >
              {t.uclQualificationTba ?? "TBA · Play-off"}
            </div>
          ))}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {state.pots.map((pot, index) => (
            <section
              key={`${competition}-pot-${index + 1}`}
              className="rounded-lg border border-hairline bg-elevated p-3"
            >
              <h4 className="mb-2 text-xs font-extrabold uppercase tracking-wide text-accent-bright">
                Pot {index + 1}
              </h4>
              <ol className="space-y-1.5">
                {pot.map((club) => {
                  const team = teamsByName.get(club.toLowerCase());
                  return (
                    <li
                      key={club}
                      className="flex items-center justify-between gap-2 text-xs text-ink"
                    >
                      <span className="truncate">{club}</span>
                      <span className="shrink-0 tabular text-[10px] text-ink-muted">
                        {team?.ovr ?? "—"}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </section>
          ))}
        </div>
      )}
    </section>
  );
}
