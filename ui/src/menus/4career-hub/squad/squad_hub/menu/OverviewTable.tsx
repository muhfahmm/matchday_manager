import { useTranslation } from "../../../../../i18n/useTranslation";
import type { PlayerRow } from "../../../home/HomeTab";
import {
  getPlayerAvailableStamina,
  getPlayerInjuryState,
} from "../../logic/injuries_logic/injuryEngine";
import type { InjuryWorldState } from "../../logic/injuries_logic/types";
import { getStaminaRiskBand } from "../../logic/stamina_logic";
import type { StaminaWorldState } from "../../logic/stamina_logic/types";

const ISO3_TO_ISO2: Record<string, string> = {
  ENG: "gb-eng", SCO: "gb-sct", WAL: "gb-wls", ESP: "es", FRA: "fr",
  BRA: "br", ARG: "ar", GER: "de", ITA: "it", NED: "nl", POR: "pt",
  BEL: "be", NOR: "no", SWE: "se", CRO: "hr", URU: "uy", DEN: "dk",
  SUI: "ch", POL: "pl", JPN: "jp", KOR: "kr", USA: "us", CAN: "ca",
  MEX: "mx", SEN: "sn", GHA: "gh", NGA: "ng", CIV: "ci", MAR: "ma",
  ALG: "dz", ECU: "ec", GRE: "gr", HUN: "hu", IRL: "ie", TUR: "tr",
  SRB: "rs", UKR: "ua", AUT: "at", UZB: "uz", SVN: "si",
};

interface OverviewTableProps {
  players: PlayerRow[];
  selectedPlayerId: string;
  formatWage: (w: number) => string;
  shirtNumbers?: Record<string, string>;
  squadRoles?: Record<string, string>;
  u21Ids?: Record<string, boolean>;
  injuryWorldState?: InjuryWorldState | null;
  staminaWorldState?: StaminaWorldState | null;
  onSelect: (id: string) => void;
  onContextMenu: (e: React.MouseEvent, player: PlayerRow) => void;
}

