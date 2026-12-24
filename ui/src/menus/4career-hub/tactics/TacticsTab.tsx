import { useMemo, useState } from "react";
import { useTranslation } from "../../../i18n/useTranslation";
import type { PlayerRow } from "../home/HomeTab";

interface TacticsTabProps {
  players: PlayerRow[];
  defaultFormation?: string;
}

type TacticsSubTab =
  | "pitch"
  | "team"
  | "player"
  | "setPieces"
  | "analysis"
  | "presets";

const FORMATIONS: Record<
  string,
  { slot: string; role: string; x: number; y: number }[]
> = {
  "4-2-3-1": [
    { slot: "GK", role: "Sweeper Keeper (Su)", x: 50, y: 90 },
    { slot: "LB", role: "Wing-Back (Su)", x: 18, y: 72 },
    { slot: "CB", role: "Ball-Playing Def (De)", x: 38, y: 75 },
    { slot: "CB", role: "Central Def (De)", x: 62, y: 75 },
    { slot: "RB", role: "Inverted WB (Su)", x: 82, y: 72 },
    { slot: "CDM", role: "Deep-Lying PM (De)", x: 37, y: 56 },
    { slot: "CDM", role: "Ball-Winning Mid (Su)", x: 63, y: 56 },
    { slot: "LW", role: "Inside Forward (At)", x: 18, y: 36 },
    { slot: "CAM", role: "Attacking Mid (Su)", x: 50, y: 38 },
    { slot: "RW", role: "Inverted Winger (At)", x: 82, y: 36 },
    { slot: "ST", role: "Advanced Forward (At)", x: 50, y: 16 },
  ],
  "4-3-3": [
    { slot: "GK", role: "Sweeper Keeper (Su)", x: 50, y: 90 },
    { slot: "LB", role: "Full-Back (Su)", x: 18, y: 72 },
    { slot: "CB", role: "Ball-Playing Def (De)", x: 38, y: 75 },
    { slot: "CB", role: "Central Def (De)", x: 62, y: 75 },
    { slot: "RB", role: "Wing-Back (At)", x: 82, y: 72 },
    { slot: "CM", role: "Mezzala (Su)", x: 30, y: 50 },
    { slot: "CDM", role: "Anchor (De)", x: 50, y: 58 },
    { slot: "CM", role: "Box-to-Box (Su)", x: 70, y: 50 },
    { slot: "LW", role: "Inside Forward (At)", x: 20, y: 22 },
    { slot: "ST", role: "Complete Forward (At)", x: 50, y: 16 },
    { slot: "RW", role: "Winger (Su)", x: 80, y: 22 },
  ],
  "3-5-2": [
    { slot: "GK", role: "Goalkeeper (De)", x: 50, y: 90 },
    { slot: "CB", role: "Wide Centre-Back (Su)", x: 28, y: 74 },
    { slot: "CB", role: "Central Def (De)", x: 50, y: 76 },
    { slot: "CB", role: "Wide Centre-Back (Su)", x: 72, y: 74 },
    { slot: "LWB", role: "Wing-Back (At)", x: 14, y: 50 },
    { slot: "CM", role: "Mezzala (Su)", x: 36, y: 52 },
    { slot: "CDM", role: "Deep-Lying PM (De)", x: 50, y: 58 },
    { slot: "CM", role: "Box-to-Box (Su)", x: 64, y: 52 },
    { slot: "RWB", role: "Wing-Back (At)", x: 86, y: 50 },
    { slot: "ST", role: "Pressing Forward (At)", x: 38, y: 18 },
    { slot: "ST", role: "Poacher (At)", x: 62, y: 18 },
  ],
  "4-4-2": [
    { slot: "GK", role: "Goalkeeper (De)", x: 50, y: 90 },
    { slot: "LB", role: "Full-Back (Su)", x: 18, y: 72 },
    { slot: "CB", role: "Central Def (De)", x: 38, y: 75 },
    { slot: "CB", role: "Central Def (De)", x: 62, y: 75 },
    { slot: "RB", role: "Full-Back (Su)", x: 82, y: 72 },
    { slot: "LM", role: "Inverted Winger (Su)", x: 18, y: 46 },
    { slot: "CM", role: "Deep-Lying PM (De)", x: 39, y: 50 },
    { slot: "CM", role: "Box-to-Box (Su)", x: 61, y: 50 },
    { slot: "RM", role: "Winger (At)", x: 82, y: 46 },
    { slot: "ST", role: "Target Forward (Su)", x: 38, y: 18 },
    { slot: "ST", role: "Advanced Forward (At)", x: 62, y: 18 },
  ],
};

