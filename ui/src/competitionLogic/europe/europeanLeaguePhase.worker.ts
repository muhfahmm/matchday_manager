import {
  getEuropeanLeaguePhaseRoundMatches,
  type EuropeanLeaguePhaseCompetition,
  type EuropeanLeaguePhaseMatch,
} from "./europeanLeaguePhaseLogic";
import type { CupDrawTeamRosterEntry } from "../../menus/4career-hub/office/cup_draw/cupDrawLogic";

interface ScheduleRequest {
  competition: EuropeanLeaguePhaseCompetition;
  teamRoster: CupDrawTeamRosterEntry[];
}

self.onmessage = (event: MessageEvent<ScheduleRequest>) => {
  const { competition, teamRoster } = event.data;
  const schedule = Array.from({ length: 8 }, (_, index) =>
    getEuropeanLeaguePhaseRoundMatches(
      competition,
      index + 1,
      teamRoster
    )
  );
  self.postMessage(schedule satisfies EuropeanLeaguePhaseMatch[][]);
};
