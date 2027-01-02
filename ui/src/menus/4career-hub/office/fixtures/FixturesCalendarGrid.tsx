import { useLayoutEffect, useMemo, useState } from "react";
import { useTranslation } from "../../../../i18n/useTranslation";
import type { FixtureItem } from "./fixturesData";
import type { CupDrawCalendarEvent } from "../cup_draw/cupDrawLogic";
import type {
  EuropeanCompetitionId,
  EuropeanKnockoutDrawRound,
} from "../../../../competitionLogic/europe/europeanScheduleLogic";
import { EuropeanQualificationDrawModal } from "./EuropeanQualificationDrawModal";
import type { EuropeanLeaguePhaseDrawEvent } from "./europeanLeaguePhaseDrawSchedule";

interface EuropeanPlayoffDrawEvent {
  id: string;
  date: string;
  competition: EuropeanCompetitionId;
}

interface EuropeanKnockoutDrawEvent {
  id: string;
  date: string;
  competition: EuropeanCompetitionId;
  round: EuropeanKnockoutDrawRound;
}

interface FixturesCalendarGridProps {
  fixtures: FixtureItem[];
  cupDrawEvents?: CupDrawCalendarEvent[];
  europeanPlayoffDrawEvents?: EuropeanPlayoffDrawEvent[];
  europeanKnockoutDrawEvents?: EuropeanKnockoutDrawEvent[];
  europeanLeaguePhaseDrawEvent?: EuropeanLeaguePhaseDrawEvent | null;
  rotateIds: Record<string, boolean>;
  currentDate?: string;
  endOfSeasonDate: string;
  disabled?: boolean;
  viewDate?: string;
  onSelectDate?: (dateStr: string) => void;
  onSelectFixture: (fixture: FixtureItem) => void;
  onContextMenu: (e: React.MouseEvent, fixture: FixtureItem) => void;
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export function FixturesCalendarGrid({
  fixtures,
  cupDrawEvents = [],
  europeanPlayoffDrawEvents = [],
  europeanKnockoutDrawEvents = [],
  europeanLeaguePhaseDrawEvent,
  rotateIds,
  currentDate = "2026-07-01",
  endOfSeasonDate,
  disabled = false,
  viewDate,
  onSelectDate,
  onSelectFixture,
  onContextMenu,
}: FixturesCalendarGridProps) {
  const t = useTranslation("career-hub");
  const dict = t as unknown as Record<string, string>;
  const [selectedQualificationDraw, setSelectedQualificationDraw] =
    useState<CupDrawCalendarEvent | null>(null);
  const weekdays = [
    dict.calendarMonday,
    dict.calendarTuesday,
    dict.calendarWednesday,
    dict.calendarThursday,
    dict.calendarFriday,
    dict.calendarSaturday,
    dict.calendarSunday,
  ].some(Boolean)
    ? [
        dict.calendarMonday,
        dict.calendarTuesday,
        dict.calendarWednesday,
        dict.calendarThursday,
        dict.calendarFriday,
        dict.calendarSaturday,
        dict.calendarSunday,
      ]
    : WEEKDAYS;
  const monthNames = [
    dict.monthJanuary,
    dict.monthFebruary,
    dict.monthMarch,
    dict.monthApril,
    dict.monthMay,
    dict.monthJune,
    dict.monthJuly,
    dict.monthAugust,
    dict.monthSeptember,
    dict.monthOctober,
    dict.monthNovember,
    dict.monthDecember,
  ].some(Boolean)
    ? [
        dict.monthJanuary,
        dict.monthFebruary,
        dict.monthMarch,
        dict.monthApril,
        dict.monthMay,
        dict.monthJune,
        dict.monthJuly,
        dict.monthAugust,
        dict.monthSeptember,
        dict.monthOctober,
        dict.monthNovember,
        dict.monthDecember,
      ]
    : MONTH_NAMES;
  const displayDate = viewDate ?? currentDate;
  const [initY, initM] = displayDate.split("-").map(Number);
  const [year, setYear] = useState(initY || 2026);
  const [month, setMonth] = useState(initM ? initM - 1 : 6); // 0-indexed: 6 = July 2026

  useLayoutEffect(() => {
    const [displayYear, displayMonth] = displayDate.split("-").map(Number);
    setYear(displayYear || 2026);
    setMonth(displayMonth ? displayMonth - 1 : 6);
  }, [displayDate]);

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayJs = new Date(year, month, 1).getDay(); // 0=Sun..6=Sat
  const leadingEmpty = (firstDayJs + 6) % 7; // Convert to Mon=0..Sun=6
  const trailingEmpty = Math.max(0, 42 - leadingEmpty - daysInMonth);

  const handlePrevMonth = () => {
    if (month === 0) {
      setMonth(11);
      setYear((y) => y - 1);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (month === 11) {
      setMonth(0);
      setYear((y) => y + 1);
    } else {
      setMonth((m) => m + 1);
    }
  };

  const fixturesByDate = useMemo(() => {
    const byDate = new Map<string, FixtureItem[]>();
    for (const fixture of fixtures) {
      const entries = byDate.get(fixture.date) ?? [];
      entries.push(fixture);
      byDate.set(fixture.date, entries);
    }
    return byDate;
  }, [fixtures]);
  const cupDrawsByDate = useMemo(() => {
    const byDate = new Map<string, CupDrawCalendarEvent[]>();
    for (const event of cupDrawEvents) {
      const entries = byDate.get(event.date) ?? [];
      entries.push(event);
      byDate.set(event.date, entries);
    }
    return byDate;
  }, [cupDrawEvents]);
  const europeanPlayoffDrawsByDate = useMemo(() => {
    const byDate = new Map<string, EuropeanPlayoffDrawEvent[]>();
    for (const event of europeanPlayoffDrawEvents) {
      const entries = byDate.get(event.date) ?? [];
      entries.push(event);
      byDate.set(event.date, entries);
    }
    return byDate;
  }, [europeanPlayoffDrawEvents]);
  const europeanKnockoutDrawsByDate = useMemo(() => {
    const byDate = new Map<string, EuropeanKnockoutDrawEvent[]>();
    for (const event of europeanKnockoutDrawEvents) {
      const entries = byDate.get(event.date) ?? [];
      entries.push(event);
      byDate.set(event.date, entries);
    }
    return byDate;
  }, [europeanKnockoutDrawEvents]);

  return (
    <div className="laptop-compact-calendar-spacing flex h-full flex-col gap-2">
      {/* Month Navigation */}
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-extrabold text-ink">
          {monthNames[month]} {year}
        </h4>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handlePrevMonth}
            disabled={disabled}
            className="cursor-pointer rounded-menu border border-hairline bg-elevated px-2.5 py-1 text-xs font-bold text-ink hover:border-accent disabled:cursor-not-allowed disabled:opacity-50"
          >
            ‹
          </button>
          <button
            type="button"
            onClick={handleNextMonth}
            disabled={disabled}
            className="cursor-pointer rounded-menu border border-hairline bg-elevated px-2.5 py-1 text-xs font-bold text-ink hover:border-accent disabled:cursor-not-allowed disabled:opacity-50"
          >
            ›
          </button>
        </div>
      </div>

      {/* Weekday Headers */}
      <div className="grid grid-cols-7 gap-2 text-center text-[11px] font-bold text-ink-muted">
        {weekdays.map((day) => (
          <div key={day} className="py-1">
            {day}
          </div>
        ))}
      </div>

      {/* Calendar Grid (6 rows x 7 cols = 42 cells, fills available height) */}
      <div className="laptop-compact-calendar grid min-h-0 flex-1 grid-cols-7 grid-rows-6 gap-1.5">
        {Array.from({ length: leadingEmpty }).map((_, idx) => (
          <div
            key={`empty-${idx}`}
            className="h-full min-h-0 rounded-menu border border-hairline/30 bg-elevated/20"
          />
        ))}

        {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
          const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
          const dayFixtures = fixturesByDate.get(dateStr) ?? [];
          const dayDrawEvents = cupDrawsByDate.get(dateStr) ?? [];
          const dayEuropeanDrawEvents =
            europeanPlayoffDrawsByDate.get(dateStr) ?? [];
          const dayEuropeanKnockoutDrawEvents =
            europeanKnockoutDrawsByDate.get(dateStr) ?? [];
          const hasLeaguePhaseDraw =
            europeanLeaguePhaseDrawEvent?.date === dateStr;
          const isCurrentDay = dateStr === currentDate;
          const isPastDay = dateStr < currentDate;
          const isEndOfSeasonDay = dateStr === endOfSeasonDate;
          const canSelect =
            !disabled && dateStr > currentDate && Boolean(onSelectDate);
          return (
            <div
              key={day}
              onClick={() => {
                if (canSelect && onSelectDate) {
                  onSelectDate(dateStr);
                }
              }}
              className={`flex h-full min-h-0 flex-col overflow-hidden rounded-menu border p-1 transition ${
                canSelect ? "cursor-pointer hover:border-accent/60" : ""
              } ${
                isCurrentDay
                  ? "border-accent bg-accent/15 ring-1 ring-accent"
                  : isPastDay
                  ? "border-hairline/30 bg-surface/60 opacity-60"
                  : dayFixtures.length > 0 ||
                    dayDrawEvents.length > 0 ||
                      dayEuropeanDrawEvents.length > 0 ||
                      dayEuropeanKnockoutDrawEvents.length > 0 ||
                      hasLeaguePhaseDraw
                  ? "border-hairline bg-elevated/70"
                  : isEndOfSeasonDay
                  ? "border-amber-500/70 bg-amber-500/10"
                  : "border-hairline/40 bg-surface"
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`tabular text-[11px] font-bold ${
                    isCurrentDay ? "text-accent-bright" : "text-ink-muted"
                  }`}
                >
                  {day}
                </span>
              </div>
              <div className="mt-0.5 flex min-h-0 flex-1 flex-col gap-1">
                {isEndOfSeasonDay && (
                  <div
                    title={
                      (t as unknown as Record<string, string>)
                        .seasonEndCalendarLabel ?? "End of season"
                    }
                    className="flex min-h-0 items-center gap-1 overflow-hidden rounded border border-amber-500/50 bg-amber-500/15 px-1 py-1 text-[9px] leading-tight text-amber-200"
                  >
                    <span aria-hidden="true" className="font-extrabold">
                      {dict.calendarEndShort ?? "END"}
                    </span>
                    <span className="truncate font-bold">
                      {(t as unknown as Record<string, string>)
                        .seasonEndCalendarLabel ?? "End of season"}
                    </span>
                  </div>
                )}
                {dayDrawEvents.map((event) => {
                  const drawColorStyle =
                    event.competitionId === "fa_cup"
                      ? "border-rose-500/40 bg-rose-500/10 text-rose-200"
                      : "border-cyan-500/40 bg-cyan-500/10 text-cyan-200";
                  const cupName =
                    event.cupName ??
                    (event.competitionId === "fa_cup"
                      ? "FA Cup"
                      : event.competitionId === "efl_cup"
                        ? "Carabao Cup"
                        : "Domestic Cup");
                  const dictionary = t as unknown as Record<string, string>;
                  const roundName =
                    event.competitionId === "domestic_cup" ||
                    event.competitionId === "ucl_qualifying"
                      ? event.roundName
                      : dictionary[
                          `${event.competitionId === "fa_cup" ? "cupFaRound" : "cupEflRound"}${event.roundNumber}`
                        ] ?? event.roundName;
                  const roundLabel = event.drawSummary
                    ? `${roundName} · ${event.drawSummary}`
                    : roundName;
                  const label = (
                    t.cupDrawCalendarLabel ??
                    "Cup draw · {cup} · Round {round}"
                  )
                    .replace("{cup}", cupName)
                    .replace("{round}", roundLabel);
                  const title =
                    event.drawDetails && currentDate >= event.date
                      ? `${label}\n${event.drawDetails}`
                      : label;
                  const canOpenDraw =
                    Boolean(event.drawDetails) && currentDate >= event.date;
                  return (
                    <div
                      key={event.id}
                      title={title}
                      role={canOpenDraw ? "button" : undefined}
                      tabIndex={canOpenDraw ? 0 : undefined}
                      onClick={
                        canOpenDraw
                          ? (clickEvent) => {
                              clickEvent.stopPropagation();
                              setSelectedQualificationDraw(event);
                            }
                          : undefined
                      }
                      onKeyDown={
                        canOpenDraw
                          ? (keyEvent) => {
                              if (
                                keyEvent.key === "Enter" ||
                                keyEvent.key === " "
                              ) {
                                keyEvent.preventDefault();
                                keyEvent.stopPropagation();
                                setSelectedQualificationDraw(event);
                              }
                            }
                          : undefined
                      }
                      className={`flex min-h-0 items-center gap-1 overflow-hidden rounded border px-1 py-1 text-[9px] leading-tight ${drawColorStyle} ${canOpenDraw ? "cursor-pointer hover:border-cyan-300" : ""}`}
                    >
                      <span aria-hidden="true" className="font-extrabold">
                        {dictionary.calendarDrawShort ?? "DRAW"}
                      </span>
                      <span className="truncate font-bold">{label}</span>
                    </div>
                  );
                })}
                {dayEuropeanDrawEvents.map((event) => {
                  const label = (
                    dict.europeanPlayoffDrawCalendarLabel ??
                    "{competition} play-off draw"
                  ).replace("{competition}", event.competition.toUpperCase());
                  return (
                    <div
                      key={event.id}
                      className="flex min-h-0 items-center gap-1 overflow-hidden rounded border border-violet-500/40 bg-violet-500/10 px-1 py-1 text-[9px] leading-tight text-violet-200"
                    >
                      <span aria-hidden="true" className="font-extrabold">
                        {dict.calendarDrawShort ?? "DRAW"}
                      </span>
                      <span className="truncate font-bold">{label}</span>
                    </div>
                  );
                })}
                {dayEuropeanKnockoutDrawEvents.map((event) => {
                  const roundLabels: Record<
                    EuropeanKnockoutDrawRound,
                    string
                  > = {
                    round_of_16:
                      dict.europeanRoundOf16 ?? "Round of 16",
                    quarter_final:
                      dict.europeanQuarterFinal ?? "Quarter-final",
                    semi_final: dict.europeanSemiFinal ?? "Semi-final",
                  };
                  const label = (
                    dict.europeanKnockoutDrawCalendarLabel ??
                    "{competition} {round} draw"
                  )
                    .replace("{competition}", event.competition.toUpperCase())
                    .replace("{round}", roundLabels[event.round]);
                  return (
                    <div
                      key={event.id}
                      className="flex min-h-0 items-center gap-1 overflow-hidden rounded border border-violet-500/40 bg-violet-500/10 px-1 py-1 text-[9px] leading-tight text-violet-200"
                    >
                      <span aria-hidden="true" className="font-extrabold">
                        {dict.calendarDrawShort ?? "DRAW"}
                      </span>
                      <span className="truncate font-bold">{label}</span>
                    </div>
                  );
                })}
                {hasLeaguePhaseDraw && europeanLeaguePhaseDrawEvent && (
                  <div
                    title={
                      dict.europeanLeaguePhaseDrawCalendarLabel ??
                      "European League Phase pots and fixture draw"
                    }
                    className={`flex min-h-0 items-center gap-1 overflow-hidden rounded border px-1 py-1 text-[9px] leading-tight ${
                      europeanLeaguePhaseDrawEvent.completed
                        ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
                        : "border-violet-500/40 bg-violet-500/10 text-violet-200"
                    }`}
                  >
                    <span aria-hidden="true" className="font-extrabold">
                      {dict.calendarDrawShort ?? "DRAW"}
                    </span>
                    <span className="truncate font-bold">
                      {dict.europeanLeaguePhaseDrawCalendarLabel ??
                        "European League Phase pots and fixture draw"}
                    </span>
                  </div>
                )}
                {dayFixtures.map((f) => {
                  const isRotated = Boolean(rotateIds[f.id]);
                  const compCardStyle =
                    f.comp === "continental"
                      ? "border-purple-500/40 bg-purple-500/10"
                      : f.comp === "cup"
                      ? "border-amber-500/40 bg-amber-500/10"
                      : "border-sky-500/40 bg-sky-500/10";
                  const compTextStyle =
                    f.comp === "continental"
                      ? "text-purple-300"
                      : f.comp === "cup"
                      ? "text-amber-300"
                      : "text-sky-300";

                  return (
                    <div
                      key={f.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!disabled) onSelectFixture(f);
                      }}
                      onContextMenu={(e) => {
                        if (disabled) return;
                        e.preventDefault();
                        onContextMenu(e, f);
                      }}
                      className={`flex min-h-0 flex-1 ${disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"} flex-col justify-between rounded border px-1.5 py-1 text-[10px] leading-tight transition-colors duration-100 hover:border-accent ${compCardStyle} ${
                        f.status === "next" ? "ring-1 ring-accent" : ""
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className={`truncate text-[10px] font-bold ${compTextStyle}`}>
                          {f.compName}
                        </span>
                        <div className="flex shrink-0 items-center gap-1">
                          {f.comp === "cup" && f.cupRoundNumber !== undefined && (
                            <span
                              title={f.round}
                              className="max-w-24 truncate text-[9px] font-extrabold text-accent-bright"
                            >
                              {f.cupId === "domestic_cup" ? f.round : f.cupLeg ? `LEG ${f.cupLeg}` : f.round}
                            </span>
                          )}
                          <span className="text-[10px] font-bold text-ink-muted">
                            {f.isHome ? "H" : "A"}
                          </span>
                        </div>
                      </div>
                      <div className="truncate font-bold text-ink">
                        {f.comp === "cup"
                          ? `${f.homeTeam} vs ${f.awayTeam}`
                          : f.opponent}
                      </div>
                      <div className="flex items-center justify-between">
                        {f.status === "played" ? (
                          <span
                            className={`tabular text-[10px] font-extrabold ${
                              f.result === "W"
                                ? "text-emerald-300"
                                : f.result === "D"
                                ? "text-amber-300"
                                : f.result === "L"
                                ? "text-red-400"
                                : "text-emerald-300"
                            }`}
                          >
                            {f.score}
                          </span>
                        ) : f.status === "next" ? (
                          <span className="text-[10px] font-extrabold text-accent-bright">
                            NEXT
                          </span>
                        ) : (
                          <span className="tabular text-[10px] text-ink-muted">
                            {f.timezone ? `${f.time} ${f.timezone}` : f.time}
                          </span>
                        )}
                        {isRotated && (
                          <span className="rounded bg-emerald-500/20 px-1 text-[9px] font-bold text-emerald-300">
                            ROT
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}

        {Array.from({ length: trailingEmpty }).map((_, idx) => (
          <div
            key={`trail-${idx}`}
            className="h-full min-h-0 rounded-menu border border-hairline/30 bg-elevated/20"
          />
        ))}
      </div>
      {selectedQualificationDraw && (
        <EuropeanQualificationDrawModal
          event={selectedQualificationDraw}
          onClose={() => setSelectedQualificationDraw(null)}
        />
      )}
    </div>
  );
}
