// /4career-hub/tactics/TacticsTab.tsx
import { useMemo, useState } from "react";
import { useTranslation } from "../../../i18n/useTranslation";
import { getAverageFamiliarity, getPlayerFamiliarity } from "../../match_menu/logic/playstyleFamiliarity";
import { CustomSelect } from "../../../components/CustomSelect";
import type { PlayerRow } from "../home/HomeTab";
import { INSTRUCTION_OPTIONS, type TeamInstructions } from "../../match_menu/logic/team_instructions";
import { updateTeamInstructions, useTeamInstructions } from "../../match_menu/logic/team_instructions/instructionStore";
import { PlayerProfileScreen } from "../squad/squad_hub/menu/PlayerProfileScreen";
import {
  filterEligiblePlayers,
  getPlayerAvailableStamina,
  getPlayerInjuryState,
  usePlayerInjuries,
} from "../squad/logic/injuries_logic";
import { getStaminaRiskBand, usePlayerStamina } from "../squad/logic/stamina_logic";

interface TacticsTabProps {
  players: PlayerRow[];
  saveId?: string;
  clubId?: string;
  careerStartDate?: string;
  currentDate?: string;
  clubName?: string;
  clubCountry?: string;
  clubLeague?: string;
  onProfileViewChange?: (isViewing: boolean) => void;
  defaultFormation?: string;
  onSaveToTeamSheet?: (formation: string) => void;
  onlyTeamInstructions?: boolean;
  readOnlyLineup?: boolean;
}

const INSTRUCTION_LABEL_KEYS: Record<string, string> = {
  Narrow: "instructionNarrow",
  Standard: "instructionStandard",
  Wide: "instructionWide",
  Patient: "instructionPatient",
  High: "instructionHigh",
  Shorter: "instructionShorter",
  Direct: "instructionDirect",
  Mixed: "instructionMixed",
  "Counter-Press": "instructionCounterPress",
  Regroup: "instructionRegroup",
  Low: "instructionLow",
  "Play Out From Defence": "instructionPlayOutFromDefence",
  "Be More Expressive": "instructionMoreExpressive",
  "Be More Disciplined": "instructionMoreDisciplined",
  "Focus Middle": "instructionFocusMiddle",
  Balanced: "instructionBalanced",
  Underlap: "instructionUnderlap",
  Overlap: "instructionOverlap",
  "Low Cutbacks": "instructionLowCutbacks",
  "Whipped/Byline Crosses": "instructionWhippedCrosses",
  "Counter-Attack": "instructionCounterAttack",
  "Hold Shape": "instructionHoldShape",
  Medium: "instructionMedium",
  "Focus Left": "instructionFocusLeft",
  "Focus Right": "instructionFocusRight",
  "Focus Wings": "instructionFocusWings",
};

const ROLE_LABEL_KEYS: Record<string, string> = {
  "Sweeper Keeper": "roleSweeperKeeper",
  "Traditional GK": "roleTraditionalGoalkeeper",
  "Ball-Playing CB": "roleBallPlayingCentreBack",
  "Stopper / Aggressive CB": "roleStopperCentreBack",
  "Cover CB": "roleCoverCentreBack",
  "Attacking Wingback / Overlap FB": "roleAttackingWingback",
  "Inverted Fullback (IWB)": "roleInvertedFullback",
  "Defensive FB": "roleDefensiveFullback",
  "Anchor / Destroyer": "roleAnchor",
  "Deep-Lying Playmaker (DLP)": "roleDeepLyingPlaymaker",
  "Half-Back": "roleHalfBack",
  "Box-to-Box (B2B)": "roleBoxToBox",
  Mezzala: "roleMezzala",
  Carrilero: "roleCarrilero",
  "Inside Forward / Inverted Winger": "roleInsideForward",
  "Traditional Touchline Winger": "roleTraditionalWinger",
  "Shadow Striker / Raumdeuter": "roleShadowStriker",
  "Advanced Forward (AF)": "roleAdvancedForward",
  "False 9 / Deep-Lying Forward": "roleFalseNine",
  "Target Man": "roleTargetMan",
};

function localizedInstructionOption(
  option: string,
  translations: Record<string, string>
): string {
  const key = INSTRUCTION_LABEL_KEYS[option];
  return key ? translations[key] ?? option : option;
}

function localizedRole(role: string, translations: Record<string, string>): string {
  const key = ROLE_LABEL_KEYS[role];
  return key ? translations[key] ?? role : role;
}

type TacticsSubTab =
  | "pitch"
  | "team"
  | "player"
  | "setPieces"
  | "analysis"
  | "presets";

interface TacticalPreset {
  id: string;
  label: string;
  familiarityDeltaKey: string;
  tradeOffs: [string, string];
  settings: TeamInstructions;
}

