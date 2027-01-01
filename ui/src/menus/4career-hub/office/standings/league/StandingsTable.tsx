import type { MouseEvent as ReactMouseEvent } from "react";
import { useTranslation } from "../../../../../i18n/useTranslation";
import { normalizeFixtureClubName } from "../../fixtures/fixturesData";
import type { EuropeanCompetitionId } from "../../../../../competitionLogic/europe/europeanScheduleLogic";
import type { StandingRow } from "../shared/standingsData";

interface StandingsTableProps {
  rows: StandingRow[];
  userClubName?: string;
  promotedClubs?: Set<string>;
  relegatedClubs?: Set<string>;
  europeanCompetition?: EuropeanCompetitionId;
  pinnedClubNames?: ReadonlySet<string>;
  onSelectClub?: (row: StandingRow) => void;
  onClubContextMenu?: (
    event: ReactMouseEvent<HTMLTableRowElement>,
    row: StandingRow
  ) => void;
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

function normalizeBadgeClub(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

export function StandingsTable({
  rows,
  userClubName,
  promotedClubs = new Set(),
  relegatedClubs = new Set(),
  europeanCompetition,
  pinnedClubNames = new Set(),
  onSelectClub,
  onClubContextMenu,
}: StandingsTableProps) {
  const t = useTranslation("career-hub");
  const dict = t as unknown as Record<string, string>;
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
            <th className="py-2 pr-2 text-center">{(t as unknown as Record<string, string>).form ?? "Form"}</th>
            <th className="py-2 text-right">{t.colPts ?? "Pts"}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const isUser =
              Boolean(userClubName) &&
              normalizeClub(r.club) === normalizeClub(userClubName!);
            const isPinned = pinnedClubNames.has(
              normalizeFixtureClubName(r.club)
            );
            const europeanZone =
              europeanCompetition && r.pos <= 8
                ? "direct"
                : europeanCompetition && r.pos <= 24
                  ? "playoffs"
                  : europeanCompetition
                    ? "eliminated"
                    : undefined;
            const domesticEuropeanZone = r.zone?.startsWith("ucl")
              ? "ucl"
              : r.zone?.startsWith("uel")
                ? "uel"
                : r.zone?.startsWith("uecl")
                  ? "uecl"
                  : undefined;
            const zoneBar = europeanZone
              ? europeanZone === "direct"
                ? "border-l-2 border-l-emerald-400"
                : europeanZone === "playoffs"
                  ? "border-l-2 border-l-amber-400"
                  : "border-l-2 border-l-red-400"
                : domesticEuropeanZone === "ucl"
                  ? "border-l-2 border-l-sky-400"
                  : domesticEuropeanZone === "uel"
                    ? "border-l-2 border-l-amber-400"
                    : domesticEuropeanZone === "uecl" ||
                        r.zone === "promotion"
                      ? "border-l-2 border-l-emerald-400"
                      : r.zone === "promotion_playoff"
                        ? "border-l-2 border-l-amber-400"
                        : r.zone === "relegation"
                          ? "border-l-2 border-l-red-400"
                          : "";
            const positionColor =
              europeanZone === "direct"
                ? "text-emerald-300"
                : europeanZone === "playoffs"
                  ? "text-amber-300"
                  : europeanZone === "eliminated"
                    ? "text-red-300"
                    : domesticEuropeanZone === "ucl"
                      ? "text-sky-300"
                      : domesticEuropeanZone === "uel"
                        ? "text-amber-300"
                        : domesticEuropeanZone === "uecl" ||
                            r.zone === "promotion"
                          ? "text-emerald-300"
                          : r.zone === "promotion_playoff"
                            ? "text-amber-300"
                            : r.zone === "relegation"
                              ? "text-red-300"
                              : "text-ink-muted";
            const zoneTranslationKeys: Record<
              NonNullable<StandingRow["zone"]>,
              string
            > = {
              ucl: "clubZoneUcl",
              ucl_playoff: "clubZoneUclPlayoff",
              ucl_qualifying: "clubZoneUclQualifying",
              uel: "clubZoneUel",
              uel_qualifying: "clubZoneUelQualifying",
              uecl: "clubZoneUecl",
              uecl_playoff: "clubZoneUeclPlayoff",
              uecl_qualifying: "clubZoneUeclQualifying",
              promotion: "clubZonePromotion",
              promotion_playoff: "clubZonePromotionPlayoff",
              relegation: "clubZoneRelegation",
            };
            const zoneTooltip = europeanZone === "direct"
              ? dict.clubZoneUefaDirect ?? "Direct to Round of 16"
              : europeanZone === "playoffs"
                ? dict.clubZoneUefaPlayoff ?? "Knockout play-off"
                : europeanZone === "eliminated"
                  ? dict.clubZoneUefaEliminated ??
                    "Eliminated from UEFA competition"
                  : r.zone
                    ? dict[zoneTranslationKeys[r.zone]]
                    : undefined;

            return (
              <tr
                key={r.club}
                tabIndex={onSelectClub ? 0 : undefined}
                aria-label={onSelectClub ? `${r.club}, ${t.clubProfileAction ?? "open club profile"}` : undefined}
                onClick={() => onSelectClub?.(r)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onSelectClub?.(r);
                  }
                }}
                onContextMenu={(event) => onClubContextMenu?.(event, r)}
                className={`border-b border-hairline/50 transition ${zoneBar} ${
                  isUser
                    ? "bg-accent/15"
                    : isPinned
                      ? "bg-amber-500/10"
                      : "hover:bg-elevated/60"
                } ${
                  onSelectClub ? "cursor-pointer focus-visible:outline-2 focus-visible:outline-accent-bright" : ""
                }`}
              >
                <td
                  title={zoneTooltip}
                  className={`tabular py-2 pl-2 pr-3 font-bold ${positionColor}`}
                >
                  {r.pos}
                </td>
                <td
                  className={`py-2 pr-3 font-semibold ${
                    isUser ? "text-accent-bright" : "text-ink"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span>{r.club}</span>
                    {isPinned && (
                      <span className="rounded bg-amber-500/15 px-1 py-0.5 text-[9px] font-bold text-amber-300">
                        {t.clubWatchlistBadge ?? "WATCH"}
                      </span>
                    )}
                    {Array.from(promotedClubs).some(
                      (club) => normalizeBadgeClub(club) === normalizeBadgeClub(r.club)
                    ) && (
                      <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-extrabold text-emerald-300">
                        {(t as unknown as Record<string, string>).badgePromoted ?? "PROMOTED"}
                      </span>
                    )}
                    {Array.from(relegatedClubs).some(
                      (club) => normalizeBadgeClub(club) === normalizeBadgeClub(r.club)
                    ) && (
                      <span className="rounded bg-red-500/20 px-1.5 py-0.5 text-[9px] font-extrabold text-red-300">
                        {(t as unknown as Record<string, string>).badgeRelegated ?? "RELEGATED"}
                      </span>
                    )}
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
                <td className="py-2 pr-2">
                  <div className="flex items-center justify-center gap-1">
                    {Array.from({ length: 5 }, (_, idx) => {
                      const res = r.form?.[idx] ?? "-";
                      const cls =
                        res === "W"
                          ? "bg-emerald-500/20 text-emerald-300"
                          : res === "D"
                          ? "bg-amber-500/20 text-amber-300"
                          : res === "L"
                          ? "bg-red-500/20 text-red-300"
                          : "bg-zinc-500/20 text-zinc-400";
                      return (
                        <span
                          key={idx}
                          className={`rounded px-1 text-[9px] font-bold ${cls}`}
                        >
                          {res}
                        </span>
                      );
                    })}
                  </div>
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
