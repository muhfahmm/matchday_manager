import { useState } from "react";
import { useTranslation } from "../../../i18n/useTranslation";
import { ScoutingNetworkView } from "./scouting_network/ScoutingNetworkView";
import { ShortlistView } from "./shortlist/ShortlistView";
import { AssignmentsView } from "./assignments/AssignmentsView";

type ScoutingSection = "hub" | "network" | "shortlist" | "assignments";

export function ScoutingTab() {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const [section, setSection] = useState<ScoutingSection>("hub");

  if (section !== "hub") {
    return (
      <div className="flex flex-col gap-3">
        <div>
          <button
            type="button"
            onClick={() => setSection("hub")}
            className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3 py-1.5 text-xs font-semibold text-ink hover:border-accent"
          >
            ← {t.scouting ?? "Scouting"}
          </button>
        </div>
        {section === "network" && <ScoutingNetworkView />}
        {section === "shortlist" && <ShortlistView />}
        {section === "assignments" && <AssignmentsView />}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <button
        type="button"
        onClick={() => setSection("network")}
        className="flex cursor-pointer flex-col justify-between rounded-menu border border-hairline bg-surface p-6 text-left transition-colors duration-100 hover:border-accent hover:bg-elevated/40"
      >
        <div className="text-center">
          <h3 className="text-lg font-extrabold text-ink">
            {t.scoutNetwork ?? "Scouting Network"}
          </h3>
          <p className="mt-1 text-xs font-semibold text-accent-bright">
            0 / 12 Scouts
          </p>
        </div>
        <p className="my-6 text-center text-xs leading-relaxed text-ink-muted">
          Deploy scouts across domestic and international regions to uncover
          emerging talent and detailed player reports.
        </p>
        <div className="text-center text-xs font-bold text-accent-bright">
          Open Network →
        </div>
      </button>

      <button
        type="button"
        onClick={() => setSection("shortlist")}
        className="flex cursor-pointer flex-col justify-between rounded-menu border border-hairline bg-surface p-6 text-left transition-colors duration-100 hover:border-accent hover:bg-elevated/40"
      >
        <div className="text-center">
          <h3 className="text-lg font-extrabold text-ink">
            {t.scoutShortlist ?? "Shortlist"}
          </h3>
          <p className="mt-1 text-xs font-semibold text-emerald-400">
            0 Players
          </p>
        </div>
        <p className="my-6 text-center text-xs leading-relaxed text-ink-muted">
          Track priority transfer targets, monitor contract expiry dates, and
          compare attributes before making an offer.
        </p>
        <div className="text-center text-xs font-bold text-accent-bright">
          Open Shortlist →
        </div>
      </button>

      <button
        type="button"
        onClick={() => setSection("assignments")}
        className="flex cursor-pointer flex-col justify-between rounded-menu border border-hairline bg-surface p-6 text-left transition-colors duration-100 hover:border-accent hover:bg-elevated/40"
      >
        <div className="text-center">
          <h3 className="text-lg font-extrabold text-ink">
            {t.scoutAssignments ?? "Active Assignments"}
          </h3>
          <p className="mt-1 text-xs font-semibold text-amber-300">
            0 Active
          </p>
        </div>
        <p className="my-6 text-center text-xs leading-relaxed text-ink-muted">
          Set specific recruitment instructions by position, age range, and
          tactical fit for your scouting team.
        </p>
        <div className="text-center text-xs font-bold text-accent-bright">
          Open Assignments →
        </div>
      </button>
    </div>
  );
}
