import { useEffect, useState } from "react";
import { useTranslation } from "../../../../../i18n/useTranslation";
import type { PlayerRow } from "../../../home/HomeTab";
import { TacticsTab } from "../../../tactics/TacticsTab";
import { SquadTab as SquadHubView } from "../../../squad/squad_hub/SquadHubView";
import type { StandingRow } from "../shared/standingsData";

export type StandingsClubPageView =
  | "profile"
  | "squadHub"
  | "squad"
  | "fixtures"
  | "compare";

export interface StandingsClubInfo {
  id?: string;
  country: string;
  league: string;
  tier: number;
  club_name: string;
  shortname?: string;
  ovr?: number;
  stadium_name?: string;
  stadium_capacity?: string;
  founded?: number;
  based_city?: string;
  nickname?: string;
  reputation_label?: string;
  board_expectation?: string;
}

export interface StandingsClubFixture {
  id: string;
  date: string;
  home: string;
  away: string;
  score?: string;
}

interface StandingsClubPageProps {
  club: StandingsClubInfo;
  saveId: string;
  careerStartDate: string;
  view: StandingsClubPageView;
  onViewChange: (view: StandingsClubPageView) => void;
  onBack: () => void;
  currentDate: string;
  isUserClub: boolean;
  userClubName: string;
  clubStanding?: StandingRow;
  userStanding?: StandingRow;
  fixtures: StandingsClubFixture[];
  headToHead: StandingsClubFixture[];
}

const VIEWS: { key: StandingsClubPageView; label: string }[] = [
  { key: "profile", label: "clubPageProfile" },
  { key: "squadHub", label: "clubPageSquadHub" },
  { key: "squad", label: "clubPageSquad" },
  { key: "fixtures", label: "clubPageFixtures" },
  { key: "compare", label: "clubPageCompare" },
];

