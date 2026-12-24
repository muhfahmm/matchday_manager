import { useTranslation } from "../../../../../../i18n/useTranslation";
import type { PlayerRow } from "../../../../home/HomeTab";

interface SquadRoleModalProps {
  player: PlayerRow;
  onCancel: () => void;
  onSelectRole: (playerId: string, role: string) => void;
}

export function SquadRoleModal({
  player,
  onCancel,
  onSelectRole,
}: SquadRoleModalProps) {
  const t = useTranslation("career-hub");
  const roles = [
    t.roleImportant ?? "Important",
    t.roleRotation ?? "Rotation",
    t.roleFringe ?? "Fringe",
    t.roleProspect ?? "Prospect",
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-xs rounded-panel border border-hairline bg-surface p-5 shadow-2xl">
        <h4 className="text-sm font-extrabold text-ink">
          {t.ctxSquadRole ?? "Set Squad Role"}
        </h4>
        <p className="mt-1 text-xs text-ink-muted">{player.name}</p>
        <div className="mt-3 flex flex-col gap-1.5 text-xs">
          {roles.map((role) => (
            <button
              key={role}
              type="button"
              onClick={() => onSelectRole(player.id, role)}
              className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3 py-2 text-left font-semibold text-ink hover:border-accent"
            >
              {role}
            </button>
          ))}
        </div>
        <div className="mt-3 flex justify-end">
          <button
            type="button"
            onClick={onCancel}
            className="cursor-pointer text-xs text-ink-muted hover:text-ink"
          >
            {t.btnCancel ?? "Cancel"}
          </button>
        </div>
      </div>
    </div>
  );
}
