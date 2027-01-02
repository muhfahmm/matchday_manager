import { useState } from "react";

export interface HubNavItem<K extends string> {
  key: K;
  label: string;
  path: string;
}

interface HubNavProps<K extends string> {
  items: HubNavItem<K>[];
  active: K;
  onSelect: (key: K) => void;
  actionsDisabled?: boolean;
  club: { shortname: string; name: string; league: string };
  settingsLabel: string;
  mainMenuLabel: string;
  moreLabel: string;
  onOpenPreferences?: () => void;
  onExitToMenu: () => void;
}

const PRIMARY = ["home", "squad", "transfers", "office"];
const GROUP_START = ["squad", "office"];

const SETTINGS_PATH =
  "M4 6h10m4 0h2M4 12h2m4 0h10M4 18h12m4 0h0M16 4v4M8 10v4M18 16v4";
const EXIT_PATH =
  "M15 17l5-5-5-5M20 12H9M12 4H5a1 1 0 00-1 1v14a1 1 0 001 1h7";
const MORE_PATH = "M5 12h.01M12 12h.01M19 12h.01";
const FOCUS =
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-bright";

function Icon({ path }: { path: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5 shrink-0"
      aria-hidden="true"
    >
      <path d={path} />
    </svg>
  );
}

export function HubNav<K extends string>({
  items,
  active,
  onSelect,
  actionsDisabled = false,
  club,
  settingsLabel,
  mainMenuLabel,
  moreLabel,
  onOpenPreferences,
  onExitToMenu,
}: HubNavProps<K>) {
  const [moreOpen, setMoreOpen] = useState(false);
  const primary = items.filter((item) => PRIMARY.includes(item.key));
  const secondary = items.filter((item) => !PRIMARY.includes(item.key));
  const activeInMore = secondary.some((item) => item.key === active);

  const select = (key: K) => {
    if (actionsDisabled) return;
    onSelect(key);
    setMoreOpen(false);
  };

  const sideButton = `flex w-full cursor-pointer flex-col items-center gap-1 rounded-menu px-1 py-2 text-center text-[10px] font-semibold transition-colors duration-100 lg:min-h-[42px] lg:flex-row lg:gap-3 lg:px-3 lg:text-left lg:text-[13px] ${FOCUS}`;
  const idle = "text-ink-muted hover:bg-elevated hover:text-ink";
  const tabButton = `flex min-h-[56px] min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-1 text-[10px] font-semibold ${FOCUS}`;

  return (
    <>
      <aside
        className="hidden w-[84px] shrink-0 flex-col border-r border-hairline bg-surface md:flex lg:w-60"
        aria-label="Career navigation"
      >
        <div className="flex shrink-0 items-center justify-center gap-3 border-b border-hairline p-3 lg:justify-start lg:p-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-menu border border-hairline bg-elevated text-xs font-extrabold text-accent-bright">
            {club.shortname}
          </div>
          <div className="hidden min-w-0 lg:block">
            <h1 className="truncate text-sm font-extrabold text-ink">
              {club.name}
            </h1>
            <span className="block truncate text-[11px] text-ink-muted">
              {club.league}
            </span>
          </div>
        </div>

        <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto p-2 lg:p-3">
          {items.map((item) => (
            <div
              key={item.key}
              className={
                GROUP_START.includes(item.key)
                  ? "border-t border-hairline pt-1"
                  : ""
              }
            >
              <button
                type="button"
                aria-current={active === item.key ? "page" : undefined}
                title={item.label}
                onClick={() => select(item.key)}
                disabled={actionsDisabled}
                className={`${sideButton} ${
                  active === item.key ? "bg-accent text-canvas" : idle
                } disabled:cursor-not-allowed disabled:opacity-50`}
              >
                <Icon path={item.path} />
                <span className="w-full truncate">{item.label}</span>
              </button>
            </div>
          ))}
        </nav>

        <div className="shrink-0 space-y-1 border-t border-hairline p-2 lg:p-3">
          <button
            type="button"
            onClick={actionsDisabled ? undefined : onOpenPreferences}
            disabled={actionsDisabled}
            className={`${sideButton} ${idle} disabled:cursor-not-allowed disabled:opacity-50`}
          >
            <Icon path={SETTINGS_PATH} />
            <span className="w-full truncate">{settingsLabel}</span>
          </button>
          <button
            type="button"
            onClick={actionsDisabled ? undefined : onExitToMenu}
            disabled={actionsDisabled}
            className={`${sideButton} ${idle} disabled:cursor-not-allowed disabled:opacity-50`}
          >
            <Icon path={EXIT_PATH} />
            <span className="w-full truncate">{mainMenuLabel}</span>
          </button>
        </div>
      </aside>

      <div className="relative order-last shrink-0 border-t border-hairline bg-surface md:hidden">
        {moreOpen && (
          <div className="absolute right-0 bottom-full left-0 z-20 grid grid-cols-2 gap-2 rounded-menu border-t border-hairline bg-surface p-3 shadow-2xl">
            {secondary.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => select(item.key)}
                disabled={actionsDisabled}
                className={`flex min-h-12 items-center gap-3 rounded-menu px-3 text-xs font-semibold ${
                  active === item.key
                    ? "bg-accent text-canvas"
                    : "bg-elevated text-ink"
                } disabled:cursor-not-allowed disabled:opacity-50`}
              >
                <Icon path={item.path} />
                <span className="truncate">{item.label}</span>
              </button>
            ))}
            <button
              type="button"
              onClick={actionsDisabled ? undefined : onOpenPreferences}
              disabled={actionsDisabled}
              className="flex min-h-12 items-center gap-3 rounded-menu border border-hairline px-3 text-xs font-semibold text-ink disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Icon path={SETTINGS_PATH} />
              <span className="truncate">{settingsLabel}</span>
            </button>
            <button
              type="button"
              onClick={actionsDisabled ? undefined : onExitToMenu}
              disabled={actionsDisabled}
              className="flex min-h-12 items-center gap-3 rounded-menu border border-hairline px-3 text-xs font-semibold text-ink-muted disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Icon path={EXIT_PATH} />
              <span className="truncate">{mainMenuLabel}</span>
            </button>
          </div>
        )}
        <nav className="flex">
          {primary.map((item) => (
            <button
              key={item.key}
              type="button"
              aria-current={active === item.key ? "page" : undefined}
              onClick={() => select(item.key)}
              disabled={actionsDisabled}
              className={`${tabButton} ${
                active === item.key && !moreOpen
                  ? "text-accent-bright"
                  : "text-ink-muted"
              } disabled:cursor-not-allowed disabled:opacity-50`}
            >
              <Icon path={item.path} />
              <span className="w-full truncate px-1 text-center">
                {item.label}
              </span>
            </button>
          ))}
          <button
            type="button"
            aria-expanded={moreOpen}
            onClick={() => {
              if (!actionsDisabled) setMoreOpen((open) => !open);
            }}
            disabled={actionsDisabled}
            className={`${tabButton} ${
              moreOpen || activeInMore ? "text-accent-bright" : "text-ink-muted"
            } disabled:cursor-not-allowed disabled:opacity-50`}
          >
            <Icon path={MORE_PATH} />
            <span>{moreLabel}</span>
          </button>
        </nav>
      </div>
    </>
  );
}
