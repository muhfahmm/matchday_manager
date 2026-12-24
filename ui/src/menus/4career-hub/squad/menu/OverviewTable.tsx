import type { PlayerRow } from "../../home/HomeTab";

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
  onSelect: (id: string) => void;
  onContextMenu: (e: React.MouseEvent, player: PlayerRow) => void;
}

export function OverviewTable({
  players,
  selectedPlayerId,
  formatWage,
  onSelect,
  onContextMenu,
}: OverviewTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead>
          <tr className="border-b border-hairline text-[11px] text-ink-muted">
            <th className="py-2 pr-3">No.</th>
            <th className="py-2 pr-3">Nat</th>
            <th className="py-2 pr-3">Name</th>
            <th className="py-2 pr-3">Pos</th>
            <th className="py-2 pr-3">Age</th>
            <th className="py-2 pr-3">OVR</th>
            <th className="py-2 pr-3">POT</th>
            <th className="py-2 pr-3">Wage</th>
            <th className="py-2">Status</th>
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
                <td className="py-2.5 pr-3 font-semibold text-ink">{p.name}</td>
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
                <td className="py-2.5">
                  <span className="rounded bg-accent/20 px-2 py-0.5 text-[10px] font-bold text-accent-bright">
                    FIT
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
