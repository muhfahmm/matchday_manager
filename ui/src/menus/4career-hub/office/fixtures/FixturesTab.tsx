import { useState, useMemo, useEffect } from "react";
import { useTranslation } from "../../../../i18n/useTranslation";
import {
  generateLeagueFixtures,
  getCupRoundFixtureDate,
  getRecordedFixtureResult,
  normalizeFixtureClubName,
  recordFixtureResult,
  simulateOtherMatchesForDate,
  type FixtureComp,
  type FixtureItem,
  type FixtureStatus,
} from "./fixturesData";
import { simulateSkippedMatch } from "./skipMatchSim";
import { FixtureBriefingModal, MatchReportModal, MatchweeksModal } from "./FixturesModals";
import { FixturesCalendarGrid } from "./FixturesCalendarGrid";
import { SkipToDateModal } from "./SkipToDateModal";
import {
  CUP_DRAW_UPDATED_EVENT,
  getCupDrawCalendarEvents,
  getStoredCupDraw,
  isCupDrawCompleted,
  type CupScheduleSelection,
} from "../cup_draw/cupDrawLogic";

type FixturesSubTab = "all" | "league" | "cup" | "results" | "congestion";

interface FixturesTabProps {
  team?: {
    name?: string;
    club_name?: string;
    league?: string;
    cup_competitions?: string;
    stadium_name?: string;
  } | null;
  currentDate?: string;
  onDateChange?: (date: string) => void;
  cupScheduleTarget?: CupScheduleSelection | null;
}

