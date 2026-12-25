// /match_menu/logic/ratingMemory.ts
import type { MatchSimState, PlayerRole, TeamIndex } from "./simTypes";
import { distance, toDepth } from "./simMath";

export interface PlayerTally {
  goals: number;
  ownGoals: number;
  assists: number;
  teamGoals: number;
  teamConceded: number;
  saves: number;
  tackles: number;
  interceptions: number;
  shots: number;
  passesCompleted: number;
  passesLost: number;
  fouls: number;
  yellowCards: number;
  redCards: number;
  blunders: number;
  /** Meter yang ditempuh dan detik simulasi selama pemain berada di lapangan. */
  distance: number;
  seconds: number;
  isKeeper: boolean;
  isDefender: boolean;
  role: PlayerRole;
  microScore: number;
}

interface PendingPass {
  playerId: string;
  teamIndex: TeamIndex;
  depth: number;
  pressed: boolean;
}

interface RatingMemory {
  tallies: Map<string, PlayerTally>;
  lastPos: Map<string, { x: number; y: number }>;
  pendingPass: PendingPass | null;
  lastPasser: { playerId: string; teamIndex: TeamIndex } | null;
  lastTurnover: { playerId: string; teamIndex: TeamIndex; at: number } | null;
  lastOwnerId: string | null;
  recordedUntil: number;
}

/** Lompatan lebih jauh dari ini dalam satu tick adalah penempatan ulang, bukan lari. */
const TELEPORT_METERS = 1.5;

const memories = new WeakMap<object, RatingMemory>();

const emptyTally = (): PlayerTally => ({
  goals: 0, ownGoals: 0, assists: 0, teamGoals: 0, teamConceded: 0,
  saves: 0, tackles: 0, interceptions: 0, shots: 0,
  passesCompleted: 0, passesLost: 0, fouls: 0, yellowCards: 0, redCards: 0, blunders: 0,
  distance: 0, seconds: 0, isKeeper: false, isDefender: false, role: "MF", microScore: 0,
});

function tallyOf(memory: RatingMemory, playerId: string): PlayerTally {
  let tally = memory.tallies.get(playerId);
  if (!tally) {
    tally = emptyTally();
    memory.tallies.set(playerId, tally);
  }
  return tally;
}

export function ratingTallies(matchKey: object): ReadonlyMap<string, PlayerTally> {
  return memories.get(matchKey)?.tallies ?? new Map();
}

