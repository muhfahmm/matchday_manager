import { useTranslation } from "../../../../i18n/useTranslation";
import type { StandingRow } from "./standingsData";

interface StandingsTableProps {
  rows: StandingRow[];
  userClubName?: string;
}

function normalizeClub(name: string): string {
  return name
    .toLowerCase()
    .replace(/manchester/g, "man")
    .replace(/nottingham/g, "nott'm")
    .replace(/wolverhampton.*/g, "wolves")
    .replace(/tottenham.*/g, "tottenham")
    .replace(/brighton.*/g, "brighton")
    .replace(/west ham.*/g, "west ham")
    .replace(/newcastle.*/g, "newcastle")
    .trim();
}

export function StandingsTable({ rows, userClubName }: StandingsTableProps) {
  const t = useTranslation("career-hub");
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead>
          <tr className="border-b border-hairline text-[11px] text-ink-muted">
            <th className="py-2 pr-3">#</th>
            <th className="py-2 pr-3">{t.colClub ?? "Club"}</th>
            <th className="py-2 pr-2 text-center">{t.colPlayed ?? "P"}</th>
            <th className="py-2 pr-2 text-center">{t.colWon ?? "W"}</th>
            <th className="py-2 pr-2 text-center">{t.colDrawn ?? "D"}</th>
            <th className="py-2 pr-2 text-center">{t.colLost ?? "L"}</th>
            <th className="py-2 pr-2 text-center">{t.colGf ?? "GF"}</th>
            <th className="py-2 pr-2 text-center">{t.colGa ?? "GA"}</th>
            <th className="py-2 pr-2 text-center">{t.colGd ?? "GD"}</th>
            <th className="py-2 text-right">{t.colPts ?? "Pts"}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const isUser =
              Boolean(userClubName) &&
              normalizeClub(r.club) === normalizeClub(userClubName!);
            const zoneBar =
              r.zone === "ucl"
                ? "border-l-2 border-l-sky-400"
                : r.zone === "uel"
                ? "border-l-2 border-l-amber-400"
                : r.zone === "relegation"
                ? "border-l-2 border-l-red-400"
                : "";

            return (
              <tr
                key={r.club}
                className={`border-b border-hairline/50 transition ${zoneBar} ${
                  isUser ? "bg-accent/15" : "hover:bg-elevated/60"
                }`}
              >
                <td className="tabular py-2 pl-2 pr-3 font-bold text-ink-muted">
                  {r.pos}
                </td>
                <td
                  className={`py-2 pr-3 font-semibold ${
                    isUser ? "text-accent-bright" : "text-ink"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span>{r.club}</span>
                    {isUser && (
                      <span className="rounded bg-accent/20 px-1.5 py-0.5 text-[10px] font-extrabold text-accent-bright">
                        YOU
                      </span>
                    )}
                  </div>
                </td>
                <td className="tabular py-2 pr-2 text-center text-ink-muted">
                  {r.played}
                </td>
                <td className="tabular py-2 pr-2 text-center text-ink-muted">
                  {r.won}
                </td>
                <td className="tabular py-2 pr-2 text-center text-ink-muted">
                  {r.drawn}
                </td>
                <td className="tabular py-2 pr-2 text-center text-ink-muted">
                  {r.lost}
                </td>
                <td className="tabular py-2 pr-2 text-center text-ink-muted">
                  {r.gf}
                </td>
                <td className="tabular py-2 pr-2 text-center text-ink-muted">
                  {r.ga}
                </td>
                <td className="tabular py-2 pr-2 text-center text-ink-muted">
                  {r.gd}
                </td>
                <td className="tabular py-2 text-right font-extrabold text-ink">
                  {r.pts}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
