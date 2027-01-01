import { useTranslation } from "../../../../../i18n/useTranslation";
import type { StandingRow } from "../shared/standingsData";
import { UserClubMarker } from "../../UserClubMarker";
import type { FixtureItem, PlayoffRound as PlayoffStage } from "../../fixtures/fixturesData";

interface PromotionPlayoffPageProps {
  leagueName: string;
  rows: StandingRow[];
  playoffPositions: number[];
  automaticPromotionPositions: number[];
  teamCount: number;
  fixtures: FixtureItem[];
  userClubName?: string;
}

interface PlayoffSlot {
  position?: number;
  label: string;
}

interface PlayoffMatch {
  id: string;
  stage: PlayoffStage;
  matchNumber: number;
  home: PlayoffSlot;
  away: PlayoffSlot;
}

interface PlayoffRound {
  name: string;
  matches: PlayoffMatch[];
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

export function PromotionPlayoffPage({
  leagueName,
  rows,
  playoffPositions,
  automaticPromotionPositions,
  teamCount,
  fixtures,
  userClubName,
}: PromotionPlayoffPageProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const expectedMatches = Math.max(0, (teamCount - 1) * 2);
  const isProvisional =
    rows.length < teamCount ||
    rows.some((row) => row.played < expectedMatches);
  if (isProvisional) {
    return (
      <section className="flex flex-col gap-3" aria-label={t.playoffPageTitle ?? "Promotion play-offs"}>
        <h3 className="text-sm font-extrabold text-ink">
          {t.playoffPageTitle ?? "Promotion play-offs"} · {leagueName}
        </h3>
        <div className="rounded-menu border border-hairline bg-elevated px-4 py-8 text-center text-xs text-ink-muted">
          {t.playoffProvisional ?? "The bracket is provisional until the league season is complete."}
        </div>
      </section>
    );
  }

  const rowsByPosition = new Map(rows.map((row) => [row.pos, row]));
  const positionSlot = (position: number): PlayoffSlot => ({
    position,
    label: rowsByPosition.get(position)?.club ?? `${position}. —`,
  });
  const winnerSlot = (round: string, match: number): PlayoffSlot => ({
    label: `${t.playoffWinnerOf ?? "Winner of"} ${round} ${match}`,
  });

  let rounds: PlayoffRound[] = [];
  if (playoffPositions.length === 6) {
    const eliminatorName = t.playoffEliminator ?? "Eliminators";
    const semiFinalName = t.playoffSemiFinal ?? "Semi-Finals";
    rounds = [
      {
        name: eliminatorName,
        matches: [
          {
            id: "eliminator-1",
            stage: "eliminator",
            matchNumber: 1,
            home: positionSlot(4),
            away: positionSlot(7),
          },
          {
            id: "eliminator-2",
            stage: "eliminator",
            matchNumber: 2,
            home: positionSlot(5),
            away: positionSlot(6),
          },
        ],
      },
      {
        name: semiFinalName,
        matches: [
          {
            id: "semi-final-1",
            stage: "semi_final",
            matchNumber: 1,
            home: positionSlot(2),
            away: winnerSlot(eliminatorName, 2),
          },
          {
            id: "semi-final-2",
            stage: "semi_final",
            matchNumber: 2,
            home: positionSlot(3),
            away: winnerSlot(eliminatorName, 1),
          },
        ],
      },
      {
        name: t.playoffFinal ?? "Final",
        matches: [
          {
            id: "final",
            stage: "final",
            matchNumber: 1,
            home: winnerSlot(semiFinalName, 1),
            away: winnerSlot(semiFinalName, 2),
          },
        ],
      },
    ];
  } else if (playoffPositions.length === 4) {
    const [first, second, third, fourth] = playoffPositions;
    const semiFinalName = t.playoffSemiFinal ?? "Semi-Finals";
    rounds = [
      {
        name: semiFinalName,
        matches: [
          {
            id: "semi-final-1",
            stage: "semi_final",
            matchNumber: 1,
            home: positionSlot(first),
            away: positionSlot(fourth),
          },
          {
            id: "semi-final-2",
            stage: "semi_final",
            matchNumber: 2,
            home: positionSlot(second),
            away: positionSlot(third),
          },
        ],
      },
      {
        name: t.playoffFinal ?? "Final",
        matches: [
          {
            id: "final",
            stage: "final",
            matchNumber: 1,
            home: winnerSlot(semiFinalName, 1),
            away: winnerSlot(semiFinalName, 2),
          },
        ],
      },
    ];
  }

  const playoffIsProvisional =
    rows.length < teamCount ||
    rows.some((row) => row.played < expectedMatches);
  const automaticPromotedClub = automaticPromotionPositions
    .map((position) => rowsByPosition.get(position)?.club)
    .filter((club): club is string => Boolean(club))
    .join(", ");

  return (
    <section className="flex flex-col gap-4" aria-label={t.playoffPageTitle ?? "Promotion play-offs"}>
      <div>
        <h3 className="text-sm font-extrabold text-ink">
          {t.playoffPageTitle ?? "Promotion play-offs"} · {leagueName}
        </h3>
        <p className="mt-1 text-xs text-ink-muted">
          {playoffIsProvisional
            ? t.playoffProvisional ?? "The bracket is provisional until the league season is complete."
            : t.playoffQualified ?? "Qualified teams are determined by the final league table."}
        </p>
      </div>

      {automaticPromotedClub && (
        <div className="rounded-menu border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-300">
          {(t.playoffAutomaticPromotion ?? "Automatic promotion")}: {automaticPromotedClub}
        </div>
      )}

      <div className="overflow-x-auto pb-2">
        <div className="flex min-w-max gap-4">
          {rounds.map((round) => (
            <div key={round.name} className="flex w-56 shrink-0 flex-col gap-3">
              <div className="border-b border-hairline pb-1.5 text-xs font-extrabold text-accent-bright">
                {round.name}
              </div>
              <div className="flex flex-1 flex-col justify-around gap-2.5">
                {round.matches.map((match) => {
                  const fixture = fixtures.find(
                    (candidate) =>
                      candidate.playoffRound === match.stage &&
                      candidate.playoffMatchNumber === match.matchNumber
                  );
                  const home = fixture
                    ? { ...match.home, label: fixture.homeTeam }
                    : match.home;
                  const away = fixture
                    ? { ...match.away, label: fixture.awayTeam }
                    : match.away;
                  const score = fixture?.score
                    ? /^(\d+)-(\d+)/.exec(fixture.score)
                    : null;

                  return (
                    <div
                      key={match.id}
                      className="rounded-menu border border-hairline bg-elevated p-2 text-xs"
                    >
                      {[home, away].map((slot, index) => {
                        const isUser =
                          Boolean(userClubName) &&
                          normalizeClub(slot.label) ===
                            normalizeClub(userClubName!);
                        return (
                          <div
                            key={index}
                            className={`flex min-h-6 items-center justify-between gap-2 py-0.5 ${
                              isUser
                                ? "font-bold text-accent-bright"
                                : "font-semibold text-ink"
                            }`}
                          >
                            <span className="flex min-w-0 items-center gap-1.5">
                              {slot.position !== undefined && (
                                <span className="shrink-0 text-[10px] text-ink-muted">
                                  {slot.position}.
                                </span>
                              )}
                              <span className="truncate">
                                {slot.position === undefined
                                  ? slot.label
                                  : rowsByPosition.get(slot.position)?.club ?? "—"}
                              </span>
                              {isUser && (
                                <UserClubMarker
                                  label={t.cupDrawUserTeam ?? "Your club in this draw"}
                                />
                              )}
                            </span>
                            <span className="tabular text-[11px] text-ink-muted">
                              {index === 0 ? score?.[1] ?? "—" : score?.[2] ?? "—"}
                            </span>
                          </div>
                        );
                      })}
                      <div className="mt-1 border-t border-hairline/50 pt-1.5 text-center text-[10px] font-medium text-ink-muted">
                        {fixture?.playoffWinner
                          ? `${t.playoffWinner ?? "Winner"}: ${fixture.playoffWinner}`
                          : fixture?.date ??
                            t.playoffMatchPending ??
                            t.playoffMatchPending ??
                            "Awaiting match"}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
