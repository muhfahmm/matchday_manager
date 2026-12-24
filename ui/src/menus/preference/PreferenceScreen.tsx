import { useState } from "react";
import { useTranslation } from "../../i18n/useTranslation";

interface PreferenceScreenProps {
  onBack: () => void;
}

interface GamePreferences {
  language: string;
  currency: string;
  displayMode: string;
  matchSpeed: string;
  autoSave: boolean;
  masterVolume: number;
}

const DEFAULT_PREFS: GamePreferences = {
  language: "English",
  currency: "EUR (€)",
  displayMode: "Windowed (1280x720)",
  matchSpeed: "Normal (1x)",
  autoSave: true,
  masterVolume: 80,
};

function loadPrefs(): GamePreferences {
  try {
    const raw = localStorage.getItem("matchday-manager-prefs");
    return raw ? { ...DEFAULT_PREFS, ...JSON.parse(raw) } : DEFAULT_PREFS;
  } catch {
    return DEFAULT_PREFS;
  }
}

export function PreferenceScreen({ onBack }: PreferenceScreenProps) {
  const t = useTranslation("preference");
  const [prefs, setPrefs] = useState<GamePreferences>(loadPrefs);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSave = () => {
    localStorage.setItem("matchday-manager-prefs", JSON.stringify(prefs));
    window.dispatchEvent(new Event("prefs-updated"));
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2000);
  };

  const handleReset = () => {
    setPrefs(DEFAULT_PREFS);
    localStorage.setItem("matchday-manager-prefs", JSON.stringify(DEFAULT_PREFS));
    window.dispatchEvent(new Event("prefs-updated"));
  };

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-canvas text-ink">
      <header className="flex items-center justify-between gap-4 border-b border-hairline bg-surface px-4 py-4 sm:px-8">
        <div>
          <span className="text-[11px] font-bold tracking-widest text-accent-bright">
            {t.eyebrow}
          </span>
          <h1 className="text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
            {t.title}
          </h1>
        </div>

        <button
          type="button"
          onClick={onBack}
          className="cursor-pointer rounded-menu border border-hairline bg-elevated px-5 py-2.5 text-sm font-semibold text-ink transition hover:border-accent"
        >
          {t.back}
        </button>
      </header>

      <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-8">
        <div className="mx-auto grid max-w-3xl grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2 rounded-menu border border-hairline bg-surface p-4">
            <label className="text-xs font-bold text-accent-bright">
              Language
            </label>
            <select
              value={prefs.language}
              onChange={(e) => setPrefs({ ...prefs, language: e.target.value })}
              className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3 py-2.5 text-xs font-semibold text-ink focus:border-accent focus:outline-none"
            >
              <option value="English">English</option>
              <option value="Bahasa Indonesia">Bahasa Indonesia</option>
            </select>
          </div>

          <div className="flex flex-col gap-2 rounded-menu border border-hairline bg-surface p-4">
            <label className="text-xs font-bold text-accent-bright">
              Currency
            </label>
            <select
              value={prefs.currency}
              onChange={(e) => setPrefs({ ...prefs, currency: e.target.value })}
              className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3 py-2.5 text-xs font-semibold text-ink focus:border-accent focus:outline-none"
            >
              <option value="EUR (€)">EUR (€)</option>
              <option value="GBP (£)">GBP (£)</option>
              <option value="USD ($)">USD ($)</option>
            </select>
          </div>

          <div className="flex flex-col gap-2 rounded-menu border border-hairline bg-surface p-4">
            <label className="text-xs font-bold text-accent-bright">
              Display Mode
            </label>
            <select
              value={prefs.displayMode}
              onChange={(e) => setPrefs({ ...prefs, displayMode: e.target.value })}
              className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3 py-2.5 text-xs font-semibold text-ink focus:border-accent focus:outline-none"
            >
              <option value="Windowed (1280x720)">Windowed (1280x720)</option>
              <option value="Borderless Fullscreen">Borderless Fullscreen</option>
            </select>
          </div>

          <div className="flex flex-col gap-2 rounded-menu border border-hairline bg-surface p-4">
            <label className="text-xs font-bold text-accent-bright">
              Match Simulation Speed
            </label>
            <select
              value={prefs.matchSpeed}
              onChange={(e) => setPrefs({ ...prefs, matchSpeed: e.target.value })}
              className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3 py-2.5 text-xs font-semibold text-ink focus:border-accent focus:outline-none"
            >
              <option value="Normal (1x)">Normal (1x)</option>
              <option value="Fast (2x)">Fast (2x)</option>
              <option value="Instant">Instant</option>
            </select>
          </div>

          <div className="flex flex-col gap-2 rounded-menu border border-hairline bg-surface p-4">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-accent-bright">
                Master Volume
              </label>
              <span className="tabular text-xs font-semibold text-ink">
                {prefs.masterVolume}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={prefs.masterVolume}
              onChange={(e) =>
                setPrefs({ ...prefs, masterVolume: Number(e.target.value) })
              }
              className="accent-accent cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between rounded-menu border border-hairline bg-surface p-4">
            <div>
              <span className="block text-xs font-bold text-accent-bright">
                Auto-Save
              </span>
              <span className="text-[11px] text-ink-muted">
                Save automatically after each matchday
              </span>
            </div>
            <input
              type="checkbox"
              checked={prefs.autoSave}
              onChange={(e) => setPrefs({ ...prefs, autoSave: e.target.checked })}
              className="h-4 w-4 cursor-pointer accent-accent"
            />
          </div>
        </div>
      </main>

      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline bg-surface px-4 py-4 sm:px-8">
        <button
          type="button"
          onClick={handleReset}
          className="cursor-pointer rounded-menu border border-hairline bg-elevated px-5 py-2.5 text-sm font-semibold text-ink-muted transition hover:border-accent hover:text-ink"
        >
          {t.resetDefault}
        </button>

        <div className="flex items-center gap-3">
          {savedNotice && (
            <span className="text-xs font-semibold text-accent-bright">
              {t.savedNotice}
            </span>
          )}
          <button
            type="button"
            onClick={handleSave}
            className="cursor-pointer rounded-menu border border-accent bg-accent px-6 py-2.5 text-sm font-bold text-[#07120d] transition hover:border-accent-bright hover:bg-accent-bright"
          >
            {t.savePreferences}
          </button>
        </div>
      </footer>
    </div>
  );
}