const TACTICAL_PRESETS: TacticalPreset[] = [
  {
    id: "tiki-taka",
    label: "Tiki-Taka / Positional Play",
    familiarityDeltaKey: "presetTikiDelta",
    tradeOffs: ["", ""],
    settings: {
      width: "Narrow",
      tempo: "Patient",
      passing: "Shorter",
      pressing: "Counter-Press",
      defLine: "High",
      buildUp: "Play Out From Defence",
      workBallIntoBox: true,
      shootOnSight: false,
      creativity: "Be More Expressive",
      attackingArea: "Focus Middle",
      flankRun: "Underlap",
      finalThirdDelivery: "Low Cutbacks",
    },
  },
  {
    id: "gegenpress",
    label: "Gegenpress",
    familiarityDeltaKey: "presetGegenpressDelta",
    tradeOffs: ["", ""],
    settings: {
      width: "Standard",
      tempo: "High",
      passing: "Direct",
      pressing: "Counter-Press",
      defLine: "High",
      buildUp: "Mixed",
      workBallIntoBox: false,
      shootOnSight: false,
      creativity: "Be More Expressive",
      attackingArea: "Balanced",
      flankRun: "Overlap",
      finalThirdDelivery: "Whipped/Byline Crosses",
    },
  },
  {
    id: "vertical-tiki-taka",
    label: "Vertical Tiki-Taka",
    familiarityDeltaKey: "presetVerticalDelta",
    tradeOffs: ["", ""],
    settings: {
      width: "Narrow",
      tempo: "High",
      passing: "Mixed",
      pressing: "Counter-Press",
      defLine: "High",
      buildUp: "Play Out From Defence",
      workBallIntoBox: true,
      shootOnSight: false,
      creativity: "Be More Expressive",
      attackingArea: "Focus Middle",
      flankRun: "Underlap",
      finalThirdDelivery: "Low Cutbacks",
    },
  },
  {
    id: "control-possession",
    label: "Control Possession",
    familiarityDeltaKey: "presetControlDelta",
    tradeOffs: ["", ""],
    settings: {
      width: "Wide",
      tempo: "Patient",
      passing: "Shorter",
      pressing: "Regroup",
      defLine: "Standard",
      buildUp: "Play Out From Defence",
      workBallIntoBox: true,
      shootOnSight: false,
      creativity: "Be More Disciplined",
      attackingArea: "Balanced",
      flankRun: "Overlap",
      finalThirdDelivery: "Low Cutbacks",
    },
  },
  {
    id: "direct-counter",
    label: "Direct Counter / Park & Hit",
    familiarityDeltaKey: "presetDirectDelta",
    tradeOffs: ["", ""],
    settings: {
      width: "Standard",
      tempo: "High",
      passing: "Direct",
      pressing: "Regroup",
      defLine: "Low",
      buildUp: "Mixed",
      workBallIntoBox: false,
      shootOnSight: true,
      creativity: "Be More Disciplined",
      attackingArea: "Balanced",
      flankRun: "Underlap",
      finalThirdDelivery: "Whipped/Byline Crosses",
    },
  },
  {
    id: "catenaccio",
    label: "Catenaccio / Mid-Low Block",
    familiarityDeltaKey: "presetCatenaccioDelta",
    tradeOffs: ["", ""],
    settings: {
      width: "Narrow",
      tempo: "Patient",
      passing: "Direct",
      pressing: "Regroup",
      defLine: "Low",
      buildUp: "Mixed",
      workBallIntoBox: false,
      shootOnSight: false,
      creativity: "Be More Disciplined",
      attackingArea: "Balanced",
      flankRun: "Underlap",
      finalThirdDelivery: "Whipped/Byline Crosses",
    },
  },
];

