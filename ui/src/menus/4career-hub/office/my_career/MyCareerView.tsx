import { useEffect, useMemo, useState } from "react";
import {
  CAREER_STORAGE_READY_EVENT,
  careerStorage,
} from "../../careerStorage.ts";
import { useTranslation } from "../../../../i18n/useTranslation";
import { getLeagueStandings } from "../standings/shared/standingsData";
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

function seasonLabel(year: number): string {
  return `${year}/${String(year + 1).slice(-2)}`;
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="grid place-items-center rounded-menu border border-dashed border-hairline px-4 py-10 text-center text-xs text-ink-muted">
      {text}
    </div>
  );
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
        setHistory(loadCareerSeasonRecords(careerStorage, saveId));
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
    window.addEventListener(CAREER_STORAGE_READY_EVENT, refreshHistory);
    return () => {
      window.removeEventListener(
        CAREER_SEASON_RECORDS_UPDATED_EVENT,
        refreshHistory
      );
      window.removeEventListener(CAREER_STORAGE_READY_EVENT, refreshHistory);
    };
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
  const share = (value: number) =>
    totals.played > 0 ? (value / totals.played) * 100 : 0;
  const resultLegend: [string, number, string][] = [
    [t.myCareerWinsShort ?? "W", totals.won, "bg-emerald-400"],
    [t.myCareerDrawsShort ?? "D", totals.drawn, "bg-ink-muted/70"],
    [t.myCareerLossesShort ?? "L", totals.lost, "bg-red-400"],
  ];

  return (
    <section className="flex h-full min-h-0 flex-col gap-3">
      <h2 className="px-1 text-base font-extrabold text-ink">
        {t.myCareerTitle ?? "My Career"}
      </h2>

      {historyError && (
        <div
          role="alert"
          className="rounded-menu border border-red-500/40 bg-red-950/20 px-4 py-3 text-xs text-red-200"
        >
          {t.myCareerHistoryError ?? "Career history could not be loaded."}{" "}
          {historyError}
        </div>
      )}

      <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-[280px_minmax(0,1fr)]">
        {/* Manager summary */}
        <aside className="flex flex-col gap-5 overflow-y-auto rounded-menu border border-hairline bg-surface p-5">
          <div className="relative mx-auto h-32 w-32 shrink-0">
            <svg
              viewBox="0 0 36 36"
              className="h-full w-full -rotate-90"
              role="img"
              aria-label={`${t.myCareerWinRate ?? "Win rate"} ${winRate.toFixed(0)}%`}
            >
              <circle
                cx="18"
                cy="18"
                r="15.9155"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.6"
                className="text-hairline"
              />
              <circle
                cx="18"
                cy="18"
                r="15.9155"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeDasharray={`${winRate} ${100 - winRate}`}
                className="text-accent-bright transition-[stroke-dasharray] duration-500"
              />
            </svg>
            <div className="absolute inset-0 grid place-content-center text-center">
              <div className="text-3xl font-black leading-none tabular text-ink">
                {winRate.toFixed(0)}%
              </div>
              <div className="mt-1 text-[11px] text-ink-muted">
                {t.myCareerWinRate ?? "Win rate"}
              </div>
            </div>
          </div>

          <div className="text-center">
            <div className="truncate text-base font-extrabold text-ink">
              {clubName || (t.myCareerNoClub ?? "No club")}
            </div>
            <div className="mt-1 truncate text-xs text-ink-muted">
              {[country, league].filter(Boolean).join(" · ")}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-menu bg-elevated p-3">
              <div className="text-[11px] text-ink-muted">
                {t.myCareerRating ?? "Club rating"}
              </div>
              <div className="mt-1 text-base font-bold tabular text-ink">
                {team?.ovr ?? "—"}
              </div>
            </div>
            <div className="rounded-menu bg-elevated p-3">
              <div className="text-[11px] text-ink-muted">
                {t.myCareerBudget ?? "Transfer budget"}
              </div>
              <div className="mt-1 truncate text-base font-bold tabular text-ink">
                {typeof team?.transfer_budget === "number"
                  ? new Intl.NumberFormat(undefined, {
                      notation: "compact",
                      maximumFractionDigits: 1,
                    }).format(team.transfer_budget)
                  : "—"}
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs text-ink-muted">
                {t.myCareerMatches ?? "Matches played"}
              </span>
              <span className="text-lg font-extrabold tabular text-ink">
                {totals.played}
              </span>
            </div>
            <div
              className="mt-2 flex h-2 w-full overflow-hidden rounded-full bg-hairline/60"
              role="presentation"
            >
              {resultLegend.map(([label, value, color]) => (
                <div
                  key={label}
                  className={`${color} transition-[width] duration-500`}
                  style={{ width: `${share(value)}%` }}
                />
              ))}
            </div>
            <ul className="mt-2.5 flex items-center justify-between text-xs">
              {resultLegend.map(([label, value, color]) => (
                <li key={label} className="flex items-center gap-1.5">
                  <span className={`h-2 w-2 rounded-full ${color}`} />
                  <span className="text-ink-muted">{label}</span>
                  <span className="font-bold tabular text-ink">{value}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex items-baseline justify-between gap-2 border-t border-hairline pt-4">
            <span className="text-xs text-ink-muted">
              {t.myCareerTrophies ?? "Trophies"}
            </span>
            <span className="text-lg font-extrabold tabular text-accent-bright">
              {totals.trophies}
            </span>
          </div>
        </aside>

        {/* Detail panel */}
        <div className="flex min-h-0 flex-col rounded-menu border border-hairline bg-surface p-3 sm:p-4">
          <nav
            aria-label={t.myCareerSections ?? "Career record sections"}
            className="flex gap-1 overflow-x-auto rounded-menu border border-hairline bg-elevated p-1"
          >
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-pressed={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-9 flex-1 whitespace-nowrap rounded px-3 text-xs font-bold transition ${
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
              <div className="overflow-x-auto rounded-menu border border-hairline">
                <table className="w-full min-w-[640px] text-left text-xs">
                  <thead className="bg-elevated text-[11px] text-ink-muted">
                    <tr>
                      <th className="px-3 py-2.5 font-semibold">{t.myCareerSeason ?? "Season"}</th>
                      <th className="px-3 py-2.5 font-semibold">{t.myCareerClub ?? "Club"}</th>
                      <th className="px-3 py-2.5 text-center font-semibold">{t.myCareerMatchesShort ?? "P"}</th>
                      <th className="px-3 py-2.5 text-center font-semibold">{t.myCareerWinsShort ?? "W"}</th>
                      <th className="px-3 py-2.5 text-center font-semibold">{t.myCareerDrawsShort ?? "D"}</th>
                      <th className="px-3 py-2.5 text-center font-semibold">{t.myCareerLossesShort ?? "L"}</th>
                      <th className="px-3 py-2.5 text-center font-semibold">{t.myCareerWinRate ?? "Win rate"}</th>
                      <th className="px-3 py-2.5 font-semibold">{t.myCareerCompetitions ?? "Competitions"}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline/60">
                    {[...careerRecords].reverse().map((record) => {
                      const isCurrent = record.seasonYear === seasonYear;
                      return (
                        <tr
                          key={`${record.seasonYear}-${record.clubName}`}
                          className={
                            isCurrent
                              ? "bg-accent/5"
                              : "hover:bg-elevated/60"
                          }
                        >
                          <td className="px-3 py-3 font-bold text-ink">
                            {seasonLabel(record.seasonYear)}
                          </td>
                          <td className="px-3 py-3 text-ink">{record.clubName}</td>
                          <td className="px-3 py-3 text-center tabular">{record.played}</td>
                          <td className="px-3 py-3 text-center tabular text-emerald-300">{record.won}</td>
                          <td className="px-3 py-3 text-center tabular text-ink-muted">{record.drawn}</td>
                          <td className="px-3 py-3 text-center tabular text-red-300">{record.lost}</td>
                          <td className="px-3 py-3 text-center font-bold tabular text-accent-bright">
                            {formatWinRate(record)}
                          </td>
                          <td className="max-w-56 truncate px-3 py-3 text-ink-muted">
                            {record.competitions.join(", ") || "—"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === "records" &&
              (careerRecords.length === 0 ? (
                <EmptyState
                  text={t.myCareerNoRecords ?? "Records will appear after you play matches."}
                />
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
                      <div className="text-xs text-ink-muted">{item.label}</div>
                      <div className="mt-2 text-3xl font-black leading-none tabular text-accent-bright">
                        {item.value}
                      </div>
                      {item.record && (
                        <div className="mt-2 truncate text-[11px] text-ink-muted">
                          {seasonLabel(item.record.seasonYear)} · {item.record.clubName}
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              ))}

            {activeTab === "trophies" &&
              (allTrophies.length === 0 ? (
                <EmptyState
                  text={t.myCareerNoTrophies ?? "Trophies you win will be displayed here."}
                />
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {allTrophies.map((item, index) => (
                    <article
                      key={`${item.seasonYear}-${item.trophy}-${index}`}
                      className="rounded-menu border border-accent/30 border-l-4 border-l-accent-bright bg-accent/5 p-4"
                    >
                      <div className="text-sm font-extrabold text-ink">
                        {item.trophy}
                      </div>
                      <div className="mt-1.5 truncate text-xs text-ink-muted">
                        {seasonLabel(item.seasonYear)} · {item.clubName}
                      </div>
                    </article>
                  ))}
                </div>
              ))}

            {activeTab === "hallOfFame" &&
              (allTrophies.length === 0 ? (
                <EmptyState
                  text={t.myCareerHallOfFameEmpty ?? "Win a trophy to enter your Hall of Fame."}
                />
              ) : (
                <ul className="divide-y divide-hairline/60 rounded-menu border border-hairline">
                  {[...allTrophies].reverse().map((item, index) => (
                    <li
                      key={`${item.seasonYear}-${item.trophy}-${index}`}
                      className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 hover:bg-elevated/60"
                    >
                      <span className="text-sm font-bold text-ink">
                        {item.trophy}
                      </span>
                      <span className="text-xs text-ink-muted">
                        {item.clubName} · {seasonLabel(item.seasonYear)}
                      </span>
                    </li>
                  ))}
                </ul>
              ))}
          </div>
        </div>
      </div>
    </section>
  );
}