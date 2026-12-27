import type { BracketRound } from "./standingsData";

interface CupBracketViewProps {
  rounds: BracketRound[];
  userClubName?: string;
  emptyMessage: string;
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
}: CupBracketViewProps) {
  return (
    <div className="overflow-x-auto pb-2">
      <div className="flex min-w-max gap-4">
        {rounds.map((round) => (
          <div key={round.name} className="flex w-56 shrink-0 flex-col gap-3">
            <div className="border-b border-hairline pb-1.5 text-xs font-extrabold text-accent-bright">
              {round.name}
            </div>
            <div className="flex flex-1 flex-col justify-around gap-2.5">
              {round.matches.length > 0 ? (
                round.matches.map((m) => {
                  const isUserHome =
                    Boolean(userClubName) &&
                    normalizeClub(m.home) === normalizeClub(userClubName!);
                  const isUserAway =
                    Boolean(userClubName) &&
                    normalizeClub(m.away) === normalizeClub(userClubName!);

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
                        <span className="truncate">{m.home}</span>
                        <span className="tabular text-[11px] text-ink-muted">
                          {m.score ? m.score.split("-")[0] : "—"}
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
                        <span className="truncate">{m.away}</span>
                        <span className="tabular text-[11px] text-ink-muted">
                          {m.score ? m.score.split("-")[1] : "—"}
                        </span>
                      </div>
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
