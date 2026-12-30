import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "../../../../i18n/useTranslation";
import { getLeagueStandings } from "../standings/standingsData";
import {
  normalizeFixtureClubName,
  type FixtureItem,
} from "../fixtures/fixturesData";
import {
  CAREER_SEASON_RECORDS_UPDATED_EVENT,
  createCareerSeasonRecord,
  loadCareerSeasonRecords,
  type CareerSeasonRecord,
} from "./careerRecords";

type CareerTab = "stats" | "records" | "trophies" | "hallOfFame";

interface MyCareerViewProps {
  saveId: string;
  seasonYear: number;
  currentDate: string;
  endOfSeasonDate: string;
  team?: {
    club_name?: string;
    country?: string;
    league?: string;
    ovr?: number;
    transfer_budget?: number;
  } | null;
  leagueTeams: string[];
  fixtures: FixtureItem[];
}

function getWinRate(record: CareerSeasonRecord): number {
  return record.played > 0 ? (record.won / record.played) * 100 : 0;
}

function formatWinRate(record: CareerSeasonRecord): string {
  return `${getWinRate(record).toFixed(0)}%`;
}

export function MyCareerView({
  saveId,
  seasonYear,
  currentDate,
  endOfSeasonDate,
  team,
  leagueTeams,
  fixtures,
}: MyCareerViewProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const [activeTab, setActiveTab] = useState<CareerTab>("stats");
  const [history, setHistory] = useState<CareerSeasonRecord[]>([]);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const clubName = team?.club_name ?? "";
  const country = team?.country ?? "";
  const league = team?.league ?? "";
  const seasonComplete = currentDate >= endOfSeasonDate;
  const leagueChampion = useMemo(() => {
    if (!seasonComplete || !clubName || leagueTeams.length === 0) return false;
    const table = getLeagueStandings(leagueTeams, league);
    return (
      normalizeFixtureClubName(table[0]?.club ?? "") ===
      normalizeFixtureClubName(clubName)
    );
  }, [clubName, league, leagueTeams, seasonComplete]);

  useEffect(() => {
    const refreshHistory = () => {
      try {
        setHistory(loadCareerSeasonRecords(window.localStorage, saveId));
        setHistoryError(null);
      } catch (error) {
        console.error("Could not load career records.", error);
        setHistoryError(
          error instanceof Error ? error.message : String(error)
        );
      }
    };
    refreshHistory();
    window.addEventListener(
      CAREER_SEASON_RECORDS_UPDATED_EVENT,
      refreshHistory
    );
    return () =>
      window.removeEventListener(
        CAREER_SEASON_RECORDS_UPDATED_EVENT,
        refreshHistory
      );
  }, [saveId]);

  const currentRecord = useMemo(
    () =>
      createCareerSeasonRecord({
        seasonYear,
        clubName,
        country,
        league,
        fixtures,
        leagueChampion,
      }),
    [
      clubName,
      country,
      fixtures,
      league,
      leagueChampion,
      seasonYear,
    ]
  );
  const careerRecords = useMemo(
    () => [
      ...history.filter((record) => record.seasonYear !== seasonYear),
      currentRecord,
    ].sort((first, second) => first.seasonYear - second.seasonYear),
    [currentRecord, history, seasonYear]
  );
  const totals = useMemo(
    () =>
      careerRecords.reduce(
        (sum, record) => ({
          played: sum.played + record.played,
          won: sum.won + record.won,
          drawn: sum.drawn + record.drawn,
          lost: sum.lost + record.lost,
          trophies: sum.trophies + record.trophies.length,
        }),
        { played: 0, won: 0, drawn: 0, lost: 0, trophies: 0 }
      ),
    [careerRecords]
  );
  const allTrophies = useMemo(
    () =>
      careerRecords.flatMap((record) =>
        record.trophies.map((trophy) => ({
          seasonYear: record.seasonYear,
          clubName: record.clubName,
          trophy,
        }))
      ),
    [careerRecords]
  );
  const bestSeason = [...careerRecords]
    .filter((record) => record.played > 0)
    .sort(
      (first, second) =>
        getWinRate(second) - getWinRate(first) ||
        second.won - first.won
    )[0];
  const mostWins = [...careerRecords].sort(
    (first, second) => second.won - first.won
  )[0];
  const mostMatches = [...careerRecords].sort(
    (first, second) => second.played - first.played
  )[0];
  const winRate = totals.played > 0 ? (totals.won / totals.played) * 100 : 0;
  const tabs: { id: CareerTab; label: string }[] = [
    { id: "stats", label: t.myCareerStats ?? "Stats" },
    { id: "records", label: t.myCareerRecords ?? "Records" },
    { id: "trophies", label: t.myCareerTrophies ?? "Trophies" },
    { id: "hallOfFame", label: t.myCareerHallOfFame ?? "Hall of Fame" },
  ];

  return (
    <section className="flex h-full min-h-0 flex-col gap-3">
      <header className="rounded-menu border border-hairline bg-surface px-5 py-4">
        <h2 className="text-sm font-extrabold text-accent-bright">
          {t.myCareerTitle ?? "My Career"}
        </h2>
        <p className="mt-1 text-xs text-ink-muted">
          {t.myCareerSubtitle ?? "Your managerial journey, season records and trophies."}
        </p>
      </header>

      {historyError && (
        <div className="rounded-menu border border-red-500/40 bg-red-950/20 px-4 py-3 text-xs text-red-200">
          {t.myCareerHistoryError ?? "Career history could not be loaded."}{" "}
          {historyError}
        </div>
      )}

      <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-[270px_minmax(0,1fr)]">
        <aside className="rounded-menu border border-hairline bg-surface p-4">
          <h3 className="text-center text-xs font-bold text-ink-muted">
            {t.myCareerManagerRecord ?? "Manager Record"}
          </h3>
          <div className="mx-auto mt-4 grid h-28 w-28 place-items-center rounded-full border-[10px] border-accent/70 bg-elevated">
            <div className="text-center">
              <div className="text-2xl font-black tabular text-ink">
                {winRate.toFixed(0)}%
              </div>
              <div className="text-[10px] text-ink-muted">
                {t.myCareerWinRate ?? "Win rate"}
              </div>
            </div>
          </div>
          <div className="mt-4 border-b border-hairline pb-3">
            <div className="truncate text-sm font-extrabold text-ink">
              {clubName || (t.myCareerNoClub ?? "No club")}
            </div>
            <div className="mt-1 truncate text-xs text-ink-muted">
              {[country, league].filter(Boolean).join(" · ")}
            </div>
            <div className="mt-2 text-[11px] font-semibold text-accent-bright">
              {t.myCareerManager ?? "Manager"}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 border-b border-hairline py-3">
            <div className="rounded-menu bg-elevated p-2">
              <div className="text-[10px] text-ink-muted">
                {t.myCareerRating ?? "Club rating"}
              </div>
              <div className="mt-1 text-sm font-bold tabular text-ink">
                {team?.ovr ?? "—"}
              </div>
            </div>
            <div className="rounded-menu bg-elevated p-2">
              <div className="text-[10px] text-ink-muted">
                {t.myCareerBudget ?? "Transfer budget"}
              </div>
              <div className="mt-1 truncate text-sm font-bold tabular text-ink">
                {typeof team?.transfer_budget === "number"
                  ? new Intl.NumberFormat().format(team.transfer_budget)
                  : "—"}
              </div>
            </div>
          </div>
          <dl className="divide-y divide-hairline">
            {[
              [t.myCareerMatches ?? "Matches played", totals.played],
              [t.myCareerWins ?? "Wins", totals.won],
              [t.myCareerDraws ?? "Draws", totals.drawn],
              [t.myCareerLosses ?? "Losses", totals.lost],
              [t.myCareerTrophies ?? "Trophies", totals.trophies],
            ].map(([label, value]) => (
              <div
                key={String(label)}
                className="flex items-center justify-between gap-2 py-2 text-xs"
              >
                <dt className="text-ink-muted">{label}</dt>
                <dd className="font-bold tabular text-accent-bright">{value}</dd>
              </div>
            ))}
          </dl>
        </aside>

        <div className="flex min-h-0 flex-col rounded-menu border border-hairline bg-surface p-3 sm:p-4">
          <nav
            aria-label={t.myCareerSections ?? "Career record sections"}
            className="grid grid-cols-2 gap-1 rounded-menu border border-hairline bg-elevated p-1 sm:grid-cols-4"
          >
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-pressed={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-10 rounded px-2 text-xs font-bold transition ${
                  activeTab === tab.id
                    ? "bg-accent text-canvas"
                    : "text-ink-muted hover:bg-surface hover:text-ink"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>

          <div className="min-h-0 flex-1 overflow-y-auto pt-4">
            {activeTab === "stats" && (
              <section>
                <h3 className="mb-3 text-sm font-bold text-ink">
                  {t.myCareerSeasonStats ?? "Season statistics"}
                </h3>
                <div className="mb-4 grid grid-cols-2 gap-2 xl:grid-cols-5">
                  {[
                    [t.myCareerMatches ?? "Matches played", totals.played],
                    [t.myCareerWins ?? "Wins", totals.won],
                    [t.myCareerDraws ?? "Draws", totals.drawn],
                    [t.myCareerLosses ?? "Losses", totals.lost],
                    [t.myCareerTrophies ?? "Trophies", totals.trophies],
                  ].map(([label, value]) => (
                    <div
                      key={String(label)}
                      className="rounded-menu border border-hairline bg-elevated p-3"
                    >
                      <div className="text-[10px] font-semibold text-ink-muted">
                        {label}
                      </div>
                      <div className="mt-1 text-xl font-black tabular text-ink">
                        {value}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="overflow-x-auto rounded-menu border border-hairline">
                  <table className="w-full min-w-[700px] text-left text-xs">
                    <thead className="bg-elevated text-ink-muted">
                      <tr>
                        <th className="px-3 py-3">{t.myCareerSeason ?? "Season"}</th>
                        <th className="px-3 py-3">{t.myCareerClub ?? "Club"}</th>
                        <th className="px-3 py-3 text-center">{t.myCareerMatchesShort ?? "P"}</th>
                        <th className="px-3 py-3 text-center">{t.myCareerWinsShort ?? "W"}</th>
                        <th className="px-3 py-3 text-center">{t.myCareerDrawsShort ?? "D"}</th>
                        <th className="px-3 py-3 text-center">{t.myCareerLossesShort ?? "L"}</th>
                        <th className="px-3 py-3 text-center">{t.myCareerWinRate ?? "Win rate"}</th>
                        <th className="px-3 py-3">{t.myCareerCompetitions ?? "Competitions"}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-hairline">
                      {[...careerRecords].reverse().map((record) => (
                        <tr key={`${record.seasonYear}-${record.clubName}`}>
                          <td className="px-3 py-3 font-bold text-ink">
                            {record.seasonYear}/{String(record.seasonYear + 1).slice(-2)}
                          </td>
                          <td className="px-3 py-3 text-ink">{record.clubName}</td>
                          <td className="px-3 py-3 text-center tabular">{record.played}</td>
                          <td className="px-3 py-3 text-center tabular">{record.won}</td>
                          <td className="px-3 py-3 text-center tabular">{record.drawn}</td>
                          <td className="px-3 py-3 text-center tabular">{record.lost}</td>
                          <td className="px-3 py-3 text-center font-bold tabular text-accent-bright">
                            {formatWinRate(record)}
                          </td>
                          <td className="max-w-56 truncate px-3 py-3 text-ink-muted">
                            {record.competitions.join(", ") || "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {activeTab === "records" && (
              <section>
                <h3 className="mb-3 text-sm font-bold text-ink">
                  {t.myCareerPersonalRecords ?? "Personal records"}
                </h3>
                {careerRecords.length === 0 ? (
                  <p className="rounded-menu border border-hairline bg-elevated p-4 text-xs text-ink-muted">
                    {t.myCareerNoRecords ?? "Records will appear after you play matches."}
                  </p>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {[
                      {
                        label: t.myCareerMostWins ?? "Most wins in a season",
                        record: mostWins,
                        value: mostWins?.won ?? 0,
                      },
                      {
                        label: t.myCareerMostMatches ?? "Most matches in a season",
                        record: mostMatches,
                        value: mostMatches?.played ?? 0,
                      },
                      {
                        label: t.myCareerBestWinRate ?? "Best season win rate",
                        record: bestSeason,
                        value: bestSeason ? formatWinRate(bestSeason) : "0%",
                      },
                      {
                        label: t.myCareerTrophies ?? "Trophies",
                        record: undefined,
                        value: totals.trophies,
                      },
                    ].map((item) => (
                      <article
                        key={item.label}
                        className="rounded-menu border border-hairline bg-elevated p-4"
                      >
                        <div className="text-xs font-semibold text-ink-muted">
                          {item.label}
                        </div>
                        <div className="mt-2 text-2xl font-black tabular text-accent-bright">
                          {item.value}
                        </div>
                        {item.record && (
                          <div className="mt-1 text-[11px] text-ink">
                            {item.record.seasonYear}/{String(item.record.seasonYear + 1).slice(-2)}
                            {" · "}
                            {item.record.clubName}
                          </div>
                        )}
                      </article>
                    ))}
                  </div>
                )}
              </section>
            )}

            {activeTab === "trophies" && (
              <section>
                <h3 className="mb-3 text-sm font-bold text-ink">
                  {t.myCareerTrophyCabinet ?? "Trophy cabinet"}
                </h3>
                {allTrophies.length === 0 ? (
                  <p className="rounded-menu border border-hairline bg-elevated p-4 text-xs text-ink-muted">
                    {t.myCareerNoTrophies ?? "Trophies you win will be displayed here."}
                  </p>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {allTrophies.map((item, index) => (
                      <article
                        key={`${item.seasonYear}-${item.trophy}-${index}`}
                        className="rounded-menu border border-accent/30 bg-accent/5 p-4"
                      >
                        <div className="text-[10px] font-bold uppercase tracking-wide text-accent-bright">
                          {item.seasonYear}/{String(item.seasonYear + 1).slice(-2)}
                        </div>
                        <div className="mt-2 text-sm font-extrabold text-ink">
                          {item.trophy}
                        </div>
                        <div className="mt-1 text-xs text-ink-muted">
                          {item.clubName}
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            )}

            {activeTab === "hallOfFame" && (
              <section>
                <h3 className="mb-3 text-sm font-bold text-ink">
                  {t.myCareerHallOfFame ?? "Hall of Fame"}
                </h3>
                {allTrophies.length === 0 ? (
                  <p className="rounded-menu border border-hairline bg-elevated p-4 text-xs text-ink-muted">
                    {t.myCareerHallOfFameEmpty ?? "Win a trophy to enter your Hall of Fame."}
                  </p>
                ) : (
                  <div className="space-y-2">
                    {allTrophies.map((item, index) => (
                      <div
                        key={`${item.seasonYear}-${item.trophy}-${index}`}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-menu border border-hairline bg-elevated px-4 py-3"
                      >
                        <span className="text-sm font-bold text-ink">
                          {item.trophy}
                        </span>
                        <span className="text-xs text-ink-muted">
                          {item.clubName} · {item.seasonYear}/{String(item.seasonYear + 1).slice(-2)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
