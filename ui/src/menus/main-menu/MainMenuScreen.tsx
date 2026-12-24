import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { useTranslation } from "../../i18n/useTranslation";

interface MainMenuScreenProps {
  onStartNewCareer?: () => void;
  onOpenPreferences?: () => void;
}

export function MainMenuScreen({
  onStartNewCareer,
  onOpenPreferences,
}: MainMenuScreenProps) {
  const t = useTranslation("main-menu");
  const handlePlay = () => {
    if (onStartNewCareer) {
      onStartNewCareer();
    }
  };

  const handleLoadGame = () => {
    // Load Game flow will be mounted here
  };

  const handleOnline = () => {
    // Online lobby will be mounted here
  };

  const handleSetting = () => {
    if (onOpenPreferences) {
      onOpenPreferences();
    }
  };

  const handleExit = async () => {
    try {
      await invoke("exit_app");
    } catch {
      window.close();
    }
  };

  return (
    <div className="grid min-h-full w-full grid-cols-1 overflow-y-auto bg-[radial-gradient(circle_at_18%_20%,rgba(59,130,246,0.06),transparent_45%)] bg-canvas lg:h-full lg:grid-cols-[minmax(420px,500px)_1fr] lg:overflow-hidden xl:grid-cols-[minmax(460px,540px)_1fr]">
      <aside
        className="mx-auto flex w-full max-w-[540px] flex-col justify-between gap-4 px-4 py-5 sm:px-6 sm:py-6 lg:mx-0 lg:max-w-none lg:gap-5 lg:overflow-y-auto lg:px-8 lg:py-7"
        aria-label="Main Menu"
      >
        <header className="flex items-end justify-between gap-4">
          <div className="flex flex-col gap-0.5">
            <span className="tabular text-[11px] tracking-wider text-ink-muted">
              {t.version}
            </span>
            <h1 className="text-[22px] font-extrabold uppercase tracking-wide text-ink">
              {t.title}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSetting}
              className="cursor-pointer rounded-menu border border-accent bg-accent px-4 py-2 text-sm font-semibold text-[#07120d] transition hover:border-accent-bright hover:bg-accent-bright"
            >
              {t.preferences}
            </button>
            <button
              type="button"
              onClick={handleExit}
              className="cursor-pointer rounded-menu border border-hairline bg-elevated px-4 py-2 text-sm font-semibold text-ink transition hover:border-accent"
            >
              {t.quit}
            </button>
          </div>
        </header>

        <nav className="flex flex-1 flex-col justify-center gap-3" aria-label="Career Actions">
          <button
            type="button"
            onClick={handleLoadGame}
            className="flex min-h-[185px] w-full cursor-pointer flex-col items-start justify-between rounded-menu border border-hairline bg-gradient-to-br from-accent/10 via-surface to-surface px-5 py-4 text-left text-ink transition hover:-translate-y-0.5 hover:border-accent hover:bg-elevated active:translate-y-0"
          >
            <span className="text-[13px] font-bold text-accent-bright">
              {t.loadMostRecent}
            </span>
            <div className="flex items-center gap-3.5">
              <div
                className="flex h-11 w-11 items-center justify-center rounded-menu border border-hairline bg-elevated text-sm font-extrabold text-accent-bright"
                aria-hidden="true"
              >
                MM
              </div>
              <span className="text-2xl font-extrabold tracking-tight">
                {t.noActiveSave}
              </span>
            </div>
            <div className="flex gap-7">
              <div className="flex flex-col gap-0.5">
                <span className="text-[11px] text-ink-muted">{t.gameDate}</span>
                <span className="tabular text-xs font-semibold text-ink">—</span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-[11px] text-ink-muted">{t.lastSaved}</span>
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
                {t.startNewCareer}
              </span>
              <span className="text-xs leading-relaxed text-ink-muted">
                {t.startNewCareerDesc}
              </span>
            </button>

            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={handleLoadGame}
                className="flex flex-1 w-full cursor-pointer flex-col items-start justify-start gap-2 rounded-menu border border-hairline bg-surface px-5 py-4 text-left text-ink transition hover:-translate-y-0.5 hover:border-accent hover:bg-elevated active:translate-y-0"
              >
                <span className="text-[15px] font-bold text-accent-bright">
                  {t.loadGame}
                </span>
                <span className="text-xs leading-relaxed text-ink-muted">
                  {t.loadGameDesc}
                </span>
              </button>

              <button
                type="button"
                onClick={handleOnline}
                className="flex flex-1 w-full cursor-pointer flex-col items-start justify-start gap-2 rounded-menu border border-hairline bg-surface px-5 py-4 text-left text-ink transition hover:-translate-y-0.5 hover:border-accent hover:bg-elevated active:translate-y-0"
              >
                <span className="text-[15px] font-bold text-accent-bright">
                  {t.online}
                </span>
                <span className="text-xs leading-relaxed text-ink-muted">
                  {t.onlineDesc}
                </span>
              </button>
            </div>
          </div>
        </nav>
      </aside>

      <main className="hidden lg:block" aria-hidden="true" />
    </div>
  );
}
