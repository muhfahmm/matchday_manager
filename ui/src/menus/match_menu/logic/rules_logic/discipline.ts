import type { MatchSimState, PlayerSimState } from "../simTypes";
import type { CardKind } from "./ruleTypes";

const MATCH_MINUTES_PER_CARD = 0.5;

/** Mengeluarkan pemain; jika kiper, pemain terdalam menggantikan perannya. */
function sendOff(state: MatchSimState, player: PlayerSimState): void {
  state.rules.sentOff = [...state.rules.sentOff, player];
  state.players = state.players.filter((p) => p.id !== player.id);
  if (state.ball.ownerId === player.id) state.ball = { ...state.ball, ownerId: null };
  if (player.role !== "GK") return;
  const stand = state.players
    .filter((p) => p.teamIndex === player.teamIndex)
    .sort((a, b) => Math.abs(a.basePos.x - player.basePos.x) - Math.abs(b.basePos.x - player.basePos.x))[0];
  if (!stand) return;
  state.players = state.players.map((p) =>
    p.id === stand.id ? { ...p, role: "GK" as const, basePos: player.basePos } : p
  );
}

export function showCard(state: MatchSimState, player: PlayerSimState, isDirectRed: boolean): CardKind {
  const yellows = state.rules.yellowCards[player.id] ?? 0;
  const kind: CardKind = isDirectRed ? "DirectRed" : yellows >= 1 ? "SecondYellow" : "Yellow";
  if (!isDirectRed) state.rules.yellowCards = { ...state.rules.yellowCards, [player.id]: yellows + 1 };
  state.rules.stoppage += MATCH_MINUTES_PER_CARD;
  state.events.push({ type: "card", playerId: player.id, kind });
  if (kind !== "Yellow") sendOff(state, player);
  return kind;
}

export interface DisciplineRecord {
  playerId: string;
  competitionScope: string;
  yellowCardsSeason: number;
  suspensionMatchesRemaining: number;
}

/** Akumulasi lintas laga. Murni agar lapisan SQLite cukup menyimpan hasilnya. */
export function applyMatchCards(
  record: DisciplineRecord,
  cards: CardKind[],
  banThreshold: number
): DisciplineRecord {
  let { yellowCardsSeason, suspensionMatchesRemaining } = record;
  if (cards.includes("SecondYellow") || cards.includes("DirectRed")) {
    suspensionMatchesRemaining += 1;
  } else if (cards.includes("Yellow")) {
    // Dua kuning dalam satu laga tidak ikut dihitung ke akumulasi musim
    yellowCardsSeason += 1;
    if (banThreshold > 0 && yellowCardsSeason % banThreshold === 0) suspensionMatchesRemaining += 1;
  }
  return { ...record, yellowCardsSeason, suspensionMatchesRemaining };
}
