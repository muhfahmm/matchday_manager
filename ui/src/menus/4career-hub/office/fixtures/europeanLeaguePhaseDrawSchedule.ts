import type { EuropeanCompetitionId } from "../../../../competitionLogic/europe/europeanScheduleLogic";
import type {
  EuropeanQualificationEntries,
} from "../../../../competitionLogic/europe/europeanSlotsLogic";
import {
  getEuropeanQualificationCupId,
  getEuropeanQualificationDrawMatches,
  getEuropeanQualificationRoundSchedule,
  matchesEuropeanQualificationDraw,
} from "./europeanQualificationSchedule";
import {
  getStoredCupDraw,
  type CupDrawTeamRosterEntry,
} from "../cup_draw/cupDrawLogic";
import {
  getStoredEuropeanLeaguePhaseSchedule,
} from "../../../../competitionLogic/europe/europeanLeaguePhaseLogic";

export interface EuropeanLeaguePhaseDrawEvent {
  id: string;
  date: string;
  seasonYear: number;
  completed: boolean;
}

function shiftDate(date: string, days: number): string {
  const [year, month, day] = date.split("-").map(Number);
  const shifted = new Date(Date.UTC(year, month - 1, day + days));
  return `${shifted.getUTCFullYear()}-${String(
    shifted.getUTCMonth() + 1
  ).padStart(2, "0")}-${String(shifted.getUTCDate()).padStart(2, "0")}`;
}

export function getEuropeanLeaguePhaseDrawEvent(
  entries: EuropeanQualificationEntries | null | undefined,
  teamRoster: CupDrawTeamRosterEntry[],
  seasonYear: number
): EuropeanLeaguePhaseDrawEvent | null {
  if (!entries) return null;

  const competitions: EuropeanCompetitionId[] = ["ucl", "uel", "uecl"];
  let latestQualificationDate: string | undefined;
  let completed = true;

  for (const competition of competitions) {
    const expectedMatches = getEuropeanQualificationDrawMatches(
      entries,
      competition,
      seasonYear
    );
    if (expectedMatches.length > 0) {
      const cupId = getEuropeanQualificationCupId(competition);
      const storedMatches = [1, 2, 3, 4].flatMap((roundNumber) =>
        getStoredCupDraw(cupId, roundNumber, seasonYear)
      );
      const drawDate = storedMatches.find((match) => match.drawDate)?.drawDate;
      if (
        !drawDate ||
        storedMatches.some((match) => !match.drawDate) ||
        !matchesEuropeanQualificationDraw(storedMatches, expectedMatches)
      ) {
        return null;
      }

      for (const match of expectedMatches) {
        if (match.isBye) continue;
        const secondLegDate = getEuropeanQualificationRoundSchedule(
          match.roundNumber,
          match.matchIndex,
          seasonYear,
          drawDate
        ).secondLegDate;
        if (!latestQualificationDate || secondLegDate > latestQualificationDate) {
          latestQualificationDate = secondLegDate;
        }
      }
    }

    if (
      !getStoredEuropeanLeaguePhaseSchedule(
        competition,
        teamRoster,
        seasonYear
      )
    ) {
      completed = false;
    }
  }

  if (!latestQualificationDate) {
    latestQualificationDate = getEuropeanQualificationRoundSchedule(
      4,
      1,
      seasonYear
    ).secondLegDate;
  }

  return {
    id: `${seasonYear}-european-league-phase-draw`,
    date: shiftDate(latestQualificationDate, 2),
    seasonYear,
    completed,
  };
}
