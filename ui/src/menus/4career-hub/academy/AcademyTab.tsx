import { useState } from "react";
import { useTranslation } from "../../../i18n/useTranslation";
import { YouthTournamentView } from "./youth_tournament/YouthTournamentView";
import { YouthSquadView } from "./youth_squad/YouthSquadView";
import { YouthScoutsView } from "./youth_scouts/YouthScoutsView";
import { YouthDevelopmentView } from "./youth_development/YouthDevelopmentView";

type AcademySection =
  | "hub"
  | "tournament"
  | "squad"
  | "scouts"
  | "development";

export function AcademyTab() {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const [section, setSection] = useState<AcademySection>("hub");

  if (section !== "hub") {
    return (
      <div className="flex flex-col gap-3">
        <div>
          <button
            type="button"
            onClick={() => setSection("hub")}
            className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3 py-1.5 text-xs font-semibold text-ink hover:border-accent"
          >
            ← {t.academy ?? "Academy"}
          </button>
        </div>
        {section === "tournament" && <YouthTournamentView />}
        {section === "squad" && <YouthSquadView />}
        {section === "scouts" && <YouthScoutsView />}
        {section === "development" && <YouthDevelopmentView />}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
      <button
        type="button"
        onClick={() => setSection("tournament")}
        className="flex cursor-pointer flex-col justify-between rounded-panel border border-hairline bg-surface p-6 text-left transition hover:border-accent hover:bg-elevated/40"
      >
        <div className="text-center">
          <h3 className="text-lg font-extrabold text-ink">
            {t.acadTournament ?? "Youth Tournament"}
          </h3>
          <p className="mt-1 text-xs font-semibold text-emerald-400">
            Pre-Season Cup
          </p>
        </div>
        <div className="my-8 text-center text-xs text-ink-muted">
          No Active Fixture
        </div>
        <div className="text-center text-xs font-bold text-accent-bright">
          Open Tournament →
        </div>
      </button>

      <button
        type="button"
        onClick={() => setSection("squad")}
        className="flex cursor-pointer flex-col justify-between rounded-panel border border-hairline bg-surface p-6 text-left transition hover:border-accent hover:bg-elevated/40"
      >
        <div className="text-center">
          <h3 className="text-lg font-extrabold text-ink">
            {t.acadSquad ?? "Youth Squad"}
          </h3>
          <p className="mt-1 text-xs font-semibold text-emerald-400">
            Highest Potential
          </p>
        </div>
        <div className="my-8 text-center text-xs text-ink-muted">
          0 Prospects
        </div>
        <div className="text-center text-xs font-bold text-accent-bright">
          Open Youth Squad →
        </div>
      </button>

      <button
        type="button"
        onClick={() => setSection("scouts")}
        className="flex cursor-pointer flex-col justify-between rounded-panel border border-hairline bg-surface p-6 text-left transition hover:border-accent hover:bg-elevated/40"
      >
        <div className="text-center">
          <h3 className="text-lg font-extrabold text-ink">
            {t.acadScouts ?? "Youth Scouts"}
          </h3>
          <p className="mt-1 text-xs font-semibold text-emerald-400">
            Available
          </p>
        </div>
        <div className="my-8 text-center text-xs text-ink-muted">
          0 / 3 Youth Scouts Active
        </div>
        <div className="text-center text-xs font-bold text-accent-bright">
          Open Youth Scouts →
        </div>
      </button>

      <button
        type="button"
        onClick={() => setSection("development")}
        className="flex cursor-pointer flex-col justify-between rounded-panel border border-hairline bg-surface p-6 text-left transition hover:border-accent hover:bg-elevated/40"
      >
        <div className="text-center">
          <h3 className="text-lg font-extrabold text-ink">
            {t.acadDevelopment ?? "Youth Development Plan"}
          </h3>
          <p className="mt-1 text-xs font-semibold text-emerald-400">
            Growth &amp; ETA
          </p>
        </div>
        <div className="my-8 text-center text-xs text-ink-muted">
          Track Individual Growth Plans
        </div>
        <div className="text-center text-xs font-bold text-accent-bright">
          Open Development →
        </div>
      </button>
    </div>
  );
}
