import type { BracketRound } from "./standingsData";
import { getActiveLang, useTranslation } from "../../../../i18n/useTranslation";
import { UserClubMarker } from "../UserClubMarker";

interface CupBracketViewProps {
  rounds: BracketRound[];
  userClubName?: string;
  emptyMessage: string;
  bracketLayout?: boolean;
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

export function CupBracketView({
  rounds,
  userClubName,
  emptyMessage,
  bracketLayout = false,
}: CupBracketViewProps) {
  const dateFormatter = new Intl.DateTimeFormat(
    getActiveLang() === "id" ? "id-ID" : "en-GB",
    {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }
  );
  const t = useTranslation("career-hub");
  const dict = t as unknown as Record<string, string>;
  const userClubMarkerLabel =
    dict.cupDrawUserTeam ?? "Your club in this draw";
  const renderMatchCard = (m: BracketRound["matches"][number]) => {
    const isUserHome =
      Boolean(userClubName) &&
      normalizeClub(m.home) === normalizeClub(userClubName!);
    const isUserAway =
      Boolean(userClubName) &&
      normalizeClub(m.away) === normalizeClub(userClubName!);
    const matchDate = m.date
      ? dateFormatter.format(new Date(`${m.date}T00:00:00Z`))
      : null;
    const secondLegDate = m.secondLegDate
      ? dateFormatter.format(new Date(`${m.secondLegDate}T00:00:00Z`))
      : null;
    const aggregateScore = m.score
      ? /^(\d+)-(\d+)(?: \((\d+)-(\d+)p\))?$/.exec(m.score)
      : null;

    return (
      <div className="rounded-menu border border-hairline bg-elevated p-2 text-xs">
        <div
          className={`flex items-center justify-between py-0.5 ${
            isUserHome
              ? "font-bold text-accent-bright"
              : "font-semibold text-ink"
          }`}
        >
          <span className="flex min-w-0 items-center gap-1.5">
            <span className="truncate">{m.home}</span>
            {isUserHome && <UserClubMarker label={userClubMarkerLabel} />}
          </span>
          <span className="tabular text-[11px] text-ink-muted">
            {aggregateScore?.[1] ?? "—"}
          </span>
        </div>
        <div className="my-1 border-t border-hairline/50" />
        <div
          className={`flex items-center justify-between py-0.5 ${
            isUserAway
              ? "font-bold text-accent-bright"
              : "font-semibold text-ink"
          }`}
        >
          <span className="flex min-w-0 items-center gap-1.5">
            <span className="truncate">{m.away}</span>
            {isUserAway && <UserClubMarker label={userClubMarkerLabel} />}
          </span>
          <span className="tabular text-[11px] text-ink-muted">
            {aggregateScore?.[2] ?? "—"}
          </span>
        </div>
        {(matchDate || secondLegDate || m.firstLegScore || m.secondLegScore) && (
          <div className="mt-2 border-t border-hairline/50 pt-1.5 text-center text-[10px] font-medium text-ink-muted">
            {matchDate && secondLegDate ? (
              <div className="flex items-center justify-center gap-3">
                <span>{matchDate}</span>
                <span aria-hidden="true" className="text-hairline">
                  ·
                </span>
                <span>{secondLegDate}</span>
              </div>
            ) : (
              matchDate
            )}
            {m.firstLegScore && m.secondLegScore && (
              <div className="mt-1 flex items-center justify-center gap-3 tabular-nums text-ink">
                <span>{m.firstLegScore}</span>
                <span aria-hidden="true" className="text-hairline">
                  —
                </span>
                <span>{m.secondLegScore}</span>
              </div>
            )}
            {aggregateScore?.[3] && aggregateScore?.[4] && (
              <div className="mt-1 tabular-nums text-accent-bright">
                Pens {aggregateScore[3]}-{aggregateScore[4]}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  if (bracketLayout) {
    return (
      <div className="overflow-x-auto pb-2">
        <div className="min-w-[960px]">
          <div className="grid grid-cols-4 gap-x-4">
            {rounds.map((round) => (
              <div
                key={round.name}
                className="border-b border-hairline pb-1.5 text-xs font-extrabold text-accent-bright"
              >
                {round.name}
              </div>
            ))}
          </div>
          <div
            className="mt-3 grid min-h-[948px] grid-cols-4 gap-x-4 gap-y-3"
            style={{ gridTemplateRows: "repeat(8, minmax(108px, 1fr))" }}
          >
            {rounds.flatMap((round, roundIndex) => {
              const matches = round.matches.filter((match) => !match.isBye);
              if (matches.length === 0) {
                return (
                  <div
                    key={`${round.name}-empty`}
                    className="flex min-h-24 items-center justify-center self-center rounded-menu border border-dashed border-hairline px-3 text-center text-xs text-ink-muted"
                    style={{
                      gridColumn: roundIndex + 1,
                      gridRow: "4 / span 2",
                    }}
                  >
                    {emptyMessage}
                  </div>
                );
              }
              const rowSpan = Math.max(1, Math.floor(8 / matches.length));
              return matches.map((match, matchIndex) => (
                <div
                  key={`${round.name}-${match.id}`}
                  className="w-full self-center"
                  style={{
                    gridColumn: roundIndex + 1,
                    gridRow: `${matchIndex * rowSpan + 1} / span ${rowSpan}`,
                  }}
                >
                  {renderMatchCard(match)}
                </div>
              ));
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto pb-2">
      <div className="flex min-w-max gap-4">
        {rounds.map((round) => (
          <div key={round.name} className="flex w-56 shrink-0 flex-col gap-3">
            <div className="border-b border-hairline pb-1.5 text-xs font-extrabold text-accent-bright">
              {round.name}
            </div>
            <div className="flex flex-1 flex-col justify-around gap-2.5">
              {round.matches.filter((match) => !match.isBye).length > 0 ? (
                round.matches.filter((match) => !match.isBye).map((m) => {
                  return (
                    <div key={m.id}>{renderMatchCard(m)}</div>
                  );
                })
              ) : (
                <div className="flex min-h-24 items-center justify-center rounded-menu border border-dashed border-hairline px-3 text-center text-xs text-ink-muted">
                  {emptyMessage}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
