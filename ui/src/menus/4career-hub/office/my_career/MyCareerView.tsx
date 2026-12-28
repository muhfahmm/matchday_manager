import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "../../../../i18n/useTranslation";
import {
  getCareerHistory,
  type CareerMatchRecord,
  type CareerSeasonRecord,
} from "./careerHistory";

interface MyCareerViewProps {
  saveId: string;
  currentClub: string;
  currentLeague: string;
  currentDate: string;
}

function getSeasonYear(date: string): number {
  const [year, month] = date.split("-").map(Number);
  return month >= 7 ? year : year - 1;
}

function getLongestStreak(
  matches: CareerMatchRecord[],
  predicate: (match: CareerMatchRecord) => boolean
): number {
  let longest = 0;
  let current = 0;
  for (const match of matches) {
    if (predicate(match)) {
      current += 1;
      longest = Math.max(longest, current);
    } else {
      current = 0;
    }
  }
  return longest;
}

export function MyCareerView({
  saveId,
  currentClub,
  currentLeague,
  currentDate,
}: MyCareerViewProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const [history, setHistory] = useState<CareerSeasonRecord[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [clubFilter, setClubFilter] = useState("all");
  const [seasonFilter, setSeasonFilter] = useState("all");

  useEffect(() => {
    try {
      setHistory(getCareerHistory(saveId));
      setLoadError(null);
    } catch (error) {
      setLoadError(
        error instanceof Error
          ? error.message
          : t.myCareerLoadError ?? "Could not load career history."
      );
    }
  }, [saveId, t.myCareerLoadError]);

  const allMatches = useMemo(
    () =>
      history
        .flatMap((season) =>
          season.matches.map((match) => ({
            ...match,
            seasonYear: season.seasonYear,
            club: season.club,
          }))
        )
        .sort(
          (first, second) =>
            first.date.localeCompare(second.date) ||
            first.seasonYear - second.seasonYear
        ),
    [history]
  );
  const filteredHistory = useMemo(
    () =>
      [...history]
        .filter(
          (season) =>
            clubFilter === "all" || season.club === clubFilter
        )
        .filter(
          (season) =>
            seasonFilter === "all" ||
            season.seasonYear === Number(seasonFilter)
        )
        .sort((first, second) => second.seasonYear - first.seasonYear),
    [clubFilter, history, seasonFilter]
  );
  const aggregate = useMemo(() => {
    const matchesPlayed = allMatches.length;
    const wins = allMatches.filter((match) => match.result === "W").length;
    const goalsFor = allMatches.reduce(
      (total, match) => total + match.goalsFor,
      0
    );
    const goalsAgainst = allMatches.reduce(
      (total, match) => total + match.goalsAgainst,
      0
    );
    const promotions = history.filter(
      (season) => season.movement === "promotion"
    ).length;
    const relegations = history.filter(
      (season) => season.movement === "relegation"
    ).length;
    const longestWin = [...allMatches]
      .filter(
        (match) =>
          match.goalsFor > match.goalsAgainst
      )
      .sort(
        (first, second) =>
          second.goalsFor - second.goalsAgainst -
          (first.goalsFor - first.goalsAgainst)
      )[0];
    const longestLoss = [...allMatches]
      .filter((match) => match.goalsAgainst > match.goalsFor)
      .sort(
        (first, second) =>
          second.goalsAgainst - second.goalsFor -
          (first.goalsAgainst - first.goalsFor)
      )[0];
    const highestScoringMatch = [...allMatches].sort(
      (first, second) =>
        second.goalsFor +
        second.goalsAgainst -
        (first.goalsFor + first.goalsAgainst)
    )[0];
    return {
      matchesPlayed,
      wins,
      draws: allMatches.filter((match) => match.result === "D").length,
      losses: allMatches.filter((match) => match.result === "L").length,
      goalsFor,
      goalsAgainst,
      winRate: matchesPlayed ? Math.round((wins / matchesPlayed) * 100) : 0,
      promotions,
      relegations,
      longestWin,
      longestLoss,
      highestScoringMatch,
      unbeatenStreak: getLongestStreak(
        allMatches,
        (match) => match.result !== "L"
      ),
      cleanSheetStreak: getLongestStreak(
        allMatches,
        (match) => match.goalsAgainst === 0
      ),
      trophies: history.reduce(
        (total, season) => total + season.trophies.length,
        0
      ),
    };
  }, [allMatches, history]);
  const trophyCabinet = useMemo(() => {
    const cabinet = new Map<string, number[]>();
    for (const season of history) {
      for (const trophy of season.trophies) {
        const seasons = cabinet.get(trophy) ?? [];
        seasons.push(season.seasonYear);
        cabinet.set(trophy, seasons);
      }
    }
    return Array.from(cabinet.entries()).sort(
      (first, second) =>
        second[1].length - first[1].length ||
        first[0].localeCompare(second[0])
    );
  }, [history]);
  const competitionStats = useMemo(() => {
    const stats = new Map<
      string,
      {
        name: string;
        category: string;
        played: number;
        won: number;
        drawn: number;
        lost: number;
        goalsFor: number;
        goalsAgainst: number;
      }
    >();
    for (const season of history) {
      for (const competition of season.competitions) {
        const key = `${competition.category}:${competition.name}`;
        const total = stats.get(key) ?? {
          name: competition.name,
          category: competition.category,
          played: 0,
          won: 0,
          drawn: 0,
          lost: 0,
          goalsFor: 0,
          goalsAgainst: 0,
        };
        total.played += competition.played;
        total.won += competition.won;
        total.drawn += competition.drawn;
        total.lost += competition.lost;
        total.goalsFor += competition.goalsFor;
        total.goalsAgainst += competition.goalsAgainst;
        stats.set(key, total);
      }
    }
    return Array.from(stats.values()).sort(
      (first, second) =>
        first.category.localeCompare(second.category) ||
        first.name.localeCompare(second.name)
    );
  }, [history]);
  const clubs = useMemo(
    () => Array.from(new Set(history.map((season) => season.club))).sort(),
    [history]
  );
  const seasons = useMemo(
    () => [...history].sort((first, second) => second.seasonYear - first.seasonYear),
    [history]
  );

  const handleExport = () => {
    const file = new Blob([JSON.stringify(history, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = `career-history-${saveId}.json`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const label = (key: string, fallback: string) => t[key] ?? fallback;
  const currentSeasonYear = getSeasonYear(currentDate);
  const clubSeasons =
    history.filter((season) => season.club === currentClub).length + 1;

  return (
    <section className="space-y-4 rounded-menu border border-hairline bg-surface p-4 sm:p-5">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-hairline pb-3">
        <div>
          <h2 className="text-sm font-bold text-accent-bright">
            {label("myCareerTitle", "My Career")}
          </h2>
          <p className="mt-1 text-xs text-ink-muted">
            {label(
              "myCareerSubtitle",
              "A season-by-season record of your managerial career."
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={handleExport}
          disabled={history.length === 0}
          className="rounded-menu border border-hairline bg-elevated px-3 py-2 text-xs font-semibold text-ink hover:border-accent disabled:cursor-not-allowed disabled:opacity-50"
        >
          {label("myCareerExport", "Export career")}
        </button>
      </header>

      {loadError && (
        <p
          className="rounded-menu border border-danger/40 bg-danger/10 p-3 text-sm text-danger"
          role="alert"
        >
          {loadError}
        </p>
      )}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[
          [label("myCareerTrophies", "Trophies"), aggregate.trophies],
          [label("myCareerMatches", "Matches"), aggregate.matchesPlayed],
          [
            label("myCareerTotalRecord", "Career W-D-L"),
            `${aggregate.wins}-${aggregate.draws}-${aggregate.losses}`,
          ],
          [label("myCareerWinRate", "Win rate"), `${aggregate.winRate}%`],
          [
            label("myCareerGoals", "Goals for / against"),
            `${aggregate.goalsFor} / ${aggregate.goalsAgainst}`,
          ],
          [
            label("myCareerSeasons", "Completed seasons"),
            history.length,
          ],
          [
            label("myCareerPromotionRelegation", "Promotions / relegations"),
            `${aggregate.promotions} / ${aggregate.relegations}`,
          ],
          [label("myCareerUnbeaten", "Longest unbeaten run"), aggregate.unbeatenStreak],
          [label("myCareerCleanSheets", "Longest clean-sheet run"), aggregate.cleanSheetStreak],
        ].map(([title, value]) => (
          <div
            key={String(title)}
            className="rounded-menu border border-hairline bg-elevated p-3"
          >
            <div className="text-[11px] text-ink-muted">{title}</div>
            <div className="tabular mt-1 text-lg font-extrabold text-ink">
              {value}
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-menu border border-accent/30 bg-accent/5 p-3 text-sm">
        <span className="text-ink-muted">
          {label("myCareerCurrentClub", "Current club")}:
        </span>{" "}
        <strong className="text-ink">{currentClub}</strong>
        <span className="mx-2 text-ink-muted">·</span>
        <span className="text-ink-muted">{currentLeague}</span>
        <span className="mx-2 text-ink-muted">·</span>
        <span className="text-ink-muted">
          {label("myCareerClubTenure", "Season at club")} {clubSeasons}
        </span>
        <span className="ml-2 text-ink-muted">
          ({currentSeasonYear}/{currentSeasonYear + 1})
        </span>
      </div>

      {history.length === 0 ? (
        <p className="rounded-menu border border-hairline bg-elevated p-4 text-sm text-ink-muted">
          {label(
            "myCareerNoSeasons",
            "Your season archive will be created when you complete your first season."
          )}
        </p>
      ) : (
        <>
          <section>
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-ink-muted">
              {label("myCareerTrophyCabinet", "Trophy cabinet")}
            </h3>
            {trophyCabinet.length === 0 ? (
              <p className="rounded-menu border border-hairline bg-elevated p-3 text-sm text-ink-muted">
                {label("myCareerNoTrophies", "No trophies recorded yet.")}
              </p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {trophyCabinet.map(([name, years]) => (
                  <div
                    key={name}
                    className="rounded-menu border border-hairline bg-elevated p-3"
                  >
                    <div className="font-bold text-ink">{name}</div>
                    <div className="mt-1 text-xs text-ink-muted">
                      {years.length}× ·{" "}
                      {years.map((year) => `${year}/${year + 1}`).join(", ")}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wide text-ink-muted">
                {label("myCareerSeasonHistory", "Season history")}
              </h3>
              <div className="flex gap-2">
                <select
                  aria-label={label("myCareerFilterClub", "Filter by club")}
                  value={clubFilter}
                  onChange={(event) => setClubFilter(event.target.value)}
                  className="rounded-menu border border-hairline bg-elevated px-2 py-1.5 text-xs text-ink"
                >
                  <option value="all">{label("myCareerAllClubs", "All clubs")}</option>
                  {clubs.map((club) => (
                    <option key={club} value={club}>{club}</option>
                  ))}
                </select>
                <select
                  aria-label={label("myCareerFilterSeason", "Filter by season")}
                  value={seasonFilter}
                  onChange={(event) => setSeasonFilter(event.target.value)}
                  className="rounded-menu border border-hairline bg-elevated px-2 py-1.5 text-xs text-ink"
                >
                  <option value="all">{label("myCareerAllSeasons", "All seasons")}</option>
                  {seasons.map((season) => (
                    <option key={season.seasonYear} value={season.seasonYear}>
                      {season.seasonYear}/{season.seasonYear + 1}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="space-y-2">
              {filteredHistory.map((season) => (
                <details
                  key={season.seasonYear}
                  className="group rounded-menu border border-hairline bg-elevated"
                >
                  <summary className="cursor-pointer list-none p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <strong className="text-ink">
                          {season.seasonYear}/{season.seasonYear + 1}
                        </strong>
                        <span className="mx-2 text-ink-muted">·</span>
                        <span className="text-ink">{season.club}</span>
                        <span className="mx-2 text-ink-muted">·</span>
                        <span className="text-ink-muted">{season.league}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-bold text-accent-bright">
                          {label("myCareerTier", "Tier")} {season.tier} · #
                          {season.leaguePosition}
                        </span>
                        <span className="text-ink-muted">
                          {season.won}W {season.drawn}D {season.lost}L
                        </span>
                        {season.movement !== "stayed" && (
                          <span className="rounded-full bg-accent/15 px-2 py-1 font-semibold text-accent-bright">
                            {season.movement === "promotion"
                              ? label("myCareerPromoted", "Promoted")
                              : label("myCareerRelegated", "Relegated")}
                            {season.movementReason === "playoff"
                              ? ` · ${label("myCareerPlayoffWinner", "Play-off winner")}`
                              : ""}
                          </span>
                        )}
                        {season.trophies.filter(
                          (trophy) =>
                            !/champions|europa|conference|continental|ucl|uel/i.test(
                              trophy
                            )
                        ).length >= 2 && (
                          <span className="rounded-full bg-amber-400/15 px-2 py-1 font-semibold text-amber-200">
                            {label("myCareerDomesticDouble", "Domestic double")}
                          </span>
                        )}
                        {season.trophies.map((trophy) => (
                          <span
                            key={trophy}
                            className="rounded-full bg-amber-400/15 px-2 py-1 font-semibold text-amber-200"
                          >
                            {trophy}
                          </span>
                        ))}
                      </div>
                    </div>
                  </summary>
                  <div className="grid gap-3 border-t border-hairline p-3 lg:grid-cols-2">
                    <div>
                      <h4 className="mb-2 text-xs font-bold text-ink">
                        {label("myCareerCompetitionNotes", "Competitions")}
                      </h4>
                      <div className="space-y-1.5">
                        {season.competitions.map((competition) => (
                          <div
                            key={`${competition.category}-${competition.name}`}
                            className="flex flex-wrap justify-between gap-2 text-xs"
                          >
                            <span className="text-ink">
                              {competition.name}
                              {competition.category !== "domestic_league" && (
                                <span className="ml-1 text-ink-muted">
                                  · {competition.bestStage}
                                </span>
                              )}
                            </span>
                            <span className="tabular text-ink-muted">
                              {competition.played}P {competition.won}W{" "}
                              {competition.drawn}D {competition.lost}L ·{" "}
                              {competition.goalsFor}/{competition.goalsAgainst}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div>
                      <h4 className="mb-2 text-xs font-bold text-ink">
                        {label("myCareerSeasonStats", "League record")}
                      </h4>
                      <p className="text-xs text-ink-muted">
                        {season.played} {label("myCareerMatches", "matches")} ·{" "}
                        {season.goalsFor}-{season.goalsAgainst} ·{" "}
                        {season.movement === "stayed"
                          ? label("myCareerStayed", "Stayed in division")
                          : season.movement === "promotion"
                            ? label("myCareerPromoted", "Promoted")
                            : label("myCareerRelegated", "Relegated")}
                      </p>
                    </div>
                  </div>
                </details>
              ))}
            </div>
          </section>

          <section>
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-ink-muted">
              {label("myCareerRecords", "Career records")}
            </h3>
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
              {[
                {
                  title: label("myCareerBiggestWin", "Biggest win"),
                  match: aggregate.longestWin,
                },
                {
                  title: label("myCareerBiggestLoss", "Biggest defeat"),
                  match: aggregate.longestLoss,
                },
                {
                  title: label("myCareerHighestScore", "Highest-scoring match"),
                  match: aggregate.highestScoringMatch,
                },
              ].map(({ title, match }) => (
                <div
                  key={String(title)}
                  className="rounded-menu border border-hairline bg-elevated p-3"
                >
                  <div className="text-[11px] text-ink-muted">{title}</div>
                  {match ? (
                    <>
                      <div className="mt-1 font-bold text-ink">
                        {match.goalsFor}-{match.goalsAgainst} vs {match.opponent}
                      </div>
                      <div className="text-[11px] text-ink-muted">
                        {match.competition} · {match.date}
                      </div>
                    </>
                  ) : (
                    <div className="mt-1 text-sm text-ink-muted">—</div>
                  )}
                </div>
              ))}
              <div className="rounded-menu border border-hairline bg-elevated p-3">
                <div className="text-[11px] text-ink-muted">
                  {label("myCareerUnbeaten", "Longest unbeaten run")}
                </div>
                <div className="tabular mt-1 font-bold text-ink">
                  {aggregate.unbeatenStreak}
                </div>
              </div>
              <div className="rounded-menu border border-hairline bg-elevated p-3">
                <div className="text-[11px] text-ink-muted">
                  {label("myCareerCleanSheets", "Longest clean-sheet run")}
                </div>
                <div className="tabular mt-1 font-bold text-ink">
                  {aggregate.cleanSheetStreak}
                </div>
              </div>
            </div>
          </section>

          <section>
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-ink-muted">
              {label("myCareerByCompetition", "Record by competition")}
            </h3>
            <div className="overflow-x-auto rounded-menu border border-hairline">
              <table className="w-full min-w-[560px] text-left text-xs">
                <thead className="bg-elevated text-ink-muted">
                  <tr>
                    <th className="p-2">{label("myCareerCompetitionNotes", "Competition")}</th>
                    <th className="p-2">{label("myCareerMatches", "Matches")}</th>
                    <th className="p-2">W-D-L</th>
                    <th className="p-2">GF-GA</th>
                  </tr>
                </thead>
                <tbody>
                  {competitionStats.map((competition) => (
                    <tr
                      key={`${competition.category}-${competition.name}`}
                      className="border-t border-hairline text-ink"
                    >
                      <td className="p-2">
                        {competition.name}
                        {competition.category === "european" && (
                          <span className="ml-1 text-ink-muted">
                            ({label("myCareerEuropean", "Europe")})
                          </span>
                        )}
                      </td>
                      <td className="p-2 tabular">{competition.played}</td>
                      <td className="p-2 tabular">
                        {competition.won}-{competition.drawn}-{competition.lost}
                      </td>
                      <td className="p-2 tabular">
                        {competition.goalsFor}-{competition.goalsAgainst}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </section>
  );
}
