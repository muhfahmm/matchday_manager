import {
  getEuropeanLeaguePhaseRoundMatches,
  type EuropeanLeaguePhaseCompetition,
  type EuropeanLeaguePhaseMatch,
} from "./europeanLeaguePhaseLogic";
import type { CupDrawTeamRosterEntry } from "../../menus/4career-hub/office/cup_draw/cupDrawLogic";

interface ScheduleRequest {
  competition: EuropeanLeaguePhaseCompetition;
  teamRoster: CupDrawTeamRosterEntry[];
  seasonYear: number;
}

self.onmessage = (event: MessageEvent<ScheduleRequest>) => {
  const { competition, teamRoster, seasonYear } = event.data;
  const schedule = Array.from({ length: 8 }, (_, index) =>
    getEuropeanLeaguePhaseRoundMatches(
      competition,
      index + 1,
      teamRoster,
      seasonYear
    )
  );
  self.postMessage(schedule satisfies EuropeanLeaguePhaseMatch[][]);
};
