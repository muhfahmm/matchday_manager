import { useState, useRef, useEffect } from "react";
import { useTranslation } from "../../../../../../i18n/useTranslation";

export type StatsCategory =
  | "performance"
  | "attacking"
  | "creation"
  | "dribbling"
  | "defending"
  | "discipline";

export type StatsPeriod =
  | "season"
  | "league"
  | "cup"
  | "continental"
  | "last5"
  | "career";

export type StatsUnit = "total" | "per90" | "percentile";

interface StatsFilterBarProps {
  category: StatsCategory;
  period: StatsPeriod;
  unit: StatsUnit;
  onCategoryChange: (c: StatsCategory) => void;
  onPeriodChange: (p: StatsPeriod) => void;
  onUnitChange: (u: StatsUnit) => void;
}

interface CustomDropdownProps<T extends string> {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (val: T) => void;
  widthClass?: string;
}

function CustomDropdown<T extends string>({
  label,
  value,
  options,
  onChange,
  widthClass = "w-56",
}: CustomDropdownProps<T>) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const activeLabel = options.find((o) => o.value === value)?.label ?? value;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex cursor-pointer items-center gap-2 rounded-menu border border-hairline bg-elevated px-3 py-1.5 text-xs font-semibold text-ink hover:border-accent"
      >
        <span>{activeLabel}</span>
        <span className="text-[10px] text-ink-muted">▾</span>
      </button>

      {open && (
        <div
          className={`absolute left-0 top-full z-50 mt-1.5 ${widthClass} rounded-menu border border-hairline bg-surface p-1.5 text-xs`}
        >
          <div className="border-b border-hairline px-2.5 py-1.5 font-bold text-accent-bright">
            {label}
          </div>
          <div className="mt-1 flex flex-col">
            {options.map((opt) => {
              const isSelected = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`w-full cursor-pointer rounded px-2.5 py-1.5 text-left transition-colors duration-100 hover:bg-elevated ${
                    isSelected
                      ? "font-semibold text-ink"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export function StatsFilterBar({
  category,
  period,
  unit,
  onCategoryChange,
  onPeriodChange,
  onUnitChange,
}: StatsFilterBarProps) {
  const t = useTranslation("career-hub");

  const categoryOptions: { value: StatsCategory; label: string }[] = [
    { value: "performance", label: t.statCatPerformance ?? "Performance Summary" },
    { value: "attacking", label: t.statCatAttacking ?? "Attacking & xG" },
    { value: "creation", label: t.statCatCreation ?? "Creation & Passing" },
    { value: "dribbling", label: t.statCatDribbling ?? "Dribbling & Carry" },
    { value: "defending", label: t.statCatDefending ?? "Defending & Pressing" },
    { value: "discipline", label: t.statCatDiscipline ?? "Discipline & Goalkeeping" },
  ];

  const periodOptions: { value: StatsPeriod; label: string }[] = [
    { value: "season", label: t.statPeriodSeason ?? "This Season (All Comps)" },
    { value: "league", label: t.statPeriodLeague ?? "League Only" },
    { value: "cup", label: t.statPeriodCup ?? "Domestic Cup" },
    { value: "continental", label: t.statPeriodContinental ?? "Continental" },
    { value: "last5", label: t.statPeriodLast5 ?? "Last 5 Matches" },
    { value: "career", label: t.statPeriodCareer ?? "Club Career" },
  ];

  const unitOptions: { value: StatsUnit; label: string }[] = [
    { value: "total", label: t.statUnitTotal ?? "Total" },
    { value: "per90", label: t.statUnitPer90 ?? "Per 90 Mins" },
    { value: "percentile", label: t.statUnitPercentile ?? "League Percentile" },
  ];

  return (
    <div className="mb-3 flex flex-wrap items-center gap-2">
      <CustomDropdown
        label={t.tabStatistics ?? "Statistics"}
        value={category}
        options={categoryOptions}
        onChange={onCategoryChange}
        widthClass="w-56"
      />
      <CustomDropdown
        label={t.statPeriodSeason ?? "Period"}
        value={period}
        options={periodOptions}
        onChange={onPeriodChange}
        widthClass="w-60"
      />
      <CustomDropdown
        label={t.statUnitTotal ?? "Unit"}
        value={unit}
        options={unitOptions}
        onChange={onUnitChange}
        widthClass="w-48"
      />
    </div>
  );
}
