export interface BudgetPlayer {
  id: string;
  name: string;
  position: string;
  age: number;
  ovr: number;
  wage: number;
}

export interface BudgetOverviewCalculation {
  transferBudget: number | null;
  invalidWagePlayers: number;
  weeklyWageBill: number;
  accruedWages: number;
  projectedSeasonWages: number;
  elapsedSeasonDays: number;
  seasonDays: number;
  wageGroups: {
    firstTeam: number;
    reserves: number;
    under21: number;
  };
  topEarners: BudgetPlayer[];
  plannedTransferAllocation: number | null;
  plannedAnnualWageReserve: number | null;
}

function parseUtcDate(date: string): number | null {
  const timestamp = Date.parse(`${date}T00:00:00Z`);
  return Number.isFinite(timestamp) ? timestamp : null;
}

export function calculateBudgetOverview(
  transferBudget: number | null | undefined,
  players: BudgetPlayer[],
  currentDate: string,
  seasonYear: number,
  wageReservePercent: number
): BudgetOverviewCalculation {
  const validPlayers = players.filter(
    (player) => Number.isFinite(player.wage) && player.wage >= 0
  );
  const rankedPlayers = [...validPlayers].sort(
    (first, second) =>
      second.ovr - first.ovr ||
      second.wage - first.wage ||
      first.name.localeCompare(second.name)
  );
  const firstTeamIds = new Set(rankedPlayers.slice(0, 18).map((player) => player.id));
  const wageGroups = { firstTeam: 0, reserves: 0, under21: 0 };

  for (const player of validPlayers) {
    if (firstTeamIds.has(player.id)) wageGroups.firstTeam += player.wage;
    else if (player.age <= 21) wageGroups.under21 += player.wage;
    else wageGroups.reserves += player.wage;
  }

  const weeklyWageBill = validPlayers.reduce(
    (total, player) => total + player.wage,
    0
  );
  const seasonStart = Date.UTC(seasonYear, 6, 1);
  const seasonEnd = Date.UTC(seasonYear + 1, 6, 1);
  const currentTimestamp = parseUtcDate(currentDate);
  const seasonDays = Math.max(0, Math.round((seasonEnd - seasonStart) / 86_400_000));
  const elapsedSeasonDays =
    currentTimestamp === null
      ? 0
      : Math.min(
          seasonDays,
          Math.max(0, Math.floor((currentTimestamp - seasonStart) / 86_400_000))
        );
  const validTransferBudget =
    typeof transferBudget === "number" &&
    Number.isFinite(transferBudget) &&
    transferBudget >= 0
      ? transferBudget
      : null;
  const safeReservePercent = Math.min(60, Math.max(0, wageReservePercent));
  const plannedAnnualWageReserve =
    validTransferBudget === null
      ? null
      : (validTransferBudget * safeReservePercent) / 100;

  return {
    transferBudget: validTransferBudget,
    invalidWagePlayers: players.length - validPlayers.length,
    weeklyWageBill,
    accruedWages: (weeklyWageBill * elapsedSeasonDays) / 7,
    projectedSeasonWages: (weeklyWageBill * seasonDays) / 7,
    elapsedSeasonDays,
    seasonDays,
    wageGroups,
    topEarners: [...validPlayers]
      .sort(
        (first, second) =>
          second.wage - first.wage ||
          second.ovr - first.ovr ||
          first.name.localeCompare(second.name)
      )
      .slice(0, 5),
    plannedTransferAllocation:
      validTransferBudget === null
        ? null
        : validTransferBudget - (plannedAnnualWageReserve ?? 0),
    plannedAnnualWageReserve,
  };
}
