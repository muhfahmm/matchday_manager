import type { MatchSimState, TeamIndex } from "../simTypes";

const EXTRA_TIME_BONUS_SUBS = 1;
const SUB_STOPPAGE_MINUTES = 0.5;

export type SubstitutionError =
  | "NOT_STOPPAGE" | "NO_SUBS_LEFT" | "NO_WINDOWS_LEFT" | "PLAYER_NOT_ON_PITCH" | "PLAYER_NOT_ELIGIBLE";

export interface SubstitutionResult {
  state: MatchSimState;
  error: SubstitutionError | null;
}

/** Pemanggil menyertakan daftar cadangan resmi agar id dari luar tidak bisa dimasukkan. */
export function substitute(
  state: MatchSimState,
  teamIndex: TeamIndex,
  outId: string,
  inId: string,
  benchIds: string[]
): SubstitutionResult {
  const { rules } = state;
  const fail = (error: SubstitutionError): SubstitutionResult => ({ state, error });
  const isStoppage = rules.phase === "SetPiece" || rules.phase === "HalfTime";
  if (!isStoppage) return fail("NOT_STOPPAGE");

  const isExtraTime = rules.period >= 3;
  const maxSubs = rules.config.maxSubs + (isExtraTime ? EXTRA_TIME_BONUS_SUBS : 0);
  if (rules.subsUsed[teamIndex] >= maxSubs) return fail("NO_SUBS_LEFT");

  const usesWindow = rules.phase !== "HalfTime" && rules.lastWindowStoppage[teamIndex] !== rules.stoppageId;
  const maxWindows = rules.config.subWindows + (isExtraTime ? EXTRA_TIME_BONUS_SUBS : 0);
  if (usesWindow && rules.windowsUsed[teamIndex] >= maxWindows) return fail("NO_WINDOWS_LEFT");

  const leaving = state.players.find((p) => p.id === outId && p.teamIndex === teamIndex);
  if (!leaving) return fail("PLAYER_NOT_ON_PITCH");
  const isUsed =
    state.players.some((p) => p.id === inId) ||
    rules.substitutedOut.includes(inId) ||
    rules.sentOff.some((p) => p.id === inId);
  if (!benchIds.slice(0, rules.config.benchSize).includes(inId) || isUsed) return fail("PLAYER_NOT_ELIGIBLE");

  const bump = (values: [number, number]): [number, number] =>
    teamIndex === 0 ? [values[0] + 1, values[1]] : [values[0], values[1] + 1];
  const lastWindowStoppage: [number, number] = [...rules.lastWindowStoppage];
  if (usesWindow) lastWindowStoppage[teamIndex] = rules.stoppageId;

  const next: MatchSimState = {
    ...state,
    players: state.players.map((p) => (p.id === outId ? { ...p, id: inId } : p)),
    ball: state.ball.ownerId === outId ? { ...state.ball, ownerId: inId } : state.ball,
    events: [...state.events, { type: "substitution", teamIndex, outId, inId }],
    rules: {
      ...rules,
      subsUsed: bump(rules.subsUsed),
      windowsUsed: usesWindow ? bump(rules.windowsUsed) : rules.windowsUsed,
      lastWindowStoppage,
      substitutedOut: [...rules.substitutedOut, outId],
      stoppage: rules.stoppage + SUB_STOPPAGE_MINUTES,
      restart: rules.restart?.takerId === outId ? { ...rules.restart, takerId: inId } : rules.restart,
    },
  };
  return { state: next, error: null };
}
