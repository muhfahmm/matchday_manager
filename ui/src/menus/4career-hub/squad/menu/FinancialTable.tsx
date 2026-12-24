import type { PlayerRow } from "../../home/HomeTab";

interface FinancialTableProps {
  players: PlayerRow[];
  selectedPlayerId: string;
  formatWage: (w: number) => string;
  onSelect: (id: string) => void;
  onContextMenu: (e: React.MouseEvent, player: PlayerRow) => void;
}

export function FinancialTable({
  players,
  selectedPlayerId,
  formatWage,
  onSelect,
  onContextMenu,
}: FinancialTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead>
          <tr className="border-b border-hairline text-[11px] text-ink-muted">
            <th className="py-2 pr-3">No.</th>
            <th className="py-2 pr-3">Pos</th>
            <th className="py-2 pr-3">Name</th>
            <th className="py-2 pr-3 text-center">Age</th>
            <th className="py-2 pr-3 text-right">Value (xTV)</th>
            <th className="py-2 pr-3 text-right">Wage</th>
            <th className="py-2 text-right">Contract</th>
          </tr>
        </thead>
        <tbody>
          {players.map((p, idx) => {
            const isSelected = selectedPlayerId === p.id;
            const shirtNo = p.id.split("-")[1] ?? "—";
            const marketVal = Math.max(
              1.5,
              (p.ovr - 65) * 3.2 + (p.pot - p.ovr) * 2.5
            ).toFixed(1);
            const contractYears = (idx % 4) + 2;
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
                <td className="tabular py-2.5 pr-3 text-right font-bold text-ink">
                  €{marketVal}M
                </td>
                <td className="tabular py-2.5 pr-3 text-right font-bold text-accent-bright">
                  {formatWage(p.wage)}
                </td>
                <td className="tabular py-2.5 text-right text-ink-muted">
                  {contractYears}y 0m
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