function getRolesForSlot(slot: string): string[] {
  const s = slot.toUpperCase();
  if (s === "GK") return ["Sweeper Keeper", "Traditional GK"];
  if (s === "CB" || s === "LCB" || s === "RCB") {
    return ["Ball-Playing CB", "Stopper / Aggressive CB", "Cover CB"];
  }
  if (s === "LB" || s === "RB" || s === "LWB" || s === "RWB") {
    return ["Attacking Wingback / Overlap FB", "Inverted Fullback (IWB)", "Defensive FB"];
  }
  if (s === "CDM" || s === "DM") {
    return ["Anchor / Destroyer", "Deep-Lying Playmaker (DLP)", "Half-Back"];
  }
  if (s === "CM") {
    return ["Box-to-Box (B2B)", "Mezzala", "Carrilero"];
  }
  if (s === "CAM" || s === "LM" || s === "RM" || s === "LW" || s === "RW") {
    return [
      "Inside Forward / Inverted Winger",
      "Traditional Touchline Winger",
      "Shadow Striker / Raumdeuter",
    ];
  }
  return ["Advanced Forward (AF)", "False 9 / Deep-Lying Forward", "Target Man"];
}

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
  saveId,
  clubId,
  careerStartDate,
  currentDate,
  clubName,
  clubCountry,
  clubLeague,
  onProfileViewChange,
  defaultFormation = "4-2-3-1",
  onSaveToTeamSheet,
  onlyTeamInstructions = false,
  readOnlyLineup = false,
}: TacticsTabProps) {
  const t = useTranslation("career-hub");
  const { worldState: injuryWorldState } = usePlayerInjuries(
    saveId ?? "preview",
    currentDate ?? "2026-07-01"
  );
  const { worldState: staminaWorldState } = usePlayerStamina(
    saveId ?? "preview",
    currentDate ?? "2026-07-01"
  );
  const tt = t.tacticsTab;
  const tacticTranslations = tt as unknown as Record<string, string>;
  const presetLabel = (presetId: string): string => {
    const dict = tacticTranslations;
    const keys: Record<string,string> = {
      "tiki-taka": dict.presetTikiLabel,
      gegenpress: dict.presetGegenpressLabel,
      "vertical-tiki-taka": dict.presetVerticalLabel,
      "control-possession": dict.presetControlLabel,
      "direct-counter": dict.presetDirectLabel,
      catenaccio: dict.presetCatenaccioLabel,
    };
    return keys[presetId] ?? presetId;
  };
  const [subTab, setSubTab] = useState<TacticsSubTab>(onlyTeamInstructions ? "team" : "pitch");
  const [formation, setFormation] = useState(
    FORMATIONS[defaultFormation] ? defaultFormation : "4-2-3-1"
  );
  const [previewMode, setPreviewMode] = useState<"position" | "number">("position");
  const [selectedSlotIdx, setSelectedSlotIdx] = useState<number>(-1);
  const [swapSourceIdx, setSwapSourceIdx] = useState<number | null>(null);
  const [customOrder, setCustomOrder] = useState<PlayerRow[] | null>(null);
  const [customCoords, setCustomCoords] = useState<Record<number, { x: number; y: number }>>({});
  const [profilePlayer, setProfilePlayer] = useState<PlayerRow | null>(null);
  const [playerRoles, setPlayerRoles] = useState<Record<number, string>>({});
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    player: PlayerRow;
    slotIdx?: number;
    slotName?: string;
    mode?: "default" | "role";
  } | null>(null);

  // Team instructions
  
  const [pendingStylePreset, setPendingStylePreset] = useState<TacticalPreset | null>(null);
  const instructions = useTeamInstructions();
  const { width, tempo, passing, pressing, transitionWin = "Balanced", defLine, defendingBlock = "Medium", buildUp, workBallIntoBox, shootOnSight, creativity, attackingArea, flankRun, finalThirdDelivery } = instructions;
  const setWidth = (value: string | boolean) => updateTeamInstructions({ width: value });
  const setTempo = (value: string | boolean) => updateTeamInstructions({ tempo: value });
  const setPassing = (value: string | boolean) => updateTeamInstructions({ passing: value });
  const setPressing = (value: string | boolean) => updateTeamInstructions({ pressing: value });
  const setDefLine = (value: string | boolean) => updateTeamInstructions({ defLine: value });
  const setDefendingBlock = (value: string | boolean) => updateTeamInstructions({ defendingBlock: value });
  const setBuildUp = (value: string | boolean) => updateTeamInstructions({ buildUp: value });
  const setWorkBallIntoBox = (value: string | boolean) => updateTeamInstructions({ workBallIntoBox: value });
  const setShootOnSight = (value: string | boolean) => updateTeamInstructions({ shootOnSight: value });
  const setCreativity = (value: string | boolean) => updateTeamInstructions({ creativity: value });
  const setAttackingArea = (value: string | boolean) => updateTeamInstructions({ attackingArea: value });
  const setFlankRun = (value: string | boolean) => updateTeamInstructions({ flankRun: value });
  const setFinalThirdDelivery = (value: string | boolean) => updateTeamInstructions({ finalThirdDelivery: value });
  const activeStylePreset =
    TACTICAL_PRESETS.find((preset) =>
      (Object.keys(preset.settings) as (keyof TeamInstructions)[]).every((key) => preset.settings[key] === instructions[key])
    )?.id ?? "custom";

  const applyPreset = (preset: TacticalPreset) => {
    const s = preset.settings;
    setWidth(s.width);
    setTempo(s.tempo);
    setPassing(s.passing);
    setPressing(s.pressing);
    setDefLine(s.defLine);
    setBuildUp(s.buildUp);
    setWorkBallIntoBox(s.workBallIntoBox);
    setShootOnSight(s.shootOnSight);
    setCreativity(s.creativity);
    setAttackingArea(s.attackingArea);
    setFlankRun(s.flankRun);
    setFinalThirdDelivery(s.finalThirdDelivery);
    
    setPendingStylePreset(null);
  };

  

  // Player instruction overrides
  const [playerOverrides, setPlayerOverrides] = useState<Record<number, string[]>>({});
  const [activePreset, setActivePreset] = useState("mainPlan");

  const slots = FORMATIONS[formation] ?? FORMATIONS["4-2-3-1"];
  const eligiblePlayers = useMemo(
    () => filterEligiblePlayers(players, currentDate, injuryWorldState),
    [currentDate, injuryWorldState, players]
  );
  const activeInjuries = useMemo(
    () =>
      players.flatMap((player) => {
        const injury = getPlayerInjuryState(
          player.id,
          injuryWorldState
        )?.activeInjury;
        return injury ? [{ player, injury }] : [];
      }),
    [injuryWorldState, players]
  );
  const injuryIndicator = (playerId: string | undefined) => {
    if (!playerId) return null;
    const injury = activeInjuries.find(
      (entry) => entry.player.id === playerId
    )?.injury;
    if (!injury) return null;
    const daysRemaining = (
      t.injuryDaysRemaining ?? "{days} days remaining"
    ).replace("{days}", String(injury.daysRemaining));
    const label = `${t.injuryUnavailableThrough ?? "Unavailable through injury"} · ${daysRemaining}`;
    return (
      <span
        role="img"
        aria-label={label}
        title={label}
        className="absolute -right-1 -top-1 flex size-5 items-center justify-center rounded-full border border-red-500/60 bg-red-600 text-white shadow"
      >
        <svg viewBox="0 0 16 16" aria-hidden="true" className="h-3 w-3">
          <path
            d="M6 2h4v4h4v4h-4v4H6v-4H2V6h4V2Z"
            fill="currentColor"
          />
        </svg>
      </span>
    );
  };
  const staminaIndicator = (playerId: string) => {
    const stamina = getPlayerAvailableStamina(
      playerId,
      injuryWorldState,
      95,
      staminaWorldState
    );
    const riskBand = getStaminaRiskBand(stamina);
    const riskLabel =
      t[`staminaRisk_${riskBand}`] ?? riskBand.replace("_", " ");
    return (
      <span
        title={`${t.colStamina ?? "Stamina"} ${stamina}% · ${riskLabel}`}
        className={`rounded px-1 py-0.5 text-[9px] font-bold ${
          riskBand === "critical" || riskBand === "high_risk"
            ? "bg-red-500/15 text-red-300"
            : riskBand === "caution"
              ? "bg-amber-500/15 text-amber-300"
              : "bg-emerald-500/15 text-emerald-300"
        }`}
      >
        {stamina}% · {riskLabel}
      </span>
    );
  };

  const { startingXI, subs, reserves } = useMemo(() => {
    const slotToGroup = (slot: string): "GK" | "DF" | "MF" | "FW" => {
      if (slot === "GK") return "GK";
      if (["LB", "CB", "LCB", "RCB", "RB", "LWB", "RWB"].includes(slot)) return "DF";
      if (["LW", "RW", "CF", "ST"].includes(slot)) return "FW";
      return "MF";
    };

    const sorted = [...eligiblePlayers].sort((a, b) => b.ovr - a.ovr);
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
  }, [eligiblePlayers, slots]);

  const activeLineup = useMemo(() => {
    const defaultOrder = [...startingXI, ...subs, ...reserves];
    if (!customOrder) return defaultOrder;
    const availableIds = new Set(eligiblePlayers.map((player) => player.id));
    const ordered = customOrder.filter((player) => availableIds.has(player.id));
    const orderedIds = new Set(ordered.map((player) => player.id));
    return [
      ...ordered,
      ...defaultOrder.filter((player) => !orderedIds.has(player.id)),
    ];
  }, [customOrder, eligiblePlayers, startingXI, subs, reserves]);

  const pitchXI = activeLineup.slice(0, 11);
  const pitchSubs = activeLineup.slice(11, 20);
  const pitchReserves = [
    ...activeLineup.slice(20),
    ...activeInjuries.map(({ player }) => player),
  ];
  const emptySubstituteSlots = Math.max(0, 9 - pitchSubs.length);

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
    if (!saveId || !clubId || !careerStartDate) {
      throw new Error("Player profile statistics require an active career.");
    }
    return (
      <PlayerProfileScreen
        player={profilePlayer}
        saveId={saveId}
        clubId={clubId}
        careerStartDate={careerStartDate}
        currentDate={currentDate}
        clubName={clubName}
        clubCountry={clubCountry}
        clubLeague={clubLeague}
        onBack={() => {
          setProfilePlayer(null);
          onProfileViewChange?.(false);
        }}
      />
    );
  }

  return (
    <div
      className={`flex ${readOnlyLineup ? "min-h-0 w-full" : "h-full"} flex-col gap-4`}
      onClick={() => contextMenu && setContextMenu(null)}
    >
      {activeInjuries.length > 0 && (
        <p
          role="status"
          className="rounded-menu border border-amber-500/30 bg-amber-500/5 p-2 text-xs text-amber-100"
        >
          <span>
            {(t.injuredPlayersMovedToReserves ??
              "Injured players moved to reserves") + ":"}
          </span>
          <span className="ml-2 inline-flex flex-wrap gap-2">
            {activeInjuries.map(({ player, injury }) => (
              <span
                key={injury.injuryId}
                className="inline-flex items-center gap-1 rounded bg-canvas/70 px-2 py-1"
              >
                <span className="relative inline-flex size-5 items-center justify-center">
                  {injuryIndicator(player.id)}
                </span>
                <span>{player.name}</span>
                {staminaIndicator(player.id)}
                <span>
                  · {(t.injuryDaysRemaining ?? "{days} days remaining").replace(
                    "{days}",
                    String(injury.daysRemaining)
                  )}
                </span>
              </span>
            ))}
          </span>
        </p>
      )}
      {/* Header + Sub-Tabs */}
      {!readOnlyLineup && (
      <section className="rounded-menu border border-hairline bg-surface p-4">
      {!onlyTeamInstructions && (<>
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
            {(() => {
              const assignedIds = pitchXI.filter((p): p is NonNullable<typeof p> => Boolean(p)).map((p) => p.id);
              const avgFit = getAverageFamiliarity(assignedIds);
              return (
                <span className="rounded-menu border border-hairline bg-elevated px-2.5 py-1 text-[11px] font-bold text-ink">
                  {tt.avgPlaystyleFit}: <span className="text-accent-bright">{avgFit}%</span>
                </span>
              );
            })()}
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
              className="cursor-pointer rounded-menu border border-accent bg-accent px-3.5 py-1.5 font-bold text-canvas hover:border-accent-bright hover:bg-accent-bright"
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
              className={`cursor-pointer rounded-menu border px-3 py-1.5 text-xs font-semibold transition-colors duration-100 ${
                subTab === tab.key
                  ? "border-accent bg-accent text-canvas"
                  : "border-hairline bg-elevated text-ink-muted hover:border-accent hover:text-ink"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </>)}
      </section>
      )}

      {/* Main Content */}
      {subTab === "pitch" && (
        <div className={`grid ${readOnlyLineup ? "" : "flex-1"} grid-cols-1 gap-4 xl:grid-cols-[1fr_340px]`}>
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
                      className="absolute z-10 flex -translate-x-1/2 -translate-y-1/2 cursor-pointer flex-col items-center opacity-80 transition-opacity duration-100 hover:opacity-100"
                    >
                      <svg viewBox="0 0 64 64" className="h-9 w-9" aria-hidden="true">
                        <path
                          d="M20 10 L26 14 C29 16 35 16 38 14 L44 10 L56 18 L51 30 L44 27 L44 54 L20 54 L20 27 L13 30 L8 18 Z"
                          fill="none"
                          stroke="var(--accent-bright)"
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
              const isSelected = !readOnlyLineup && selectedSlotIdx === idx;
              const isSwapActive = swapSourceIdx === idx;
              const pos = customCoords[idx] ?? { x: node.x, y: node.y };
              const shirtNum = assigned?.id.split("-")[1] ?? String(idx + 1);
              const badgeText =
                previewMode === "number" ? shirtNum : node.slot;
              const marker = (
                <>
                  <div className="relative flex items-center justify-center">
                    <svg
                      viewBox="0 0 64 64"
                      className={`h-10 w-10 ${
                        readOnlyLineup
                          ? ""
                          : `transition-transform duration-100 ${
                              isSwapActive
                                ? "scale-125 drop-shadow"
                                : isSelected
                                  ? "scale-110"
                                  : ""
                            }`
                      }`}
                      aria-hidden="true"
                    >
                      <path
                        d="M20 10 L26 14 C29 16 35 16 38 14 L44 10 L56 18 L51 30 L44 27 L44 54 L20 54 L20 27 L13 30 L8 18 Z"
                        fill={isSwapActive ? "var(--accent-bright)" : "var(--accent-primary)"}
                        stroke={isSwapActive || isSelected ? "#ffffff" : "#1f2630"}
                        strokeWidth="2.5"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <span className="tabular absolute text-[10px] font-extrabold text-canvas">
                      {badgeText}
                    </span>
                  </div>
                  <span className="max-w-[90px] truncate rounded bg-elevated/90 px-1.5 py-0.5 text-[10px] font-semibold text-ink">
                    {assigned ? assigned.name.split(" ").slice(-1)[0] : node.slot}
                  </span>
                </>
              );
              return readOnlyLineup ? (
                <div
                  key={`${formation}-${idx}`}
                  role="img"
                  aria-label={`${node.slot}: ${assigned?.name ?? tt.unassigned}`}
                  style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                  className="absolute z-10 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-0.5"
                >
                  {marker}
                </div>
              ) : (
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
                  {marker}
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
                  const marker = (
                    <>
                      <div className="relative flex items-center justify-center">
                        <svg viewBox="0 0 64 64" className={`h-12 w-12 ${readOnlyLineup ? "" : "drop-shadow"}`}>
                          <path
                            d="M20 10 L26 14 C29 16 35 16 38 14 L44 10 L56 18 L51 30 L44 27 L44 54 L20 54 L20 27 L13 30 L8 18 Z"
                            fill={isSwapActive ? "var(--accent-bright)" : "var(--accent-primary)"}
                            stroke={isSwapActive ? "#ffffff" : "#1f2630"}
                            strokeWidth="2.5"
                            strokeLinejoin="round"
                          />
                        </svg>
                        <span className="tabular absolute text-[10px] font-extrabold text-canvas">
                          {badgeText}
                        </span>
                      </div>
                      <span className="whitespace-nowrap rounded bg-elevated/90 px-1.5 py-0.5 text-[10px] font-semibold text-ink">
                        {p.name.split(" ").slice(-1)[0]}
                      </span>
                      {staminaIndicator(p.id)}
                    </>
                  );
                  return readOnlyLineup ? (
                    <div
                      key={p.id}
                      role="img"
                      aria-label={`${p.position}: ${p.name}`}
                      className="flex flex-col items-center gap-1 p-1"
                    >
                      {marker}
                    </div>
                  ) : (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleBenchSwap(p.id)}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        setContextMenu({ x: e.clientX, y: e.clientY, player: p });
                      }}
                      className={`flex cursor-pointer flex-col items-center gap-1 rounded-menu p-1 transition-colors duration-100 hover:bg-elevated/60 ${
                        isSwapActive ? "ring-2 ring-white bg-accent/20" : ""
                      }`}
                    >
                      {marker}
                    </button>
                  );
                })}
                {Array.from({ length: emptySubstituteSlots }, (_, index) => (
                  <div
                    key={`pitch-empty-sub-${index}`}
                    aria-hidden="true"
                    className="flex flex-col items-center gap-1 p-1 opacity-45"
                  >
                    <svg viewBox="0 0 64 64" className="h-12 w-12">
                      <path
                        d="M20 10 L26 14 C29 16 35 16 38 14 L44 10 L56 18 L51 30 L44 27 L44 54 L20 54 L20 27 L13 30 L8 18 Z"
                        fill="#334155"
                        stroke="#1f2630"
                        strokeWidth="2.5"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                ))}
              </div>
            </div>

            {!readOnlyLineup && (
              <div className="border-t border-hairline pt-3">
                <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                  {tt.reserves} ({pitchReserves.length})
                </div>
                <div className="grid grid-cols-6 gap-3">
                  {pitchReserves.map((p, rIdx) => {
                    const shirtNo = p.id.split("-")[1] ?? "—";
                    const badgeText =
                      previewMode === "number" ? shirtNo : p.position;
                    const isInjured = activeInjuries.some(
                      ({ player }) => player.id === p.id
                    );
                    const isSwapActive = swapSourceIdx === 20 + rIdx;
                    const marker = (
                      <>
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
                          <span className="tabular absolute text-[10px] font-extrabold text-canvas">
                            {badgeText}
                          </span>
                          {injuryIndicator(p.id)}
                        </div>
                        <span className="whitespace-nowrap rounded bg-elevated/90 px-1.5 py-0.5 text-[10px] font-semibold text-ink">
                          {p.name.split(" ").slice(-1)[0]}
                        </span>
                        {staminaIndicator(p.id)}
                      </>
                    );
                    if (isInjured) {
                      return (
                        <div
                          key={p.id}
                          aria-disabled="true"
                          className="flex flex-col items-center gap-1 p-1 opacity-70"
                        >
                          {marker}
                        </div>
                      );
                    }
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => handleBenchSwap(p.id)}
                        onContextMenu={(e) => {
                          e.preventDefault();
                          setContextMenu({
                            x: e.clientX,
                            y: e.clientY,
                            player: p,
                          });
                        }}
                        className={`flex cursor-pointer flex-col items-center gap-1 rounded-menu p-1 transition-colors duration-100 hover:bg-elevated/60 ${
                          isSwapActive ? "ring-2 ring-white bg-accent/20" : ""
                        }`}
                      >
                        {marker}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
          </div>

          {/* Right Side: Selected Role + Balance Meter + Bench */}
          <aside className="flex flex-col gap-3">
            {!readOnlyLineup && (
              <div className="rounded-menu border border-hairline bg-surface p-4 text-xs">
                <span className="block text-[10px] text-ink-muted">
                  {tt.selectedSlot} ({slots[selectedSlotIdx]?.slot})
                </span>
                <span className="block text-sm font-extrabold text-ink">
                  {pitchXI[selectedSlotIdx]?.name ?? tt.unassigned}
                </span>
                <span className="block text-[11px] text-accent-bright">
                  {slots[selectedSlotIdx]?.role}
                </span>
                {pitchXI[selectedSlotIdx] && (
                  <div className="mt-2 flex items-center justify-between border-t border-hairline pt-2 text-[11px]">
                    <span className="text-ink-muted">{tt.playstyleFit}</span>
                    <span className="tabular font-bold text-ink">
                      {getPlayerFamiliarity(pitchXI[selectedSlotIdx]!.id)}%
                    </span>
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-col gap-2 rounded-menu border border-hairline bg-surface p-4 text-xs">
              <span className="font-bold text-ink">{tt.balanceMeter}</span>
              {[
                { label: tt.balanceAttack, val: 78 },
                { label: tt.balanceControl, val: 82 },
                { label: tt.balanceDefend, val: 74 },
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
        <div className="flex flex-col gap-4">
          {/* Tactical Style Presets Bar */}
          <div className="rounded-menu border border-hairline bg-surface p-3 text-xs">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-bold uppercase tracking-wider text-ink-muted">
                {tacticTranslations.tacticalStylePresets ?? "Tactical Style Presets"}
              </span>
              <span className="rounded bg-elevated px-2 py-0.5 text-[11px] font-semibold text-accent-bright">
                {tacticTranslations.activeLabel ?? "Active"}: {activeStylePreset === "custom"
                  ? tacticTranslations.customModified ?? "Custom / Modified"
                  : presetLabel(activeStylePreset)}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {TACTICAL_PRESETS.map((preset) => {
                const isActive = activeStylePreset === preset.id;
                const isPending = pendingStylePreset?.id === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className={`cursor-pointer rounded-menu border px-3 py-1.5 font-semibold transition-colors duration-100 ${
                      isActive
                        ? "border-accent bg-accent text-canvas"
                        : isPending
                        ? "border-accent-bright bg-elevated text-accent-bright"
                        : "border-hairline bg-elevated text-ink-muted hover:border-accent hover:text-ink"
                    }`}
                  >
                    {presetLabel(preset.id)}
                  </button>
                );
              })}
              {activeStylePreset === "custom" && (
                <span className="rounded-menu border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 font-semibold text-amber-300">
                  {(tt as unknown as Record<string,string>).customModified ?? "Custom / Modified"}
                </span>
              )}
            </div>

            {pendingStylePreset && (
              <div className="mt-3 flex flex-col justify-between gap-3 rounded-menu border border-accent/40 bg-elevated p-3 md:flex-row md:items-center">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-ink">{presetLabel(pendingStylePreset.id)}</span>
                    <span className="rounded bg-surface px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                      {tacticTranslations[pendingStylePreset.familiarityDeltaKey] ?? ""}
                    </span>
                  </div>
                  <ul className="list-inside list-disc text-[11px] text-ink-muted">
                    {[
                      pendingStylePreset.id === "tiki-taka"
                        ? [(tt as unknown as Record<string,string>).presetTiki1, (tt as unknown as Record<string,string>).presetTiki2]
                        : pendingStylePreset.id === "gegenpress"
                        ? [(tt as unknown as Record<string,string>).presetGegenpress1, (tt as unknown as Record<string,string>).presetGegenpress2]
                        : pendingStylePreset.id === "vertical-tiki-taka"
                        ? [(tt as unknown as Record<string,string>).presetVertical1, (tt as unknown as Record<string,string>).presetVertical2]
                        : pendingStylePreset.id === "control-possession"
                        ? [(tt as unknown as Record<string,string>).presetControl1, (tt as unknown as Record<string,string>).presetControl2]
                        : pendingStylePreset.id === "direct-counter"
                        ? [(tt as unknown as Record<string,string>).presetDirect1, (tt as unknown as Record<string,string>).presetDirect2]
                        : [(tt as unknown as Record<string,string>).presetCatenaccio1, (tt as unknown as Record<string,string>).presetCatenaccio2],
                    ].flat().filter(Boolean).map((tItem) => (
                      <li key={tItem}>{tItem}</li>
                    ))}
                  </ul>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPendingStylePreset(null)}
                    className="cursor-pointer rounded-menu border border-hairline bg-surface px-3 py-1.5 font-semibold text-ink-muted hover:text-ink"
                  >
                    {tacticTranslations.cancel ?? "Cancel"}
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset(pendingStylePreset)}
                    className="cursor-pointer rounded-menu bg-accent px-3 py-1.5 font-semibold text-canvas hover:opacity-90"
                  >
                    {(tt as unknown as Record<string,string>).applyPreset ?? "Apply Preset"}
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-menu border border-hairline bg-surface p-4 text-xs">
            <h3 className="mb-3 font-bold text-accent-bright">{(tt as unknown as Record<string,string>).inPossession ?? "In Possession"}</h3>
            <div className="flex flex-col gap-3">
              <div>
                <span className="mb-1 block text-ink-muted">{(tt as unknown as Record<string,string>).attackingWidth ?? "Attacking Width"}</span>
                <CustomSelect
                  value={width}
                  onChange={(value) => setWidth(value)}
                  ariaLabel={(tt as unknown as Record<string,string>).attackingWidth ?? "Attacking Width"}
                  className="w-full"
                  menuWidthClass="w-full"
                  options={INSTRUCTION_OPTIONS.width.map((option) => ({
                    value: option,
                    label: localizedInstructionOption(option, tacticTranslations),
                  }))}
                />
              </div>
              <div>
                <span className="mb-1 block text-ink-muted">{(tt as unknown as Record<string,string>).tempo ?? "Tempo"}</span>
                <CustomSelect
                  value={tempo}
                  onChange={(value) => setTempo(value)}
                  ariaLabel={(tt as unknown as Record<string,string>).tempo ?? "Tempo"}
                  className="w-full"
                  menuWidthClass="w-full"
                  options={INSTRUCTION_OPTIONS.tempo.map((option) => ({
                    value: option,
                    label: localizedInstructionOption(option, tacticTranslations),
                  }))}
                />
              </div>
              <div>
                <span className="mb-1 block text-ink-muted">{(tt as unknown as Record<string,string>).passingDirectness ?? "Passing Directness"}</span>
                <CustomSelect
                  value={passing}
                  onChange={(value) => setPassing(value)}
                  ariaLabel={(tt as unknown as Record<string,string>).passingDirectness ?? "Passing Directness"}
                  className="w-full"
                  menuWidthClass="w-full"
                  options={INSTRUCTION_OPTIONS.passing.map((option) => ({
                    value: option,
                    label: localizedInstructionOption(option, tacticTranslations),
                  }))}
                />
              </div>
              <div>
                <span className="mb-1 block text-ink-muted">{(tt as unknown as Record<string,string>).buildUpDistribution ?? "Build-Up / Distribution"}</span>
                <CustomSelect
                  value={buildUp}
                  onChange={(value) => setBuildUp(value)}
                  ariaLabel={(tt as unknown as Record<string,string>).buildUpDistribution ?? "Build-Up"}
                  className="w-full"
                  menuWidthClass="w-full"
                  options={INSTRUCTION_OPTIONS.buildUp.map((option) => ({
                    value: option,
                    label: localizedInstructionOption(option, tacticTranslations),
                  }))}
                />
              </div>
              <div>
                <span className="mb-1 block text-ink-muted">{(tt as unknown as Record<string,string>).passingRisk ?? "Passing Focus / Risk"}</span>
                <div className="mb-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => { setWorkBallIntoBox(!workBallIntoBox); }}
                    className={`cursor-pointer rounded-menu border px-2.5 py-1.5 font-semibold ${
                      workBallIntoBox
                        ? "border-accent bg-accent text-canvas"
                        : "border-hairline bg-elevated text-ink-muted hover:border-accent"
                    }`}
                  >
                    {(tt as unknown as Record<string,string>).workBallIntoBox ?? "Work Ball Into Box"}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setShootOnSight(!shootOnSight); }}
                    className={`cursor-pointer rounded-menu border px-2.5 py-1.5 font-semibold ${
                      shootOnSight
                        ? "border-accent bg-accent text-canvas"
                        : "border-hairline bg-elevated text-ink-muted hover:border-accent"
                    }`}
                  >
                    {(tt as unknown as Record<string,string>).shootOnSight ?? "Shoot On Sight"}
                  </button>
                </div>
                <CustomSelect
                  value={creativity}
                  onChange={(value) => setCreativity(value)}
                  ariaLabel={(tt as unknown as Record<string,string>).passingRisk ?? "Passing Risk"}
                  className="w-full"
                  menuWidthClass="w-full"
                  options={INSTRUCTION_OPTIONS.creativity.map((option) => ({
                    value: option,
                    label: localizedInstructionOption(option, tacticTranslations),
                  }))}
                />
              </div>
              <div>
                <span className="mb-1 block text-ink-muted">{(tt as unknown as Record<string,string>).attackingArea ?? "Attacking Area"}</span>
                <div className="grid grid-cols-2 gap-2">
                  <CustomSelect
                    value={attackingArea}
                    onChange={(value) => setAttackingArea(value)}
                    ariaLabel={(tt as unknown as Record<string,string>).attackingArea ?? "Attacking Area"}
                    className="w-full"
                    menuWidthClass="w-full"
                    options={INSTRUCTION_OPTIONS.attackingArea.map((option) => ({
                      value: option,
                      label: localizedInstructionOption(option, tacticTranslations),
                    }))}
                  />
                  <CustomSelect
                    value={flankRun}
                    onChange={(value) => setFlankRun(value)}
                    ariaLabel={(tt as unknown as Record<string,string>).flankRun ?? "Flank Run"}
                    className="w-full"
                    menuWidthClass="w-full"
                    options={INSTRUCTION_OPTIONS.flankRun.map((option) => ({
                      value: option,
                      label: localizedInstructionOption(option, tacticTranslations),
                    }))}
                  />
                </div>
              </div>
              <div>
                <span className="mb-1 block text-ink-muted">{(tt as unknown as Record<string,string>).finalThirdDelivery ?? "Final Third Delivery"}</span>
                <CustomSelect
                  value={finalThirdDelivery}
                  onChange={(value) => setFinalThirdDelivery(value)}
                  ariaLabel={(tt as unknown as Record<string,string>).finalThirdDelivery ?? "Final Third Delivery"}
                  className="w-full"
                  menuWidthClass="w-full"
                  options={INSTRUCTION_OPTIONS.finalThirdDelivery.map((option) => ({
                    value: option,
                    label: localizedInstructionOption(option, tacticTranslations),
                  }))}
                />
              </div>
            </div>
          </div>

          <div className="rounded-menu border border-hairline bg-surface p-4 text-xs">
            <h3 className="mb-3 font-bold text-accent-bright">{tt.transition}</h3>
            <div>
              <span className="mb-1 block text-ink-muted">{tt.whenPossessionLost}</span>
              <CustomSelect
                value={pressing}
                onChange={(value) => setPressing(value)}
                ariaLabel={tt.whenPossessionLost}
                className="w-full"
                menuWidthClass="w-full"
                options={INSTRUCTION_OPTIONS.pressing.map((option) => ({
                  value: option,
                  label: localizedInstructionOption(option, tacticTranslations),
                }))}
              />
            </div>
            <div className="mt-3">
              <span className="mb-1 block text-ink-muted">{tt.whenPossessionWon}</span>
              <CustomSelect
                value={transitionWin}
                onChange={(value) => updateTeamInstructions({ transitionWin: value })}
                ariaLabel={tt.whenPossessionWon}
                className="w-full"
                menuWidthClass="w-full"
                options={INSTRUCTION_OPTIONS.transitionWin.map((option) => ({
                  value: option,
                  label: localizedInstructionOption(option, tacticTranslations),
                }))}
              />
            </div>
          </div>

          <div className="rounded-menu border border-hairline bg-surface p-4 text-xs">
            <h3 className="mb-3 font-bold text-accent-bright">{tt.outOfPossession}</h3>
            <div>
              <span className="mb-1 block text-ink-muted">{tt.defensiveLine}</span>
              <CustomSelect
                value={defLine}
                onChange={(value) => setDefLine(value)}
                ariaLabel={tt.defensiveLine}
                className="w-full"
                menuWidthClass="w-full"
                options={INSTRUCTION_OPTIONS.defLine.map((option) => ({
                  value: option,
                  label: localizedInstructionOption(option, tacticTranslations),
                }))}
              />
            </div>
            <div className="mt-3">
              <span className="mb-1 block text-ink-muted">{tt.defendingBlock}</span>
              <CustomSelect
                value={defendingBlock}
                onChange={(value) => setDefendingBlock(value)}
                ariaLabel={tt.defendingBlock}
                className="w-full"
                menuWidthClass="w-full"
                options={INSTRUCTION_OPTIONS.defendingBlock.map((option) => ({
                  value: option,
                  label: localizedInstructionOption(option, tacticTranslations),
                }))}
              />
            </div>
          </div>
          </div>
        </div>
      )}

      {subTab === "player" && (
        <div className="flex flex-col gap-3">
          {/* Interactive 2D Pitch for Player Roles (Right-click player for role options) */}
          <div className="relative flex min-h-[430px] w-full flex-col justify-between overflow-hidden rounded-menu border border-hairline bg-surface p-5">
            <div className="mx-auto h-14 w-44 border border-t-0 border-hairline" />
            <div className="border-t border-dashed border-hairline" />
            <div className="mx-auto h-20 w-20 rounded-full border border-hairline" />
            <div className="mx-auto h-14 w-44 border border-b-0 border-hairline" />

            {slots.map((node, idx) => {
              const assigned = pitchXI[idx];
              const isSelected = selectedSlotIdx === idx;
              const pos = customCoords[idx] ?? { x: node.x, y: node.y };
              const shirtNum = assigned?.id.split("-")[1] ?? String(idx + 1);
              const badgeText = previewMode === "number" ? shirtNum : node.slot;
              const activeRole = playerRoles[idx];
              return (
                <button
                  key={`role-${formation}-${idx}`}
                  type="button"
                  onClick={() => setSelectedSlotIdx(idx)}
                  onContextMenu={(e) => {
                    if (!assigned) return;
                    e.preventDefault();
                    setContextMenu({
                      x: e.clientX,
                      y: e.clientY,
                      player: assigned,
                      slotIdx: idx,
                      slotName: node.slot,
                      mode: "role",
                    });
                  }}
                  style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                  className="absolute z-10 flex -translate-x-1/2 -translate-y-1/2 cursor-pointer flex-col items-center gap-0.5"
                >
                  <div className="relative flex items-center justify-center">
                    <svg
                      viewBox="0 0 64 64"
                      className={`h-10 w-10 transition-transform duration-100 ${
                        isSelected ? "scale-110" : ""
                      }`}
                      aria-hidden="true"
                    >
                      <path
                        d="M20 10 L26 14 C29 16 35 16 38 14 L44 10 L56 18 L51 30 L44 27 L44 54 L20 54 L20 27 L13 30 L8 18 Z"
                        fill="var(--accent-primary)"
                        stroke={isSelected ? "#ffffff" : "#1f2630"}
                        strokeWidth="2.5"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <span className="tabular absolute text-[10px] font-extrabold text-canvas">
                      {badgeText}
                    </span>
                  </div>
                  <span className="max-w-[90px] truncate rounded bg-elevated/90 px-1.5 py-0.5 text-[10px] font-semibold text-ink">
                    {assigned ? assigned.name.split(" ").slice(-1)[0] : node.slot}
                  </span>
                  {activeRole && (
                    <span className="max-w-[120px] truncate rounded bg-accent/90 px-1.5 py-0.5 text-[9px] font-semibold text-canvas">
                      {localizedRole(activeRole, tacticTranslations)}
                    </span>
                  )}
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
                      className={`flex cursor-pointer flex-col items-center gap-1 rounded-menu p-1 transition-colors duration-100 hover:bg-elevated/60 ${
                        isSwapActive ? "ring-2 ring-white bg-accent/20" : ""
                      }`}
                    >
                      <div className="relative flex items-center justify-center">
                        <svg viewBox="0 0 64 64" className="h-12 w-12 drop-shadow">
                          <path
                            d="M20 10 L26 14 C29 16 35 16 38 14 L44 10 L56 18 L51 30 L44 27 L44 54 L20 54 L20 27 L13 30 L8 18 Z"
                            fill={isSwapActive ? "var(--accent-bright)" : "var(--accent-primary)"}
                            stroke={isSwapActive ? "#ffffff" : "#1f2630"}
                            strokeWidth="2.5"
                            strokeLinejoin="round"
                          />
                        </svg>
                        <span className="tabular absolute text-[10px] font-extrabold text-canvas">
                          {badgeText}
                        </span>
                      </div>
                      <span className="whitespace-nowrap rounded bg-elevated/90 px-1.5 py-0.5 text-[10px] font-semibold text-ink">
                        {p.name.split(" ").slice(-1)[0]}
                      </span>
                    </button>
                  );
                })}
                {Array.from({ length: emptySubstituteSlots }, (_, index) => (
                  <div
                    key={`empty-sub-${index}`}
                    aria-hidden="true"
                    className="flex flex-col items-center gap-1 p-1 opacity-45"
                  >
                    <svg viewBox="0 0 64 64" className="h-12 w-12">
                      <path
                        d="M20 10 L26 14 C29 16 35 16 38 14 L44 10 L56 18 L51 30 L44 27 L44 54 L20 54 L20 27 L13 30 L8 18 Z"
                        fill="#334155"
                        stroke="#1f2630"
                        strokeWidth="2.5"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                ))}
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
                  const isInjured = activeInjuries.some(
                    ({ player }) => player.id === p.id
                  );
                  const isSwapActive = swapSourceIdx === 20 + rIdx;
                  const marker = (
                    <>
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
                        <span className="tabular absolute text-[10px] font-extrabold text-canvas">
                          {badgeText}
                        </span>
                        {injuryIndicator(p.id)}
                      </div>
                      <span className="whitespace-nowrap rounded bg-elevated/90 px-1.5 py-0.5 text-[10px] font-semibold text-ink">
                        {p.name.split(" ").slice(-1)[0]}
                      </span>
                    </>
                  );
                  if (isInjured) {
                    return (
                      <div
                        key={p.id}
                        aria-disabled="true"
                        className="flex flex-col items-center gap-1 p-1 opacity-70"
                      >
                        {marker}
                      </div>
                    );
                  }
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleBenchSwap(p.id)}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        setContextMenu({ x: e.clientX, y: e.clientY, player: p });
                      }}
                      className={`flex cursor-pointer flex-col items-center gap-1 rounded-menu p-1 transition-colors duration-100 hover:bg-elevated/60 ${
                        isSwapActive ? "ring-2 ring-white bg-accent/20" : ""
                      }`}
                    >
                      {marker}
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
            <span className="block text-[10px] text-ink-muted">{(tt as unknown as Record<string,string>).penaltyTaker ?? "Penalty Taker"}</span>
            <span className="font-bold text-ink">
              {startingXI[10]?.name ?? ((tt as unknown as Record<string,string>).striker ?? "Striker")}
            </span>
          </div>
          <div className="rounded-menu border border-hairline bg-surface p-4">
            <span className="block text-[10px] text-ink-muted">{(tt as unknown as Record<string,string>).cornersFreeKicks ?? "Corners & Free Kicks"}</span>
            <span className="font-bold text-ink">
              {startingXI[8]?.name ?? ((tt as unknown as Record<string,string>).attackingMid ?? "Attacking Mid")}
            </span>
          </div>
          <div className="rounded-menu border border-hairline bg-surface p-4">
            <span className="block text-[10px] text-ink-muted">{(tt as unknown as Record<string,string>).cornerRoutine ?? "Corner Routine"}</span>
            <span className="font-bold text-accent-bright">{(tt as unknown as Record<string,string>).nearPostOverload ?? "Near Post Overload"}</span>
          </div>
        </div>
      )}

      {subTab === "analysis" && (
        <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
          <div className="rounded-menu border border-hairline bg-surface p-4">
            <span className="block text-[10px] text-ink-muted">
              {(tt as unknown as Record<string,string>).tacticalFamiliarity ?? "Tactical Familiarity"}
            </span>
            <span className="tabular text-lg font-extrabold text-accent-bright">
              86% {(tt as unknown as Record<string,string>).accomplished ?? "Accomplished"}
            </span>
          </div>
          <div className="rounded-menu border border-hairline bg-surface p-4">
            <span className="block text-[10px] text-ink-muted">
              {(tt as unknown as Record<string,string>).spaceVulnerability ?? "Space / Vulnerability Note"}
            </span>
            <span className="font-semibold text-amber-300">
              {(tt as unknown as Record<string,string>).wingbackVulnerability ?? "Watch space behind advancing Wing-Backs on transitions."}
            </span>
          </div>
        </div>
      )}

      {subTab === "presets" && (
        <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
          {[
            { id: "mainPlan", label: tacticTranslations.mainPlan ?? "Main Plan" },
            { id: "awayLowBlock", label: tacticTranslations.awayLowBlock ?? "Away Low Block" },
            { id: "chasingGoal", label: tacticTranslations.chasingGoal ?? "Chasing Goal" },
            { id: "timeWasting", label: tacticTranslations.timeWasting ?? "Time-Wasting" },
          ].map(
            (preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => setActivePreset(preset.id)}
                className={`cursor-pointer rounded-menu border p-4 text-left font-bold ${
                  activePreset === preset.id
                    ? "border-accent-bright bg-elevated text-accent-bright ring-1 ring-accent-bright"
                    : "border-hairline bg-surface text-ink hover:border-accent"
                }`}
              >
                {preset.label}
              </button>
            )
          )}
        </div>
      )}

      {contextMenu && (
        <div
          style={{ left: contextMenu.x, top: contextMenu.y }}
          className="fixed z-50 w-60 rounded-menu border border-hairline bg-surface p-1.5 text-xs shadow-lg"
        >
          <div className="border-b border-hairline px-2.5 py-1.5 font-bold text-accent-bright">
            {contextMenu.player.name}
            {contextMenu.slotName ? ` (${contextMenu.slotName})` : ""}
          </div>
          {contextMenu.mode === "role" && contextMenu.slotIdx !== undefined ? (
            <div className="mt-1 flex flex-col gap-0.5">
              {getRolesForSlot(contextMenu.slotName ?? contextMenu.player.position).map((role) => {
                const isActive = playerRoles[contextMenu.slotIdx!] === role;
                return (
                  <button
                    key={role}
                    type="button"
                    onClick={() => {
                      setPlayerRoles((prev) => ({
                        ...prev,
                        [contextMenu.slotIdx!]: role,
                      }));
                      setContextMenu(null);
                    }}
                    className={`w-full cursor-pointer rounded px-2.5 py-1.5 text-left transition-colors duration-100 ${
                      isActive
                        ? "bg-accent font-semibold text-canvas"
                        : "text-ink hover:bg-elevated"
                    }`}
                  >
                    {localizedRole(role, tacticTranslations)}
                  </button>
                );
              })}
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setProfilePlayer(contextMenu.player);
                  onProfileViewChange?.(true);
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
            </>
          )}
        </div>
      )}
    </div>
  );
}
