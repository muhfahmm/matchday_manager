import { useTranslation } from "../../../../../i18n/useTranslation";
import type { PlayerRow } from "../../../home/HomeTab";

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
            const stamina = 95;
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
                    <span>{p.name}</span>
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
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
