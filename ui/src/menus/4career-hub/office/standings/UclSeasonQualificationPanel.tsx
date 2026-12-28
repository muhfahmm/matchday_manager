import type { CupDrawTeamRosterEntry } from "../cup_draw/cupDrawLogic";
import type { UclSeasonQualification } from "../../../../competitionLogic/europe/europeanSeasonQualification";
import { useTranslation } from "../../../../i18n/useTranslation";

interface UclSeasonQualificationPanelProps {
  state: UclSeasonQualification;
  teamRoster: CupDrawTeamRosterEntry[];
}

export function UclSeasonQualificationPanel({
  state,
  teamRoster,
}: UclSeasonQualificationPanelProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const teamsByName = new Map(
    teamRoster.map((team) => [team.club_name.toLowerCase(), team])
  );
  const panelTitle = state.pendingPlayoffSlots > 0
    ? t.uclQualificationWaitingTitle ?? "UCL league phase · awaiting qualification"
    : t.uclQualificationPotTitle ?? "UCL league phase draw";

  return (
    <section className="space-y-4 rounded-menu border border-hairline bg-surface p-4">
      <header className="space-y-1">
        <h3 className="text-sm font-extrabold text-ink">{panelTitle}</h3>
        {state.pendingPlayoffSlots > 0 ? (
          <p className="text-xs text-ink-muted">
            {(t.uclQualificationWaitingDescription ??
              "{count} teams are confirmed. The remaining places stay TBA until all qualification play-offs are complete.")
              .replace("{count}", String(state.directTeams.length))}
          </p>
        ) : (
          <p className="text-xs text-ink-muted">
            {(t.uclQualificationPotDescription ??
              "The 36 qualified teams are sorted into four pots. The league-phase match draw is scheduled for {date}.")
              .replace("{date}", state.drawDate ?? "")}
          </p>
        )}
      </header>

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
              key={`ucl-tba-${index}`}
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
              key={`ucl-pot-${index + 1}`}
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
