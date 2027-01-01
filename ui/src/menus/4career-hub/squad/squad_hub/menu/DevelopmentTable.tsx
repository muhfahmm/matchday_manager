import { useTranslation } from "../../../../../i18n/useTranslation";
import { CustomSelect } from "../../../../../components/CustomSelect";
import type { PlayerRow } from "../../../home/HomeTab";
import {
  isTrainingIntensity,
  useTrainingIntensity,
} from "../../logic/training_logic";

interface DevelopmentTableProps {
  players: PlayerRow[];
  saveId: string;
  selectedPlayerId: string;
  onSelect: (id: string) => void;
  onContextMenu: (e: React.MouseEvent, player: PlayerRow) => void;
}

export function DevelopmentTable({
  players,
  saveId,
  selectedPlayerId,
  onSelect,
  onContextMenu,
}: DevelopmentTableProps) {
  const t = useTranslation("career-hub");
  const { intensities, error, setPlayerIntensity } =
    useTrainingIntensity(saveId);
  const intensityOptions = [
    { value: "light", label: t.intensityLight ?? "Light" },
    { value: "normal", label: t.intensityNormal ?? "Normal" },
    { value: "intense", label: t.intensityIntense ?? "Intense" },
  ];

  return (
    <div className="space-y-2">
      {error && (
        <p
          role="alert"
          className="rounded-menu border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200"
        >
          {t.trainingIntensityError ??
            "Training intensity settings could not be loaded or saved."}
        </p>
      )}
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
            const currentIntensity = intensities[p.id] ?? "normal";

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
                  <CustomSelect
                    value={currentIntensity}
                    options={intensityOptions}
                    onChange={(value) => {
                      if (isTrainingIntensity(value)) {
                        setPlayerIntensity(p.id, value);
                      }
                    }}
                    menuWidthClass="w-36"
                  />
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
    </div>
  );
}