export function FixturesTab({
  team,
  currentDate: controlledDate,
  onDateChange,
  cupScheduleTarget,
}: FixturesTabProps) {
  const t = useTranslation("career-hub");
  const [subTab, setSubTab] = useState<FixturesSubTab>("all");
  const [compFilter, setCompFilter] = useState<"all" | FixtureComp>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | FixtureStatus>("all");
  const [myClubOnly, setMyClubOnly] = useState(true);
  const [search, setSearch] = useState("");
  const [rotateIds, setRotateIds] = useState<Record<string, boolean>>({});
  const [briefingFixture, setBriefingFixture] = useState<FixtureItem | null>(null);
  const [reportFixture, setReportFixture] = useState<FixtureItem | null>(null);
  const [showMatchweeks, setShowMatchweeks] = useState(false);
  const [localDate, setLocalDate] = useState("2026-07-01");
  const [resultsVersion, setResultsVersion] = useState(0);
  const [drawVersion, setDrawVersion] = useState(0);
  const [skippingTo, setSkippingTo] = useState<string | null>(null);
  const [calendarFocusDate, setCalendarFocusDate] = useState<string | undefined>();
  const currentDate = controlledDate ?? localDate;
  const setCurrentDate = (date: string) => {
    setLocalDate(date);
    onDateChange?.(date);
  };
  const [skipTargetDate, setSkipTargetDate] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    fixture: FixtureItem;
  } | null>(null);
  const userClubName = team?.club_name ?? team?.name ?? "Man City";

  const fixtures = useMemo(
    () =>
      generateLeagueFixtures(
        userClubName,
        team?.league ?? "Premier League",
        team?.cup_competitions ?? "FA Cup, Carabao Cup, Champions League",
        team?.stadium_name
      ),
    [userClubName, team?.league, team?.cup_competitions, team?.stadium_name, currentDate, resultsVersion, drawVersion]
  );
  const focusedCupFixture = useMemo<FixtureItem | null>(() => {
    if (!cupScheduleTarget) return null;
    const match = getStoredCupDraw(
      cupScheduleTarget.competitionId,
      cupScheduleTarget.roundNumber
    ).find((item) => item.id === cupScheduleTarget.matchId);
    if (!match) return null;

    const isHome =
      normalizeFixtureClubName(match.home) ===
      normalizeFixtureClubName(userClubName);
    const isAway =
      normalizeFixtureClubName(match.away) ===
      normalizeFixtureClubName(userClubName);
    if (!isHome && !isAway) return null;
    const opponent = isHome ? match.away : match.home;
    const date = getCupRoundFixtureDate(
      cupScheduleTarget.competitionId,
      cupScheduleTarget.roundNumber
    );
    const recorded = getRecordedFixtureResult(match.id);
    const roundNames = cupScheduleTarget.competitionId === "fa_cup"
      ? ["First Round", "Second Round", "Third Round", "Fourth Round", "Fifth Round", "Quarter-Finals", "Semi-Finals", "Final"]
      : ["Round 1", "Round 2", "Round 3", "Round 4", "Quarter-Finals", "Semi-Finals", "Final"];
    const localizedRoundName = (
      t as unknown as Record<string, string>
    )[
      `${cupScheduleTarget.competitionId === "fa_cup" ? "cupFaRound" : "cupEflRound"}${cupScheduleTarget.roundNumber}`
    ];

    return {
      id: match.id,
      date,
      time: "15:00",
      comp: "cup",
      compName: cupScheduleTarget.competitionId === "fa_cup" ? "FA Cup" : "Carabao Cup",
      round:
        localizedRoundName ??
        roundNames[cupScheduleTarget.roundNumber - 1] ??
        `Round ${cupScheduleTarget.roundNumber}`,
      homeTeam: match.home,
      awayTeam: match.away,
      isHome,
      opponent,
      opponentPos: 1,
      venue: match.neutralVenue ? "Wembley" : `${match.home} Stadium`,
      status: recorded || match.winner ? "played" : "upcoming",
      score:
        recorded?.score ??
        (match.winner
          ? `${(t as unknown as Record<string, string>).cupDrawWinner ?? "Winner"}: ${match.winner}`
          : undefined),
      result: recorded?.result,
      restDays: 3,
      daysFromNow: 0,
      badges: ["CUP"],
      weather: "Clear 15°C",
    };
  }, [cupScheduleTarget, userClubName, drawVersion, resultsVersion]);

  useEffect(() => {
    const refreshDraws = () => setDrawVersion((version) => version + 1);
    window.addEventListener(CUP_DRAW_UPDATED_EVENT, refreshDraws);
    return () => window.removeEventListener(CUP_DRAW_UPDATED_EVENT, refreshDraws);
  }, []);

  useEffect(() => {
    if (!cupScheduleTarget || !focusedCupFixture) return;
    setSubTab("cup");
    setCompFilter("all");
    setStatusFilter("all");
    setSearch("");
    setCalendarFocusDate(focusedCupFixture.date);
  }, [cupScheduleTarget, focusedCupFixture]);
  const cupDrawEvents = useMemo(
    () =>
      getCupDrawCalendarEvents(
        team?.cup_competitions ?? "FA Cup, Carabao Cup"
      ),
    [team?.cup_competitions]
  );

  const nextMatch = useMemo(
    () => fixtures.find((f) => f.status === "next") ?? fixtures[0],
    [fixtures]
  );

  const playedCount = fixtures.filter((f) => f.status === "played").length;
  const remainingCount = fixtures.filter((f) => f.status !== "played").length;
  const avgRest = (
    fixtures.reduce((s, f) => s + f.restDays, 0) / Math.max(1, fixtures.length)
  ).toFixed(1);
  const congestionCount = fixtures.filter(
    (f) => f.restDays < 3 || f.badges.includes("CONG")
  ).length;

  const filteredFixtures = useMemo(() => {
    return fixtures.filter((f) => {
      if (subTab === "league" && f.comp !== "league") return false;
      if (subTab === "cup" && f.comp !== "cup" && f.comp !== "continental")
        return false;
      if (subTab === "results" && f.status !== "played") return false;
      if (subTab === "congestion" && f.daysFromNow < 0) return false;
      if (compFilter !== "all" && f.comp !== compFilter) return false;
      if (statusFilter !== "all" && f.status !== statusFilter) return false;
      if (search && !f.opponent.toLowerCase().includes(search.toLowerCase()))
        return false;
      return true;
    });
  }, [fixtures, subTab, compFilter, statusFilter, search]);
  const calendarFixtures = useMemo(() => {
    if (
      !focusedCupFixture ||
      filteredFixtures.some((fixture) => fixture.id === focusedCupFixture.id)
    ) {
      return filteredFixtures;
    }
    return [...filteredFixtures, focusedCupFixture];
  }, [filteredFixtures, focusedCupFixture]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    if (!skippingTo) return;
    if (currentDate >= skippingTo) {
      setSkippingTo(null);
      return;
    }
    const currentDrawEvent = cupDrawEvents.find(
      (event) =>
        event.date === currentDate && !isCupDrawCompleted(event)
    );
    if (currentDrawEvent) {
      setSkippingTo(null);
      showToast(
        (t as unknown as Record<string, string>).cupDrawReached ??
          "Cup draw day reached. Conduct the draw to continue."
      );
      return;
    }

    const timer = setTimeout(() => {
      const userClub = userClubName;
      const todaysUnplayed = fixtures.filter(
        (f) => f.status !== "played" && f.date === currentDate
      );
      for (const f of todaysUnplayed) {
        const res = simulateSkippedMatch(f, {
          requiresWinner: f.comp !== "league",
        });
        recordFixtureResult(
          f.id,
          res.homeScore,
          res.awayScore,
          f.isHome,
          res.penalties,
          {
            comp: f.comp,
            homeClub: f.isHome ? userClub : f.opponent,
            awayClub: f.isHome ? f.opponent : userClub,
          }
        );
        if (f.comp === "league") {
          simulateOtherMatchesForDate(f.date, userClub, f.opponent);
        }
      }
      if (todaysUnplayed.length > 0) {
        setResultsVersion((v) => v + 1);
      }

      const [y, m, d] = currentDate.split("-").map(Number);
      const nextDt = new Date(y, (m || 1) - 1, (d || 1) + 1);
      const nextDate = `${nextDt.getFullYear()}-${String(nextDt.getMonth() + 1).padStart(2, "0")}-${String(nextDt.getDate()).padStart(2, "0")}`;
      setCurrentDate(nextDate);

      const reachedDrawEvent = cupDrawEvents.find(
        (event) =>
          event.date === nextDate && !isCupDrawCompleted(event)
      );
      if (reachedDrawEvent) {
        setSkippingTo(null);
        showToast(
          (t as unknown as Record<string, string>).cupDrawReached ??
            "Cup draw day reached. Conduct the draw to continue."
        );
      }
    }, 180);

    return () => clearTimeout(timer);
  }, [skippingTo, currentDate, fixtures, userClubName, cupDrawEvents, t]);

  const badgeStyle = (b: string) => {
    if (b === "DERBY") return "bg-purple-500/20 text-purple-300";
    if (b === "TV") return "bg-sky-500/20 text-sky-300";
    if (b === "CONG") return "bg-amber-500/20 text-amber-300";
    if (b === "INJ-RISK") return "bg-red-500/20 text-red-300";
    if (b === "POSTPONED") return "bg-zinc-500/30 text-zinc-300";
    return "bg-elevated text-ink-muted";
  };

  const subTabs: { key: FixturesSubTab; label: string }[] = [
    { key: "all", label: "All Competitions" },
    { key: "league", label: "League Schedule" },
    { key: "cup", label: "Cup & Brackets" },
    { key: "results", label: "Results & Archive" },
    { key: "congestion", label: "Fixture Congestion" },
  ];

  return (
    <div
      className="flex h-full flex-col gap-3 overflow-hidden"
      onClick={() => contextMenu && setContextMenu(null)}
    >
      {/* Next Match Hero Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-menu border border-accent/30 bg-surface p-4">
        <div className="flex items-center gap-4">
          <div className="rounded-menu bg-accent/15 px-3 py-2 text-center">
            <div className="text-[10px] font-bold uppercase text-accent-bright">
              Next Match
            </div>
            <div className="tabular text-lg font-extrabold text-ink">
              {nextMatch.daysFromNow}d
            </div>
          </div>
          <div>
            <div className="text-[11px] font-semibold text-accent-bright">
              {nextMatch.compName} · {nextMatch.date} · {nextMatch.weather}
            </div>
            <div className="mt-0.5 text-base font-extrabold text-ink">
              {nextMatch.venue === "H" ? "Home" : "Away"} vs {nextMatch.opponent}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowMatchweeks(true)}
            className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3 py-1.5 text-xs font-semibold text-ink hover:border-accent"
          >
            Jadwal Pekan
          </button>
          <button
            type="button"
            onClick={() => setBriefingFixture(nextMatch)}
            className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3 py-1.5 text-xs font-semibold text-ink hover:border-accent"
          >
            Preview Briefing
          </button>
          <button
            type="button"
            onClick={() => showToast(`Opened Match Prep for vs ${nextMatch.opponent}`)}
            className="cursor-pointer rounded-menu bg-accent px-3.5 py-1.5 text-xs font-bold text-white hover:bg-accent-bright"
          >
            Match Prep / Tactics
          </button>
        </div>
      </div>

      {/* 4 KPI Ringkas */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-menu border border-hairline bg-surface px-4 py-3">
          <div className="text-[11px] text-ink-muted">
            {(t as unknown as Record<string, string>).matchesPlayed ?? "Matches Played"}
          </div>
          <div className="tabular mt-0.5 text-lg font-extrabold text-ink">
            {playedCount}
          </div>
        </div>
        <div className="rounded-menu border border-hairline bg-surface px-4 py-3">
          <div className="text-[11px] text-ink-muted">
            {(t as unknown as Record<string, string>).remaining ?? "Remaining"}
          </div>
          <div className="tabular mt-0.5 text-lg font-extrabold text-accent-bright">
            {remainingCount}
          </div>
        </div>
        <div className="rounded-menu border border-hairline bg-surface px-4 py-3">
          <div className="text-[11px] text-ink-muted">
            {(t as unknown as Record<string, string>).restGapAvg ?? "Rest Gap Avg"}
          </div>
          <div className="tabular mt-0.5 text-lg font-extrabold text-ink">
            {avgRest} {(t as unknown as Record<string, string>).daysUnit ?? "days"}
          </div>
        </div>
        <div className="rounded-menu border border-hairline bg-surface px-4 py-3">
          <div className="text-[11px] text-ink-muted">
            {(t as unknown as Record<string, string>).congestionAlerts ?? "Congestion Alerts"}
          </div>
          <div className="tabular mt-0.5 text-lg font-extrabold text-amber-400">
            {congestionCount}
          </div>
        </div>
      </div>

      {/* Fixtures Calendar Grid */}
      <div className="min-h-0 flex-1 rounded-menu border border-hairline bg-surface p-3">

        {/* Fixtures Calendar Grid */}
        <FixturesCalendarGrid
          fixtures={calendarFixtures}
          cupDrawEvents={cupDrawEvents}
          rotateIds={rotateIds}
          currentDate={currentDate}
          viewDate={calendarFocusDate}
          onSelectDate={(dateStr) => setSkipTargetDate(dateStr)}
          onSelectFixture={(f) =>
            f.status === "played" ? setReportFixture(f) : setBriefingFixture(f)
          }
          onContextMenu={(e, f) =>
            setContextMenu({ x: e.clientX, y: e.clientY, fixture: f })
          }
        />
      </div>

      {/* Right-Click Context Menu */}
      {contextMenu && (
        <div
          style={{ left: contextMenu.x, top: contextMenu.y }}
          className="fixed z-50 w-52 rounded-menu border border-hairline bg-surface p-1.5 text-xs shadow-lg"
        >
          <div className="border-b border-hairline px-2.5 py-1.5 font-bold text-accent-bright">
            vs {contextMenu.fixture.opponent}
          </div>
          <button
            type="button"
            onClick={() => {
              setBriefingFixture(contextMenu.fixture);
              setContextMenu(null);
            }}
            className="mt-1 w-full cursor-pointer rounded px-2.5 py-1.5 text-left font-semibold text-ink hover:bg-elevated"
          >
            Preview Briefing
          </button>
          <button
            type="button"
            onClick={() => {
              const id = contextMenu.fixture.id;
              setRotateIds((prev) => ({ ...prev, [id]: !prev[id] }));
              setContextMenu(null);
            }}
            className="w-full cursor-pointer rounded px-2.5 py-1.5 text-left text-ink-muted hover:bg-elevated hover:text-ink"
          >
            Send Reserves / Rotate XI
          </button>
          {contextMenu.fixture.status === "played" && (
            <button
              type="button"
              onClick={() => {
                setReportFixture(contextMenu.fixture);
                setContextMenu(null);
              }}
              className="w-full cursor-pointer rounded px-2.5 py-1.5 text-left text-ink-muted hover:bg-elevated hover:text-ink"
            >
              Inspect Match Report
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              showToast(`Loaded Tactics Plan for vs ${contextMenu.fixture.opponent}`);
              setContextMenu(null);
            }}
            className="w-full cursor-pointer rounded px-2.5 py-1.5 text-left font-semibold text-accent-bright hover:bg-elevated"
          >
            Jump to Tactics
          </button>
        </div>
      )}

      {briefingFixture && (
        <FixtureBriefingModal
          fixture={briefingFixture}
          onClose={() => setBriefingFixture(null)}
          onJumpToTactics={(f) => showToast(`Loaded Tactics Plan for vs ${f.opponent}`)}
        />
      )}

      {reportFixture && (
        <MatchReportModal
          fixture={reportFixture}
          onClose={() => setReportFixture(null)}
        />
      )}

      {skipTargetDate && (() => {
        const skippedMatches = fixtures.filter(
          (f) => f.status !== "played" && f.date < skipTargetDate
        );
        const skippedDrawEvents = cupDrawEvents.filter(
          (event) =>
            event.date > currentDate &&
            event.date <= skipTargetDate &&
            !isCupDrawCompleted(event)
        );
        return (
          <SkipToDateModal
            currentDate={currentDate}
            targetDate={skipTargetDate}
            skippedMatches={skippedMatches}
            drawEvents={skippedDrawEvents}
            onCancel={() => setSkipTargetDate(null)}
            onConfirm={(target) => {
              setSkipTargetDate(null);
              setSkippingTo(target);
            }}
          />
        );
      })()}

      {showMatchweeks && (
        <MatchweeksModal
          fixtures={fixtures}
          onClose={() => setShowMatchweeks(false)}
        />
      )}

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-menu border border-accent/40 bg-surface px-4 py-2.5 text-xs font-semibold text-ink shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}
