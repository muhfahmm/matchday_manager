import type { PlayerSimState, TeamIndex } from "../simTypes";

export function fallbackGoalScorer(
  players: PlayerSimState[],
  scoringTeam: TeamIndex,
  lastTouchTeam: TeamIndex,
  goalX: number,
  centerY: number
): PlayerSimState | undefined {
  const ownGoal = lastTouchTeam !== scoringTeam;
  const creditedTeam = ownGoal ? lastTouchTeam : scoringTeam;
  const rolePriority = ownGoal
    ? { GK: 0, DF: 1, MF: 2, FW: 3 }
    : { FW: 0, MF: 1, DF: 2, GK: 3 };

  return players
    .filter((player) => player.teamIndex === creditedTeam)
    .sort((first, second) => {
      const roleDifference =
        rolePriority[first.role] - rolePriority[second.role];
      if (roleDifference !== 0) return roleDifference;
      const firstDistance = Math.hypot(
        goalX - first.pos.x,
        centerY - first.pos.y
      );
      const secondDistance = Math.hypot(
        goalX - second.pos.x,
        centerY - second.pos.y
      );
      return (
        firstDistance - secondDistance ||
        (second.ovr ?? 0) - (first.ovr ?? 0)
      );
    })[0];
}
