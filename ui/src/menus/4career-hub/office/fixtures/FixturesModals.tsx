import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "../../../../i18n/useTranslation";
import {
  getOtherMatchesForDate,
  getSeasonStartYear,
  getRecordedFixtureResult,
  type FixtureItem,
} from "./fixturesData";
import {
  getEuropeanCompetitionId,
  getEuropeanMatchScheduleSlot,
} from "../../../../competitionLogic/europe/europeanScheduleLogic";
import {
  getEuropeanLeaguePhaseScore,
  getEuropeanLeaguePhaseRoundMatches,
  type EuropeanLeaguePhaseCompetition,
} from "../../../../competitionLogic/europe/europeanLeaguePhaseLogic";
import {
  getStoredCupDraw,
  type CupDrawTeamRosterEntry,
} from "../cup_draw/cupDrawLogic";
import {
  EFL_CUP_RULES,
  FA_CUP_RULES,
  getDomesticCupRules,
  getEuropeanQualificationRules,
  type CupCompetitionId,
} from "../../../../competitionLogic/england/rulesLogic";
import { getCupMatchFixtureDate } from "./cupSchedule";
import { normalizeFixtureClubName } from "./fixturesData";
import { UserClubMarker } from "../UserClubMarker";
import { processCalendar } from "../../../../backend/rustBackend";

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

function getCupCompetitionId(
  name: string
): CupCompetitionId | undefined {
  if (/premier league/i.test(name)) return undefined;
  if (/fa cup/i.test(name)) return "fa_cup";
  if (/carabao|efl cup/i.test(name)) return "efl_cup";
  if (/qualification/i.test(name)) return "ucl_qualifying";
  if (/champions|europa|conference|ucl|uel|uecl/i.test(name)) {
    return undefined;
  }
  return "domestic_cup";
}

function getScheduledScore(
  date: string,
  home: string,
  away: string,
  currentDate: string,
  fixtureId?: string,
  fallbackScore?: string
): string | undefined {
  if (fixtureId) {
    const recorded = getRecordedFixtureResult(fixtureId)?.score;
    if (recorded) return recorded;
  }
  if (fallbackScore) return fallbackScore;
  if (date >= currentDate) return undefined;
  let seed = 2166136261;
  for (const character of `${date}-${home}-${away}`) {
    seed = Math.imul(seed ^ character.charCodeAt(0), 16777619) >>> 0;
  }
  let homeScore = seed % 4;
  let awayScore = (seed >>> 8) % 4;
  if (homeScore === awayScore) {
    awayScore = (awayScore + 1) % 4;
  }
  return `${homeScore}-${awayScore}`;
}

interface FixtureModalProps {
  fixture: FixtureItem;
  onClose: () => void;
  onJumpToTactics?: (fixture: FixtureItem) => void;
}

