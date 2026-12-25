// /match_menu/logic/useMatchSimulation.ts
import { useEffect, useState } from "react";
import {
  SIM_STEP_SECONDS, createMatchState, stepMatchSimulation,
  matchMinute, type CompetitionConfig, type LineupSlotInput, type Mentality, type Shout, type TeamIndex,
} from "./matchEngine";

const SECONDS_PER_MINUTE = 60;

interface UseMatchSimulationOptions {
  lineups: [LineupSlotInput[], LineupSlotInput[]];
  userTeamIndex: TeamIndex;
  mentality: Mentality;
  shout: Shout;
  running: boolean;
  config?: CompetitionConfig;
}

export function useMatchSimulation({ lineups, userTeamIndex, mentality, shout, running, config }: UseMatchSimulationOptions) {
  // Susunan hanya dibaca saat kickoff; pergantian pemain memerlukan aksi terpisah
  const [state, setState] = useState(() => createMatchState(lineups, userTeamIndex, Date.now(), config));
  const isFinished = state.rules.phase === "FullTime";

  useEffect(() => {
    if (!running || isFinished) return;
    const id = window.setInterval(() => {
      setState((current) => stepMatchSimulation(current, SIM_STEP_SECONDS, mentality, shout));
    }, SIM_STEP_SECONDS * 1000);
    return () => window.clearInterval(id);
  }, [running, isFinished, mentality, shout]);

  const restart = () => setState(createMatchState(lineups, userTeamIndex, Date.now(), config));
  const clockSeconds = Math.round(matchMinute(state.rules) * SECONDS_PER_MINUTE);
  return { state, setState, restart, isFinished, clockSeconds };
}
