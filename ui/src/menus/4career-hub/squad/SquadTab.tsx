import { useState, useMemo } from "react";
import { useTranslation } from "../../../i18n/useTranslation";
import type { PlayerRow } from "../home/HomeTab";
import { SquadTab as SquadHubView } from "./squad_hub/SquadHubView";
import { TeamManagementView } from "./team_management/TeamManagementView";
import {
  TeamSheetsView,
  type TeamSheetData,
} from "./team_sheets/TeamSheetsView";

interface SquadTabProps {
  players: PlayerRow[];
  defaultFormation?: string;
  clubName?: string;
}

type SquadSection = "hub" | "squad_hub" | "team_management" | "team_sheets";

export function SquadTab({
  players,
  defaultFormation = "4-3-3",
  clubName = "Club",
}: SquadTabProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const [section, setSection] = useState<SquadSection>("hub");
  const [teamSheets, setTeamSheets] = useState<(TeamSheetData | null)[]>([
    null,
    null,
    null,
    null,
    null,
  ]);
  const [activeFormation, setActiveFormation] = useState(defaultFormation);
  const [toast, setToast] = useState<string | null>(null);

  const handleSaveToTeamSheet = (formation: string) => {
    const emptyIdx = teamSheets.findIndex((s) => s === null);
    const targetIdx = emptyIdx !== -1 ? emptyIdx : 0;
    const next = [...teamSheets];
    next[targetIdx] = {
      name: `${clubName} ${formation}`,
      formation,
      savedAt: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };
    setTeamSheets(next);
    setToast(`Saved ${formation} to Team Sheet Slot ${targetIdx + 1}`);
    setTimeout(() => setToast(null), 2500);
  };

  const filledSheetsCount = teamSheets.filter(Boolean).length;

  const stats = useMemo(() => {
    const groups = {
      att: players.filter((p) => ["ST", "CF", "LW", "RW", "FW"].includes(p.position)),
      mid: players.filter((p) => ["CAM", "CM", "CDM", "LM", "RM", "MF"].includes(p.position)),
      def: players.filter((p) => ["CB", "LCB", "RCB", "LB", "RB", "LWB", "RWB", "DF"].includes(p.position)),
      gk: players.filter((p) => p.position === "GK"),
    };
    const avgOvr = (list: PlayerRow[]) =>
      list.length
        ? Math.round(list.reduce((s, p) => s + p.ovr, 0) / list.length)
        : 0;
    const calcStars = (list: PlayerRow[], ovr: number) =>
      list.length === 0
        ? 0
        : Math.min(
            20,
            Math.max(1, Math.round((ovr - 55) / 3 + Math.min(list.length, 10) * 0.6))
          );
    return [
      { label: t.lineAttack ?? "Attack", count: groups.att.length, ovr: avgOvr(groups.att), stars: calcStars(groups.att, avgOvr(groups.att)) },
      { label: t.lineMidfield ?? "Midfield", count: groups.mid.length, ovr: avgOvr(groups.mid), stars: calcStars(groups.mid, avgOvr(groups.mid)) },
      { label: t.lineDefence ?? "Defence", count: groups.def.length, ovr: avgOvr(groups.def), stars: calcStars(groups.def, avgOvr(groups.def)) },
      { label: t.lineGoalkeeping ?? "Goalkeeping", count: groups.gk.length, ovr: avgOvr(groups.gk), stars: calcStars(groups.gk, avgOvr(groups.gk)) },
    ];
  }, [players, t]);

  if (section === "squad_hub") {
    return (
      <div className="flex flex-col gap-3">
        <div>
          <button
            type="button"
            onClick={() => setSection("hub")}
            className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3 py-1.5 text-xs font-semibold text-ink hover:border-accent"
          >
            ← {t.backToSquad ?? "Back to Squad"}
          </button>
        </div>
        <SquadHubView players={players} />
      </div>
    );
  }

  if (section === "team_management") {
    return (
      <div className="flex flex-col gap-3">
        <div>
          <button
            type="button"
            onClick={() => setSection("hub")}
            className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3 py-1.5 text-xs font-semibold text-ink hover:border-accent"
          >
            ← {t.backToSquad ?? "Back to Squad"}
          </button>
        </div>
        <TeamManagementView
          players={players}
          defaultFormation={activeFormation}
          onSaveToTeamSheet={handleSaveToTeamSheet}
        />
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 rounded-menu border border-emerald-500/40 bg-surface px-4 py-2 text-xs font-bold text-emerald-300 shadow-xl">
            {toast}
          </div>
        )}
      </div>
    );
  }

  if (section === "team_sheets") {
    return (
      <div className="flex flex-col gap-3">
        <div>
          <button
            type="button"
            onClick={() => setSection("hub")}
            className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3 py-1.5 text-xs font-semibold text-ink hover:border-accent"
          >
            ← {t.backToSquad ?? "Back to Squad"}
          </button>
        </div>
        <TeamSheetsView
          sheets={teamSheets}
          onLoadSheet={(idx) => {
            const sheet = teamSheets[idx];
            if (sheet) {
              setActiveFormation(sheet.formation);
              setSection("team_management");
            }
          }}
          onDeleteSheet={(idx) => {
            setTeamSheets((prev) => prev.map((s, i) => (i === idx ? null : s)));
          }}
        />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      {/* Card 1: Squad Hub / Ideal Quality */}
      <button
        type="button"
        onClick={() => setSection("squad_hub")}
        className="flex cursor-pointer flex-col justify-between rounded-panel border border-hairline bg-surface p-6 text-left transition hover:border-accent hover:bg-elevated/40"
      >
        <div>
          <h3 className="text-center text-lg font-extrabold text-ink">
            {t.squadHubTitle ?? "Squad Hub"}
          </h3>
          <div className="mt-5 flex flex-col divide-y divide-hairline">
            {stats.map((s) => (
              <div
                key={s.label}
                className="flex items-center justify-between py-3"
              >
                <div>
                  <div className="text-sm font-bold text-ink">{s.label}</div>
                  <div className="text-xs text-ink-muted">
                    Players: {s.count} | OVR: {s.ovr}
                  </div>
                </div>
                <span className="tabular text-lg font-extrabold text-amber-300">
                  {s.stars}★
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-4 text-center text-xs font-bold text-accent-bright">
          Open Squad Hub →
        </div>
      </button>

      {/* Card 2: Team Management */}
      <button
        type="button"
        onClick={() => setSection("team_management")}
        className="flex cursor-pointer flex-col justify-between rounded-panel border border-hairline bg-surface p-6 text-left transition hover:border-accent hover:bg-elevated/40"
      >
        <div className="text-center">
          <h3 className="text-lg font-extrabold text-ink">
            {t.teamMgmtTitle ?? "Team Management"}
          </h3>
          <p className="mt-1 text-xs font-semibold text-accent-bright">
            {clubName} Default · {defaultFormation}
          </p>
        </div>

        <div className="my-6 flex items-center justify-center">
          <div className="relative h-44 w-full overflow-hidden rounded-menu border border-hairline bg-elevated/60">
            {(({
              "4-3-3": [
                  { slot: "GK", x: 50, y: 88 },
                  { slot: "LB", x: 18, y: 70 },
                  { slot: "LCB", x: 38, y: 74 },
                  { slot: "RCB", x: 62, y: 74 },
                  { slot: "RB", x: 82, y: 70 },
                  { slot: "CM", x: 30, y: 48 },
                  { slot: "CDM", x: 50, y: 54 },
                  { slot: "CM", x: 70, y: 48 },
                  { slot: "LW", x: 22, y: 22 },
                  { slot: "ST", x: 50, y: 16 },
                  { slot: "RW", x: 78, y: 22 },
                ],
                "4-2-3-1": [
                  { slot: "GK", x: 50, y: 88 },
                  { slot: "LB", x: 18, y: 70 },
                  { slot: "LCB", x: 38, y: 74 },
                  { slot: "RCB", x: 62, y: 74 },
                  { slot: "RB", x: 82, y: 70 },
                  { slot: "CDM", x: 38, y: 54 },
                  { slot: "CDM", x: 62, y: 54 },
                  { slot: "LM", x: 20, y: 34 },
                  { slot: "CAM", x: 50, y: 34 },
                  { slot: "RM", x: 80, y: 34 },
                  { slot: "ST", x: 50, y: 15 },
                ],
                "4-4-2": [
                  { slot: "GK", x: 50, y: 88 },
                  { slot: "LB", x: 18, y: 70 },
                  { slot: "LCB", x: 38, y: 74 },
                  { slot: "RCB", x: 62, y: 74 },
                  { slot: "RB", x: 82, y: 70 },
                  { slot: "LM", x: 18, y: 46 },
                  { slot: "CM", x: 39, y: 50 },
                  { slot: "CM", x: 61, y: 50 },
                  { slot: "RM", x: 82, y: 46 },
                  { slot: "ST", x: 38, y: 18 },
                  { slot: "ST", x: 62, y: 18 },
                ],
              } as Record<string, { slot: string; x: number; y: number }[]>
            )[activeFormation] ?? [
              { slot: "GK", x: 50, y: 88 },
              { slot: "LB", x: 18, y: 70 },
              { slot: "LCB", x: 38, y: 74 },
              { slot: "RCB", x: 62, y: 74 },
              { slot: "RB", x: 82, y: 70 },
              { slot: "CM", x: 30, y: 48 },
              { slot: "CDM", x: 50, y: 54 },
              { slot: "CM", x: 70, y: 48 },
              { slot: "LW", x: 22, y: 22 },
              { slot: "ST", x: 50, y: 16 },
              { slot: "RW", x: 78, y: 22 },
            ]).map((pos, idx) => (
                <span
                  key={idx}
                  style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-accent/40 bg-accent/20 px-1.5 py-0.5 text-[9px] font-bold text-accent-bright"
                >
                  {pos.slot}
                </span>
              ))}
          </div>
        </div>

        <div className="text-center text-xs font-bold text-accent-bright">
          Open Team Management →
        </div>
      </button>

      {/* Card 3: Team Sheets */}
      <button
        type="button"
        onClick={() => setSection("team_sheets")}
        className="flex cursor-pointer flex-col justify-between rounded-panel border border-hairline bg-surface p-6 text-left transition hover:border-accent hover:bg-elevated/40"
      >
        <div className="text-center">
          <h3 className="text-lg font-extrabold text-ink">
            {t.teamSheetsTitle ?? "Team Sheets"}
          </h3>
          <p className="mt-1 text-xs font-semibold text-emerald-400">
            Created Team Sheets: {filledSheetsCount} / 5
          </p>
        </div>

        <p className="my-6 text-center text-xs leading-relaxed text-ink-muted">
          Use multiple team sheets to bring out the best in your squad. Switch
          between sheets to keep flexible against various opposition and give
          all your players a chance to play.
        </p>

        <div className="text-center text-xs font-bold text-accent-bright">
          Manage Team Sheets →
        </div>
      </button>
    </div>
  );
}