interface ScheduleMatchItem {
  id: string;
  date: string;
  home: string;
  away: string;
  time: string;
  score?: string;
  isUser?: boolean;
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

export function MatchweeksView({
  fixtures,
  europeanTeams = [],
  seasonYear,
  userClubName,
  currentDate,
  domesticTeamCount = 18,
  onClose,
}: {
  fixtures: FixtureItem[];
  europeanTeams?: CupDrawTeamRosterEntry[];
  seasonYear?: number;
  userClubName?: string;
  currentDate?: string;
  domesticTeamCount?: number;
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
  const fixtureScheduleGroups = useMemo(() => {
    const grouped = new Map<string, FixtureItem[]>();
    for (const fixture of competitionFixtures) {
      const roundKey = fixture.round.replace(/ · Leg [12]$/, "");
      const roundFixtures = grouped.get(roundKey) ?? [];
      roundFixtures.push(fixture);
      grouped.set(roundKey, roundFixtures);
    }
    return Array.from(grouped, ([round, items]) => ({ round, items }));
  }, [competitionFixtures]);
  const cupCompetitionId =
    activeCompetition && getCupCompetitionId(activeCompetition);
  const cupRoundRules = useMemo(() => {
    if (
      !cupCompetitionId ||
      competitionFixtures[0]?.comp === "league"
    ) {
      return [];
    }
    if (cupCompetitionId === "fa_cup") return FA_CUP_RULES.rounds;
    if (cupCompetitionId === "efl_cup") return EFL_CUP_RULES.rounds;
    if (cupCompetitionId === "ucl_qualifying") {
      return getEuropeanQualificationRules(58).rounds;
    }
    return getDomesticCupRules(
      activeCompetition,
      domesticTeamCount
    ).rounds;
  }, [
    activeCompetition,
    cupCompetitionId,
    domesticTeamCount,
    competitionFixtures,
  ]);
  const scheduleGroups = useMemo(() => {
    if (cupRoundRules.length === 0) return fixtureScheduleGroups;
    return cupRoundRules.map((round) => ({
      round: round.name,
      items:
        fixtureScheduleGroups.find(
          (group) =>
            group.round.replace(/ · Leg [12]$/, "") === round.name
        )?.items ?? [],
    }));
  }, [cupRoundRules, fixtureScheduleGroups]);
  const selectedGroup = scheduleGroups[selectedIdx];
  const current = selectedGroup?.items[0];
  const isLeagueSchedule = current?.comp === "league";
  const europeanCompetitionId =
    activeCompetition && getEuropeanCompetitionId(activeCompetition);
  const isEuropeanLeaguePhase =
    Boolean(europeanCompetitionId) && !/qualification/i.test(activeCompetition);
  const europeanRoundMatches = useMemo(() => {
    if (
      !europeanCompetitionId ||
      isLeagueSchedule ||
      /qualification/i.test(activeCompetition)
    ) {
      return [];
    }
    const roundSeasonYear =
      seasonYear ??
      (current ? getSeasonStartYear(current.date) : 2026);
    return getEuropeanLeaguePhaseRoundMatches(
      europeanCompetitionId as EuropeanLeaguePhaseCompetition,
      selectedIdx + 1,
      europeanTeams
    ).map((match) => {
      const schedule = getEuropeanMatchScheduleSlot(
        europeanCompetitionId,
        selectedIdx + 1,
        roundSeasonYear,
        match.home,
        match.away
      );
      const matchingFixture = selectedGroup?.items.find(
        (fixture) =>
          [fixture.homeTeam, fixture.awayTeam]
            .map(normalizeFixtureClubName)
            .sort()
            .join("__") ===
          [match.home, match.away]
            .map(normalizeFixtureClubName)
            .sort()
            .join("__")
      );
      const fallbackResult =
        schedule.date < (currentDate ?? "2026-07-01")
          ? getEuropeanLeaguePhaseScore(
              schedule.date,
              match.home,
              match.away
            )
          : undefined;
      return {
        id: `${europeanCompetitionId}-${selectedIdx + 1}-${match.home}-${match.away}`,
        date: schedule.date,
        home: match.home,
        away: match.away,
        time: schedule.time,
        score: getScheduledScore(
          schedule.date,
          match.home,
          match.away,
          currentDate ?? "2026-07-01",
          matchingFixture?.id,
          fallbackResult
            ? `${fallbackResult.homeScore}-${fallbackResult.awayScore}`
            : undefined
        ),
        isUser:
          Boolean(userClubName) &&
          (normalizeFixtureClubName(match.home) ===
            normalizeFixtureClubName(userClubName!) ||
            normalizeFixtureClubName(match.away) ===
              normalizeFixtureClubName(userClubName!)),
      };
    });
  }, [
    current,
    selectedGroup,
    activeCompetition,
    europeanCompetitionId,
    europeanTeams,
    isLeagueSchedule,
    seasonYear,
    selectedIdx,
    userClubName,
    currentDate,
  ]);
  const drawRoundMatches = useMemo(() => {
    if (!cupCompetitionId || !seasonYear) return [];
    const storedMatches = getStoredCupDraw(
      cupCompetitionId,
      selectedIdx + 1
    );
    return storedMatches
      .filter((match) => !match.isBye)
      .map((match, matchIndex) => {
        const date = getCupMatchFixtureDate(
          cupCompetitionId,
          selectedIdx + 1,
          matchIndex,
          1,
          seasonYear
        );
        return {
          id: match.id,
          date,
          home: match.home,
          away: match.away,
          time: "21:00",
          score:
            getScheduledScore(
              date,
              match.home,
              match.away,
              currentDate ?? "2026-07-01",
              match.id,
              match.score
            ),
          isUser:
            Boolean(userClubName) &&
            (normalizeFixtureClubName(match.home) ===
              normalizeFixtureClubName(userClubName!) ||
              normalizeFixtureClubName(match.away) ===
                normalizeFixtureClubName(userClubName!)),
        };
      });
  }, [
    activeCompetition,
    cupCompetitionId,
    selectedIdx,
    seasonYear,
    userClubName,
  ]);
  const userClub = current
    ? current.isHome
      ? current.homeTeam
      : current.awayTeam
    : "";
  const others = useMemo(
    () =>
      current && isLeagueSchedule
        ? getOtherMatchesForDate(
            current.date,
            userClub,
            current.opponent,
            selectedIdx === scheduleGroups.length - 1,
            current.leagueTeams
          )
        : [],
    [current, isLeagueSchedule, scheduleGroups.length, selectedIdx, userClub]
  );
  const rawScheduleMatches = useMemo<ScheduleMatchItem[]>(() => {
    if (!selectedGroup) return [];
    const matches: ScheduleMatchItem[] = drawRoundMatches.length > 0
      ? drawRoundMatches
      : europeanRoundMatches.length > 0
      ? europeanRoundMatches
      : isLeagueSchedule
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
            getRecordedFixtureResult(fixture.id)?.score ??
            (fixture.status === "played" ? fixture.score : undefined),
          isUser: true,
        }));
    return matches.sort((a, b) => a.date.localeCompare(b.date));
  }, [
    current,
    drawRoundMatches,
    europeanRoundMatches,
    isLeagueSchedule,
    others,
    selectedGroup,
  ]);
  const [processedScheduleMatches, setProcessedScheduleMatches] =
    useState<ScheduleMatchItem[] | null>(null);
  const [scheduleBackendError, setScheduleBackendError] =
    useState<string | null>(null);

  useEffect(() => {
    setSelectedIdx(0);
  }, [activeCompetition]);

  useEffect(() => {
    let active = true;
    setProcessedScheduleMatches(null);
    setScheduleBackendError(null);
    processCalendar({
        currentDate: currentDate ?? "2026-07-01",
        fixtures: rawScheduleMatches,
      })
      .then((matches) => {
        if (active) setProcessedScheduleMatches(matches);
      })
      .catch((error: unknown) => {
        if (!active) return;
        console.error("Could not process schedule matches in Rust.", error);
        setScheduleBackendError(
          error instanceof Error
            ? error.message
            : "Rust could not process schedule matches."
        );
      });

    return () => {
      active = false;
    };
  }, [currentDate, rawScheduleMatches]);

  return (
    <section className="laptop-compact-stack flex min-h-0 flex-1 flex-col">
      <div className="flex min-h-0 flex-1 flex-col rounded-menu border border-hairline bg-surface p-5">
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
            className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3 py-1.5 text-xs font-semibold text-ink hover:border-accent"
          >
            ← {(t as unknown as Record<string, string>).calendar ?? "Calendar"}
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
              {isLeagueSchedule || isEuropeanLeaguePhase
                ? `${t.matchday ?? "Matchday"} ${selectedIdx + 1}`
                : `${t.round ?? "Round"} ${selectedIdx + 1}`}
            </div>
            <div className="text-[10px] text-ink-muted">
              {current?.compName ?? activeCompetition}
            </div>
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

        {selectedGroup && (
          scheduleBackendError ? (
            <p className="mt-4 text-center text-sm text-red-300" role="alert">
              {scheduleBackendError}
            </p>
          ) : !processedScheduleMatches ? (
            <p className="mt-4 text-center text-sm text-ink-muted" role="status">
              Processing match schedule with the Rust backend…
            </p>
          ) : (() => {
          const byDate = new Map<string, ScheduleMatchItem[]>();
          for (const m of processedScheduleMatches) {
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
                          className={`flex items-center gap-1.5 ${
                            m.isUser
                              ? "font-extrabold text-ink"
                              : "font-medium text-ink"
                          }`}
                        >
                          <span>{m.home} vs {m.away}</span>
                          {m.isUser && (
                            <UserClubMarker
                              label={
                                (t as unknown as Record<string, string>)
                                  .cupDrawUserTeam ??
                                "Your club in this draw"
                              }
                            />
                          )}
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
          })()
        )}
      </div>
    </section>
  );
}
