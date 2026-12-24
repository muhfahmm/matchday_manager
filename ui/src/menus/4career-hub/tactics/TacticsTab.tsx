import { useMemo, useState } from "react";
import { useTranslation } from "../../../i18n/useTranslation";
import { CustomSelect } from "../../../components/CustomSelect";
import type { PlayerRow } from "../home/HomeTab";
import { PlayerProfileScreen } from "../squad/squad_hub/menu/PlayerProfileScreen";

interface TacticsTabProps {
  players: PlayerRow[];
  defaultFormation?: string;
  onSaveToTeamSheet?: (formation: string) => void;
}

type TacticsSubTab =
  | "pitch"
  | "team"
  | "player"
  | "setPieces"
  | "analysis"
  | "presets";

const POS_COORDS: Record<string, { x: number; y: number }> = {
  GK: { x: 50, y: 90 },
  LB: { x: 18, y: 72 },
  LWB: { x: 14, y: 58 },
  LCB: { x: 38, y: 75 },
  CB: { x: 50, y: 76 },
  RCB: { x: 62, y: 75 },
  RB: { x: 82, y: 72 },
  RWB: { x: 86, y: 58 },
  CDM: { x: 50, y: 58 },
  CM: { x: 50, y: 48 },
  LM: { x: 18, y: 46 },
  RM: { x: 82, y: 46 },
  CAM: { x: 50, y: 36 },
  LW: { x: 18, y: 26 },
  RW: { x: 82, y: 26 },
  CF: { x: 50, y: 24 },
  ST: { x: 50, y: 15 },
};

const FORMATIONS: Record<
  string,
  { slot: string; role: string; x: number; y: number }[]
