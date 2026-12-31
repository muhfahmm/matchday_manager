import { useTranslation } from "../../../../../i18n/useTranslation";
import type { PlayerRow } from "../../../home/HomeTab";

interface FinancialTableProps {
  players: PlayerRow[];
  selectedPlayerId: string;
  formatWage: (w: number) => string;
  transferListedIds?: Record<string, boolean>;
  loanListedIds?: Record<string, boolean>;
  contractOverrides?: Record<string, { years: number; wage: number }>;
  onSelect: (id: string) => void;
  onContextMenu: (e: React.MouseEvent, player: PlayerRow) => void;
}

export function FinancialTable({
  players,
  selectedPlayerId,
  formatWage,
  transferListedIds = {},
  loanListedIds = {},
  contractOverrides = {},
  onSelect,
  onContextMenu,
}: FinancialTableProps) {
  const t = useTranslation("career-hub");
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead>
          <tr className="border-b border-hairline text-[11px] text-ink-muted">
            <th className="py-2 pr-3">{t.colNo ?? "No."}</th>
            <th className="py-2 pr-3">{t.colPos ?? "Pos"}</th>
            <th className="py-2 pr-3">{t.colName ?? "Name"}</th>
            <th className="py-2 pr-3 text-center">{t.colAge ?? "Age"}</th>
            <th className="py-2 pr-3 text-right">{t.colValue ?? "Value (xTV)"}</th>
            <th className="py-2 pr-3 text-right">{t.colWage ?? "Wage"}</th>
            <th className="py-2 text-right">{t.colContract ?? "Contract"}</th>
          </tr>
        </thead>
        <tbody>
          {players.map((p) => {
            const isSelected = selectedPlayerId === p.id;
            const shirtNo = p.id.split("-")[1] ?? "—";
            const marketVal = Math.max(
              1.5,
              (p.ovr - 65) * 3.2 + (p.pot - p.ovr) * 2.5
            ).toFixed(1);
            const override = contractOverrides[p.id];
            const contractYears = override
              ? `${override.years}y`
              : t.transferExpiryNotTracked ?? "Not tracked";
            const currentWage = override ? override.wage : p.wage;
            const isTransferListed = Boolean(transferListedIds[p.id]);
            const isLoanListed = Boolean(loanListedIds[p.id]);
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
                  <div className="flex items-center gap-2">
                    <span>{p.name}</span>
                    {isTransferListed && (
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                        {t.badgeTransfer ?? "Transfer"}
                      </span>
                    )}
                    {isLoanListed && (
                      <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-bold text-sky-300">
                        {t.badgeLoan ?? "Loan"}
                      </span>
                    )}
                  </div>
                </td>
                <td className="tabular py-2.5 pr-3 text-center text-ink-muted">
                  {p.age}
                </td>
                <td className="tabular py-2.5 pr-3 text-right font-bold text-ink">
                  €{marketVal}M
                </td>
                <td className="tabular py-2.5 pr-3 text-right font-bold text-accent-bright">
                  {formatWage(currentWage)}
                </td>
                <td className="tabular py-2.5 text-right text-ink-muted">
                  {contractYears}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