/** Panggil sekali di akhir setiap tick. Tick yang dieksekusi ulang tidak dihitung dua kali. */
export function recordMatchTick(state: MatchSimState): void {
  let memory = memories.get(state.memoryKey);
  if (!memory) {
    memory = { tallies: new Map(), lastPos: new Map(), pendingPass: null, lastPasser: null, lastTurnover: null, lastOwnerId: null, recordedUntil: 0 };
    memories.set(state.memoryKey, memory);
  }
  const elapsed = state.elapsedSeconds - memory.recordedUntil;
  if (elapsed <= 0) return;
  memory.recordedUntil = state.elapsedSeconds;

  for (const player of state.players) {
    const tally = tallyOf(memory, player.id);
    tally.isKeeper = player.role === "GK";
    tally.isDefender = player.role === "DF";
    tally.role = player.role;
    tally.seconds += elapsed;
    const last = memory.lastPos.get(player.id);
    if (last) {
      const moved = Math.hypot(player.pos.x - last.x, player.pos.y - last.y);
      if (moved <= TELEPORT_METERS) tally.distance += moved;
    }
    memory.lastPos.set(player.id, { x: player.pos.x, y: player.pos.y });
  }

  for (const event of state.events) {
    const data = event as unknown as Record<string, unknown>;
    const type = String(data.type);
    const id = data.playerId ?? data.offenderId ?? data.scorerId;
    if (typeof id !== "string") continue;
    const tally = tallyOf(memory, id);
    if (type === "goal") {
      const scorer = state.players.find((p) => p.id === id);
      const scoringTeam = (data.teamIndex as TeamIndex | undefined) ?? scorer?.teamIndex;
      if (scorer && scoringTeam !== undefined && scorer.teamIndex !== scoringTeam) {
        tally.ownGoals++;
      } else {
        tally.goals++;
        if (memory.lastPasser && memory.lastPasser.playerId !== id && memory.lastPasser.teamIndex === scoringTeam) {
          tallyOf(memory, memory.lastPasser.playerId).assists++;
        }
      }
      if (scoringTeam !== undefined) {
        for (const p of state.players) {
          const pt = tallyOf(memory, p.id);
          if (p.teamIndex === scoringTeam) pt.teamGoals++;
          else pt.teamConceded++;
        }
      }
      memory.lastPasser = null;
    } else if (type === "save") {
      tally.saves++;
      tally.microScore += 0.12;
    } else if (type === "tackle" || type === "interception") {
      if (type === "tackle") {
        tally.tackles++;
        if (memory.lastOwnerId && memory.lastOwnerId !== id) {
          tallyOf(memory, memory.lastOwnerId).microScore -= 0.12;
        }
      } else tally.interceptions++;
      const actor = state.players.find((p) => p.id === id);
      const inDangerZone = actor ? toDepth(actor.pos.x, actor.teamIndex) < 30 : false;
      tally.microScore += inDangerZone ? 0.08 : 0.04;
    } else if (type === "foul") {
      tally.fouls++;
      const actor = state.players.find((p) => p.id === id);
      const inDangerZone = actor ? toDepth(actor.pos.x, actor.teamIndex) < 28 : false;
      tally.microScore -= inDangerZone ? 0.1 : 0.04;
    } else if (type === "offside") {
      tally.microScore -= 0.06;
    } else if (type === "card") {
      // Nama field warna tidak diasumsikan: cukup cari nilai "red".
      if (Object.values(data).includes("red")) tally.redCards++;
      else tally.yellowCards++;
    } else if (type === "shot") {
      tally.shots++;
      const shooter = state.players.find((p) => p.id === id);
      const inBox = shooter ? toDepth(shooter.pos.x, shooter.teamIndex) >= 88 : false;
      tally.microScore += inBox ? 0.05 : 0.02;
      if (
        shooter &&
        memory.lastTurnover &&
        memory.lastTurnover.teamIndex !== shooter.teamIndex &&
        state.elapsedSeconds - memory.lastTurnover.at <= 5
      ) {
        tallyOf(memory, memory.lastTurnover.playerId).blunders++;
        memory.lastTurnover = null;
      }
      memory.pendingPass = null;
    } else if (type === "pass") {
      const passer = state.players.find((p) => p.id === id);
      if (passer) {
        const pressed = state.players.some(
          (o) => o.teamIndex !== passer.teamIndex && distance(o.pos, passer.pos) < 5
        );
        memory.pendingPass = {
          playerId: id,
          teamIndex: passer.teamIndex,
          depth: toDepth(passer.pos.x, passer.teamIndex),
          pressed,
        };
      } else {
        memory.pendingPass = null;
      }
    }
  }

  // Operan dinilai dari siapa yang kemudian menguasai bola, bukan saat ditendang.
  const pending = memory.pendingPass;
  if (!pending) return;
  const owner = state.players.find((p) => p.id === state.ball.ownerId);
  const restart = state.rules.restart;
  if (owner && owner.id !== pending.playerId) {
    const tally = tallyOf(memory, pending.playerId);
    if (owner.teamIndex === pending.teamIndex) {
      tally.passesCompleted++;
      memory.lastPasser = { playerId: pending.playerId, teamIndex: pending.teamIndex };
      const underPressBonus = pending.pressed ? 0.03 : 0.015;
      const ownThirdBonus = pending.depth < 35 && pending.pressed ? 0.02 : 0;
      tally.microScore += underPressBonus + ownThirdBonus;
    } else {
      tally.passesLost++;
      const dangerPenalty = pending.depth < 35 ? 0.09 : pending.depth < 65 ? 0.05 : 0.02;
      tally.microScore -= dangerPenalty;
      if (pending.depth < 35) {
        memory.lastTurnover = { playerId: pending.playerId, teamIndex: pending.teamIndex, at: state.elapsedSeconds };
      }
    }
    memory.pendingPass = null;
  } else if (restart) {
    if (restart.teamIndex !== pending.teamIndex) {
      const tally = tallyOf(memory, pending.playerId);
      tally.passesLost++;
      tally.microScore -= pending.depth < 35 ? 0.07 : 0.03;
    }
    memory.pendingPass = null;
  }
  memory.lastOwnerId = state.ball.ownerId;
}
