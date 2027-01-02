import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "../../../../../i18n/useTranslation";
import type { PlayerRow } from "../../../home/HomeTab";
import {
  CAREER_STORAGE_READY_EVENT,
  CAREER_STORAGE_UPDATED_EVENT,
  careerStorage,
} from "../../../careerStorage.ts";
import {
  aggregatePlayerStats,
  formatAppearanceBreakdown,
  parsePlayerMatchRecords,
  PLAYER_STATS_UPDATED_EVENT,
  type AggregatedPlayerStats,
  type PlayerMatchRecord,
} from "../../../office/player_stats/playerStatsLogic";
import { getSeasonStartYear } from "../../../office/fixtures/fixturesData";
import {
  StatsFilterBar,
  type StatsCategory,
  type StatsPeriod,
  type StatsUnit,
} from "./2statistik/StatsFilterBar";
import { getStatsColumns, type StatColumnDef } from "./2statistik/statsColumns";

interface StatisticsTableProps {
  players: PlayerRow[];
  selectedPlayerId: string;
  saveId: string;
  clubId: string;
  currentDate: string;
  onSelect: (id: string) => void;
  onContextMenu: (e: React.MouseEvent, player: PlayerRow) => void;
}

function getStatValue(
  stat: AggregatedPlayerStats,
  key: string
): number | null {
  switch (key) {
    case "apps":
      return stat.appearances;
    case "mins":
      return stat.minutes;
    case "goals":
      return stat.goals;
    case "assists":
      return stat.assists;
    case "avg":
      return stat.appearances > 0 ? stat.averageRating : 0;
    case "shots":
      return stat.shots;
    case "conv":
      return stat.shots > 0 ? (stat.goals / stat.shots) * 100 : 0;
    case "passPct": {
      const totalPasses = stat.passesCompleted + stat.passesLost;
      return totalPasses > 0
        ? (stat.passesCompleted / totalPasses) * 100
        : 0;
    }
    case "tackles":
      return stat.tackles;
    case "interceptions":
      return stat.interceptions;
    case "fouls":
      return stat.fouls;
    case "saves":
      return stat.saves;
    case "savePct": {
      const shotsFaced = stat.saves + stat.goalsConceded;
      return shotsFaced > 0 ? (stat.saves / shotsFaced) * 100 : 0;
    }
    case "cs":
      return stat.cleanSheets;
    default:
      return null;
  }
}

function getForm(records: PlayerMatchRecord[], playerId: string): string {
  return records
    .filter((record) => record.players.some((line) => line.playerId === playerId))
    .sort(
      (first, second) =>
        first.date.localeCompare(second.date) ||
        first.fixtureId.localeCompare(second.fixtureId)
    )
    .slice(-5)
    .map((record) => {
      const goalsFor = record.isHome ? record.homeScore : record.awayScore;
      const goalsAgainst = record.isHome ? record.awayScore : record.homeScore;
      return goalsFor > goalsAgainst ? "W" : goalsFor < goalsAgainst ? "L" : "D";
    })
    .join(" ") || "—";
}

function formatColumnValue(
  column: StatColumnDef,
  stat: AggregatedPlayerStats,
  allStats: AggregatedPlayerStats[],
  unit: StatsUnit,
  form: string
): string {
  if (column.key === "form") return form;
  if (column.key === "apps") return formatAppearanceBreakdown(stat);
  if (column.key === "cards") {
    return `${stat.yellowCards} / ${stat.redCards}`;
  }

  const value = getStatValue(stat, column.key);
  if (value === null) return "—";

  if (unit === "percentile") {
    const comparable = allStats
      .map((entry) => getStatValue(entry, column.key))
      .filter((entry): entry is number => entry !== null);
    if (comparable.length <= 1) return "50%";
    const percentile =
      ((comparable.filter((entry) => entry <= value).length - 1) /
        (comparable.length - 1)) *
      100;
    return `${Math.round(percentile)}%`;
  }

  const percentageColumn = ["conv", "passPct", "savePct"].includes(column.key);
  const rate =
    unit === "per90" &&
    !["apps", "mins", "avg", "form", "conv", "passPct", "savePct"].includes(
      column.key
    ) &&
    stat.minutes > 0
      ? (value * 90) / stat.minutes
      : value;
  if (percentageColumn) return `${Math.round(rate)}%`;
  if (column.key === "avg") return rate.toFixed(2);
  if (unit === "per90") return rate.toFixed(2);
  return new Intl.NumberFormat().format(Math.round(rate));
}

