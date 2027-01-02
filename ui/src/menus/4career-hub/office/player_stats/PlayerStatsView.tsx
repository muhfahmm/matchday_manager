import { useEffect, useMemo, useState } from "react";
import {
  getActiveLang,
  useTranslation,
} from "../../../../i18n/useTranslation";
import { CustomSelect } from "../../../../components/CustomSelect";
import type { TeamOption } from "../../../2team-picker/TeamPickerScreen";
import type { PlayerRow } from "../../home/HomeTab";
import {
  CAREER_STORAGE_READY_EVENT,
  CAREER_STORAGE_UPDATED_EVENT,
  careerStorage,
} from "../../careerStorage.ts";
import {
  aggregatePlayerStats,
  formatAppearanceBreakdown,
  parsePlayerMatchRecords,
  PLAYER_STATS_UPDATED_EVENT,
  type AggregatedPlayerStats,
  type PlayerMatchRecord,
} from "./playerStatsLogic";

type StatsCategory = "overview" | "attack" | "defense" | "goalkeeper";
type CompetitionFilter = "all" | string;

interface PlayerStatsViewProps {
  saveId: string;
  seasonYear: number;
  team?: TeamOption | null;
  players: PlayerRow[];
  playersLoading: boolean;
  playersError: string | null;
  saveError: string | null;
}

function classForButton(active: boolean): string {
  return `rounded-menu border px-3 py-1.5 text-xs font-semibold transition-colors ${
    active
      ? "border-accent bg-accent text-canvas"
      : "border-hairline bg-elevated text-ink-muted hover:border-accent"
  }`;
}

