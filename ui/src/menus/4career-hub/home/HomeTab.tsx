import { useTranslation } from "../../../i18n/useTranslation";
import type { TeamOption } from "../../2team-picker/TeamPickerScreen";
import {
  generateLeagueFixtures,
  normalizeFixtureClubName,
  getSeasonStartYear,
} from "../office/fixtures/fixturesData";
import { getLeagueStandings, getTeamForm } from "../office/standings/shared/standingsData";
import type { InjuryWorldState } from "../squad/logic/injuries_logic/types";

export type PlayerContractSource =
  | "transfermarkt_2026_27"
  | "renewed";

export interface PlayerRow {
  id: string;
  name: string;
  nationality: string;
  nationality_iso: string;
  position: string;
  primary_position?: string;
  secondary_position?: string | null;
  tertiary_position?: string | null;
  age: number;
  ovr: number;
  pot: number;
  wage: number;
  contract_expires_at?: string | null;
  contract_source?: PlayerContractSource;
  contract_years?: number;
  weekly_wage_eur?: number | null;
  release_clause_eur?: number | null;
  sell_on_pct?: number | null;
  appearance_bonus_eur?: number | null;
}

interface HomeTabProps {
  team: TeamOption;
  players: PlayerRow[];
  currentDate?: string;
  injuryWorldState?: InjuryWorldState | null;
  leagueTeams?: string[];
  europeanTeams?: import("../office/cup_draw/cupDrawLogic").CupDrawTeamRosterEntry[];
}

