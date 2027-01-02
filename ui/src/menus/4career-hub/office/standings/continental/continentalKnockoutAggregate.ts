export interface ContinentalKnockoutLegResult {
  homeClub?: string;
  awayClub?: string;
  homeScore?: number;
  awayScore?: number;
  score: string;
  winnerClub?: string;
}

export interface ContinentalKnockoutAggregate {
  firstTeamGoals: number;
  secondTeamGoals: number;
}

function clubKey(club: string): string {
  return club.trim().toLowerCase().replace(/[^a-z0-9]/g, "");
}

function legScore(result: ContinentalKnockoutLegResult) {
  const parsed = /^(\d+)-(\d+)/.exec(result.score);
  const homeScore = result.homeScore ?? (parsed ? Number(parsed[1]) : undefined);
  const awayScore = result.awayScore ?? (parsed ? Number(parsed[2]) : undefined);
  if (
    !result.homeClub ||
    !result.awayClub ||
    typeof homeScore !== "number" ||
    typeof awayScore !== "number" ||
    !Number.isFinite(homeScore) ||
    !Number.isFinite(awayScore)
  ) {
    return undefined;
  }
  return { homeScore, awayScore };
}

export function calculateContinentalKnockoutAggregate(
  firstTeam: string,
  secondTeam: string,
  firstLeg: ContinentalKnockoutLegResult | undefined,
  secondLeg: ContinentalKnockoutLegResult | undefined
): ContinentalKnockoutAggregate | undefined {
  if (!firstLeg || !secondLeg) return undefined;
  const firstLegScore = legScore(firstLeg);
  const secondLegScore = legScore(secondLeg);
  if (!firstLegScore || !secondLegScore) return undefined;

  const firstTeamKey = clubKey(firstTeam);
  const secondTeamKey = clubKey(secondTeam);
  const teamGoalsInLeg = (
    result: ContinentalKnockoutLegResult,
    score: { homeScore: number; awayScore: number },
    teamKey: string
  ) => {
    if (clubKey(result.homeClub ?? "") === teamKey) return score.homeScore;
    if (clubKey(result.awayClub ?? "") === teamKey) return score.awayScore;
    return undefined;
  };
  const firstTeamFirstLeg = teamGoalsInLeg(firstLeg, firstLegScore, firstTeamKey);
  const firstTeamSecondLeg = teamGoalsInLeg(
    secondLeg,
    secondLegScore,
    firstTeamKey
  );
  const secondTeamFirstLeg = teamGoalsInLeg(
    firstLeg,
    firstLegScore,
    secondTeamKey
  );
  const secondTeamSecondLeg = teamGoalsInLeg(
    secondLeg,
    secondLegScore,
    secondTeamKey
  );
  if (
    firstTeamFirstLeg === undefined ||
    firstTeamSecondLeg === undefined ||
    secondTeamFirstLeg === undefined ||
    secondTeamSecondLeg === undefined
  ) {
    return undefined;
  }

  return {
    firstTeamGoals: firstTeamFirstLeg + firstTeamSecondLeg,
    secondTeamGoals: secondTeamFirstLeg + secondTeamSecondLeg,
  };
}

export function getContinentalKnockoutAggregateWinner(
  firstTeam: string,
  secondTeam: string,
  firstLeg: ContinentalKnockoutLegResult | undefined,
  secondLeg: ContinentalKnockoutLegResult | undefined
): string | undefined {
  const aggregate = calculateContinentalKnockoutAggregate(
    firstTeam,
    secondTeam,
    firstLeg,
    secondLeg
  );
  if (!aggregate) return undefined;
  if (aggregate.firstTeamGoals > aggregate.secondTeamGoals) return firstTeam;
  if (aggregate.secondTeamGoals > aggregate.firstTeamGoals) return secondTeam;
  if (secondLeg?.winnerClub) {
    const winnerKey = clubKey(secondLeg.winnerClub);
    if (winnerKey === clubKey(firstTeam)) return firstTeam;
    if (winnerKey === clubKey(secondTeam)) return secondTeam;
  }

  const penalties = secondLeg
    ? /\((\d+)-(\d+)p\)/.exec(secondLeg.score)
    : null;
  if (penalties && secondLeg?.homeClub && secondLeg.awayClub) {
    const winningClub =
      Number(penalties[1]) > Number(penalties[2])
        ? secondLeg.homeClub
        : secondLeg.awayClub;
    const winnerKey = clubKey(winningClub);
    if (winnerKey === clubKey(firstTeam)) return firstTeam;
    if (winnerKey === clubKey(secondTeam)) return secondTeam;
  }
  return undefined;
}
