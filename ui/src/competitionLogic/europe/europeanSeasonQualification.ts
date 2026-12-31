import type { CupDrawTeamRosterEntry } from "../../menus/4career-hub/office/cup_draw/cupDrawLogic";
import {
  getEuropeanLeaguePhasePots,
  getStoredEuropeanLeaguePhaseSchedule,
} from "./europeanLeaguePhaseLogic.ts";
import {
  normalizeEuropeanClubName,
  type EuropeanCompetition,
  type EuropeanQualificationEntries,
} from "./europeanSlotsLogic.ts";

const LEAGUE_PHASE_TEAM_COUNT = 36;

export interface UclSeasonQualification {
  hasQualificationPhase: boolean;
  directTeams: string[];
  qualificationTeams: string[];
  playoffWinners: string[];
  participants: string[];
  pots: string[][];
  pendingPlayoffSlots: number;
  drawDate?: string;
  leaguePhaseDrawn: boolean;
}

export function getEuropeanCompetitionQualification(input: {
  competition: EuropeanCompetition;
  entries: EuropeanQualificationEntries;
  teamRoster: CupDrawTeamRosterEntry[];
  seasonYear: number;
  drawDate?: string;
}): UclSeasonQualification {
  const { competition, entries, teamRoster, seasonYear, drawDate } = input;
  const competitionEntries = entries[competition];
  const uniqueClubNames = (
    matches: EuropeanQualificationEntries[EuropeanCompetition]
  ) =>
    Array.from(
      new Map(
        matches.map((entry) => [
          normalizeEuropeanClubName(entry.club),
          entry.club.trim(),
        ])
      ).values()
    );
  const directTeams = uniqueClubNames(
    competitionEntries.filter((entry) => entry.stage === "league_phase")
  );
  const qualificationEntries = competitionEntries.filter(
    (entry) => entry.stage !== "league_phase"
  );
  const qualificationTeams = uniqueClubNames(qualificationEntries);
  const playoffWinners = uniqueClubNames(
    qualificationEntries.filter(
      (entry) => entry.qualificationStatus === "qualified"
    )
  );
  const participants = uniqueClubNames(
    competitionEntries.filter(
      (entry) =>
        entry.stage === "league_phase" ||
        entry.qualificationStatus === "qualified"
    )
  );
  const rosterByName = new Map(
    teamRoster.map((team) => [
      normalizeEuropeanClubName(team.club_name),
      team,
    ])
  );
  const potRoster = participants.flatMap((clubName) => {
    const team = rosterByName.get(normalizeEuropeanClubName(clubName));
    return team
      ? [{ ...team, [competition]: true }]
      : [];
  });
  const pots =
    participants.length === LEAGUE_PHASE_TEAM_COUNT &&
    potRoster.length === LEAGUE_PHASE_TEAM_COUNT
      ? getEuropeanLeaguePhasePots(competition, potRoster).map((pot) =>
          pot.map((team) => team.club_name)
        )
      : [];
  const leaguePhaseDrawn =
    pots.length === 4 &&
    Boolean(
      getStoredEuropeanLeaguePhaseSchedule(
        competition,
        potRoster,
        seasonYear
      )
    );

  return {
    hasQualificationPhase: qualificationTeams.length > 0,
    directTeams,
    qualificationTeams,
    playoffWinners,
    participants,
    pots,
    pendingPlayoffSlots: Math.max(
      0,
      LEAGUE_PHASE_TEAM_COUNT - participants.length
    ),
    drawDate,
    leaguePhaseDrawn,
  };
}