function formatBudget(amount: number): string {
  if (amount >= 1_000_000) {
    return `€${(amount / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  }
  return `€${amount.toLocaleString()}`;
}

export function HomeTab({
  team,
  players,
  currentDate = "2026-07-01",
  injuryWorldState,
  leagueTeams,
  europeanTeams = [],
}: HomeTabProps) {
  const t = useTranslation("career-hub");
  const userEuropeanEntry = europeanTeams.find(
    (club) =>
      normalizeFixtureClubName(club.club_name) ===
      normalizeFixtureClubName(team.club_name)
  );

  const nextMatch = (() => {
    const all = generateLeagueFixtures(
      team?.club_name ?? "Man City",
      team?.league ?? "Premier League",
      team?.cup_competitions ?? "FA Cup | Carabao Cup | Champions League",
      team?.stadium_name,
      leagueTeams,
      getSeasonStartYear(currentDate),
      {
        ucl: userEuropeanEntry?.ucl,
        uel: userEuropeanEntry?.uel,
        uecl: userEuropeanEntry?.uecl,
      },
      europeanTeams
    );
    return all.find((f) => f.date >= currentDate) ?? all[all.length - 1];
  })();
  const leagueStandings = getLeagueStandings(leagueTeams ?? [], team.league);
  const normClub = (n: string) =>
    n
      .toLowerCase()
      .replace(/manchester/g, "man")
      .replace(/nottingham/g, "nott'm")
      .replace(/wolverhampton.*/g, "wolves")
      .replace(/tottenham.*/g, "tottenham")
      .replace(/brighton.*/g, "brighton")
      .replace(/west ham.*/g, "west ham")
      .replace(/newcastle.*/g, "newcastle")
      .trim();
  const getClubPos = (clubName: string) =>
    leagueStandings.find((r) => normClub(r.club) === normClub(clubName))?.pos ??
    1;
  const userPos = getClubPos(team?.club_name ?? "Man City");
  const oppPos = nextMatch ? getClubPos(nextMatch.opponent) : 1;
  const isToday = nextMatch?.date === currentDate;
  const nextMatchWeather = nextMatch?.weather.replace(
    /^Clear(?=\s|$)/,
    (t as unknown as Record<string, string>).weatherClear ?? "Clear"
  );

  const totalPlayers = players.length || 25;
  const fitCount = Math.max(0, totalPlayers - 2);
  const doubtCount = totalPlayers > 2 ? 1 : 0;
  const injuredPlayerIds = new Set(players.map((player) => player.id));
  const injuredCount = injuryWorldState?.injuries.filter(
    (injury) =>
      injury.isActive && injuredPlayerIds.has(injury.playerId)
  ).length ?? 0;
  const suspendedCount = 0;

  return (
    <div className="laptop-home-dashboard grid h-full min-h-0 grid-cols-1 gap-4 md:grid-cols-3 md:grid-rows-[auto_minmax(0,1fr)]">
      {/* 2. Inbox / Action Queue (Prioritas Tinggi) */}
      <section className="flex min-h-0 min-w-0 flex-col gap-3 rounded-menu border border-hairline bg-surface p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-accent-bright">
            {t.actionQueueTitle}
          </h2>
          <span className="tabular rounded-menu border border-accent/40 bg-accent/15 px-2.5 py-0.5 text-[11px] font-bold text-accent-bright">
            {t.actionQueueBadge}
          </span>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-start justify-between gap-3 rounded-menu border border-hairline bg-elevated p-3">
            <div>
              <span className="block text-xs font-bold text-ink">
                {t.actionTransfer}
              </span>
              <span className="text-[11px] text-ink-muted">
                {t.actionTransferDesc}
              </span>
            </div>
            <span className="shrink-0 rounded border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-300">
              {(t as unknown as Record<string,string>).urgent ?? "URGENT"}
            </span>
          </div>

          <div className="flex items-start justify-between gap-3 rounded-menu border border-hairline bg-elevated p-3">
            <div>
              <span className="block text-xs font-bold text-ink">
                {t.actionContract}
              </span>
              <span className="text-[11px] text-ink-muted">
                {t.actionContractDesc}
              </span>
            </div>
            <span className="shrink-0 rounded border border-hairline bg-surface px-2 py-0.5 text-[10px] font-semibold text-ink-muted">
              {(t as unknown as Record<string,string>).info ?? "INFO"}
            </span>
          </div>

          <div className="flex items-start justify-between gap-3 rounded-menu border border-hairline bg-elevated p-3">
            <div>
              <span className="block text-xs font-bold text-ink">
                {t.actionBoard}
              </span>
              <span className="text-[11px] text-ink-muted">
                {t.actionBoardDesc}
              </span>
            </div>
            <span className="shrink-0 rounded border border-accent/40 bg-accent/15 px-2 py-0.5 text-[10px] font-bold text-accent-bright">
              {(t as unknown as Record<string,string>).board ?? "BOARD"}
            </span>
          </div>
        </div>
      </section>

      {/* 3. Next / Today's Match Schedule */}
      <section className="flex min-h-0 min-w-0 flex-col justify-between gap-4 rounded-menu border border-hairline bg-surface p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-accent-bright">
            {isToday
              ? (t as unknown as Record<string, string>).matchdayToday ?? "Matchday Today"
              : (t as unknown as Record<string, string>).nextMatchTitle ?? "Next Match"}
          </h2>
          {nextMatch && (
            <span className="rounded bg-accent/15 px-2 py-0.5 text-[10px] font-bold text-accent-bright">
              {nextMatch.compName} · {nextMatch.round}
            </span>
          )}
        </div>

        {nextMatch ? (
          <>
            <div className="rounded-menu border border-hairline bg-elevated p-3.5">
              <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-ink-muted">
                <span>
                  {nextMatch.isHome
                    ? (t as unknown as Record<string,string>).homeShort ?? "HOME"
                    : (t as unknown as Record<string,string>).awayShort ?? "AWAY"} · {nextMatch.venue}
                </span>
                <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                  {oppPos <= 6
                    ? (t as unknown as Record<string,string>).bigMatch ?? "Big Match"
                    : `${(t as unknown as Record<string,string>).rank ?? "Rank"} #${oppPos}`}
                </span>
              </div>

              <div className="mt-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full border border-accent/40 bg-accent/15 text-[10px] font-extrabold text-accent-bright">
                    {team.shortname}
                  </span>
                  <div>
                    <div className="text-sm font-extrabold text-ink">
                      {team.club_name} <span className="text-[11px] text-ink-muted">#{userPos}</span>
                    </div>
                    <div className="mt-0.5 flex gap-1">
                      {Array.from({ length: 5 }, (_, idx) => {
                        const res = getTeamForm(team.club_name)[idx] ?? "-";
                        const cls =
                          res === "W"
                            ? "bg-emerald-500/20 text-emerald-300"
                            : res === "D"
                            ? "bg-amber-500/20 text-amber-300"
                            : res === "L"
                            ? "bg-red-500/20 text-red-300"
                            : "bg-zinc-500/20 text-zinc-400";
                        return (
                          <span
                            key={idx}
                            className={`rounded px-1 text-[9px] font-bold ${cls}`}
                          >
                            {res}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <span className="text-xs font-extrabold text-ink-muted">{(t as unknown as Record<string,string>).vs ?? "VS"}</span>

                <div className="flex items-center gap-2 text-right">
                  <div>
                    <div className="text-sm font-extrabold text-ink">
                      <span className="text-[11px] text-ink-muted">#{oppPos}</span>{" "}
                      {nextMatch.opponent}
                    </div>
                    <div className="mt-0.5 flex justify-end gap-1">
                      {Array.from({ length: 5 }, (_, idx) => {
                        const res = getTeamForm(nextMatch.opponent)[idx] ?? "-";
                        const cls =
                          res === "W"
                            ? "bg-emerald-500/20 text-emerald-300"
                            : res === "D"
                            ? "bg-amber-500/20 text-amber-300"
                            : res === "L"
                            ? "bg-red-500/20 text-red-300"
                            : "bg-zinc-500/20 text-zinc-400";
                        return (
                          <span
                            key={idx}
                            className={`rounded px-1 text-[9px] font-bold ${cls}`}
                          >
                            {res}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                  <span className="flex h-7 w-7 items-center justify-center rounded-full border border-hairline bg-surface text-[10px] font-extrabold text-ink">
                    {nextMatch.opponent.slice(0, 3).toUpperCase()}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2 text-xs">
              <div className="flex items-center justify-between rounded-menu border border-hairline bg-elevated px-3.5 py-2">
                <span className="text-ink-muted">
                  {(t as unknown as Record<string, string>).dateKickoff ?? "Date & Kick-off"}
                </span>
                <span className="tabular font-bold text-ink">
                  {nextMatch.date} · {nextMatch.time}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-menu border border-hairline bg-elevated px-3.5 py-2">
                <span className="text-ink-muted">
                  {(t as unknown as Record<string, string>).h2hLast5 ?? "Head-to-Head (Last 5)"}
                </span>
                <span className="tabular font-bold text-ink">
                  {(t as unknown as Record<string,string>).h2hResult ?? "2W - 2D - 1L"} · <span className="text-accent-bright">{(t as unknown as Record<string,string>).lastResult ?? "Last"}: 2-1</span>
                </span>
              </div>
              <div className="flex items-center justify-between rounded-menu border border-hairline bg-elevated px-3.5 py-2">
                <span className="text-ink-muted">
                  {(t as unknown as Record<string, string>).conditionsLabel ?? "Conditions"}
                </span>
                <span className="font-semibold text-ink">
                  {nextMatchWeather} · {(t as unknown as Record<string,string>).pitchExcellentTv ?? "Pitch: Excellent · TV"}
                </span>
              </div>
            </div>
          </>
        ) : (
          <p className="text-xs text-ink-muted">{t.nextMatchEmpty}</p>
        )}
      </section>

      {/* 5. League Standings Mini-Widget */}
      <section className="flex min-h-0 min-w-0 flex-col gap-3 rounded-menu border border-hairline bg-surface p-5">
        <h2 className="text-sm font-bold text-accent-bright">
          {t.standingsTitle}
        </h2>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-menu border border-hairline bg-elevated p-2.5">
            <span className="tabular block text-lg font-extrabold text-accent-bright">
              #1
            </span>
            <span className="text-[10px] text-ink-muted">{t.positionLabel}</span>
          </div>
          <div className="rounded-menu border border-hairline bg-elevated p-2.5">
            <span className="tabular block text-lg font-extrabold text-ink">
              0 pts
            </span>
            <span className="text-[10px] text-ink-muted">{t.gapTitleLabel}</span>
          </div>
          <div className="rounded-menu border border-hairline bg-elevated p-2.5">
            <span className="tabular block text-lg font-extrabold text-ink">
              +0
            </span>
            <span className="text-[10px] text-ink-muted">{t.gapRelLabel}</span>
          </div>
        </div>
        <div className="flex items-center justify-between rounded-menu border border-hairline bg-elevated px-3.5 py-2.5 text-xs">
          <span className="text-ink-muted">{t.formLabel}</span>
          <div className="flex gap-1.5 font-mono text-[11px] font-bold">
            {["-", "-", "-", "-", "-"].map((res, idx) => (
              <span
                key={idx}
                className="flex h-5 w-5 items-center justify-center rounded bg-zinc-500/20 text-zinc-400"
              >
                {res}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Board & Dressing Room Pulse */}
      <section className="flex min-h-0 min-w-0 flex-col gap-3 rounded-menu border border-hairline bg-surface p-5">
        <h2 className="text-sm font-bold text-accent-bright">{t.pulseTitle}</h2>
        <div className="flex flex-col gap-2 text-xs">
          <div className="flex justify-between rounded-menu border border-hairline bg-elevated px-3 py-2">
            <span className="text-ink-muted">{t.boardConfidenceLabel}</span>
            <span className="tabular font-bold text-accent-bright">B+ (78%)</span>
          </div>
          <div className="flex justify-between rounded-menu border border-hairline bg-elevated px-3 py-2">
            <span className="text-ink-muted">{t.moraleLabel}</span>
            <span className="font-bold text-ink">{t.moraleValue}</span>
          </div>
          <div className="rounded-menu border border-hairline bg-elevated px-3 py-2">
            <span className="block text-[10px] text-ink-muted">{t.alertLabel}</span>
            <span className="font-semibold text-ink">{t.alertValue}</span>
          </div>
        </div>
      </section>

      {/* 7. Finance & Transfer Ticker */}
      <section className="flex min-h-0 min-w-0 flex-col gap-3 rounded-menu border border-hairline bg-surface p-5">
        <h2 className="text-sm font-bold text-accent-bright">
          {t.financeTitle}
        </h2>
        <div className="grid grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-menu border border-hairline bg-elevated p-3">
            <span className="block text-[10px] text-ink-muted">
              {t.transferBudget}
            </span>
            <span className="tabular text-sm font-extrabold text-accent-bright">
              {formatBudget(team.transfer_budget)}
            </span>
          </div>
          <div className="rounded-menu border border-hairline bg-elevated p-3">
            <span className="block text-[10px] text-ink-muted">
              {t.wageRemainingLabel}
            </span>
            <span className="tabular text-sm font-extrabold text-ink">
              €420K / wk
            </span>
          </div>
          <div className="rounded-menu border border-hairline bg-elevated p-3">
            <span className="block text-[10px] text-ink-muted">
              {t.cashflowLabel}
            </span>
            <span className="tabular font-bold text-emerald-400">
              {t.cashflowValue}
            </span>
          </div>
          <div className="rounded-menu border border-hairline bg-elevated p-3">
            <span className="block text-[10px] text-ink-muted">
              {t.deadlineLabel}
            </span>
            <span className="tabular font-bold text-ink">{t.deadlineValue}</span>
          </div>
        </div>
      </section>

      {/* 8. Scouting & Academy Feed */}
      <section className="flex min-h-0 min-w-0 flex-col gap-3 rounded-menu border border-hairline bg-surface p-5">
        <h2 className="text-sm font-bold text-accent-bright">
          {t.scoutingTitle}
        </h2>
        <div className="flex flex-col gap-2.5 text-xs">
          <div className="rounded-menu border border-hairline bg-elevated p-3">
            <span className="block text-[10px] text-ink-muted">
              {t.scoutReportLabel}
            </span>
            <span className="font-semibold text-ink">{t.scoutReportValue}</span>
          </div>
          <div className="rounded-menu border border-hairline bg-elevated p-3">
            <span className="block text-[10px] text-ink-muted">
              {t.youthIntakeLabel}
            </span>
            <span className="font-semibold text-ink">{t.youthIntakeValue}</span>
          </div>
        </div>
      </section>
    </div>
  );
}
