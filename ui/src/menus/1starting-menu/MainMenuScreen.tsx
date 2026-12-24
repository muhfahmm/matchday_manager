import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";

interface MainMenuScreenProps {
  onStartNewCareer?: () => void;
  onOpenPreferences?: () => void;
}

export function MainMenuScreen({
  onStartNewCareer,
  onOpenPreferences,
}: MainMenuScreenProps) {
  const [statusMessage, setStatusMessage] = useState<string>(
    "Ready. Select a career option."
  );

  const handlePlay = () => {
    if (onStartNewCareer) {
      onStartNewCareer();
      return;
    }
    setStatusMessage("Start New Career selected — New Career flow will be mounted here.");
  };

  const handleLoadGame = () => {
    setStatusMessage("Load Game selected — Save browser will be mounted here.");
  };

  const handleOnline = () => {
    setStatusMessage("Online selected — Multiplayer lobby will be mounted here.");
  };

  const handleSetting = () => {
    setStatusMessage("Preferences selected — Audio, display & language settings.");
  };

  const handleExit = async () => {
    try {
      await invoke("exit_app");
    } catch {
      window.close();
    }
  };

  return (
    <div className="grid min-h-full w-full grid-cols-1 overflow-y-auto bg-[radial-gradient(circle_at_18%_20%,rgba(16,185,129,0.08),transparent_45%)] bg-canvas md:grid-cols-[380px_1fr] lg:h-full lg:grid-cols-[minmax(400px,460px)_1fr] lg:overflow-hidden xl:grid-cols-[minmax(440px,520px)_1fr]">
      <aside
        className="flex flex-col justify-between gap-4 px-4 py-5 sm:px-6 lg:gap-5 lg:overflow-y-auto lg:px-7 lg:py-6 xl:px-8 xl:py-7"
        aria-label="Main Menu"
      >
        <header className="flex items-end justify-between gap-4">
          <div className="flex flex-col gap-0.5">
            <span className="tabular text-[11px] tracking-wider text-ink-muted">
              v0.1.0
            </span>
            <h1 className="text-[22px] font-extrabold uppercase tracking-wide text-ink">
              Matchday Manager
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSetting}
              className="cursor-pointer rounded-menu border border-accent bg-accent px-3 py-1.5 text-xs font-semibold text-[#07120d] transition hover:border-accent-bright hover:bg-accent-bright"
            >
              Preferences
            </button>
            <button
              type="button"
              onClick={handleExit}
              className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-accent"
            >
              Quit
            </button>
          </div>
        </header>

        <nav className="flex flex-1 flex-col justify-center gap-3" aria-label="Career Actions">
            <button
              type="button"
              onClick={handleLoadGame}
              className="flex min-h-[185px] w-full cursor-pointer flex-col items-start justify-between rounded-menu border border-hairline bg-gradient-to-br from-emerald-500/15 via-surface to-surface px-5 py-4 text-left text-ink transition hover:-translate-y-0.5 hover:border-accent hover:bg-elevated active:translate-y-0"
            >
              <span className="text-[13px] font-bold text-accent-bright">
                Load Most Recent Career
              </span>
              <div className="flex items-center gap-3.5">
                <div
                  className="flex h-11 w-11 items-center justify-center rounded-menu border border-hairline bg-elevated text-sm font-extrabold text-accent-bright"
                  aria-hidden="true"
                >
                  MM
                </div>
                <span className="text-2xl font-extrabold tracking-tight">
                  No Active Save
                </span>
              </div>
              <div className="flex gap-7">
                <div className="flex flex-col gap-0.5">
                  <span className="text-[11px] text-ink-muted">Game Date</span>
                  <span className="tabular text-xs font-semibold text-ink">—</span>
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="text-[11px] text-ink-muted">Last Saved</span>
                  <span className="tabular text-xs font-semibold text-ink">—</span>
                </div>
              </div>
            </button>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={handlePlay}
                className="flex min-h-[140px] w-full cursor-pointer flex-col items-start justify-start gap-2 rounded-menu border border-hairline bg-surface px-5 py-4 text-left text-ink transition hover:-translate-y-0.5 hover:border-accent hover:bg-elevated active:translate-y-0 sm:min-h-[210px]"
              >
                <span className="text-[15px] font-bold text-accent-bright">
                  Start New Career
                </span>
                <span className="text-xs leading-relaxed text-ink-muted">
                  Forge your path in a new single-player career.
                </span>
              </button>

              <div className="flex flex-col gap-3">
                <button
                  type="button"
                  onClick={handleLoadGame}
                  className="flex flex-1 w-full cursor-pointer flex-col items-start justify-start gap-2 rounded-menu border border-hairline bg-surface px-5 py-4 text-left text-ink transition hover:-translate-y-0.5 hover:border-accent hover:bg-elevated active:translate-y-0"
                >
                  <span className="text-[15px] font-bold text-accent-bright">
                    Load Game
                  </span>
                  <span className="text-xs leading-relaxed text-ink-muted">
                    Load a Matchday Manager career or continue your saved game.
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleOnline}
                  className="flex flex-1 w-full cursor-pointer flex-col items-start justify-start gap-2 rounded-menu border border-hairline bg-surface px-5 py-4 text-left text-ink transition hover:-translate-y-0.5 hover:border-accent hover:bg-elevated active:translate-y-0"
                >
                  <span className="text-[15px] font-bold text-accent-bright">
                    Online
                  </span>
                  <span className="text-xs leading-relaxed text-ink-muted">
                    Play with friends or other players from around the world.
                  </span>
                </button>
              </div>
            </div>
          </nav>

        <footer className="mono tabular text-[11px] text-ink-muted">
          <span>{statusMessage}</span>
        </footer>
      </aside>

      <main className="hidden md:block" aria-hidden="true" />
    </div>
  );
}
