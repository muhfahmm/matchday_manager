import type { PlayerRow } from "../4career-hub/home/HomeTab";

export interface FormationSlot {
  slot: string;
  /** Kedalaman dari gawang sendiri: 0 (kiper) → 100 (striker) */
  d: number;
  /** Posisi melebar: 0 (kiri) → 100 (kanan) */
  y: number;
}

export interface LineupEntry {
  slot: FormationSlot;
  player: PlayerRow;
  shirt: string;
  isCaptain: boolean;
}

export interface TeamLineup {
  formation: string;
  starters: LineupEntry[];
  substitutes: { player: PlayerRow; shirt: string }[];
}

export const MATCH_FORMATIONS: Record<string, FormationSlot[]> = {
  "4-3-3": [
    { slot: "GK", d: 4, y: 50 },
    { slot: "LB", d: 22, y: 12 },
    { slot: "LCB", d: 20, y: 37 },
    { slot: "RCB", d: 20, y: 63 },
    { slot: "RB", d: 22, y: 88 },
    { slot: "CM", d: 46, y: 30 },
    { slot: "CDM", d: 40, y: 50 },
    { slot: "CM", d: 46, y: 70 },
    { slot: "LW", d: 78, y: 14 },
    { slot: "ST", d: 88, y: 50 },
    { slot: "RW", d: 78, y: 86 },
  ],
  "4-2-3-1": [
    { slot: "GK", d: 4, y: 50 },
    { slot: "LB", d: 22, y: 12 },
    { slot: "LCB", d: 20, y: 37 },
    { slot: "RCB", d: 20, y: 63 },
    { slot: "RB", d: 22, y: 88 },
    { slot: "CDM", d: 40, y: 37 },
    { slot: "CDM", d: 40, y: 63 },
    { slot: "LW", d: 66, y: 14 },
    { slot: "CAM", d: 66, y: 50 },
    { slot: "RW", d: 66, y: 86 },
    { slot: "ST", d: 88, y: 50 },
  ],
  "4-4-2": [
    { slot: "GK", d: 4, y: 50 },
    { slot: "LB", d: 22, y: 12 },
    { slot: "LCB", d: 20, y: 37 },
    { slot: "RCB", d: 20, y: 63 },
    { slot: "RB", d: 22, y: 88 },
    { slot: "LM", d: 52, y: 12 },
    { slot: "CM", d: 46, y: 38 },
    { slot: "CM", d: 46, y: 62 },
    { slot: "RM", d: 52, y: 88 },
    { slot: "ST", d: 84, y: 38 },
    { slot: "ST", d: 84, y: 62 },
  ],
};

const SLOT_FAMILY: Record<string, string[]> = {
  GK: ["GK"],
  LB: ["LB", "LWB"],
  RB: ["RB", "RWB"],
  LCB: ["CB", "LCB", "RCB"],
  RCB: ["CB", "RCB", "LCB"],
  CB: ["CB", "LCB", "RCB"],
  CDM: ["CDM", "CM"],
  CM: ["CM", "CDM", "CAM"],
  CAM: ["CAM", "CM", "CF"],
  LM: ["LM", "LW"],
  RM: ["RM", "RW"],
  LW: ["LW", "LM"],
  RW: ["RW", "RM"],
  ST: ["ST", "CF"],
};

function positionsOf(p: PlayerRow): string[] {
  return [
    p.primary_position ?? p.position,
    p.secondary_position,
    p.tertiary_position,
  ].filter((x): x is string => Boolean(x));
}

export function isPlayerCompatibleWithSlot(
  player: PlayerRow,
  slot: FormationSlot
): boolean {
  const family = SLOT_FAMILY[slot.slot] ?? [slot.slot];
  return positionsOf(player).some((position) => family.includes(position));
}

export function shirtOf(p: PlayerRow, fallbackIdx: number): string {
  const raw = p.id.split("-")[1];
  return raw ?? String(fallbackIdx + 1);
}

export function displayName(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0];
  return `${parts[0][0]}. ${parts.slice(-1)[0]}`;
}

export function buildLineup(
  players: PlayerRow[],
  formationKey: string
): TeamLineup {
  const formation = MATCH_FORMATIONS[formationKey] ? formationKey : "4-3-3";
  const slots = MATCH_FORMATIONS[formation];
  const pool = [...players].sort((a, b) => b.ovr - a.ovr);
  const used = new Set<string>();
  const starters: LineupEntry[] = [];

  slots.forEach((slot, idx) => {
    const family = SLOT_FAMILY[slot.slot] ?? [slot.slot];
    const candidates = pool.filter(
      (p) => !used.has(p.id) && positionsOf(p).some((pos) => family.includes(pos))
    );
    candidates.sort((a, b) => {
      const aPrimary = family.includes(a.primary_position ?? a.position) ? 1 : 0;
      const bPrimary = family.includes(b.primary_position ?? b.position) ? 1 : 0;
      if (aPrimary !== bPrimary) return bPrimary - aPrimary;
      return b.ovr - a.ovr;
    });
    let chosen: PlayerRow | undefined = candidates[0];
    if (!chosen) {
      chosen = pool.find(
        (p) => !used.has(p.id) && (slot.slot === "GK" || positionsOf(p)[0] !== "GK")
      );
    }
    if (!chosen) return;
    used.add(chosen.id);
    starters.push({
      slot,
      player: chosen,
      shirt: shirtOf(chosen, idx),
      isCaptain: false,
    });
  });

  if (starters.length > 0) {
    const captain = starters.reduce((best, cur) =>
      cur.player.ovr > best.player.ovr ? cur : best
    );
    captain.isCaptain = true;
  }

  const substitutes = pool
    .filter((p) => !used.has(p.id))
    .slice(0, 12)
    .map((p, i) => ({ player: p, shirt: shirtOf(p, 11 + i) }));

  return { formation, starters, substitutes };
}

/** Cadangan palsu bila data pemain lawan belum ada di database. */
export function placeholderSquad(clubKey: string): PlayerRow[] {
  const layout = [
    "GK", "LB", "CB", "CB", "RB", "CDM", "CM", "CM", "LW", "ST", "RW",
    "GK", "CB", "CM", "CAM", "ST", "LW", "RB",
  ];
  return layout.map((pos, i) => ({
    id: `${clubKey}-${String(i + 1).padStart(2, "0")}`,
    name: `Player ${i + 1}`,
    nationality: "",
    nationality_iso: "",
    position: pos,
    primary_position: pos,
    secondary_position: null,
    tertiary_position: null,
    age: 25,
    ovr: 70 - (i > 10 ? 5 : 0),
    pot: 72,
    wage: 0,
  }));
}

export function normalizeClub(name: string): string {
  return name
    .toLowerCase()
    .replace(/manchester/g, "man")
    .replace(/nottingham/g, "nott'm")
    .replace(/wolverhampton.*/g, "wolves")
    .replace(/tottenham.*/g, "tottenham")
    .replace(/brighton.*/g, "brighton")
    .replace(/west ham.*/g, "west ham")
    .replace(/newcastle.*/g, "newcastle")
    .trim();
}