export function StatisticsTable({
  players,
  selectedPlayerId,
  saveId,
  clubId,
  currentDate,
  onSelect,
  onContextMenu,
}: StatisticsTableProps) {
  const t = useTranslation("career-hub");
  const [category, setCategory] = useState<StatsCategory>("performance");
  const [period, setPeriod] = useState<StatsPeriod>("season");
  const [unit, setUnit] = useState<StatsUnit>("total");
  const [records, setRecords] = useState<PlayerMatchRecord[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const columns = getStatsColumns(category);
  const seasonYear = getSeasonStartYear(currentDate);

  useEffect(() => {
    const loadRecords = () => {
      try {
        setRecords(
          parsePlayerMatchRecords(
            careerStorage.getItem(`matchday_player_stats_v1:${saveId}`)
          )
        );
        setLoadError(null);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Unknown player stats error.";
        setLoadError(message);
        console.error("Could not load squad player statistics.", error);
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
    () => records.filter((record) => record.teamId === clubId),
    [clubId, records]
  );
  const periodRecords = useMemo(() => {
    if (period === "career" || period === "last5") return teamRecords;
    return teamRecords.filter((record) => {
      if (record.seasonYear !== seasonYear) return false;
      if (period === "league") return record.competition === "league";
      if (period === "cup") return record.competition === "cup";
      if (period === "continental") {
        return (
          record.competition === "continental" ||
          record.competition === "playoff"
        );
      }
      return true;
    });
  }, [period, seasonYear, teamRecords]);

  const statsByPlayer = useMemo(() => {
    const stats = aggregatePlayerStats(periodRecords, players);
    return new Map(stats.map((entry) => [entry.player.id, entry]));
  }, [periodRecords, players]);
  const tableRows = useMemo(
    () =>
      players.map((player) => {
        const playerRecords = periodRecords.filter((record) =>
          record.players.some((line) => line.playerId === player.id)
        );
        const selectedRecords =
          period === "last5"
            ? [...playerRecords]
                .sort(
                  (first, second) =>
                    second.date.localeCompare(first.date) ||
                    second.fixtureId.localeCompare(first.fixtureId)
                )
                .slice(0, 5)
            : playerRecords;
        const stats =
          period === "last5"
            ? aggregatePlayerStats(selectedRecords, [player])[0]
            : statsByPlayer.get(player.id);

        return {
          player,
          stats: stats ?? aggregatePlayerStats([], [player])[0],
          form: getForm(teamRecords, player.id),
        };
      }),
    [period, periodRecords, players, statsByPlayer, teamRecords]
  );
  const allStats = tableRows.map((row) => row.stats);

  return (
    <div>
      <StatsFilterBar
        category={category}
        period={period}
        unit={unit}
        onCategoryChange={setCategory}
        onPeriodChange={setPeriod}
        onUnitChange={setUnit}
      />
      {loadError && (
        <p
          role="alert"
          className="mb-3 rounded-menu border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200"
        >
          {t.playerStatsLoadError ??
            "Player statistics could not be loaded. Check the error details."}{" "}
          {loadError}
        </p>
      )}
      {!loadError && periodRecords.length === 0 && (
        <p className="mb-3 rounded-menu border border-hairline bg-elevated p-3 text-xs text-ink-muted">
          {t.playerStatsZeroSeason ??
            "No match performance has been recorded for this filter yet."}
        </p>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-hairline text-[11px] text-ink-muted">
              <th className="py-2 pr-3">{t.colNo ?? "No."}</th>
              <th className="py-2 pr-3">{t.colPos ?? "Pos"}</th>
              <th className="py-2 pr-3">{t.colName ?? "Name"}</th>
              {columns.map((col) => (
                <th key={col.key} className="py-2 pr-3 text-center">
                  {((t as unknown as Record<string, string>)[col.labelKey] ??
                    col.fallback)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {tableRows.map(({ player, stats, form }) => {
              const isSelected = selectedPlayerId === player.id;
              const shirtNo = player.id.split("-")[1] ?? "—";

              return (
                <tr
                  key={player.id}
                  onClick={() => onSelect(player.id)}
                  onContextMenu={(event) => {
                    event.preventDefault();
                    onSelect(player.id);
                    onContextMenu(event, player);
                  }}
                  className={`cursor-pointer border-b border-hairline/50 transition ${
                    isSelected ? "bg-elevated" : "hover:bg-elevated/60"
                  }`}
                >
                  <td className="tabular py-2.5 pr-3 text-ink-muted">
                    {shirtNo}
                  </td>
                  <td className="py-2.5 pr-3 text-ink-muted">
                    {player.position}
                  </td>
                  <td className="py-2.5 pr-3 font-semibold text-ink">
                    {player.name}
                    <span className="ml-2 text-[10px] text-ink-muted">
                      {player.nationality_iso}
                    </span>
                  </td>
                  {columns.map((column) => (
                    <td
                      key={column.key}
                      className={`tabular py-2.5 pr-3 text-center ${
                        column.highlight
                          ? "font-bold text-accent-bright"
                          : "text-ink"
                      }`}
                    >
                      {formatColumnValue(
                        column,
                        stats,
                        allStats,
                        unit,
                        form
                      )}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