export function TacticsTab({
  players,
  defaultFormation = "4-2-3-1",
}: TacticsTabProps) {
  const t = useTranslation("career-hub");
  const tt = t.tacticsTab;
  const [subTab, setSubTab] = useState<TacticsSubTab>("pitch");
  const [formation, setFormation] = useState(
    FORMATIONS[defaultFormation] ? defaultFormation : "4-2-3-1"
  );
  const [previewMode, setPreviewMode] = useState<"position" | "number">("position");
  const [selectedSlotIdx, setSelectedSlotIdx] = useState<number>(0);

  // Team instructions
  const [width, setWidth] = useState("Standard");
  const [tempo, setTempo] = useState("High");
  const [passing, setPassing] = useState("Shorter");
  const [pressing, setPressing] = useState("Counter-Press");
  const [defLine, setDefLine] = useState("High");

  // Player instruction overrides
  const [playerOverrides, setPlayerOverrides] = useState<Record<number, string[]>>({});
  const [activePreset, setActivePreset] = useState("Main Plan");

  const slots = FORMATIONS[formation] ?? FORMATIONS["4-2-3-1"];
  const startingXI = useMemo(() => players.slice(0, 11), [players]);
  const subs = useMemo(() => players.slice(11, 20), [players]);
  const reserves = useMemo(() => players.slice(20), [players]);
  const [rosterTab, setRosterTab] = useState<"xi" | "subs" | "reserves">("subs");

  const toggleOverride = (instr: string) => {
    setPlayerOverrides((prev) => {
      const current = prev[selectedSlotIdx] ?? [];
      const next = current.includes(instr)
        ? current.filter((i) => i !== instr)
        : [...current, instr];
      return { ...prev, [selectedSlotIdx]: next };
    });
  };

  const subTabs: { key: TacticsSubTab; label: string }[] = [
    { key: "pitch", label: tt.pitch },
    { key: "team", label: tt.team },
    { key: "player", label: tt.player },
    { key: "setPieces", label: tt.setPieces },
    { key: "analysis", label: tt.analysis },
    { key: "presets", label: tt.presets },
  ];

  return (
    <div className="flex h-full flex-col gap-4">
      {/* Header + Sub-Tabs */}
      <section className="rounded-menu border border-hairline bg-surface p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h2 className="text-base font-extrabold text-accent-bright">
              {t.tactics}
            </h2>
            <select
              value={formation}
              onChange={(e) => setFormation(e.target.value)}
              className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3 py-1.5 text-xs font-bold text-ink focus:border-accent focus:outline-none"
            >
              {Object.keys(FORMATIONS).map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
            <select
              value={previewMode}
              onChange={(e) =>
                setPreviewMode(e.target.value as "position" | "number")
              }
              aria-label={tt.previewLabel}
              className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3 py-1.5 text-xs font-semibold text-ink focus:border-accent focus:outline-none"
            >
              <option value="position">{tt.previewPosition}</option>
              <option value="number">{tt.previewNumber}</option>
            </select>
          </div>

          <div className="flex flex-wrap gap-2 text-xs">
            <button
              type="button"
              onClick={() => setPlayerOverrides({})}
              className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3 py-1.5 font-semibold text-ink-muted hover:border-accent hover:text-ink"
            >
              {tt.clearInstructions}
            </button>
            <button
              type="button"
              className="cursor-pointer rounded-menu border border-accent bg-accent px-3.5 py-1.5 font-bold text-white hover:border-accent-bright hover:bg-accent-bright"
            >
              {tt.autoPick}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 border-t border-hairline pt-3">
          {subTabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setSubTab(tab.key)}
              className={`cursor-pointer rounded-menu border px-3 py-1.5 text-xs font-semibold transition ${
                subTab === tab.key
                  ? "border-accent bg-accent text-white"
                  : "border-hairline bg-elevated text-ink-muted hover:border-accent hover:text-ink"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </section>

      {/* Main Content */}
      {subTab === "pitch" && (
        <div className="grid flex-1 grid-cols-1 gap-4 xl:grid-cols-[1fr_340px]">
          {/* Interactive 2D Pitch */}
          <div className="relative flex min-h-[540px] h-full w-full flex-col justify-between overflow-hidden rounded-menu border border-hairline bg-surface p-5">
            <div className="mx-auto h-14 w-44 border border-t-0 border-hairline" />
            <div className="border-t border-dashed border-hairline" />
            <div className="mx-auto h-20 w-20 rounded-full border border-hairline" />
            <div className="mx-auto h-14 w-44 border border-b-0 border-hairline" />

            {slots.map((node, idx) => {
              const assigned = startingXI[idx];
              const isSelected = selectedSlotIdx === idx;
              const shirtNum = assigned?.id.split("-")[1] ?? String(idx + 1);
              const badgeText =
                previewMode === "number" ? shirtNum : node.slot;
              return (
                <button
                  key={`${formation}-${idx}`}
                  type="button"
                  onClick={() => setSelectedSlotIdx(idx)}
                  style={{ left: `${node.x}%`, top: `${node.y}%` }}
                  className="absolute flex -translate-x-1/2 -translate-y-1/2 cursor-pointer flex-col items-center gap-0.5"
                >
                  <div className="relative flex items-center justify-center">
                    <svg
                      viewBox="0 0 64 64"
                      className={`h-10 w-10 transition ${
                        isSelected ? "scale-110" : "hover:scale-105"
                      }`}
                      aria-hidden="true"
                    >
                      <path
                        d="M20 10 L26 14 C29 16 35 16 38 14 L44 10 L56 18 L51 30 L44 27 L44 54 L20 54 L20 27 L13 30 L8 18 Z"
                        fill={isSelected ? "#60a5fa" : "#3b82f6"}
                        stroke={isSelected ? "#ffffff" : "#1f2630"}
                        strokeWidth="2.5"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <span className="tabular absolute text-[10px] font-extrabold text-white">
                      {badgeText}
                    </span>
                  </div>
                  <span className="max-w-[90px] truncate rounded bg-elevated/90 px-1.5 py-0.5 text-[10px] font-semibold text-ink">
                    {assigned ? assigned.name.split(" ").slice(-1)[0] : node.slot}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Right Side: Selected Role + Balance Meter + Bench */}
          <aside className="flex flex-col gap-3">
            <div className="rounded-menu border border-hairline bg-surface p-4 text-xs">
              <span className="block text-[10px] text-ink-muted">
                {tt.selectedSlot} ({slots[selectedSlotIdx]?.slot})
              </span>
              <span className="block text-sm font-extrabold text-ink">
                {startingXI[selectedSlotIdx]?.name ?? "Unassigned"}
              </span>
              <span className="text-[11px] text-accent-bright">
                {slots[selectedSlotIdx]?.role}
              </span>
            </div>

            <div className="flex flex-col gap-2 rounded-menu border border-hairline bg-surface p-4 text-xs">
              <span className="font-bold text-ink">{tt.balanceMeter}</span>
              {[
                { label: "Attack", val: 78 },
                { label: "Control", val: 82 },
                { label: "Defend", val: 74 },
              ].map((b) => (
                <div key={b.label}>
                  <div className="mb-0.5 flex justify-between text-[11px]">
                    <span className="text-ink-muted">{b.label}</span>
                    <span className="tabular font-bold text-ink">{b.val}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-elevated">
                    <div
                      className="h-full bg-accent"
                      style={{ width: `${b.val}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-1 flex-col rounded-menu border border-hairline bg-surface p-4 text-xs">
              <div className="mb-2.5 flex gap-1">
                {(
                  [
                    { key: "xi", label: `${tt.startingXI} (${startingXI.length})` },
                    { key: "subs", label: `${tt.substitutes} (${subs.length})` },
                    { key: "reserves", label: `${tt.reserves} (${reserves.length})` },
                  ] as const
                ).map((rt) => (
                  <button
                    key={rt.key}
                    type="button"
                    onClick={() => setRosterTab(rt.key)}
                    className={`flex-1 cursor-pointer rounded-menu border px-2 py-1.5 text-[11px] font-bold transition ${
                      rosterTab === rt.key
                        ? "border-accent bg-accent text-white"
                        : "border-hairline bg-elevated text-ink-muted hover:border-accent"
                    }`}
                  >
                    {rt.label}
                  </button>
                ))}
              </div>
              <div className="flex max-h-64 flex-1 flex-col gap-1.5 overflow-y-auto">
                {(rosterTab === "xi"
                  ? startingXI
                  : rosterTab === "subs"
                  ? subs
                  : reserves
                ).map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between rounded border border-hairline bg-elevated px-2.5 py-1.5"
                  >
                    <span className="truncate font-semibold text-ink">
                      {p.name}
                    </span>
                    <span className="tabular text-[11px] font-bold text-accent-bright">
                      {p.position} · {p.ovr}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </aside>
        </div>
      )}

      {subTab === "team" && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-menu border border-hairline bg-surface p-4 text-xs">
            <h3 className="mb-3 font-bold text-accent-bright">In Possession</h3>
            <div className="flex flex-col gap-3">
              <div>
                <span className="mb-1 block text-ink-muted">Attacking Width</span>
                <select
                  value={width}
                  onChange={(e) => setWidth(e.target.value)}
                  className="w-full rounded-menu border border-hairline bg-elevated px-3 py-2 font-semibold text-ink"
                >
                  <option>Narrow</option>
                  <option>Standard</option>
                  <option>Wide</option>
                </select>
              </div>
              <div>
                <span className="mb-1 block text-ink-muted">Tempo</span>
                <select
                  value={tempo}
                  onChange={(e) => setTempo(e.target.value)}
                  className="w-full rounded-menu border border-hairline bg-elevated px-3 py-2 font-semibold text-ink"
                >
                  <option>Patient</option>
                  <option>Normal</option>
                  <option>High</option>
                </select>
              </div>
              <div>
                <span className="mb-1 block text-ink-muted">Passing Directness</span>
                <select
                  value={passing}
                  onChange={(e) => setPassing(e.target.value)}
                  className="w-full rounded-menu border border-hairline bg-elevated px-3 py-2 font-semibold text-ink"
                >
                  <option>Shorter</option>
                  <option>Mixed</option>
                  <option>Direct</option>
                </select>
              </div>
            </div>
          </div>

          <div className="rounded-menu border border-hairline bg-surface p-4 text-xs">
            <h3 className="mb-3 font-bold text-accent-bright">Transition</h3>
            <div>
              <span className="mb-1 block text-ink-muted">When Possession Lost</span>
              <select
                value={pressing}
                onChange={(e) => setPressing(e.target.value)}
                className="w-full rounded-menu border border-hairline bg-elevated px-3 py-2 font-semibold text-ink"
              >
                <option>Counter-Press</option>
                <option>Regroup</option>
              </select>
            </div>
          </div>

          <div className="rounded-menu border border-hairline bg-surface p-4 text-xs">
            <h3 className="mb-3 font-bold text-accent-bright">Out of Possession</h3>
            <div>
              <span className="mb-1 block text-ink-muted">Defensive Line</span>
              <select
                value={defLine}
                onChange={(e) => setDefLine(e.target.value)}
                className="w-full rounded-menu border border-hairline bg-elevated px-3 py-2 font-semibold text-ink"
              >
                <option>Low Block</option>
                <option>Standard</option>
                <option>High</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {subTab === "player" && (
        <div className="rounded-menu border border-hairline bg-surface p-4 text-xs">
          <h3 className="mb-3 font-bold text-accent-bright">
            Player Instructions — {startingXI[selectedSlotIdx]?.name ?? slots[selectedSlotIdx]?.slot}
          </h3>
          <div className="flex flex-wrap gap-2">
            {[
              "Stay Wider",
              "Roam from Position",
              "Hold Up Ball",
              "Shoot Less Often",
              "Get Further Forward",
              "Tackle Harder",
            ].map((instr) => {
              const active = (playerOverrides[selectedSlotIdx] ?? []).includes(instr);
              return (
                <button
                  key={instr}
                  type="button"
                  onClick={() => toggleOverride(instr)}
                  className={`cursor-pointer rounded-menu border px-3 py-2 font-semibold ${
                    active
                      ? "border-accent bg-accent text-white"
                      : "border-hairline bg-elevated text-ink-muted hover:border-accent"
                  }`}
                >
                  {instr}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {subTab === "setPieces" && (
        <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
          <div className="rounded-menu border border-hairline bg-surface p-4">
            <span className="block text-[10px] text-ink-muted">Penalty Taker</span>
            <span className="font-bold text-ink">
              {startingXI[10]?.name ?? "Striker"}
            </span>
          </div>
          <div className="rounded-menu border border-hairline bg-surface p-4">
            <span className="block text-[10px] text-ink-muted">Corners &amp; Free Kicks</span>
            <span className="font-bold text-ink">
              {startingXI[8]?.name ?? "Attacking Mid"}
            </span>
          </div>
          <div className="rounded-menu border border-hairline bg-surface p-4">
            <span className="block text-[10px] text-ink-muted">Corner Routine</span>
            <span className="font-bold text-accent-bright">Near Post Overload</span>
          </div>
        </div>
      )}

      {subTab === "analysis" && (
        <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
          <div className="rounded-menu border border-hairline bg-surface p-4">
            <span className="block text-[10px] text-ink-muted">
              Tactical Familiarity
            </span>
            <span className="tabular text-lg font-extrabold text-accent-bright">
              86% Accomplished
            </span>
          </div>
          <div className="rounded-menu border border-hairline bg-surface p-4">
            <span className="block text-[10px] text-ink-muted">
              Space / Vulnerability Note
            </span>
            <span className="font-semibold text-amber-300">
              Watch space behind advancing Wing-Backs on transitions.
            </span>
          </div>
        </div>
      )}

      {subTab === "presets" && (
        <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
          {["Main Plan", "Away Low Block", "Chasing Goal", "Time-Wasting"].map(
            (preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setActivePreset(preset)}
                className={`cursor-pointer rounded-menu border p-4 text-left font-bold ${
                  activePreset === preset
                    ? "border-accent-bright bg-elevated text-accent-bright ring-1 ring-accent-bright"
                    : "border-hairline bg-surface text-ink hover:border-accent"
                }`}
              >
                {preset}
              </button>
            )
          )}
        </div>
      )}
    </div>
  );
}
