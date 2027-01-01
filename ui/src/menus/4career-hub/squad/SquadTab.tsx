import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useTranslation } from "../../../i18n/useTranslation";
import type { PlayerRow } from "../home/HomeTab";
import { SquadTab as SquadHubView } from "./squad_hub/SquadHubView";
import { TeamManagementView } from "./team_management/TeamManagementView";
import { TeamSheetsView, type TeamSheetData } from "./team_sheets/TeamSheetsView";

interface SquadTabProps {
  players: PlayerRow[];
  saveId: string;
  clubId: string;
  currentDate: string;
  careerStartDate: string;
  defaultFormation?: string;
  clubName?: string;
  clubCountry?: string;
  clubLeague?: string;
  requestedSection?: "squad_hub" | "team_management" | null;
  onSectionRequestHandled?: () => void;
}

type SquadSection = "hub" | "squad_hub" | "team_management" | "team_sheets";
type Slot = [label: string, position: string];

const DEFENCE: Slot[] = [
  ["GK", "left-1/2 top-[88%]"],
  ["LB", "left-[15%] top-[68%]"],
  ["LCB", "left-[37%] top-[72%]"],
  ["RCB", "left-[63%] top-[72%]"],
  ["RB", "left-[85%] top-[68%]"],
];

const FRONT_433: Slot[] = [
  ["CM", "left-[28%] top-[44%]"], ["CDM", "left-1/2 top-[53%]"], ["CM", "left-[72%] top-[44%]"],
  ["LW", "left-[20%] top-[22%]"], ["ST", "left-1/2 top-[13%]"], ["RW", "left-[80%] top-[22%]"],
];

const FORMATIONS: Record<string, Slot[]> = {
  "4-3-3": [...DEFENCE, ...FRONT_433],
  "4-2-3-1": [
    ...DEFENCE,
    ["CDM", "left-[37%] top-[52%]"], ["CDM", "left-[63%] top-[52%]"],
    ["LM", "left-[18%] top-[32%]"], ["CAM", "left-1/2 top-[32%]"], ["RM", "left-[82%] top-[32%]"],
    ["ST", "left-1/2 top-[13%]"],
  ],
  "4-4-2": [
    ...DEFENCE,
    ["LM", "left-[15%] top-[42%]"], ["CM", "left-[38%] top-[46%]"],
    ["CM", "left-[62%] top-[46%]"], ["RM", "left-[85%] top-[42%]"],
    ["ST", "left-[37%] top-[16%]"], ["ST", "left-[63%] top-[16%]"],
  ],
};

const LINES = [
  { key: "lineAttack", fallback: "Attack", positions: ["ST", "CF", "LW", "RW", "FW"] },
  { key: "lineMidfield", fallback: "Midfield", positions: ["CAM", "CM", "CDM", "LM", "RM", "MF"] },
  { key: "lineDefence", fallback: "Defence", positions: ["CB", "LCB", "RCB", "LB", "RB", "LWB", "RWB", "DF"] },
  { key: "lineGoalkeeping", fallback: "Goalkeeping", positions: ["GK"] },
];

function HubCard({ title, subtitle, action, onClick, children }: {
  title: string;
  subtitle?: string;
  action: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex cursor-pointer flex-col gap-5 rounded-menu border border-hairline bg-surface p-5 text-left shadow-lg shadow-black/20 transition hover:border-accent/70 hover:shadow-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-bright motion-safe:hover:-translate-y-0.5"
    >
      <span className="block border-b border-hairline pb-3">
        <span className="block text-lg font-extrabold text-ink">{title}</span>
        {subtitle && <span className="mt-0.5 block text-xs font-semibold text-accent-bright">{subtitle}</span>}
      </span>
      <span className="block flex-1">{children}</span>
      <span className="block rounded-menu bg-accent/15 py-2.5 text-center text-xs font-bold text-accent-bright transition group-hover:bg-accent group-hover:text-canvas">
        {action}
      </span>
    </button>
  );
}

