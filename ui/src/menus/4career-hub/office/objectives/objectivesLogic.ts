import type { TeamOption } from "../../../2team-picker/TeamPickerScreen";
import type { FixtureItem } from "../fixtures/fixturesData";
import type { StandingRow } from "../standings/shared/standingsData";

export type ObjectiveStatus =
  | "awaiting"
  | "on_track"
  | "at_risk"
  | "completed"
  | "failed"
  | "unavailable";

export interface BoardObjective {
  id: "league" | "cup" | "europe";
  status: ObjectiveStatus;
  value: number;
  target: number;
  position?: number;
  targetPosition?: number;
}

export interface ObjectivesOverview {
  objectives: BoardObjective[];
  completedObjectives: number;
  trust: number;
  security: "secure" | "watch" | "pressure";
}

function getLeagueTarget(
  expectation: string | undefined,
  teamCount: number
): number | null {
  const value = expectation?.toLowerCase() ?? "";
  if (/win|champion|title/.test(value)) return 1;
  if (/top.?four|top.?4|continental/.test(value)) return Math.min(4, teamCount);
  if (/promotion|promote/.test(value)) return Math.min(2, teamCount);
  if (/avoid relegation|survival|stay up/.test(value)) {
    return Math.max(1, teamCount - 2);
  }
  if (/mid.?table|middle|top half/.test(value)) {
    return Math.ceil(teamCount / 2);
  }
  return null;
}

function getCupObjective(
  id: "cup" | "europe",
  fixtures: FixtureItem[],
  active: boolean
): BoardObjective | null {
  const matches = fixtures.filter((fixture) =>
    id === "cup" ? fixture.comp === "cup" : fixture.comp === "continental"
  );
  if (!active && matches.length === 0) return null;

  const playedMatches = matches.filter((fixture) => fixture.status === "played");
  const wins = playedMatches.filter((fixture) => fixture.result === "W").length;
  const allMatchesPlayed =
    matches.length > 0 && playedMatches.length === matches.length;
  const status: ObjectiveStatus =
    wins > 0
      ? "completed"
      : allMatchesPlayed
        ? "failed"
        : playedMatches.length > 0
          ? "at_risk"
          : "awaiting";

  return { id, status, value: wins, target: 1 };
}

export function getBoardLeagueTarget(
  expectation: string | undefined,
  teamCount: number
): number | null {
  if (!Number.isFinite(teamCount) || teamCount < 1) return null;
  return getLeagueTarget(expectation, teamCount);
}

export function calculateObjectivesOverview(
  team: TeamOption | null | undefined,
  leagueTable: StandingRow[],
  fixtures: FixtureItem[],
  currentDate: string,
  endOfSeasonDate: string
): ObjectivesOverview {
  if (!team) {
    return {
      objectives: [],
      completedObjectives: 0,
      trust: 0,
      security: "secure",
    };
  }

  const leagueFixtures = fixtures.filter(
    (fixture) => fixture.comp === "league"
  );
  const playedLeagueFixtures = leagueFixtures.filter(
    (fixture) => fixture.status === "played"
  );
  const standing = leagueTable.find(
    (row) => row.club.toLowerCase() === team.club_name.toLowerCase()
  );
  const targetPosition = getLeagueTarget(team.board_expectation, leagueTable.length);
  const scheduledLeagueMatches = Math.max(
    leagueFixtures.length,
    leagueTable.length > 1 ? (leagueTable.length - 1) * 2 : 0
  );
  const leagueSeasonComplete =
    currentDate >= endOfSeasonDate ||
    (scheduledLeagueMatches > 0 &&
      playedLeagueFixtures.length >= scheduledLeagueMatches);

  const leagueObjective: BoardObjective = {
    id: "league",
    status:
      !standing || targetPosition === null
        ? "unavailable"
        : leagueSeasonComplete
          ? standing.pos <= targetPosition
            ? "completed"
            : "failed"
          : playedLeagueFixtures.length === 0
            ? "awaiting"
            : standing.pos <= targetPosition ||
                playedLeagueFixtures.length / Math.max(1, scheduledLeagueMatches) < 0.15
              ? "on_track"
              : "at_risk",
    value: standing?.pos ?? 0,
    target: targetPosition ?? 0,
    position: standing?.pos,
    targetPosition: targetPosition ?? undefined,
  };

  const cupObjective = getCupObjective("cup", fixtures, false);
  const europeObjective = getCupObjective(
    "europe",
    fixtures,
    Boolean(team.ucl || team.uel || team.uecl)
  );
  const objectives = [
    leagueObjective,
    ...(cupObjective ? [cupObjective] : []),
    ...(europeObjective ? [europeObjective] : []),
  ];

  let trust = 70;
  if (
    standing &&
    targetPosition !== null &&
    (playedLeagueFixtures.length > 0 || leagueSeasonComplete)
  ) {
    if (standing.pos <= targetPosition) {
      trust += 10;
    } else {
      const progress = leagueSeasonComplete
        ? 1
        : playedLeagueFixtures.length / Math.max(1, scheduledLeagueMatches);
      trust -= Math.min(45, (standing.pos - targetPosition) * 9 * progress);
    }
  }
  if (cupObjective?.status === "at_risk" || cupObjective?.status === "failed") {
    trust -= 5;
  }
  if (
    europeObjective?.status === "at_risk" ||
    europeObjective?.status === "failed"
  ) {
    trust -= 5;
  }
  trust = Math.round(Math.max(0, Math.min(100, trust)));

  return {
    objectives,
    completedObjectives: objectives.filter(
      (objective) => objective.status === "completed"
    ).length,
    trust,
    security: trust < 55 ? "pressure" : trust < 70 ? "watch" : "secure",
  };
}
