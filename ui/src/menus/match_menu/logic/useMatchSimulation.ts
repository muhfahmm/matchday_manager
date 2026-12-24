import { useEffect, useState } from "react";
import {
  SIM_STEP_SECONDS, createMatchState, stepMatchSimulation,
  type LineupSlotInput, type Mentality, type Shout, type TeamIndex,
} from "./matchEngine";

const FULL_TIME_TICKS = 900;
// 1 detik nyata = 1 menit pertandingan
const MATCH_SECONDS_PER_SIM_SECOND = 60;

interface UseMatchSimulationOptions {
  lineups: [LineupSlotInput[], LineupSlotInput[]];
  userTeamIndex: TeamIndex;
  mentality: Mentality;
  shout: Shout;
  running: boolean;
}

export function useMatchSimulation({ lineups, userTeamIndex, mentality, shout, running }: UseMatchSimulationOptions) {
  // Susunan hanya dibaca saat kickoff; pergantian pemain memerlukan aksi terpisah
  const [state, setState] = useState(() => createMatchState(lineups, userTeamIndex, Date.now()));
  const ticks = Math.round(state.elapsedSeconds / SIM_STEP_SECONDS);
  const isFinished = ticks >= FULL_TIME_TICKS;

  useEffect(() => {
    if (!running || isFinished) return;
    const id = window.setInterval(() => {
      setState((current) => stepMatchSimulation(current, SIM_STEP_SECONDS, mentality, shout));
    }, SIM_STEP_SECONDS * 1000);
    return () => window.clearInterval(id);
  }, [running, isFinished, mentality, shout]);

  const clockSeconds = Math.round(ticks * SIM_STEP_SECONDS * MATCH_SECONDS_PER_SIM_SECOND);
  return { state, isFinished, clockSeconds };
}