export function SquadTab({
  players,
  saveId,
  clubId,
  currentDate,
  careerStartDate,
  defaultFormation = "4-3-3",
  clubName = "Club",
  clubCountry,
  clubLeague,
  requestedSection,
  onSectionRequestHandled,
}: SquadTabProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const [section, setSection] = useState<SquadSection>("hub");
  const [isViewingPlayerProfile, setIsViewingPlayerProfile] = useState(false);
  const [teamSheets, setTeamSheets] = useState<(TeamSheetData | null)[]>(() => Array(5).fill(null));
  const [activeFormation, setActiveFormation] = useState(defaultFormation);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!requestedSection) return;
    setSection(requestedSection);
    onSectionRequestHandled?.();
  }, [onSectionRequestHandled, requestedSection]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2500);
    return () => clearTimeout(timer);
  }, [toast]);

  const handleSaveToTeamSheet = (formation: string) => {
    const targetIdx = Math.max(0, teamSheets.indexOf(null));
    const sheet = {
      name: `${clubName} ${formation}`,
      formation,
      savedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
    setTeamSheets((prev) => prev.map((s, i) => (i === targetIdx ? sheet : s)));
    setToast(
      (t.teamSheetSaved ?? "Saved {formation} to Team Sheet Slot {slot}")
        .replace("{formation}", formation)
        .replace("{slot}", String(targetIdx + 1))
    );
  };

  const stats = useMemo(
    () =>
      LINES.map(({ key, fallback, positions }) => {
        const list = players.filter((p) => positions.includes(p.position));
        const count = list.length;
        const ovr = count ? Math.round(list.reduce((s, p) => s + p.ovr, 0) / count) : 0;
        const stars = count
          ? Math.min(20, Math.max(1, Math.round((ovr - 55) / 3 + Math.min(count, 10) * 0.6)))
          : 0;
        return { key, fallback, count, ovr, stars };
      }),
    [players]
  );

  if (section !== "hub") {
    return (
      <div className="flex flex-col gap-3">
        {!isViewingPlayerProfile && (
          <button
            type="button"
            onClick={() => setSection("hub")}
            className="cursor-pointer self-start rounded-menu border border-hairline bg-elevated px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-accent focus-visible:outline-2 focus-visible:outline-accent-bright"
          >
            ← {t.backToSquad ?? "Back to Squad"}
          </button>
        )}

        {section === "squad_hub" && (
          <SquadHubView
            players={players}
            saveId={saveId}
            clubId={clubId}
            clubName={clubName}
            clubCountry={clubCountry}
            clubLeague={clubLeague}
            currentDate={currentDate}
            careerStartDate={careerStartDate}
            onProfileViewChange={setIsViewingPlayerProfile}
          />
        )}

        {section === "team_management" && (
          <TeamManagementView
            players={players}
            saveId={saveId}
            clubId={clubId}
            currentDate={currentDate}
            careerStartDate={careerStartDate}
            clubName={clubName}
            clubCountry={clubCountry}
            clubLeague={clubLeague}
            onProfileViewChange={setIsViewingPlayerProfile}
            defaultFormation={activeFormation}
            onSaveToTeamSheet={handleSaveToTeamSheet}
          />
        )}

        {section === "team_sheets" && (
          <TeamSheetsView
            sheets={teamSheets}
            players={players}
            saveId={saveId}
            currentDate={currentDate}
            onLoadSheet={(idx) => {
              const sheet = teamSheets[idx];
              if (!sheet) return;
              setActiveFormation(sheet.formation);
              setSection("team_management");
            }}
            onDeleteSheet={(idx) =>
              setTeamSheets((prev) => prev.map((s, i) => (i === idx ? null : s)))
            }
          />
        )}

        {toast && (
          <div role="status" className="fixed bottom-5 right-5 z-50 rounded-menu border border-emerald-500/40 bg-surface px-4 py-2.5 text-xs font-bold text-emerald-300 shadow-xl">
            {toast}
          </div>
        )}
      </div>
    );
  }

  const filled = teamSheets.filter(Boolean).length;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <HubCard
        title={t.squadHubTitle ?? "Squad Hub"}
        action={t.openSquadHub ?? "Open Squad Hub"}
        onClick={() => setSection("squad_hub")}
      >
        <span className="block divide-y divide-hairline">
          {stats.map((s) => (
            <span key={s.key} className="flex items-center justify-between gap-3 py-3">
              <span className="block">
                <span className="block text-sm font-bold text-ink">{t[s.key] ?? s.fallback}</span>
                <span className="block text-xs text-ink-muted">
                  {t.playersLabel ?? "Players"}: {s.count} · OVR: {s.ovr}
                </span>
              </span>
              <span className="block text-right">
                <span className="block text-base font-extrabold tabular-nums text-amber-300">{s.stars}★</span>
                <span aria-hidden="true" className="mt-1 flex gap-0.5">
                  {[0, 4, 8, 12, 16].map((min) => (
                    <span key={min} className={`h-1 w-3 rounded-full ${s.stars > min ? "bg-amber-300" : "bg-hairline"}`} />
                  ))}
                </span>
              </span>
            </span>
          ))}
        </span>
      </HubCard>

      <HubCard
        title={t.teamMgmtTitle ?? "Team Management"}
        subtitle={`${clubName} · ${activeFormation}`}
        action={t.openTeamManagement ?? "Open Team Management"}
        onClick={() => setSection("team_management")}
      >
        <span className="relative block h-full min-h-64 overflow-hidden rounded-menu border border-emerald-500/30 bg-linear-to-b from-emerald-900/50 to-emerald-950/70">
          <span aria-hidden="true" className="absolute inset-x-0 top-1/2 border-t border-white/15" />
          <span aria-hidden="true" className="absolute left-1/2 top-1/2 size-16 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/15" />
          <span aria-hidden="true" className="absolute inset-x-1/4 top-0 h-[14%] border border-t-0 border-white/15" />
          <span aria-hidden="true" className="absolute inset-x-1/4 bottom-0 h-[14%] border border-b-0 border-white/15" />
          {(FORMATIONS[activeFormation] ?? FORMATIONS["4-3-3"]).map(([label, position], idx) => (
            <span
              key={idx}
              className={`absolute flex size-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-accent bg-canvas text-[9px] font-bold text-accent-bright shadow-md ${position}`}
            >
              {label}
            </span>
          ))}
        </span>
      </HubCard>

      <HubCard
        title={t.teamSheetsTitle ?? "Team Sheets"}
        subtitle={`${t.createdTeamSheets ?? "Created Team Sheets"}: ${filled} / 5`}
        action={t.manageTeamSheets ?? "Manage Team Sheets"}
        onClick={() => setSection("team_sheets")}
      >
        <span className="block space-y-2">
          {teamSheets.map((sheet, idx) => (
            <span
              key={idx}
              className={`flex items-center justify-between gap-2 rounded-menu border px-3 py-2 text-xs ${
                sheet ? "border-emerald-500/40 bg-emerald-500/10 text-ink" : "border-dashed border-hairline text-ink-muted"
              }`}
            >
              <span className="truncate font-semibold">{sheet?.name ?? t.emptySlot ?? "Empty slot"}</span>
              <span className="tabular-nums">{idx + 1}</span>
            </span>
          ))}
        </span>
        <span className="mt-4 block text-xs leading-relaxed text-ink-muted">
          {t.teamSheetsDesc ??
            "Use multiple team sheets to bring out the best in your squad. Switch between sheets to stay flexible against various opposition and give all your players a chance to play."}
        </span>
      </HubCard>
    </div>
  );
}