export function OverviewTable({
  players,
  selectedPlayerId,
  formatWage,
  shirtNumbers = {},
  squadRoles = {},
  u21Ids = {},
  injuryWorldState,
  staminaWorldState,
  onSelect,
  onContextMenu,
}: OverviewTableProps) {
  const t = useTranslation("career-hub");
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead>
          <tr className="border-b border-hairline text-[11px] text-ink-muted">
            <th className="py-2 pr-3">{t.colNo ?? "No."}</th>
            <th className="py-2 pr-3">{t.colNat ?? "Nat"}</th>
            <th className="py-2 pr-3">{t.colName ?? "Name"}</th>
            <th className="py-2 pr-3">{t.colPos ?? "Pos"}</th>
            <th className="py-2 pr-3">{t.colAge ?? "Age"}</th>
            <th className="py-2 pr-3">{t.colOvr ?? "OVR"}</th>
            <th className="py-2 pr-3">{t.colPot ?? "POT"}</th>
            <th className="py-2 pr-3">{t.colWage ?? "Wage"}</th>
            <th className="py-2 pr-3 text-center">{t.colHappiness ?? "Happiness"}</th>
            <th className="py-2 pr-3 text-center">{t.colMorale ?? "Morale"}</th>
            <th className="py-2 text-center">{t.colStamina ?? "Stamina"}</th>
          </tr>
        </thead>
        <tbody>
          {players.map((p) => {
            const isSelected = selectedPlayerId === p.id;
            const shirtNo = shirtNumbers[p.id] ?? p.id.split("-")[1] ?? "—";
            const roleLabel = squadRoles[p.id];
            const isU21 = Boolean(u21Ids[p.id]);
            const injury = getPlayerInjuryState(
              p.id,
              injuryWorldState
            )?.activeInjury;
            const stamina = getPlayerAvailableStamina(
              p.id,
              injuryWorldState,
              95,
              staminaWorldState
            );
            const riskBand = getStaminaRiskBand(stamina);
            const riskLabel =
              t[`staminaRisk_${riskBand}`] ?? riskBand.replace("_", " ");
            const strokeColor =
              stamina >= 80 ? "#22c55e" : stamina >= 41 ? "#eab308" : "#ef4444";
            const r = 8;
            const circ = 2 * Math.PI * r;
            const dashOffset = circ * (1 - stamina / 100);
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
                <td className="py-2.5 pr-3">
                  <span className="inline-flex items-center gap-1.5 rounded border border-hairline bg-elevated px-1.5 py-0.5 text-[10px] font-bold text-ink">
                    {ISO3_TO_ISO2[p.nationality_iso] && (
                      <img
                        src={`https://flagcdn.com/w20/${ISO3_TO_ISO2[p.nationality_iso]}.png`}
                        alt={p.nationality_iso}
                        className="h-3 w-4 rounded-[2px] object-cover"
                      />
                    )}
                    <span>{p.nationality_iso}</span>
                  </span>
                </td>
                <td className="py-2.5 pr-3 font-semibold text-ink">
                  <div className="flex items-center gap-2">
                    <span>                    {p.name}</span>
                    {injury && (
                      <span
                        role="img"
                        aria-label={
                          t.injuryUnavailableThrough ?? "Unavailable through injury"
                        }
                        title={
                          t.injuryUnavailableThrough ?? "Unavailable through injury"
                        }
                        className="flex size-5 items-center justify-center rounded-full border border-red-500/50 bg-red-500/15 text-[11px] font-black text-red-300"
                      >
                        <svg viewBox="0 0 16 16" aria-hidden="true" className="h-3 w-3">
                          <path d="M6 2h4v4h4v4h-4v4H6v-4H2V6h4V2Z" fill="currentColor" />
                        </svg>
                      </span>
                    )}
                    {roleLabel && (
                      <span className="rounded bg-elevated px-1.5 py-0.5 text-[10px] font-semibold text-ink-muted border border-hairline">
                        {roleLabel}
                      </span>
                    )}
                    {isU21 && (
                      <span className="rounded bg-purple-500/20 px-1.5 py-0.5 text-[10px] font-bold text-purple-300">
                        {t.badgeU21 ?? "U-21"}
                      </span>
                    )}
                  </div>
                </td>
                <td className="py-2.5 pr-3 text-ink-muted">
                  {[p.position, p.secondary_position, p.tertiary_position]
                    .filter(Boolean)
                    .join(" / ")}
                </td>
                <td className="tabular py-2.5 pr-3 text-ink-muted">{p.age}</td>
                <td className="tabular py-2.5 pr-3 font-extrabold text-accent-bright">
                  {p.ovr}
                </td>
                <td className="tabular py-2.5 pr-3 text-ink">{p.pot}</td>
                <td className="tabular py-2.5 pr-3 text-ink">
                  {formatWage(p.wage)}
                </td>
                <td className="py-2.5 pr-3 text-center">
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                      p.ovr >= 78
                        ? "bg-emerald-500/15 text-emerald-300"
                        : "bg-sky-500/15 text-sky-300"
                    }`}
                  >
                    {p.ovr >= 78
                      ? t.happinessHappy ?? "Happy"
                      : t.happinessContent ?? "Content"}
                  </span>
                </td>
                <td className="py-2.5 pr-3 text-center">
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                      p.ovr >= 80
                        ? "bg-emerald-500/15 text-emerald-300"
                        : "bg-accent/15 text-accent-bright"
                    }`}
                  >
                    {p.ovr >= 80
                      ? t.moraleSuperb ?? "Superb"
                      : t.moraleGood ?? "Good"}
                  </span>
                </td>
                <td className="py-2.5 text-center">
                  <div className="flex items-center justify-center gap-1.5">
                    <svg
                      viewBox="0 0 22 22"
                      className="inline-block h-5 w-5 -rotate-90"
                      aria-label={`${t.colStamina ?? "Stamina"} ${stamina}%`}
                    >
                      <title>{stamina}%</title>
                      <circle
                        cx="11"
                        cy="11"
                        r={r}
                        fill="none"
                        stroke="#2b3441"
                        strokeWidth="2.5"
                      />
                      <circle
                        cx="11"
                        cy="11"
                        r={r}
                        fill="none"
                        stroke={strokeColor}
                        strokeWidth="2.5"
                        strokeDasharray={circ}
                        strokeDashoffset={dashOffset}
                        strokeLinecap="round"
                      />
                    </svg>
                    <span className="tabular text-[10px] font-semibold text-ink">
                      {stamina}%
                    </span>
                    <span
                      title={riskLabel}
                      className={`rounded px-1 py-0.5 text-[9px] font-bold ${
                        riskBand === "critical" || riskBand === "high_risk"
                          ? "bg-red-500/15 text-red-300"
                          : riskBand === "caution"
                            ? "bg-amber-500/15 text-amber-300"
                            : "bg-emerald-500/15 text-emerald-300"
                      }`}
                    >
                      {riskLabel}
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
