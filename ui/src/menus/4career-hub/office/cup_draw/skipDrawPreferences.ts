import type { CupCompetitionId } from "../../../../competitionLogic/england/rulesLogic";
import type { EuropeanCompetitionId } from "../../../../competitionLogic/europe/europeanScheduleLogic";

export type AutoSkipDrawCompetitionId = CupCompetitionId | "ucl_playoff";

export function isEuropeanDrawAutoEnabled(
  competition: EuropeanCompetitionId,
  preferences: ReadonlySet<AutoSkipDrawCompetitionId>
): boolean {
  return competition === "ucl" && preferences.has("ucl_playoff");
}