export function PlayerStatsView({
  saveId,
  seasonYear,
  team,
  players,
  playersLoading,
  playersError,
  saveError,
}: PlayerStatsViewProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const locale = getActiveLang() === "id" ? "id-ID" : "en-GB";
  const [records, setRecords] = useState<PlayerMatchRecord[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedSeason, setSelectedSeason] = useState(String(seasonYear));
  const [category, setCategory] = useState<StatsCategory>("overview");
  const [competition, setCompetition] = useState<CompetitionFilter>("all");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const loadRecords = () => {
      try {
        const raw = careerStorage.getItem(
          `matchday_player_stats_v1:${saveId}`
        );
        setRecords(parsePlayerMatchRecords(raw));
        setLoadError(null);
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "Unknown player stats data error.";
        setLoadError(message);
        console.error("Could not load player match stats.", error);
      }
    };
    loadRecords();
    window.addEventListener(PLAYER_STATS_UPDATED_EVENT, loadRecords);
    window.addEventListener(CAREER_STORAGE_READY_EVENT, loadRecords);
    window.addEventListener(CAREER_STORAGE_UPDATED_EVENT, loadRecords);
    window.addEventListener("storage", loadRecords);
    return () => {
      window.removeEventListener(PLAYER_STATS_UPDATED_EVENT, loadRecords);
      window.removeEventListener(CAREER_STORAGE_READY_EVENT, loadRecords);
      window.removeEventListener(CAREER_STORAGE_UPDATED_EVENT, loadRecords);
      window.removeEventListener("storage", loadRecords);
    };
  }, [saveId]);

  const teamRecords = useMemo(
    () => records.filter((record) => record.teamId === team?.id),
    [records, team?.id]
  );
  const seasons = useMemo(
    () =>
      [...new Set(teamRecords.map((record) => record.seasonYear))]
        .sort((first, second) => second - first)
        .map(String),
    [teamRecords]
  );

  useEffect(() => {
    if (seasons.length > 0 && !seasons.includes(selectedSeason)) {
      setSelectedSeason(
        seasons.includes(String(seasonYear)) ? String(seasonYear) : seasons[0]
      );
    }
  }, [seasonYear, seasons, selectedSeason]);

  const seasonRecords = useMemo(
    () =>
      teamRecords.filter(
        (record) => record.seasonYear === Number(selectedSeason)
      ),
    [selectedSeason, teamRecords]
  );
  const competitionOptions = useMemo(
    () => [...new Set(seasonRecords.map((record) => record.competitionName))],
    [seasonRecords]
  );
  useEffect(() => {
    if (
      competition !== "all" &&
      !competitionOptions.includes(competition)
    ) {
      setCompetition("all");
    }
  }, [competition, competitionOptions]);
  const filteredRecords = useMemo(
    () =>
      seasonRecords.filter(
        (record) =>
          competition === "all" || record.competitionName === competition
      ),
    [competition, seasonRecords]
  );
  const playerStats = useMemo(() => {
    const aggregated = aggregatePlayerStats(filteredRecords, players);
    const query = search.trim().toLocaleLowerCase(locale);
    const searched = aggregated.filter((stat) =>
      stat.player.name.toLocaleLowerCase(locale).includes(query)
    );
    if (category === "goalkeeper") {
      return searched
        .filter((stat) => stat.player.position.toUpperCase() === "GK")
        .sort(
          (first, second) =>
            second.saves - first.saves ||
            second.cleanSheets - first.cleanSheets ||
            second.averageRating - first.averageRating
        );
    }
    if (category === "defense") {
      return searched.sort(
        (first, second) =>
          second.tackles +
          second.interceptions -
          first.tackles -
          first.interceptions
      );
    }
    if (category === "attack") {
      return searched.sort(
        (first, second) =>
          second.goals - first.goals ||
          second.assists - first.assists ||
          second.shots - first.shots
      );
    }
    return searched;
  }, [category, filteredRecords, locale, players, search]);

  const tr = (key: string, fallback: string) => t[key] ?? fallback;
  const number = (value: number) =>
    new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(value);
  const decimal = (value: number) =>
    new Intl.NumberFormat(locale, {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }).format(value);
  const selectedSeasonStart = Number(selectedSeason);
  const seasonLabel = Number.isFinite(selectedSeasonStart)
    ? `${selectedSeasonStart}/${String(selectedSeasonStart + 1).slice(-2)}`
    : selectedSeason;
  const emptyDescription =
    loadError || saveError || playersError
      ? tr(
          "playerStatsLoadError",
          "Some player stats could not be loaded or saved. Check the error details below."
        )
      : playersLoading
        ? tr("playerStatsLoading", "Loading squad data from the database...")
      : team
        ? tr(
            "playerStatsEmptySeason",
            "Player match stats will appear after you complete a match. Simulated background fixtures do not generate individual stats."
          )
        : tr("playerStatsNoTeam", "No active club is selected.");

  const categories: { id: StatsCategory; label: string }[] = [
    { id: "overview", label: tr("playerStatsOverview", "Overview") },
    { id: "attack", label: tr("playerStatsAttack", "Attacking") },
    { id: "defense", label: tr("playerStatsDefense", "Defensive") },
    { id: "goalkeeper", label: tr("playerStatsGoalkeeper", "Goalkeepers") },
  ];

  const headers: { key: string; label: string }[] =
    category === "attack"
      ? [
          {
            key: "appearances",
            label: tr("playerStatsApps", "Apps (Start/Sub)"),
          },
          { key: "minutes", label: tr("playerStatsMinutes", "Min") },
          { key: "goals", label: tr("playerStatsGoals", "Goals") },
          { key: "assists", label: tr("playerStatsAssists", "Assists") },
          { key: "shots", label: tr("playerStatsShots", "Shots") },
        ]
      : category === "defense"
        ? [
            {
              key: "appearances",
              label: tr("playerStatsApps", "Apps (Start/Sub)"),
            },
            { key: "minutes", label: tr("playerStatsMinutes", "Min") },
            { key: "tackles", label: tr("playerStatsTackles", "Tackles") },
            {
              key: "interceptions",
              label: tr("playerStatsInterceptions", "Interceptions"),
            },
            {
              key: "passesCompleted",
              label: tr("playerStatsPasses", "Passes completed"),
            },
            {
              key: "cleanSheets",
              label: tr("playerStatsCleanSheets", "Clean sheets"),
            },
          ]
        : category === "goalkeeper"
          ? [
              {
                key: "appearances",
                label: tr("playerStatsApps", "Apps (Start/Sub)"),
              },
              { key: "minutes", label: tr("playerStatsMinutes", "Min") },
              { key: "saves", label: tr("playerStatsSaves", "Saves") },
              {
                key: "goalsConceded",
                label: tr("playerStatsConceded", "Conceded"),
              },
              {
                key: "cleanSheets",
                label: tr("playerStatsCleanSheets", "Clean sheets"),
              },
              { key: "averageRating", label: tr("playerStatsRating", "Rating") },
            ]
          : [
              {
                key: "appearances",
                label: tr("playerStatsApps", "Apps (Start/Sub)"),
              },
              { key: "minutes", label: tr("playerStatsMinutes", "Min") },
              { key: "goals", label: tr("playerStatsGoals", "Goals") },
              { key: "assists", label: tr("playerStatsAssists", "Assists") },
              { key: "averageRating", label: tr("playerStatsRating", "Rating") },
              { key: "yellowCards", label: tr("playerStatsYellow", "YC") },
              { key: "redCards", label: tr("playerStatsRed", "RC") },
            ];

  const statValue = (
    stat: AggregatedPlayerStats,
    key: string
  ): string | number => {
    switch (key) {
      case "appearances":
        return formatAppearanceBreakdown(stat);
      case "minutes":
        return number(stat.minutes);
      case "goals":
        return number(stat.goals);
      case "assists":
        return number(stat.assists);
      case "shots":
        return number(stat.shots);
      case "tackles":
        return number(stat.tackles);
      case "interceptions":
        return number(stat.interceptions);
      case "passesCompleted":
        return number(stat.passesCompleted);
      case "cleanSheets":
        return number(stat.cleanSheets);
      case "saves":
        return number(stat.saves);
      case "goalsConceded":
        return number(stat.goalsConceded);
      case "averageRating":
        return stat.appearances > 0 ? decimal(stat.averageRating) : "—";
      case "yellowCards":
        return number(stat.yellowCards);
      case "redCards":
        return number(stat.redCards);
      default:
        return "";
    }
  };

  return (
    <section className="rounded-menu border border-hairline bg-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-hairline pb-3">
        <div>
          <h2 className="text-sm font-bold text-accent-bright">
            {tr("playerStatsTitle", "Player Stats")}
          </h2>
          <p className="mt-1 text-xs text-ink-muted">
            {tr(
              "playerStatsSubtitle",
              "Season performance from matches you completed in the match simulator."
            )}
          </p>
        </div>
        <label className="flex items-center gap-2 text-xs text-ink-muted">
          <span>{tr("playerStatsSeason", "Season")}</span>
          <CustomSelect
            value={selectedSeason}
            onChange={setSelectedSeason}
            ariaLabel={tr("playerStatsSeason", "Season")}
            className="w-32"
            menuWidthClass="w-36"
            options={(seasons.length > 0 ? seasons : [String(seasonYear)]).map((year) => ({
              value: year,
              label: `${year}/${String(Number(year) + 1).slice(-2)}`,
            }))}
          />
        </label>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label={tr("playerStatsCategories", "Player statistics categories")}
          className="flex flex-wrap gap-2"
        >
          {categories.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={category === item.id}
              onClick={() => setCategory(item.id)}
              className={classForButton(category === item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <label className="sr-only" htmlFor="player-stats-competition">
            {tr("playerStatsCompetition", "Competition")}
          </label>
          <CustomSelect
            value={competition}
            onChange={(value) => setCompetition(value as CompetitionFilter)}
            ariaLabel={tr("playerStatsCompetition", "Competition")}
            className="w-48"
            menuWidthClass="w-56"
            options={[
              { value: "all", label: tr("playerStatsAllCompetitions", "All competitions") },
              ...competitionOptions.map((option) => ({ value: option, label: option })),
            ]}
          />
          <label className="sr-only" htmlFor="player-stats-search">
            {tr("playerStatsSearch", "Search players")}
          </label>
          <input
            id="player-stats-search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={tr("playerStatsSearch", "Search players")}
            className="w-40 rounded-menu border border-hairline bg-elevated px-3 py-1.5 text-xs text-ink placeholder:text-ink-muted"
          />
        </div>
      </div>

      {(loadError || saveError || playersError) && (
        <div
          role="alert"
          className="mt-4 rounded-menu border border-danger/40 bg-danger/10 p-3 text-xs text-danger"
        >
          <p>{emptyDescription}</p>
          {loadError && <p className="mt-1">{loadError}</p>}
          {saveError && <p className="mt-1">{saveError}</p>}
          {playersError && <p className="mt-1">{playersError}</p>}
        </div>
      )}

      <div className="mt-4 overflow-x-auto rounded-menu border border-hairline">
        {playersLoading ? (
          <p className="p-5 text-xs text-ink-muted">
            {tr("playerStatsLoading", "Loading squad data from the database...")}
          </p>
        ) : playersError ? (
          <p role="alert" className="p-5 text-xs text-danger">
            {tr("playerStatsDatabaseError", "Could not load players from the database.")}
            <span className="mt-1 block">{playersError}</span>
          </p>
        ) : playerStats.length > 0 ? (
          <table className="w-full min-w-[640px] border-collapse text-left text-xs">
            <thead className="bg-elevated text-[10px] uppercase tracking-wide text-ink-muted">
              <tr>
                <th className="px-3 py-2.5 font-bold">
                  {tr("playerStatsPlayer", "Player")}
                </th>
                {headers.map((header) => (
                  <th
                    key={header.key}
                    className="whitespace-nowrap px-3 py-2.5 text-right font-bold"
                  >
                    {header.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {playerStats.map((stat, index) => (
                <tr
                  key={stat.player.id}
                  className={index === 0 ? "bg-accent/5" : "bg-surface"}
                >
                  <td className="whitespace-nowrap px-3 py-2.5">
                    <span className="font-semibold text-ink">
                      {stat.player.name}
                    </span>
                    <span className="ml-2 text-[10px] text-ink-muted">
                      {stat.player.position} · OVR {stat.player.ovr}
                    </span>
                  </td>
                  {headers.map((header) => (
                    <td
                      key={header.key}
                      className="tabular whitespace-nowrap px-3 py-2.5 text-right text-ink"
                    >
                      {statValue(stat, header.key)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="p-5">
            <p className="text-sm font-semibold text-ink">
              {players.length === 0
                ? tr("playerStatsNoDatabasePlayers", "No players found for this club in the database.")
                : tr("playerStatsNoSearchResults", "No players match this search.")}
            </p>
            <p className="mt-1 max-w-prose text-xs leading-relaxed text-ink-muted">
              {players.length === 0
                ? emptyDescription
                : tr("playerStatsNoSearchHint", "Try changing the search text.")}
            </p>
          </div>
        )}
      </div>

      <p className="mt-3 text-[11px] leading-relaxed text-ink-muted">
        {players.length > 0 && (
          <span>
            {tr("playerStatsRosterSource", "Player names, positions and OVR are loaded from the club database.")}{" "}
          </span>
        )}
        {tr(
          "playerStatsDataNote",
          "Goals, assists, shots, saves, passing, defensive actions, cards, minutes and ratings are recorded from completed simulated matches. Background-simulated results currently do not include individual player stats."
        )}
        {filteredRecords.length === 0 && players.length > 0 && (
          <span className="ml-1">
            {tr("playerStatsZeroSeason", "No match performance has been recorded for this filter yet; database squad players are still listed with zero season stats.")}
          </span>
        )}
        {seasonRecords.length > 0 && (
          <span className="ml-1">
            {tr("playerStatsMatchCount", "Matches recorded:")}{" "}
            {number(filteredRecords.length)} · {seasonLabel}
          </span>
        )}
      </p>
      {filteredRecords.some((record) => record.source !== "match_engine") && (
        <p className="mt-2 text-[11px] leading-relaxed text-amber-300">
          {tr(
            "playerStatsEstimatedNote",
            "Some completed skipped fixtures use estimated individual stats based on the database squad and final score, since no player-level match log was recorded."
          )}
        </p>
      )}
    </section>
  );
}
