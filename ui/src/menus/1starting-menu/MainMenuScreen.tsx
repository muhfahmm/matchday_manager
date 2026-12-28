import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { TacticsStage } from "./TacticsStage";

interface MainMenuScreenProps {
  onStartNewCareer?: () => void;
  onOpenPreferences?: () => void;
}

const scrollbarStyles =
  "[scrollbar-color:#394557_transparent] [scrollbar-width:thin] [&::-webkit-scrollbar]:h-[7px] [&::-webkit-scrollbar]:w-[7px] [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:border-2 [&::-webkit-scrollbar-thumb]:border-transparent [&::-webkit-scrollbar-thumb]:bg-[#394557] [&::-webkit-scrollbar-thumb]:bg-clip-content";

export function MainMenuScreen({
  onStartNewCareer,
  onOpenPreferences,
}: MainMenuScreenProps) {
  const [statusMessage, setStatusMessage] = useState("Ready. Select a career option.");

  const handlePlay = () => {
    if (onStartNewCareer) return onStartNewCareer();
    setStatusMessage("Start New Career selected — New Career flow will be mounted here.");
  };

  const handleLoadGame = () =>
    setStatusMessage("Load Game selected — Save browser will be mounted here.");

  const handleOnline = () =>
    setStatusMessage("Online selected — Multiplayer lobby will be mounted here.");

  const handleSetting = () => {
    if (onOpenPreferences) return onOpenPreferences();
    setStatusMessage("Preferences selected — Audio, display & language settings.");
  };

  const handleExit = async () => {
    try {
      await invoke("exit_app");
    } catch {
      window.close();
    }
  };

  const items = [
    { title: "New Career", note: "Pick a club and start from day one", onClick: handlePlay },
    { title: "Load Game", note: "Open a saved career", onClick: handleLoadGame },
    { title: "Online", note: "Play with friends and other managers", onClick: handleOnline },
    { title: "Preferences", note: "Audio, display and language", onClick: handleSetting },
  ];

  return (
    <div className={`block h-full min-h-0 w-full overflow-y-auto bg-canvas text-ink md:grid md:grid-cols-[minmax(340px,440px)_minmax(0,1fr)] md:overflow-hidden ${scrollbarStyles}`}>
      <aside
        className={`flex flex-col gap-6 overflow-visible px-5 py-6 md:min-h-0 md:overflow-y-auto md:border-r md:border-hairline md:px-8 md:pt-7 md:pb-5 ${scrollbarStyles}`}
        aria-label="Main Menu"
      >
        <header>
          <h1 className="m-0 font-[Barlow_Condensed,Bahnschrift,Roboto_Condensed,Arial_Narrow,sans-serif] text-5xl leading-[0.86] font-extrabold italic uppercase md:text-[56px]">
            Matchday
            <span className="block text-accent">Manager</span>
          </h1>
        </header>

        <nav
          className="flex flex-1 flex-col justify-center gap-4"
          aria-label="Career Actions"
        >
          <button
            type="button"
            className="flex cursor-pointer flex-col gap-1.5 bg-accent px-[22px] py-[18px] text-left text-canvas transition-[filter] duration-200 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-[-6px] focus-visible:outline-canvas [clip-path:polygon(0_0,100%_0,100%_calc(100%_-_22px),calc(100%_-_22px)_100%,0_100%)]"
            onClick={handleLoadGame}
          >
            <span className="text-xs font-bold">Continue</span>
            <span className="font-[Barlow_Condensed,Bahnschrift,Roboto_Condensed,Arial_Narrow,sans-serif] text-[30px] leading-tight font-extrabold uppercase">
              No saved career
            </span>
            <span className="text-xs opacity-75">
              Your latest save will appear here
            </span>
          </button>

          <ul className="m-0 list-none p-0">
            {items.map((item) => (
              <li key={item.title} className="border-b border-hairline">
                <button
                  type="button"
                  className="group relative flex min-h-[66px] w-full cursor-pointer items-center justify-between gap-4 px-1.5 py-2.5 text-left transition-[background,padding] duration-200 hover:bg-elevated/60 hover:pl-6 focus-visible:bg-elevated/60 focus-visible:pl-6"
                  onClick={item.onClick}
                >
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-3 left-0 w-1 origin-center scale-y-0 bg-accent transition-transform duration-200 group-hover:scale-y-100 group-focus-visible:scale-y-100"
                  />
                  <span className="min-w-0">
                    <span className="block font-[Barlow_Condensed,Bahnschrift,Roboto_Condensed,Arial_Narrow,sans-serif] text-[25px] leading-tight font-bold uppercase">
                      {item.title}
                    </span>
                    <span className="block text-xs text-ink-muted">
                      {item.note}
                    </span>
                  </span>
                  <span
                    className="text-ink-muted transition-[transform,color] duration-200 group-hover:translate-x-1 group-hover:text-accent"
                    aria-hidden="true"
                  >
                    →
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <footer className="text-[11px] text-ink-muted">
          <p className="mb-2 min-h-4" role="status">
            {statusMessage}
          </p>
          <div className="flex items-center justify-between">
            <span>v0.1.0</span>
            <button
              type="button"
              className="min-h-9 cursor-pointer rounded-full border border-hairline px-3.5 text-inherit transition-colors hover:border-red-400 hover:text-red-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              onClick={handleExit}
            >
              Quit game
            </button>
          </div>
        </footer>
      </aside>

      <TacticsStage />
    </div>
  );
}