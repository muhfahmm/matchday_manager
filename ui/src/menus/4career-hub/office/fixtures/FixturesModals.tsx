import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "../../../../i18n/useTranslation";
import { getOtherMatchesForDate, type FixtureItem } from "./fixturesData";

function OtherMatchesSection({ fixture }: { fixture: FixtureItem }) {
  if (fixture.comp !== "league") return null;
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const userClub = fixture.isHome ? fixture.homeTeam : fixture.awayTeam;
  const others = getOtherMatchesForDate(
    fixture.date,
    userClub,
    fixture.opponent,
    false,
    fixture.leagueTeams
  );
  if (others.length === 0) return null;

  return (
    <div className="mt-4">
      <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-ink-muted">
        {(t.otherMatchesThisWeek ?? "Other matches this matchweek ({competition})")
          .replace("{competition}", fixture.compName)}
      </div>
      <div className="max-h-40 space-y-1 overflow-y-auto rounded-menu border border-hairline bg-elevated/60 p-2.5 text-xs">
        {others.map((m) => (
          <div key={m.id} className="flex items-center justify-between gap-2">
            <span className="truncate font-medium text-ink">
              {m.home} vs {m.away}
            </span>
            {m.score ? (
              <span className="tabular shrink-0 font-bold text-emerald-300">
                {m.score}
              </span>
            ) : (
              <span className="tabular shrink-0 text-[11px] text-ink-muted">
                {m.time}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function getCompetitionShortName(name: string): string {
  if (/premier league/i.test(name)) return "EPL";
  if (/fa cup/i.test(name)) return "FA";
  if (/carabao|efl cup/i.test(name)) return "EFL";
  if (/champions|ucl/i.test(name)) return "UCL";
  if (/europa|uel/i.test(name)) return "UEL";
  if (/conference|uecl/i.test(name)) return "UECL";
  return name;
}

interface FixtureModalProps {
  fixture: FixtureItem;
  onClose: () => void;
  onJumpToTactics?: (fixture: FixtureItem) => void;
}

export function FixtureBriefingModal({
  fixture,
  onClose,
}: FixtureModalProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-md rounded-menu border border-hairline bg-surface p-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-hairline pb-3">
          <div>
            <div className="text-[11px] font-bold text-accent-bright">
              {fixture.compName} · {fixture.round}
            </div>
            <h4 className="text-base font-extrabold text-ink">
              {fixture.homeTeam} vs {fixture.awayTeam}
            </h4>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-menu border border-hairline bg-elevated px-2.5 py-1 text-xs font-semibold text-ink hover:bg-surface"
          >
            ✕
          </button>
        </div>

        <div className="mt-4 flex flex-col gap-2 text-xs text-ink-muted">
          <div className="flex justify-between">
            <span>{t.modalDateTime ?? "Date & Time"}</span>
            <span className="font-semibold text-ink">
              {fixture.date} · {fixture.timezone ? `${fixture.time} ${fixture.timezone}` : fixture.time}
            </span>
          </div>
          <div className="flex justify-between">
            <span>{t.modalVenue ?? "Venue"}</span>
            <span className="font-semibold text-ink">{fixture.venue}</span>
          </div>
          <div className="flex justify-between">
            <span>{t.modalOppRank ?? "Opponent Rank"}</span>
            <span className="font-semibold text-ink">#{fixture.opponentPos}</span>
          </div>
        </div>

        <OtherMatchesSection fixture={fixture} />

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-menu bg-accent px-4 py-1.5 text-xs font-bold text-canvas"
          >
            {t.modalClose ?? "Close"}
          </button>
        </div>
      </div>
    </div>
  );
}

export function MatchReportModal({ fixture, onClose }: FixtureModalProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-md rounded-panel border border-hairline bg-surface p-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-hairline pb-3">
          <div>
            <div className="text-[11px] font-bold text-accent-bright">
              {fixture.compName} · {fixture.round}
            </div>
            <h4 className="text-base font-extrabold text-ink">
              {fixture.homeTeam} {fixture.score ?? "0 - 0"} {fixture.awayTeam}
            </h4>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-menu border border-hairline bg-elevated px-2.5 py-1 text-xs font-semibold text-ink hover:bg-surface"
          >
            ✕
          </button>
        </div>

        <div className="mt-4 rounded-menu border border-hairline bg-elevated p-3 text-xs text-ink-muted">
          <div className="flex justify-between">
            <span>{t.modalVenue ?? "Venue"}</span>
            <span className="font-semibold text-ink">{fixture.venue}</span>
          </div>
          <div className="mt-1.5 flex justify-between">
            <span>{t.modalResult ?? "Result"}</span>
            <span className="font-bold text-accent-bright">
              {fixture.result ?? "—"}
            </span>
          </div>
        </div>

        <OtherMatchesSection fixture={fixture} />

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-menu bg-accent px-4 py-1.5 text-xs font-bold text-canvas"
          >
            {t.modalClose ?? "Close"}
          </button>
        </div>
      </div>
    </div>
  );
}

export function MatchweeksModal({
  fixtures,
  onClose,
}: {
  fixtures: FixtureItem[];
  onClose: () => void;
}) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const competitionOptions = useMemo(
    () =>
      Array.from(
        new Set(
          fixtures
            .filter((fixture) => fixture.comp !== "playoff")
            .map((fixture) => fixture.compName)
        )
      ),
    [fixtures]
  );
  const [selectedCompetition, setSelectedCompetition] = useState(
    () => competitionOptions[0] ?? ""
  );
  const activeCompetition =
    competitionOptions.includes(selectedCompetition)
      ? selectedCompetition
      : competitionOptions[0] ?? "";
  const [selectedIdx, setSelectedIdx] = useState(0);
  const competitionFixtures = useMemo(
    () =>
      fixtures
        .filter(
          (fixture) =>
            fixture.compName === activeCompetition &&
            fixture.comp !== "playoff"
        )
        .sort((a, b) => a.date.localeCompare(b.date)),
    [activeCompetition, fixtures]
  );
  const scheduleGroups = useMemo(() => {
    const grouped = new Map<string, FixtureItem[]>();
    for (const fixture of competitionFixtures) {
      const roundKey = fixture.round.replace(/ · Leg [12]$/, "");
      const roundFixtures = grouped.get(roundKey) ?? [];
      roundFixtures.push(fixture);
      grouped.set(roundKey, roundFixtures);
    }
    return Array.from(grouped, ([round, items]) => ({ round, items }));
  }, [competitionFixtures]);
  const selectedGroup = scheduleGroups[selectedIdx];
  const current = selectedGroup?.items[0];
  const isLeagueSchedule = current?.comp === "league";
  const userClub = current
    ? current.isHome
      ? current.homeTeam
      : current.awayTeam
    : "";
  const others = current && isLeagueSchedule
    ? getOtherMatchesForDate(
        current.date,
        userClub,
        current.opponent,
        selectedIdx === scheduleGroups.length - 1,
        current.leagueTeams
      )
    : [];

  useEffect(() => {
    setSelectedIdx(0);
  }, [activeCompetition]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-menu border border-hairline bg-surface p-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-hairline pb-3">
          <div>
            <h4 className="text-base font-extrabold text-ink">
              {(t.competitionSchedule ?? "Competition Schedule")
                .replace("{count}", String(scheduleGroups.length))}
            </h4>
            <p className="text-[11px] text-ink-muted">
              {t.selectCompetition ?? "Choose a competition, then select a matchweek."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-menu border border-hairline bg-elevated px-2.5 py-1 text-xs font-semibold text-ink hover:bg-surface"
          >
            ✕
          </button>
        </div>

        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {competitionOptions.map((competition) => (
            <button
              key={competition}
              type="button"
              aria-pressed={activeCompetition === competition}
              onClick={() => setSelectedCompetition(competition)}
              className={`shrink-0 cursor-pointer rounded-menu border px-3 py-1.5 text-xs font-bold transition ${
                activeCompetition === competition
                  ? "border-accent bg-accent text-canvas"
                  : "border-hairline bg-elevated text-ink hover:border-accent"
              }`}
            >
              {getCompetitionShortName(competition)}
            </button>
          ))}
        </div>

        <div className="mt-3 flex items-center justify-between rounded-menu border border-hairline bg-elevated px-3 py-2">
          <button
            type="button"
            disabled={selectedIdx === 0}
            onClick={() => setSelectedIdx((i) => Math.max(0, i - 1))}
            className="cursor-pointer rounded-menu border border-hairline bg-surface px-3 py-1 text-xs font-bold text-ink hover:border-accent disabled:cursor-not-allowed disabled:opacity-40"
          >
            &lsaquo;
          </button>
          <div className="text-center">
            <div className="text-xs font-extrabold text-ink">
              {isLeagueSchedule
                ? `${t.matchday ?? "Matchday"} ${selectedIdx + 1}`
                : `${t.round ?? "Round"} ${selectedIdx + 1}`}
            </div>
            {current && (
              <div className="text-[10px] text-ink-muted">{current.compName}</div>
            )}
          </div>
          <button
            type="button"
            disabled={selectedIdx >= scheduleGroups.length - 1}
            onClick={() =>
              setSelectedIdx((i) => Math.min(scheduleGroups.length - 1, i + 1))
            }
            className="cursor-pointer rounded-menu border border-hairline bg-surface px-3 py-1 text-xs font-bold text-ink hover:border-accent disabled:cursor-not-allowed disabled:opacity-40"
          >
            &rsaquo;
          </button>
        </div>

        {selectedGroup && (() => {
          const allMatches = isLeagueSchedule
            ? [
                {
                  id: current!.id,
                  date: current!.date,
                  home: current!.homeTeam,
                  away: current!.awayTeam,
                  time: current!.time,
                  score:
                    current!.status === "played" ? current!.score : undefined,
                  isUser: true,
                },
                ...others.map((match) => ({ ...match, isUser: false })),
              ]
            : selectedGroup.items.map((fixture) => ({
                id: fixture.id,
                date: fixture.date,
                home: fixture.homeTeam,
                away: fixture.awayTeam,
                time: fixture.time,
                score:
                  fixture.status === "played" ? fixture.score : undefined,
                isUser: true,
              }));
          allMatches.sort((a, b) => a.date.localeCompare(b.date));

          const byDate = new Map<string, typeof allMatches>();
          for (const m of allMatches) {
            const list = byDate.get(m.date) ?? [];
            list.push(m);
            byDate.set(m.date, list);
          }

          return (
            <div className="mt-3 flex-1 space-y-3 overflow-y-auto pr-1">
              {Array.from(byDate.entries()).map(([date, matches]) => (
                <div key={date}>
                  <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                    {date}
                  </div>
                  <div className="space-y-1.5 text-xs">
                    {matches.map((m) => (
                      <div
                        key={m.id}
                        className={`flex items-center justify-between rounded-menu border px-3 py-2 ${
                          m.isUser
                            ? "border-accent/50 bg-accent/10"
                            : "border-hairline/60 bg-elevated/60"
                        }`}
                      >
                        <span
                          className={
                            m.isUser
                              ? "font-extrabold text-ink"
                              : "font-medium text-ink"
                          }
                        >
                          {m.home} vs {m.away}
                        </span>
                        {m.score ? (
                          <span className="tabular font-extrabold text-emerald-300">
                            {m.score}
                          </span>
                        ) : (
                          <span
                            className={`tabular text-[11px] ${
                              m.isUser
                                ? "font-semibold text-accent-bright"
                                : "text-ink-muted"
                            }`}
                          >
                            {m.time}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          );
        })()}
      </div>
    </div>
  );
}
