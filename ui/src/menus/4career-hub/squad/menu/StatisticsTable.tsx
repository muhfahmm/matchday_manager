import type { PlayerRow } from "../../home/HomeTab";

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
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead>
          <tr className="border-b border-hairline text-[11px] text-ink-muted">
            <th className="py-2 pr-3">No.</th>
            <th className="py-2 pr-3">Pos</th>
            <th className="py-2 pr-3">Name</th>
            <th className="py-2 pr-3 text-center">App</th>
            <th className="py-2 pr-3 text-center">Goals</th>
            <th className="py-2 pr-3 text-center">Assists</th>
            <th className="py-2 text-center">Avg</th>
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
                <td className="tabular py-2.5 pr-3 text-center text-ink">0</td>
                <td className="tabular py-2.5 pr-3 text-center text-ink">0</td>
                <td className="tabular py-2.5 pr-3 text-center text-ink">0</td>
                <td className="tabular py-2.5 text-center font-bold text-accent-bright">
                  0.00
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
