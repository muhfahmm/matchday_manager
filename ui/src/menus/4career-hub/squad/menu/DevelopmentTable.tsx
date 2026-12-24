import { useState } from "react";
import { useTranslation } from "../../../../i18n/useTranslation";
import type { PlayerRow } from "../../home/HomeTab";

interface DevelopmentTableProps {
  players: PlayerRow[];
  selectedPlayerId: string;
  onSelect: (id: string) => void;
  onContextMenu: (e: React.MouseEvent, player: PlayerRow) => void;
}

const FOCUS_OPTIONS = [
  "Balanced",
  "Finishing & Attacking",
  "Passing & Vision",
  "Defensive Positioning",
  "Pace & Stamina",
  "Goalkeeping",
];

export function DevelopmentTable({
  players,
  selectedPlayerId,
  onSelect,
  onContextMenu,
}: DevelopmentTableProps) {
  const t = useTranslation("career-hub");
  const [focusMap, setFocusMap] = useState<Record<string, string>>({});
  const [intensityMap, setIntensityMap] = useState<Record<string, string>>({});

  const intensityOptions = [
    { value: "rest", label: t.intensityRest ?? "Rest" },
    { value: "light", label: t.intensityLight ?? "Light" },
    { value: "normal", label: t.intensityNormal ?? "Normal" },
    { value: "double", label: t.intensityDouble ?? "Double" },
  ];

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead>
          <tr className="border-b border-hairline text-[11px] text-ink-muted">
            <th className="py-2 pr-3">{t.colNo ?? "No."}</th>
            <th className="py-2 pr-3">{t.colPos ?? "Pos"}</th>
            <th className="py-2 pr-3">{t.colName ?? "Name"}</th>
            <th className="py-2 pr-3 text-center">{t.colAge ?? "Age"}</th>
            <th className="py-2 pr-3 text-center">
              {t.colOvr ?? "OVR"} / {t.colPot ?? "POT"}
            </th>
            <th className="py-2 pr-3">{t.colFocus ?? "Training Focus"}</th>
            <th className="py-2 pr-3">{t.colIntensity ?? "Training Intensity"}</th>
            <th className="py-2 text-right">{t.colProgress ?? "Progress"}</th>
          </tr>
        </thead>
        <tbody>
          {players.map((p) => {
            const isSelected = selectedPlayerId === p.id;
            const shirtNo = p.id.split("-")[1] ?? "—";
            const gap = Math.max(0, p.pot - p.ovr);
            const progressPct = Math.min(100, Math.max(25, 100 - gap * 8));
            const currentFocus =
              focusMap[p.id] ?? (p.position === "GK" ? "Goalkeeping" : "Balanced");
            const currentIntensity = intensityMap[p.id] ?? "normal";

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
                <td className="py-2.5 pr-3 font-semibold text-ink">{p.name}</td>
                <td className="tabular py-2.5 pr-3 text-center text-ink-muted">
                  {p.age}
                </td>
                <td className="tabular py-2.5 pr-3 text-center font-bold text-accent-bright">
                  {p.ovr} / {p.pot}
                </td>
                <td
                  className="py-2.5 pr-3"
                  onClick={(e) => e.stopPropagation()}
                >
                  <select
                    value={currentFocus}
                    onChange={(e) =>
                      setFocusMap((prev) => ({ ...prev, [p.id]: e.target.value }))
                    }
                    className="cursor-pointer rounded border border-hairline bg-elevated px-2 py-1 text-[11px] font-semibold text-ink focus:border-accent focus:outline-none"
                  >
                    {FOCUS_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </td>
                <td
                  className="py-2.5 pr-3"
                  onClick={(e) => e.stopPropagation()}
                >
                  <select
                    value={currentIntensity}
                    onChange={(e) =>
                      setIntensityMap((prev) => ({ ...prev, [p.id]: e.target.value }))
                    }
                    className="cursor-pointer rounded border border-hairline bg-elevated px-2 py-1 text-[11px] font-semibold text-ink focus:border-accent focus:outline-none"
                  >
                    {intensityOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="py-2.5 text-right">
                  <div className="inline-flex items-center gap-2">
                    <div className="h-1.5 w-16 overflow-hidden rounded-full bg-elevated">
                      <div
                        className="h-full bg-accent"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                    <span className="tabular text-[11px] font-bold text-accent-bright">
                      {progressPct}%
                    </span>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