export function StandingsClubPage({
  club,
  saveId,
  careerStartDate,
  view,
  onViewChange,
  onBack,
  currentDate,
  isUserClub,
  userClubName,
  clubStanding,
  userStanding,
  fixtures,
  headToHead,
}: StandingsClubPageProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const [players, setPlayers] = useState<PlayerRow[]>([]);
  const [playersLoading, setPlayersLoading] = useState(false);
  const [playersError, setPlayersError] = useState<string | null>(null);
  const shouldLoadPlayers = view === "squad" || view === "squadHub";

  useEffect(() => {
    if (!shouldLoadPlayers) return;
    if (!club.id) {
      setPlayers([]);
      setPlayersLoading(false);
      setPlayersError(t.clubSquadIdMissing ?? "Club player data is unavailable.");
      return;
    }
    const getPlayersByClub = window.matchdayApi?.getPlayersByClub;
    if (!getPlayersByClub) {
      setPlayersLoading(false);
      setPlayersError(t.clubSquadApiMissing ?? "Player data service is unavailable.");
      return;
    }
    let active = true;
    setPlayersLoading(true);
    setPlayersError(null);
    getPlayersByClub(club.id, currentDate)
      .then((rows) => {
        if (active) setPlayers(rows as PlayerRow[]);
      })
      .catch((error: unknown) => {
        if (!active) return;
        const message =
          error instanceof Error ? error.message : String(error);
        setPlayersError(message);
        console.error("Could not load standings club squad.", error);
      })
      .finally(() => {
        if (active) setPlayersLoading(false);
      });
    return () => {
      active = false;
    };
  }, [club.id, currentDate, shouldLoadPlayers, t]);

  const availableViews = VIEWS.filter(
    ({ key }) => key !== "compare" || !isUserClub
  );
  const titleByView: Record<StandingsClubPageView, string> = {
    profile: t.clubPageProfile ?? "Profile",
    squadHub: t.clubPageSquadHub ?? "Squad Hub",
    squad: t.clubPageSquad ?? "Squad & Tactics",
    fixtures: t.clubPageFixtures ?? "Fixtures & Results",
    compare: t.clubPageCompare ?? "Comparison",
  };
  const formatForm = (row?: StandingRow) =>
    row?.form?.length ? row.form.join(" · ") : "—";

  return (
    <section
      aria-labelledby="standings-club-page-title"
      className="flex min-h-0 w-full flex-col gap-4"
    >
      <header className="border-b border-hairline pb-4">
        <button
          type="button"
          onClick={onBack}
          className="mb-3 cursor-pointer rounded-menu border border-hairline bg-elevated px-3 py-1.5 text-xs font-semibold text-ink-muted hover:border-accent/60 hover:text-ink"
        >
          ← {t.clubBackToStandings ?? "Back to Standings"}
        </button>
        <h2
          id="standings-club-page-title"
          className="text-xl font-extrabold text-ink"
        >
          {club.club_name}
        </h2>
        <p className="mt-1 text-xs text-ink-muted">
          {club.country} · {club.league} · {titleByView[view]}
        </p>
      </header>

      <nav className="flex flex-wrap gap-1.5" aria-label={t.clubPageViews ?? "Club views"}>
          {availableViews.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              onClick={() => onViewChange(key)}
              className={`cursor-pointer rounded-menu border px-2.5 py-1.5 text-[11px] font-semibold ${
                view === key
                  ? "border-accent bg-accent/15 text-accent-bright"
                  : "border-hairline bg-elevated text-ink-muted hover:text-ink"
              }`}
            >
              {t[label] ?? titleByView[key]}
            </button>
          ))}
      </nav>

        {view === "profile" && (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {[
              [t.clubProfileCity ?? "City", club.based_city],
              [t.clubProfileStadium ?? "Stadium", club.stadium_name],
              [t.clubProfileCapacity ?? "Capacity", club.stadium_capacity],
              [t.clubProfileFounded ?? "Founded", club.founded],
              [t.clubProfileReputation ?? "Reputation", club.reputation_label],
              [t.clubProfileOvr ?? "Squad OVR", club.ovr],
              [t.clubProfileBoard ?? "Board expectation", club.board_expectation],
              [t.clubProfileNickname ?? "Nickname", club.nickname],
            ]
              .filter(([, value]) => value !== undefined && value !== null && value !== "")
              .map(([label, value]) => (
                <div
                  key={String(label)}
                  className="rounded-menu border border-hairline bg-elevated p-3"
                >
                  <div className="text-[10px] font-semibold text-ink-muted">
                    {label}
                  </div>
                  <div className="mt-1 text-sm font-bold text-ink">
                    {value}
                  </div>
                </div>
              ))}
            {clubStanding && (
              <div className="rounded-menu border border-hairline bg-elevated p-3">
                <div className="text-[10px] font-semibold text-ink-muted">
                  {t.clubProfilePosition ?? "League position"}
                </div>
                <div className="mt-1 text-sm font-bold text-ink">
                  #{clubStanding.pos} · {clubStanding.pts} {t.colPts ?? "Pts"}
                </div>
              </div>
            )}
          </div>
        )}

        {view === "squad" && (
          <div className="min-h-0">
            {playersLoading ? (
              <p role="status" className="text-xs text-ink-muted">
                {t.clubSquadLoading ?? "Loading squad..."}
              </p>
            ) : playersError ? (
              <p role="alert" className="text-xs text-red-300">
                {playersError}
              </p>
            ) : players.length === 0 ? (
              <p className="rounded-menu border border-hairline bg-elevated p-3 text-xs text-ink-muted">
                {t.clubSquadEmpty ?? "No player data is available for this club."}
              </p>
            ) : (
              <TacticsTab
                players={players}
                defaultFormation="4-2-3-1"
                readOnlyLineup
              />
            )}
          </div>
        )}

        {view === "squadHub" && (
          <div>
            {playersLoading ? (
              <p role="status" className="text-xs text-ink-muted">
                {t.clubSquadLoading ?? "Loading squad..."}
              </p>
            ) : playersError ? (
              <p role="alert" className="text-xs text-red-300">
                {playersError}
              </p>
            ) : players.length === 0 ? (
              <p className="rounded-menu border border-hairline bg-elevated p-3 text-xs text-ink-muted">
                {t.clubSquadEmpty ?? "No player data is available for this club."}
              </p>
            ) : (
              <SquadHubView
                players={players}
                saveId={saveId}
                clubId={club.id ?? club.club_name}
                clubName={club.club_name}
                clubCountry={club.country}
                clubLeague={club.league}
                currentDate={currentDate}
                careerStartDate={careerStartDate}
                readOnly
              />
            )}
          </div>
        )}

        {view === "fixtures" && (
          <div className="max-h-80 overflow-y-auto rounded-menu border border-hairline">
            {fixtures.length === 0 ? (
              <p className="p-3 text-xs text-ink-muted">
                {t.clubFixturesUnavailable ?? "No league fixtures are available for this club yet."}
              </p>
            ) : (
              fixtures.map((fixture) => (
                <div
                  key={fixture.id}
                  className="grid grid-cols-[90px_1fr_auto] items-center gap-2 border-b border-hairline/50 px-3 py-2 last:border-b-0"
                >
                  <span className="text-[10px] text-ink-muted">
                    {fixture.date}
                  </span>
                  <span className="truncate text-xs font-semibold text-ink">
                    {fixture.home} <span className="text-ink-muted">vs</span>{" "}
                    {fixture.away}
                  </span>
                  <span className="text-xs font-bold tabular-nums text-accent-bright">
                    {fixture.score ?? t.fixtureUpcoming ?? "Upcoming"}
                  </span>
                </div>
              ))
            )}
          </div>
        )}

        {view === "compare" && (
          <div className="space-y-3">
            {clubStanding && userStanding ? (
              <>
                <div className="overflow-x-auto rounded-menu border border-hairline">
                  <table className="w-full min-w-[420px] text-xs">
                    <thead className="text-ink-muted">
                      <tr className="border-b border-hairline">
                        <th className="p-2 text-left">{t.compareMetric ?? "Metric"}</th>
                        <th className="p-2 text-right">{club.club_name}</th>
                        <th className="p-2 text-right">{userClubName}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        [t.clubProfilePosition ?? "Position", `#${clubStanding.pos}`, `#${userStanding.pos}`],
                        [t.colPlayed ?? "Played", clubStanding.played, userStanding.played],
                        [t.colPts ?? "Points", clubStanding.pts, userStanding.pts],
                        [t.colGf ?? "Goals for", clubStanding.gf, userStanding.gf],
                        [t.colGa ?? "Goals against", clubStanding.ga, userStanding.ga],
                        [t.colGd ?? "Goal difference", clubStanding.gd, userStanding.gd],
                        [t.clubForm ?? "Form", formatForm(clubStanding), formatForm(userStanding)],
                      ].map(([label, clubValue, userValue]) => (
                        <tr key={String(label)} className="border-b border-hairline/50 last:border-0">
                          <th className="p-2 text-left font-medium text-ink-muted">{label}</th>
                          <td className="p-2 text-right font-semibold text-ink">{clubValue}</td>
                          <td className="p-2 text-right font-semibold text-ink">{userValue}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="text-[10px] text-ink-muted">
                  {t.clubExpectedGoalsUnavailable ?? "xG is not recorded in this save; comparison uses goals for/against instead."}
                </p>
                <div className="rounded-menu border border-hairline bg-elevated p-3">
                  <h3 className="text-xs font-bold text-ink">
                    {t.clubHeadToHead ?? "Head-to-head"}
                  </h3>
                  {headToHead.length > 0 ? (
                    headToHead.map((fixture) => (
                      <p key={fixture.id} className="mt-1 text-xs text-ink-muted">
                        {fixture.date} · {fixture.home} {fixture.score ?? "—"} {fixture.away}
                      </p>
                    ))
                  ) : (
                    <p className="mt-1 text-xs text-ink-muted">
                      {t.clubHeadToHeadEmpty ?? "No head-to-head result is recorded this season."}
                    </p>
                  )}
                </div>
              </>
            ) : (
              <p className="text-xs text-ink-muted">
                {t.clubComparisonUnavailable ?? "League comparison data is unavailable."}
              </p>
            )}
          </div>
        )}
    </section>
  );
}
