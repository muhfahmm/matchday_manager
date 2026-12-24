import { useTranslation } from "../../../i18n/useTranslation";
import type { CustomManagerProfile } from "../../3custom-manager/CustomManagerScreen";

interface ProfileTabProps {
  manager?: CustomManagerProfile;
}

export function ProfileTab({ manager }: ProfileTabProps) {
  const t = useTranslation("career-hub");
  const pt = t.profileTab;

  if (!manager) {
    return (
      <section className="rounded-menu border border-hairline bg-surface p-5 text-xs text-ink-muted">
        {pt.empty}
      </section>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <section className="flex flex-col gap-3 rounded-menu border border-hairline bg-surface p-5 lg:col-span-5">
        <h2 className="text-sm font-bold text-accent-bright">
          {pt.identityTitle}
        </h2>
        <div className="flex flex-col gap-2 text-xs">
          {[
            { label: pt.background, val: manager.background },
            { label: pt.license, val: manager.license },
            { label: pt.formation, val: manager.formation },
            { label: pt.playingStyle, val: manager.mainStyle },
            { label: pt.transition, val: manager.transition },
            { label: pt.tempo, val: manager.tempo },
            { label: pt.squadPolicy, val: manager.squadPolicy },
            { label: pt.favoriteClub, val: manager.favoriteClub || "—" },
            { label: pt.dislikedRival, val: manager.dislikedRival || "—" },
          ].map((row) => (
            <div
              key={row.label}
              className="flex items-center justify-between rounded-menu border border-hairline bg-elevated px-3 py-2"
            >
              <span className="text-ink-muted">{row.label}</span>
              <span className="font-bold text-ink">{row.val}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-4 rounded-menu border border-hairline bg-surface p-5 lg:col-span-7">
        <div>
          <h2 className="mb-3 text-sm font-bold text-accent-bright">
            {pt.attributesTitle}
          </h2>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {Object.entries(manager.attributes).map(([key, val]) => (
              <div
                key={key}
                className="flex items-center justify-between rounded-menu border border-hairline bg-elevated px-3 py-2 text-xs"
              >
                <span className="text-ink">{key}</span>
                <span className="tabular font-extrabold text-accent-bright">
                  {val}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="border-t border-hairline pt-4">
          <h2 className="mb-3 text-sm font-bold text-accent-bright">
            {pt.personalityTitle}
          </h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {Object.entries(manager.personality).map(([key, val]) => (
              <div
                key={key}
                className="flex items-center justify-between rounded-menu border border-hairline bg-elevated px-3 py-2 text-xs"
              >
                <span className="text-ink-muted">{key}</span>
                <span className="tabular font-bold text-ink">{val}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
