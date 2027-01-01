import type { CupDrawTeamRosterEntry } from "../../cup_draw/cupDrawLogic";
import {
  getEuropeanCompetitionQualification,
  type UclSeasonQualification,
} from "../../../../../competitionLogic/europe/europeanSeasonQualification";
import {
  normalizeEuropeanClubName,
  type EuropeanCompetition,
  type EuropeanQualificationEntries,
} from "../../../../../competitionLogic/europe/europeanSlotsLogic";
import { getEuropeanLeaguePhaseDrawEvent } from "../../fixtures/europeanLeaguePhaseDrawSchedule";
import { useTranslation } from "../../../../../i18n/useTranslation";

interface EuropeanSeasonQualificationPanelProps {
  competition: EuropeanCompetition;
  entries: EuropeanQualificationEntries | null;
  seasonYear: number;
  teamRoster: CupDrawTeamRosterEntry[];
}

export function UclSeasonQualificationPanel({
  competition,
  entries,
  seasonYear,
  teamRoster,
}: EuropeanSeasonQualificationPanelProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  if (!entries) {
    return (
      <p className="text-xs text-amber-200" role="status">
        {t.europeanQualificationDataUnavailable ??
          "European qualification data is not available for this season."}
      </p>
    );
  }

  const drawEvent = getEuropeanLeaguePhaseDrawEvent(
    entries,
    teamRoster,
    seasonYear
  );
  const state: UclSeasonQualification = getEuropeanCompetitionQualification({
    competition,
    entries,
    teamRoster,
    seasonYear,
    drawDate: drawEvent?.date,
  });
  const teamsByName = new Map(
    teamRoster.map((team) => [
      normalizeEuropeanClubName(team.club_name),
      team,
    ])
  );
  const competitionName = competition.toUpperCase();
  const panelTitle =
    state.pendingPlayoffSlots > 0
      ? competition === "ucl"
        ? t.uclQualificationWaitingTitle ??
          "UCL league phase · awaiting qualification"
        : `${competitionName} league phase · awaiting qualification`
      : competition === "ucl"
        ? t.uclQualificationPotTitle ?? "UCL league phase draw"
        : `${competitionName} league phase draw`;
  const waitingDescription =
    (competition === "ucl" && t.uclQualificationWaitingDescription) ||
    "{count} teams are confirmed directly. Remaining places stay TBA until qualification is complete.";
  const potDescription =
    (competition === "ucl" && t.uclQualificationPotDescription) ||
    "The 36 qualified teams are sorted into four pots. The league-phase draw is scheduled for {date}.";

  return (
    <section
      className="space-y-4 rounded-menu border border-hairline bg-surface p-4"
      aria-label={panelTitle}
    >
      <header className="space-y-2">
        <h3 className="text-sm font-extrabold text-ink">{panelTitle}</h3>
        <div className="flex flex-wrap gap-2 text-[10px] font-semibold text-ink-muted">
          <span>
            {(t.europeanSeasonQualificationDirectCount ?? "Direct: {count}")
              .replace("{count}", String(state.directTeams.length))}
          </span>
          <span>
            {(t.europeanSeasonQualificationQualifiersCount ??
              "Qualifiers: {count}").replace(
              "{count}",
              String(state.qualificationTeams.length)
            )}
          </span>
          <span>
            {(t.europeanSeasonQualificationSlotsCount ??
              "League-phase slots: {count}").replace(
              "{count}",
              String(state.participants.length)
            )}
          </span>
          <span>
            {(t.europeanSeasonQualificationPendingCount ?? "TBA: {count}")
              .replace("{count}", String(state.pendingPlayoffSlots))}
          </span>
        </div>
        {state.pendingPlayoffSlots > 0 ? (
          <p className="text-xs text-ink-muted">
            {waitingDescription.replace(
              "{count}",
              String(state.directTeams.length)
            )}
          </p>
        ) : (
          <p className="text-xs text-ink-muted">
            {state.leaguePhaseDrawn
              ? t.europeanLeaguePhaseDrawComplete ?? "Draw complete"
              : potDescription.replace("{date}", state.drawDate ?? "—")}
          </p>
        )}
      </header>

      {state.qualificationTeams.length > 0 && (
        <section className="space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wide text-amber-200">
            {t.europeanSeasonQualificationEntering ??
              "Teams entering qualification"}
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
          {state.participants.map((club) => (
            <div
              key={`${competition}-confirmed-${club}`}
              className="truncate rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-2 text-xs font-semibold text-ink"
              title={club}
            >
              {club}
            </div>
          ))}
          {Array.from(
            { length: state.pendingPlayoffSlots },
            (_, index) => (
              <div
                key={`${competition}-tba-${index}`}
                className="rounded-lg border border-dashed border-amber-500/50 bg-amber-500/10 px-2.5 py-2 text-xs font-bold text-amber-200"
              >
                {t.uclQualificationTba ?? "TBA · Play-off"}
              </div>
            )
          )}
        </div>
      ) : state.pots.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {state.pots.map((pot, index) => (
            <section
              key={`${competition}-pot-${index + 1}`}
              className="rounded-lg border border-hairline bg-elevated p-3"
            >
              <h4 className="mb-2 text-xs font-extrabold uppercase tracking-wide text-accent-bright">
                {(t.europeanLeaguePhasePot ?? "Pot {pot}").replace(
                  "{pot}",
                  String(index + 1)
                )}
              </h4>
              <ol className="space-y-1.5">
                {pot.map((club) => {
                  const team = teamsByName.get(
                    normalizeEuropeanClubName(club)
                  );
                  return (
                    <li
                      key={club}
                      className="flex items-center justify-between gap-2 text-xs text-ink"
                    >
                      <span className="truncate" title={club}>
                        {club}
                      </span>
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
      ) : (
        <p className="text-xs text-amber-200" role="status">
          {t.europeanQualificationDataUnavailable ??
            "Qualification data is incomplete; draw pots are not available yet."}
        </p>
      )}
    </section>
  );
}
