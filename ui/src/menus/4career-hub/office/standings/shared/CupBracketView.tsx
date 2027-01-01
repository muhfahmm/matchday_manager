import type { BracketRound } from "./standingsData";
import { getActiveLang, useTranslation } from "../../../../../i18n/useTranslation";
import { UserClubMarker } from "../../UserClubMarker";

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

  return (
    <div className={bracketLayout ? "pb-2" : "overflow-x-auto pb-2"}>
      <div
        className={
          bracketLayout
            ? "grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
            : "flex min-w-max gap-8"
        }
      >
        {rounds.map((round) => (
          <div
            key={round.name}
            className={`flex flex-col gap-3 ${bracketLayout ? "min-w-0" : "w-64 shrink-0"}`}
          >
            <div className="border-b border-hairline pb-1.5 text-xs font-extrabold text-accent-bright">
              {round.name}
            </div>
            <div className="flex flex-1 flex-col justify-around gap-2.5">
              {round.matches.filter((match) => !match.isBye).length > 0 ? (
                round.matches.filter((match) => !match.isBye).map((m) => {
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
                    ? dateFormatter.format(
                        new Date(`${m.secondLegDate}T00:00:00Z`)
                      )
                    : null;
                  const aggregateScore = m.score
                    ? /^(\d+)-(\d+)(?: \((\d+)-(\d+)p\))?$/.exec(m.score)
                    : null;

                  return (
                    <div
                      key={m.id}
                      className="rounded-menu border border-hairline bg-elevated p-2 text-xs"
                    >
                      <div
                        className={`flex items-center justify-between py-0.5 ${
                          isUserHome
                            ? "font-bold text-accent-bright"
                            : "font-semibold text-ink"
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-1.5">
                          <span className="truncate">{m.home}</span>
                          {isUserHome && (
                            <UserClubMarker label={userClubMarkerLabel} />
                          )}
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
                          {isUserAway && (
                            <UserClubMarker label={userClubMarkerLabel} />
                          )}
                        </span>
                        <span className="tabular text-[11px] text-ink-muted">
                          {aggregateScore?.[2] ?? "—"}
                        </span>
                      </div>
                      {(matchDate || secondLegDate || m.firstLegScore || m.secondLegScore) && (
                        <div className="mt-2 border-t border-hairline/50 pt-1.5 text-center text-[10px] font-medium text-ink-muted">
                          {matchDate && secondLegDate ? (
                            <div className="flex items-center justify-center gap-3">
                              <span>
                                {dict.europeanFirstLegShort ?? "Leg 1"}:{" "}
                                {matchDate}
                              </span>
                              <span aria-hidden="true" className="text-hairline">·</span>
                              <span>
                                {dict.europeanSecondLegShort ?? "Leg 2"}:{" "}
                                {secondLegDate}
                              </span>
                            </div>
                          ) : (
                            matchDate
                          )}
                          {(m.firstLegScore || m.secondLegScore) && (
                            <div className="mt-1 flex items-center justify-center gap-3 tabular-nums text-ink">
                              <span>
                                {dict.europeanFirstLegShort ?? "Leg 1"}:{" "}
                                {m.firstLegScore ?? "—"}
                              </span>
                              <span aria-hidden="true" className="text-hairline">—</span>
                              <span>
                                {dict.europeanSecondLegShort ?? "Leg 2"}:{" "}
                                {m.secondLegScore ?? "—"}
                              </span>
                            </div>
                          )}
                          {aggregateScore?.[3] && aggregateScore?.[4] && (
                            <div className="mt-1 tabular-nums text-accent-bright">
                              Pens {aggregateScore[3]}-{aggregateScore[4]}
                            </div>
                          )}
                          {m.winner && (
                            <div className="mt-1 font-bold text-emerald-300">
                              {t.cupDrawWinner ?? "Winner"}: {m.winner}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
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
