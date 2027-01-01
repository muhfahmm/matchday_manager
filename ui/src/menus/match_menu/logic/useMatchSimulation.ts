// /match_menu/logic/useMatchSimulation.ts
import { useEffect, useState } from "react";
import {
  SIM_STEP_SECONDS, createMatchState, stepMatchSimulation,
  matchMinute, type CompetitionConfig, type LineupSlotInput, type Mentality, type Shout, type TeamIndex,
} from "./matchEngine";
import { DEFAULT_TEAM_INSTRUCTIONS, type TeamInstructions } from "./team_instructions";
import { useTeamInstructions } from "./team_instructions/instructionStore";
import { applyAiSubstitutionAtStoppage } from "../rotation_squad/liveAiSubstitution";
import type { TeamLineup } from "../matchLineup";

const SECONDS_PER_MINUTE = 60;

interface UseMatchSimulationOptions {
  lineups: [LineupSlotInput[], LineupSlotInput[]];
  aiLineups: [TeamLineup, TeamLineup];
  userTeamIndex: TeamIndex;
  mentality: Mentality;
  shout: Shout;
  running: boolean;
  config?: CompetitionConfig;
}

export function useMatchSimulation({ lineups, aiLineups, userTeamIndex, mentality, shout, running, config }: UseMatchSimulationOptions) {
  // The starting XI is fixed at kickoff; AI substitutions update the simulation state.
  const [state, setState] = useState(() => createMatchState(lineups, userTeamIndex, Date.now(), config));
  const userInstructions = useTeamInstructions();
  const isFinished = state.rules.phase === "FullTime";

  useEffect(() => {
    if (!running || isFinished) return;
    const id = window.setInterval(() => {
      const instructions: [TeamInstructions, TeamInstructions] =
        userTeamIndex === 0
          ? [userInstructions, DEFAULT_TEAM_INSTRUCTIONS]
          : [DEFAULT_TEAM_INSTRUCTIONS, userInstructions];
      setState((current) => {
        let next = stepMatchSimulation(current, SIM_STEP_SECONDS, mentality, shout, instructions);
        next = applyAiSubstitutionAtStoppage(next, 0, aiLineups[0]);
        return applyAiSubstitutionAtStoppage(next, 1, aiLineups[1]);
      });
    }, SIM_STEP_SECONDS * 1000);
    return () => window.clearInterval(id);
  }, [running, isFinished, mentality, shout, userTeamIndex, userInstructions, aiLineups]);

  const restart = () => setState(createMatchState(lineups, userTeamIndex, Date.now(), config));
  const clockSeconds = Math.round(matchMinute(state.rules) * SECONDS_PER_MINUTE);
  return { state, setState, restart, isFinished, clockSeconds };
}
