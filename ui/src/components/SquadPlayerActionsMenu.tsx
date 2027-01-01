import { useEffect, useLayoutEffect, useRef, useState } from "react";

export interface SquadPlayerAction {
  id: string;
  label: string;
  onSelect: () => void;
  tone?: "primary" | "muted" | "danger" | "accent";
  disabled?: boolean;
}

interface SquadPlayerActionsMenuProps {
  x: number;
  y: number;
  title: string;
  items: SquadPlayerAction[];
  onClose: () => void;
}

const itemToneClasses = {
  primary: "font-semibold text-ink hover:bg-elevated",
  muted: "text-ink-muted hover:bg-elevated hover:text-ink",
  danger: "text-red-400 hover:bg-elevated",
  accent: "font-semibold text-accent-bright hover:bg-elevated",
} as const;

export function SquadPlayerActionsMenu({
  x,
  y,
  title,
  items,
  onClose,
}: SquadPlayerActionsMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ left: x, top: y });
  const itemSignature = items.map(({ id, label }) => `${id}:${label}`).join("|");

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
  }, [itemSignature, title, x, y]);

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
      className="fixed z-50 max-h-[calc(100vh-1rem)] w-48 overflow-y-auto rounded-menu border border-hairline bg-surface p-1.5 text-xs"
    >
      <div className="border-b border-hairline px-2.5 py-1.5 font-bold text-accent-bright">
        {title}
      </div>
      {items.map((item, index) => (
        <button
          key={item.id}
          type="button"
          role="menuitem"
          disabled={item.disabled}
          onClick={() => {
            item.onSelect();
            onClose();
          }}
          className={`${
            index === 0 ? "mt-1 " : ""
          }w-full cursor-pointer rounded px-2.5 py-1.5 text-left disabled:cursor-not-allowed disabled:opacity-50 ${
            itemToneClasses[item.tone ?? "muted"]
          }`}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
