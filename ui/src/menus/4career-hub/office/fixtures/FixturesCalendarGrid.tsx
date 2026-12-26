import { useState } from "react";
import { useTranslation } from "../../../../i18n/useTranslation";
import type { FixtureItem } from "./fixturesData";

interface FixturesCalendarGridProps {
  fixtures: FixtureItem[];
  rotateIds: Record<string, boolean>;
  currentDate?: string;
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
  rotateIds,
  currentDate = "2026-07-01",
  onSelectDate,
  onSelectFixture,
  onContextMenu,
}: FixturesCalendarGridProps) {
  const t = useTranslation("career-hub");
  const weekdays = (t as unknown as { weekdays?: string[] }).weekdays ?? WEEKDAYS;
  const monthNames = (t as unknown as { months?: string[] }).months ?? MONTH_NAMES;
  const [initY, initM] = currentDate.split("-").map(Number);
  const [year, setYear] = useState(initY || 2026);
  const [month, setMonth] = useState(initM ? initM - 1 : 6); // 0-indexed: 6 = July 2026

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

  const fixturesByDay = new Map<number, FixtureItem[]>();
  for (const f of fixtures) {
    const [fy, fm, fd] = f.date.split("-").map(Number);
    if (fy === year && fm === month + 1 && fd) {
      const list = fixturesByDay.get(fd) ?? [];
      list.push(f);
      fixturesByDay.set(fd, list);
    }
  }

  return (
    <div className="flex h-full flex-col gap-2">
      {/* Month Navigation */}
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-extrabold text-ink">
          {monthNames[month]} {year}
        </h4>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handlePrevMonth}
            className="cursor-pointer rounded-menu border border-hairline bg-elevated px-2.5 py-1 text-xs font-bold text-ink hover:border-accent"
          >
            ‹
          </button>
          <button
            type="button"
            onClick={handleNextMonth}
            className="cursor-pointer rounded-menu border border-hairline bg-elevated px-2.5 py-1 text-xs font-bold text-ink hover:border-accent"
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
      <div className="grid min-h-0 flex-1 grid-cols-7 grid-rows-6 gap-1.5">
        {Array.from({ length: leadingEmpty }).map((_, idx) => (
          <div
            key={`empty-${idx}`}
            className="h-full min-h-0 rounded-menu border border-hairline/30 bg-elevated/20"
          />
        ))}

        {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
          const dayFixtures = fixturesByDay.get(day) ?? [];
          const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
          const isCurrentDay = dateStr === currentDate;
          const isPastDay = dateStr < currentDate;
          const canSelect = dateStr > currentDate && Boolean(onSelectDate);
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
                  : dayFixtures.length > 0
                  ? "border-hairline bg-elevated/70"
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
                        onSelectFixture(f);
                      }}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        onContextMenu(e, f);
                      }}
                      className={`flex min-h-0 flex-1 cursor-pointer flex-col justify-between rounded border px-1.5 py-1 text-[10px] leading-tight transition hover:border-accent ${compCardStyle} ${
                        f.status === "next" ? "ring-1 ring-accent" : ""
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className={`truncate text-[10px] font-bold ${compTextStyle}`}>
                          {f.compName}
                        </span>
                        <span className="text-[10px] font-bold text-ink-muted">
                          {f.isHome ? "H" : "A"}
                        </span>
                      </div>
                      <div className="truncate font-bold text-ink">
                        {f.opponent}
                      </div>
                      <div className="flex items-center justify-between">
                        {f.status === "played" ? (
                          <span
                            className={`tabular text-[10px] font-extrabold ${
                              f.result === "W"
                                ? "text-emerald-300"
                                : f.result === "D"
                                ? "text-amber-300"
                                : "text-red-400"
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
                            {f.time}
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
    </div>
  );
}
