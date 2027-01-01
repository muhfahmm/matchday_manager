import {
  formatAppearanceBreakdown,
  type PlayerCareerSeasonStats,
} from "./playerStatsLogic";

interface PlayerCareerStatsTableProps {
  seasons: PlayerCareerSeasonStats[];
  translations: Record<string, string>;
}

export function PlayerCareerStatsTable({
  seasons,
  translations,
}: PlayerCareerStatsTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead>
          <tr className="border-b border-hairline text-[11px] text-ink-muted">
            <th className="py-2 pr-3">
              {translations.playerStatsSeason ?? "Season"}
            </th>
            <th className="py-2 pr-3 text-center">
              {translations.colApp ?? "Apps (Start/Sub)"}
            </th>
            <th className="py-2 pr-3 text-center">
              {translations.colMinutes ?? "Minutes"}
            </th>
            <th className="py-2 pr-3 text-center">
              {translations.colGoals ?? "Goals"}
            </th>
            <th className="py-2 pr-3 text-center">
              {translations.colAssists ?? "Assists"}
            </th>
            <th className="py-2 pr-3 text-center">
              {translations.colAvg ?? "Avg"}
            </th>
          </tr>
        </thead>
        <tbody>
          {seasons.map(({ seasonNumber, stats }) => (
            <tr key={seasonNumber} className="border-b border-hairline/50">
              <td className="py-2.5 pr-3 font-semibold text-ink">
                {(translations.playerStatsSeasonNumber ?? "Season {season}").replace(
                  "{season}",
                  String(seasonNumber)
                )}
              </td>
              <td className="tabular py-2.5 pr-3 text-center text-ink">
                {formatAppearanceBreakdown(stats)}
              </td>
              <td className="tabular py-2.5 pr-3 text-center text-ink">
                {stats.minutes.toLocaleString()}
              </td>
              <td className="tabular py-2.5 pr-3 text-center text-ink">
                {stats.goals}
              </td>
              <td className="tabular py-2.5 pr-3 text-center text-ink">
                {stats.assists}
              </td>
              <td className="tabular py-2.5 pr-3 text-center font-bold text-accent-bright">
                {stats.appearances > 0
                  ? stats.averageRating.toFixed(2)
                  : "0.00"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
