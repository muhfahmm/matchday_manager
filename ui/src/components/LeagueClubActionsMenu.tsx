import { useEffect, useLayoutEffect, useRef, useState } from "react";

export interface LeagueClubAction {
  id: string;
  label: string;
  onSelect?: () => void;
  disabledReason?: string;
  tone?: "primary" | "muted" | "accent";
}

export interface LeagueClubActionGroup {
  id: string;
  label: string;
  items: LeagueClubAction[];
}

interface LeagueClubActionsMenuProps {
  x: number;
  y: number;
  title: string;
  subtitle?: string;
  groups: LeagueClubActionGroup[];
  onClose: () => void;
}

const toneClasses = {
  primary: "font-semibold text-ink hover:bg-elevated",
  muted: "text-ink-muted hover:bg-elevated hover:text-ink",
  accent: "font-semibold text-accent-bright hover:bg-elevated",
} as const;

export function LeagueClubActionsMenu({
  x,
  y,
  title,
  subtitle,
  groups,
  onClose,
}: LeagueClubActionsMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ left: x, top: y });
  const contentSignature = groups
    .map((group) =>
      `${group.id}:${group.label}:${group.items
        .map(({ id, label, disabledReason }) =>
          `${id}:${label}:${disabledReason ?? ""}`
        )
        .join(",")}`
    )
    .join("|");

  useLayoutEffect(() => {
    const menu = menuRef.current;
    if (!menu) return;
    const bounds = menu.getBoundingClientRect();
    const left = Math.max(8, Math.min(x, window.innerWidth - bounds.width - 8));
    const top = Math.max(8, Math.min(y, window.innerHeight - bounds.height - 8));
    setPosition((current) =>
      current.left === left && current.top === top
        ? current
        : { left, top }
    );
  }, [contentSignature, subtitle, title, x, y]);

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node)
      ) {
        onClose();
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  return (
    <div
      ref={menuRef}
      role="menu"
      style={{ left: position.left, top: position.top }}
      className="fixed z-50 max-h-[calc(100vh-1rem)] w-64 max-w-[calc(100vw-1rem)] overflow-y-auto rounded-menu border border-hairline bg-elevated p-1.5 text-xs"
    >
      <div className="border-b border-hairline px-2.5 py-1.5">
        <div className="font-bold text-accent-bright">{title}</div>
        {subtitle && (
          <div className="mt-0.5 text-[10px] text-ink-muted">{subtitle}</div>
        )}
      </div>
      {groups.map((group, groupIndex) => (
        <section
          key={group.id}
          className={groupIndex === 0 ? "pt-1" : "mt-1 border-t border-hairline pt-1"}
          aria-label={group.label}
        >
          <h3 className="px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-ink-muted">
            {group.label}
          </h3>
          {group.items.map((item) => (
            <button
              key={item.id}
              type="button"
              role="menuitem"
              disabled={Boolean(item.disabledReason)}
              title={item.disabledReason}
              onClick={() => {
                onClose();
                item.onSelect?.();
              }}
              className={`w-full rounded px-2.5 py-1.5 text-left disabled:cursor-not-allowed disabled:opacity-55 ${
                toneClasses[item.tone ?? "muted"]
              }`}
            >
              <span className="block">{item.label}</span>
              {item.disabledReason && (
                <span className="mt-0.5 block text-[10px] font-normal text-ink-muted">
                  {item.disabledReason}
                </span>
              )}
            </button>
          ))}
        </section>
      ))}
    </div>
  );
}