> = {
  "4-2-3-1": [
    { slot: "GK", role: "Sweeper Keeper (Su)", x: 50, y: 90 },
    { slot: "LB", role: "Wing-Back (Su)", x: 18, y: 72 },
    { slot: "LCB", role: "Ball-Playing Def (De)", x: 38, y: 75 },
    { slot: "RCB", role: "Central Def (De)", x: 62, y: 75 },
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
    { slot: "LCB", role: "Ball-Playing Def (De)", x: 38, y: 75 },
    { slot: "RCB", role: "Central Def (De)", x: 62, y: 75 },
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
    { slot: "LCB", role: "Wide Centre-Back (Su)", x: 28, y: 74 },
    { slot: "CB", role: "Central Def (De)", x: 50, y: 76 },
    { slot: "RCB", role: "Wide Centre-Back (Su)", x: 72, y: 74 },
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
    { slot: "LCB", role: "Central Def (De)", x: 38, y: 75 },
    { slot: "RCB", role: "Central Def (De)", x: 62, y: 75 },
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
  onSaveToTeamSheet,
}: TacticsTabProps) {
  const t = useTranslation("career-hub");
  const tt = t.tacticsTab;
  const [subTab, setSubTab] = useState<TacticsSubTab>("pitch");
  const [formation, setFormation] = useState(
    FORMATIONS[defaultFormation] ? defaultFormation : "4-2-3-1"
  );
  const [previewMode, setPreviewMode] = useState<"position" | "number">("position");
  const [selectedSlotIdx, setSelectedSlotIdx] = useState<number>(-1);
  const [swapSourceIdx, setSwapSourceIdx] = useState<number | null>(null);
  const [customOrder, setCustomOrder] = useState<PlayerRow[] | null>(null);
  const [customCoords, setCustomCoords] = useState<Record<number, { x: number; y: number }>>({});
  const [profilePlayer, setProfilePlayer] = useState<PlayerRow | null>(null);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    player: PlayerRow;
    slotIdx?: number;
  } | null>(null);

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

  const { startingXI, subs, reserves } = useMemo(() => {
    const slotToGroup = (slot: string): "GK" | "DF" | "MF" | "FW" => {
      if (slot === "GK") return "GK";
      if (["LB", "CB", "LCB", "RCB", "RB", "LWB", "RWB"].includes(slot)) return "DF";
      if (["LW", "RW", "CF", "ST"].includes(slot)) return "FW";
      return "MF";
    };

    const sorted = [...players].sort((a, b) => b.ovr - a.ovr);
    const usedIds = new Set<string>();
    const xi: (PlayerRow | undefined)[] = new Array(slots.length).fill(undefined);

    // Pass 1: exact primary_position match (highest OVR)
    slots.forEach((s, idx) => {
      const match = sorted.find((p) => !usedIds.has(p.id) && p.position === s.slot);
      if (match) {
        xi[idx] = match;
        usedIds.add(match.id);
      }
    });

    // Pass 2: secondary or tertiary position match
    slots.forEach((s, idx) => {
      if (xi[idx]) return;
      const match = sorted.find(
        (p) =>
          !usedIds.has(p.id) &&
          (p.secondary_position === s.slot || p.tertiary_position === s.slot)
      );
      if (match) {
        xi[idx] = match;
        usedIds.add(match.id);
      }
    });

    // Pass 3: same position group (GK / DF / MF / FW)
    slots.forEach((s, idx) => {
      if (xi[idx]) return;
      const group = slotToGroup(s.slot);
      const match = sorted.find(
        (p) => !usedIds.has(p.id) && slotToGroup(p.position) === group
      );
      if (match) {
        xi[idx] = match;
        usedIds.add(match.id);
      }
    });

    // Second pass: fill any remaining empty slots with highest-OVR available
    slots.forEach((_, idx) => {
      if (!xi[idx]) {
        const fallback = sorted.find((p) => !usedIds.has(p.id));
        if (fallback) {
          xi[idx] = fallback;
          usedIds.add(fallback.id);
        }
      }
    });

    const remaining = sorted.filter((p) => !usedIds.has(p.id));
    return {
      startingXI: xi.filter((p): p is PlayerRow => Boolean(p)),
      subs: remaining.slice(0, 9),
      reserves: remaining.slice(9),
    };
  }, [players, slots]);

  const activeLineup = useMemo(() => {
    if (customOrder && customOrder.length >= 11) return customOrder;
    return [...startingXI, ...subs, ...reserves];
  }, [customOrder, startingXI, subs, reserves]);

  const pitchXI = activeLineup.slice(0, 11);
  const pitchSubs = activeLineup.slice(11, 20);
  const pitchReserves = activeLineup.slice(20);

  const handlePitchClick = (idx: number) => {
    if (swapSourceIdx === null) {
      setSelectedSlotIdx(idx);
      setSwapSourceIdx(idx);
      return;
    }
    if (swapSourceIdx === idx) {
      setSelectedSlotIdx(-1);
      setSwapSourceIdx(null);
      return;
    }
    const next = [...activeLineup];
    const temp = next[swapSourceIdx];
    next[swapSourceIdx] = next[idx];
    next[idx] = temp;
    setCustomOrder(next);
    setSwapSourceIdx(null);
    setSelectedSlotIdx(-1);
  };

  const handleBenchSwap = (benchPlayerId: string) => {
    const benchIdx = activeLineup.findIndex((p) => p.id === benchPlayerId);
    if (benchIdx < 0) return;
    if (swapSourceIdx === null) {
      setSwapSourceIdx(benchIdx);
      setSelectedSlotIdx(-1);
      return;
    }
    if (swapSourceIdx === benchIdx) {
      setSwapSourceIdx(null);
      return;
    }
    const next = [...activeLineup];
    const temp = next[swapSourceIdx];
    next[swapSourceIdx] = next[benchIdx];
    next[benchIdx] = temp;
    setCustomOrder(next);
    setSwapSourceIdx(null);
    setSelectedSlotIdx(-1);
  };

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

  if (profilePlayer) {
    return (
      <PlayerProfileScreen
        player={profilePlayer}
        onBack={() => setProfilePlayer(null)}
      />
    );
  }

  return (
    <div
      className="flex h-full flex-col gap-4"
      onClick={() => contextMenu && setContextMenu(null)}
    >
      {/* Header + Sub-Tabs */}
      <section className="rounded-menu border border-hairline bg-surface p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h2 className="text-base font-extrabold text-accent-bright">
              {t.tactics}
            </h2>
            <CustomSelect
              value={formation}
              options={Object.keys(FORMATIONS).map((f) => ({
                value: f,
                label: f,
              }))}
              onChange={(val) => {
                setFormation(val);
                setCustomOrder(null);
                setCustomCoords({});
                setSwapSourceIdx(null);
                setSelectedSlotIdx(-1);
              }}
              menuWidthClass="w-32"
            />
            <CustomSelect
              value={previewMode}
              ariaLabel={tt.previewLabel}
              options={[
                { value: "position", label: tt.previewPosition },
                { value: "number", label: tt.previewNumber },
              ]}
              onChange={(val) => setPreviewMode(val as "position" | "number")}
              menuWidthClass="w-40"
            />
          </div>

          <div className="flex flex-wrap gap-2 text-xs">
            {onSaveToTeamSheet && (
              <button
                type="button"
                onClick={() => onSaveToTeamSheet(formation)}
                className="cursor-pointer rounded-menu border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 font-bold text-emerald-300 hover:bg-emerald-500/25"
              >
                {(t as unknown as Record<string, string>).saveToTeamSheet ?? "Save to Team Sheet"}
              </button>
            )}
            <button
              type="button"
              onClick={() => setPlayerOverrides({})}
              className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3 py-1.5 font-semibold text-ink-muted hover:border-accent hover:text-ink"
            >
              {tt.clearInstructions}
            </button>
            <button
              type="button"
              onClick={() => {
                setCustomOrder(null);
                setCustomCoords({});
                setSwapSourceIdx(null);
                setSelectedSlotIdx(-1);
              }}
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
          <div className="flex flex-col gap-3">
            {/* Interactive 2D Pitch */}
          <div className="relative flex min-h-[430px] w-full flex-col justify-between overflow-hidden rounded-menu border border-hairline bg-surface p-5">
            <div className="mx-auto h-14 w-44 border border-t-0 border-hairline" />
            <div className="border-t border-dashed border-hairline" />
            <div className="mx-auto h-20 w-20 rounded-full border border-hairline" />
            <div className="mx-auto h-14 w-44 border border-b-0 border-hairline" />

            {swapSourceIdx !== null &&
              [
                pitchXI[swapSourceIdx]?.secondary_position,
                pitchXI[swapSourceIdx]?.tertiary_position,
              ]
                .filter((p): p is string => Boolean(p && POS_COORDS[p]))
                .map((posLabel) => {
                  const coord = POS_COORDS[posLabel];
                  return (
                    <button
                      key={`empty-${posLabel}`}
                      type="button"
                      onClick={() => {
                        setCustomCoords((prev) => ({
                          ...prev,
                          [swapSourceIdx]: { x: coord.x, y: coord.y },
                        }));
                        setSwapSourceIdx(null);
                        setSelectedSlotIdx(-1);
                      }}
                      style={{ left: `${coord.x}%`, top: `${coord.y}%` }}
                      className="absolute z-10 flex -translate-x-1/2 -translate-y-1/2 cursor-pointer flex-col items-center opacity-80 transition hover:scale-110 hover:opacity-100"
                    >
                      <svg viewBox="0 0 64 64" className="h-9 w-9" aria-hidden="true">
                        <path
                          d="M20 10 L26 14 C29 16 35 16 38 14 L44 10 L56 18 L51 30 L44 27 L44 54 L20 54 L20 27 L13 30 L8 18 Z"
                          fill="none"
                          stroke="#60a5fa"
                          strokeWidth="2.5"
                          strokeDasharray="4 3"
                          strokeLinejoin="round"
                        />
                      </svg>
                      <span className="text-[9px] font-bold text-accent-bright">
                        {posLabel}
                      </span>
                    </button>
                  );
                })}

            {slots.map((node, idx) => {
              const assigned = pitchXI[idx];
              const isSelected = selectedSlotIdx === idx;
              const isSwapActive = swapSourceIdx === idx;
              const pos = customCoords[idx] ?? { x: node.x, y: node.y };
              const shirtNum = assigned?.id.split("-")[1] ?? String(idx + 1);
              const badgeText =
                previewMode === "number" ? shirtNum : node.slot;
              return (
                <button
                  key={`${formation}-${idx}`}
                  type="button"
                  onClick={() => handlePitchClick(idx)}
                  onContextMenu={(e) => {
                    if (!assigned) return;
                    e.preventDefault();
                    setContextMenu({
                      x: e.clientX,
                      y: e.clientY,
                      player: assigned,
                      slotIdx: idx,
                    });
                  }}
                  style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                  className={`absolute flex -translate-x-1/2 -translate-y-1/2 cursor-pointer flex-col items-center gap-0.5 ${
                    isSwapActive ? "z-20" : "z-10"
                  }`}
                >
                  <div className="relative flex items-center justify-center">
                    <svg
                      viewBox="0 0 64 64"
                      className={`h-10 w-10 transition ${
                        isSwapActive
                          ? "scale-125 drop-shadow"
                          : isSelected
                          ? "scale-110"
                          : "hover:scale-105"
                      }`}
                      aria-hidden="true"
                    >
                      <path
                        d="M20 10 L26 14 C29 16 35 16 38 14 L44 10 L56 18 L51 30 L44 27 L44 54 L20 54 L20 27 L13 30 L8 18 Z"
                        fill={isSwapActive ? "#60a5fa" : "#3b82f6"}
                        stroke={isSwapActive || isSelected ? "#ffffff" : "#1f2630"}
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

          {/* Substitutes & Reserves di bawah lapangan */}
          <div className="mt-1 flex max-h-[240px] flex-col gap-3 overflow-y-auto rounded-menu border border-hairline bg-surface p-3.5 text-xs">
            <div>
              <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                {tt.substitutes} ({pitchSubs.length})
              </div>
              <div className="grid grid-cols-6 gap-3">
                {pitchSubs.map((p, sIdx) => {
                  const shirtNo = p.id.split("-")[1] ?? "—";
                  const badgeText = previewMode === "number" ? shirtNo : p.position;
                  const isSwapActive = swapSourceIdx === 11 + sIdx;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleBenchSwap(p.id)}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        setContextMenu({ x: e.clientX, y: e.clientY, player: p });
                      }}
                      className={`flex cursor-pointer flex-col items-center gap-1 rounded-menu p-1 transition hover:scale-105 ${
                        isSwapActive ? "ring-2 ring-white bg-accent/20" : ""
                      }`}
                    >
                      <div className="relative flex items-center justify-center">
                        <svg viewBox="0 0 64 64" className="h-12 w-12 drop-shadow">
                          <path
                            d="M20 10 L26 14 C29 16 35 16 38 14 L44 10 L56 18 L51 30 L44 27 L44 54 L20 54 L20 27 L13 30 L8 18 Z"
                            fill={isSwapActive ? "#60a5fa" : "#3b82f6"}
                            stroke={isSwapActive ? "#ffffff" : "#1f2630"}
                            strokeWidth="2.5"
                            strokeLinejoin="round"
                          />
                        </svg>
                        <span className="tabular absolute text-[10px] font-extrabold text-white">
                          {badgeText}
                        </span>
                      </div>
                      <span className="whitespace-nowrap rounded bg-elevated/90 px-1.5 py-0.5 text-[10px] font-semibold text-ink">
                        {p.name.split(" ").slice(-1)[0]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-hairline pt-3">
              <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                {tt.reserves} ({pitchReserves.length})
              </div>
              <div className="grid grid-cols-6 gap-3">
                {pitchReserves.map((p, rIdx) => {
                  const shirtNo = p.id.split("-")[1] ?? "—";
                  const badgeText = previewMode === "number" ? shirtNo : p.position;
                  const isSwapActive = swapSourceIdx === 20 + rIdx;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleBenchSwap(p.id)}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        setContextMenu({ x: e.clientX, y: e.clientY, player: p });
                      }}
                      className={`flex cursor-pointer flex-col items-center gap-1 rounded-menu p-1 transition hover:scale-105 ${
                        isSwapActive ? "ring-2 ring-white bg-accent/20" : ""
                      }`}
                    >
                      <div className="relative flex items-center justify-center">
                        <svg viewBox="0 0 64 64" className="h-12 w-12 drop-shadow">
                          <path
                            d="M20 10 L26 14 C29 16 35 16 38 14 L44 10 L56 18 L51 30 L44 27 L44 54 L20 54 L20 27 L13 30 L8 18 Z"
                            fill={isSwapActive ? "#475569" : "#334155"}
                            stroke={isSwapActive ? "#ffffff" : "#1f2630"}
                            strokeWidth="2.5"
                            strokeLinejoin="round"
                          />
                        </svg>
                        <span className="tabular absolute text-[10px] font-extrabold text-white">
                          {badgeText}
                        </span>
                      </div>
                      <span className="whitespace-nowrap rounded bg-elevated/90 px-1.5 py-0.5 text-[10px] font-semibold text-ink">
                        {p.name.split(" ").slice(-1)[0]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          </div>

          {/* Right Side: Selected Role + Balance Meter + Bench */}
          <aside className="flex flex-col gap-3">
            <div className="rounded-menu border border-hairline bg-surface p-4 text-xs">
              <span className="block text-[10px] text-ink-muted">
                {tt.selectedSlot} ({slots[selectedSlotIdx]?.slot})
              </span>
              <span className="block text-sm font-extrabold text-ink">
                {pitchXI[selectedSlotIdx]?.name ?? "Unassigned"}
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

          {/* Substitutes & Reserves di bawah lapangan */}
          <div className="mt-1 flex max-h-[240px] flex-col gap-3 overflow-y-auto rounded-menu border border-hairline bg-surface p-3.5 text-xs">
            <div>
              <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                {tt.substitutes} ({pitchSubs.length})
              </div>
              <div className="grid grid-cols-6 gap-3">
                {pitchSubs.map((p, sIdx) => {
                  const shirtNo = p.id.split("-")[1] ?? "—";
                  const badgeText = previewMode === "number" ? shirtNo : p.position;
                  const isSwapActive = swapSourceIdx === 11 + sIdx;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleBenchSwap(p.id)}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        setContextMenu({ x: e.clientX, y: e.clientY, player: p });
                      }}
                      className={`flex cursor-pointer flex-col items-center gap-1 rounded-menu p-1 transition hover:scale-105 ${
                        isSwapActive ? "ring-2 ring-white bg-accent/20" : ""
                      }`}
                    >
                      <div className="relative flex items-center justify-center">
                        <svg viewBox="0 0 64 64" className="h-12 w-12 drop-shadow">
                          <path
                            d="M20 10 L26 14 C29 16 35 16 38 14 L44 10 L56 18 L51 30 L44 27 L44 54 L20 54 L20 27 L13 30 L8 18 Z"
                            fill={isSwapActive ? "#60a5fa" : "#3b82f6"}
                            stroke={isSwapActive ? "#ffffff" : "#1f2630"}
                            strokeWidth="2.5"
                            strokeLinejoin="round"
                          />
                        </svg>
                        <span className="tabular absolute text-[10px] font-extrabold text-white">
                          {badgeText}
                        </span>
                      </div>
                      <span className="whitespace-nowrap rounded bg-elevated/90 px-1.5 py-0.5 text-[10px] font-semibold text-ink">
                        {p.name.split(" ").slice(-1)[0]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-hairline pt-3">
              <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                {tt.reserves} ({pitchReserves.length})
              </div>
              <div className="grid grid-cols-6 gap-3">
                {pitchReserves.map((p, rIdx) => {
                  const shirtNo = p.id.split("-")[1] ?? "—";
                  const badgeText = previewMode === "number" ? shirtNo : p.position;
                  const isSwapActive = swapSourceIdx === 20 + rIdx;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleBenchSwap(p.id)}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        setContextMenu({ x: e.clientX, y: e.clientY, player: p });
                      }}
                      className={`flex cursor-pointer flex-col items-center gap-1 rounded-menu p-1 transition hover:scale-105 ${
                        isSwapActive ? "ring-2 ring-white bg-accent/20" : ""
                      }`}
                    >
                      <div className="relative flex items-center justify-center">
                        <svg viewBox="0 0 64 64" className="h-12 w-12 drop-shadow">
                          <path
                            d="M20 10 L26 14 C29 16 35 16 38 14 L44 10 L56 18 L51 30 L44 27 L44 54 L20 54 L20 27 L13 30 L8 18 Z"
                            fill={isSwapActive ? "#475569" : "#334155"}
                            stroke={isSwapActive ? "#ffffff" : "#1f2630"}
                            strokeWidth="2.5"
                            strokeLinejoin="round"
                          />
                        </svg>
                        <span className="tabular absolute text-[10px] font-extrabold text-white">
                          {badgeText}
                        </span>
                      </div>
                      <span className="whitespace-nowrap rounded bg-elevated/90 px-1.5 py-0.5 text-[10px] font-semibold text-ink">
                        {p.name.split(" ").slice(-1)[0]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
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

      {contextMenu && (
        <div
          style={{ left: contextMenu.x, top: contextMenu.y }}
          className="fixed z-50 w-48 rounded-menu border border-hairline bg-surface p-1.5 text-xs shadow-lg"
        >
          <div className="border-b border-hairline px-2.5 py-1.5 font-bold text-accent-bright">
            {contextMenu.player.name}
          </div>
          <button
            type="button"
            onClick={() => {
              setProfilePlayer(contextMenu.player);
              setContextMenu(null);
            }}
            className="mt-1 w-full cursor-pointer rounded px-2.5 py-1.5 text-left font-semibold text-ink hover:bg-elevated"
          >
            Player Profile
          </button>
          {contextMenu.slotIdx !== undefined && (
            <button
              type="button"
              onClick={() => {
                setSelectedSlotIdx(contextMenu.slotIdx!);
                setSubTab("player");
                setContextMenu(null);
              }}
              className="w-full cursor-pointer rounded px-2.5 py-1.5 text-left text-ink-muted hover:bg-elevated hover:text-ink"
            >
              Player Instructions
            </button>
          )}
        </div>
      )}
    </div>
  );
}
