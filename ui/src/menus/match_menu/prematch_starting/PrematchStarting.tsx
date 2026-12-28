import { useEffect, useState } from "react";
import { useTranslation } from "../../../i18n/useTranslation";
import { displayName, type TeamLineup } from "../matchLineup";

export interface PrematchTeam {
  name: string;
  shortname: string;
  isHome: boolean;
  lineup: TeamLineup;
}

interface PrematchStartingProps {
  teams: [PrematchTeam, PrematchTeam];
  onStartMatch: () => void;
}

const STEP_DURATION_MS = 4500;

function LineupBoard({ team }: { team: PrematchTeam }) {
  const t = useTranslation("match-menu");
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  // Urutan animasi: kiper dulu, lalu bertahan → penyerang.
  const ordered = [...team.lineup.starters].sort((a, b) => a.slot.d - b.slot.d);

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-menu border border-hairline bg-surface">
      <div
        className="flex items-center justify-between bg-accent px-6 py-3 text-canvas transition-all duration-500"
        style={{
          opacity: shown ? 1 : 0,
          transform: shown ? "translateY(0)" : "translateY(-12px)",
        }}
      >
        <h2 className="text-2xl font-extrabold uppercase tracking-wide text-white">
          {team.name}
        </h2>
        <span className="rounded bg-black/30 px-3 py-1 text-xs font-bold text-white">
          {team.isHome ? t.pmHome ?? "Home" : t.pmAway ?? "Away"} ·{" "}
          {team.lineup.formation}
        </span>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-[1fr_260px]">
        <div className="relative m-4 overflow-hidden rounded-menu border border-hairline bg-canvas/70">
          <svg
            viewBox="0 0 68 105"
            preserveAspectRatio="none"
            className="absolute inset-0 h-full w-full text-white/10"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.35"
          >
            <rect x="0.5" y="0.5" width="67" height="104" />
            <line x1="0.5" y1="52.5" x2="67.5" y2="52.5" />
            <circle cx="34" cy="52.5" r="9.15" />
            <rect x="13.84" y="0.5" width="40.32" height="16.5" />
            <rect x="24.84" y="0.5" width="18.32" height="5.5" />
            <rect x="13.84" y="88" width="40.32" height="16.5" />
            <rect x="24.84" y="99" width="18.32" height="5.5" />
            <path d="M26.7 17 A9.15 9.15 0 0 0 41.3 17" />
            <path d="M26.7 88 A9.15 9.15 0 0 1 41.3 88" />
          </svg>

          {ordered.map((entry, i) => (
            <div
              key={entry.player.id}
              className="absolute flex -translate-x-1/2 -translate-y-1/2 items-center overflow-hidden rounded bg-white shadow-lg transition-all duration-500"
              style={{
                left: `${entry.slot.y}%`,
                top: `${100 - entry.slot.d}%`,
                opacity: shown ? 1 : 0,
                transform: `translate(-50%, -50%) translateY(${shown ? 0 : 28}px) scale(${
                  shown ? 1 : 0.85
                })`,
                transitionDelay: `${400 + i * 130}ms`,
              }}
            >
              <span className="tabular flex h-8 w-8 items-center justify-center bg-accent text-sm font-extrabold text-canvas">
                {entry.shirt}
              </span>
              <span className="whitespace-nowrap px-3 text-sm font-bold text-zinc-900">
                {displayName(entry.player.name)}
              </span>
              {entry.isCaptain && (
                <span className="mr-1 flex h-5 w-5 items-center justify-center rounded-full bg-zinc-900 text-[10px] font-extrabold text-white">
                  C
                </span>
              )}
            </div>
          ))}
        </div>

        <aside className="flex min-h-0 flex-col border-l border-hairline p-4">
          <h3
            className="mb-2 text-lg font-extrabold text-purple-300 transition-opacity duration-500"
            style={{ opacity: shown ? 1 : 0, transitionDelay: "300ms" }}
          >
            {t.pmSubstitutes ?? "Substitutes"}
          </h3>
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
            {team.lineup.substitutes.map((s, i) => (
              <div
                key={s.player.id}
                className={`flex items-center gap-3 px-2 py-1.5 text-sm transition-all duration-500 ${
                  i % 2 === 0 ? "bg-white/5" : ""
                }`}
                style={{
                  opacity: shown ? 1 : 0,
                  transform: shown ? "translateX(0)" : "translateX(24px)",
                  transitionDelay: `${900 + i * 70}ms`,
                }}
              >
                <span className="tabular w-6 text-right font-bold text-purple-300">
                  {s.shirt}
                </span>
                <span className="font-semibold text-ink">
                  {displayName(s.player.name)}
                </span>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}

export function PrematchStarting({ teams, onStartMatch }: PrematchStartingProps) {
  const t = useTranslation("match-menu");
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (step >= teams.length - 1) return;
    const id = window.setTimeout(() => setStep((s) => s + 1), STEP_DURATION_MS);
    return () => window.clearTimeout(id);
  }, [step, teams.length]);

  const isLast = step >= teams.length - 1;

  return (
    <div className="flex h-full w-full flex-col gap-4 bg-canvas p-5">
      <LineupBoard key={step} team={teams[step]} />

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-bold text-ink-muted">
          {teams.map((tm, i) => (
            <span
              key={tm.shortname + i}
              className={`rounded px-2.5 py-1 transition ${
                i === step
                  ? "bg-accent text-canvas"
                  : "border border-hairline bg-elevated"
              }`}
            >
              {tm.shortname}
            </span>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {!isLast && (
            <button
              type="button"
              onClick={() => setStep(teams.length - 1)}
              className="cursor-pointer rounded-menu border border-hairline bg-elevated px-4 py-2 text-xs font-semibold text-ink hover:border-accent"
            >
              {t.pmSkip ?? "Skip"}
            </button>
          )}
          <button
            type="button"
            onClick={onStartMatch}
            className="cursor-pointer rounded-menu border border-emerald-500 bg-emerald-600 px-6 py-2 text-sm font-extrabold uppercase tracking-wide text-white hover:bg-emerald-500"
          >
            {t.pmStartMatch ?? "Start Match"} &raquo;
          </button>
        </div>
      </div>
    </div>
  );
}
