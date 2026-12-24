import { useState } from "react";
import { useTranslation } from "../../../../../i18n/useTranslation";
import type { PlayerRow } from "../../../home/HomeTab";
import {
  StatsFilterBar,
  type StatsCategory,
  type StatsPeriod,
  type StatsUnit,
} from "./2statistik/StatsFilterBar";
import { getStatsColumns } from "./2statistik/statsColumns";

interface StatisticsTableProps {
  players: PlayerRow[];
  selectedPlayerId: string;
  onSelect: (id: string) => void;
  onContextMenu: (e: React.MouseEvent, player: PlayerRow) => void;
}

export function StatisticsTable({
  players,
  selectedPlayerId,
  onSelect,
  onContextMenu,
}: StatisticsTableProps) {
  const t = useTranslation("career-hub");
  const [category, setCategory] = useState<StatsCategory>("performance");
  const [period, setPeriod] = useState<StatsPeriod>("season");
  const [unit, setUnit] = useState<StatsUnit>("total");

  const columns = getStatsColumns(category);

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

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-hairline text-[11px] text-ink-muted">
              <th className="py-2 pr-3">{t.colNo ?? "No."}</th>
              <th className="py-2 pr-3">{t.colPos ?? "Pos"}</th>
              <th className="py-2 pr-3">{t.colName ?? "Name"}</th>
              {columns.map((col) => (
                <th key={col.key} className="py-2 pr-3 text-center">
                  {((t as unknown as Record<string, string>)[col.labelKey] ?? col.fallback)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {players.map((p) => {
              const isSelected = selectedPlayerId === p.id;
              const shirtNo = p.id.split("-")[1] ?? "—";
              return (
                <tr
                  key={p.id}
                  onClick={() => onSelect(p.id)}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    onSelect(p.id);
                    onContextMenu(e, p);
                  }}
                  className={`cursor-pointer border-b border-hairline/50 transition ${
                    isSelected ? "bg-elevated" : "hover:bg-elevated/60"
                  }`}
                >
                  <td className="tabular py-2.5 pr-3 text-ink-muted">{shirtNo}</td>
                  <td className="py-2.5 pr-3 text-ink-muted">{p.position}</td>
                  <td className="py-2.5 pr-3 font-semibold text-ink">
                    {p.name}
                    <span className="ml-2 text-[10px] text-ink-muted">
                      {p.nationality_iso}
                    </span>
                  </td>
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`tabular py-2.5 pr-3 text-center ${
                        col.highlight ? "font-bold text-accent-bright" : "text-ink"
                      }`}
                    >
                      {unit === "percentile" && col.defaultVal !== "—"
                        ? "50%"
                        : col.defaultVal}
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
