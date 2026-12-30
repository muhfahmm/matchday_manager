import { useEffect, useMemo, useState } from "react";
import {
  getActiveLang,
  useTranslation,
} from "../../../../i18n/useTranslation";
import type { TeamOption } from "../../../2team-picker/TeamPickerScreen";
import type { PlayerRow } from "../../home/HomeTab";
import {
  calculateBudgetOverview,
} from "./budgetOverviewLogic";

interface BudgetOverviewProps {
  saveId: string;
  team?: TeamOption | null;
  players: PlayerRow[];
  playersLoading: boolean;
  playersError: string | null;
  currentDate: string;
  seasonYear: number;
}

function interpolate(
  template: string,
  values: Record<string, string | number>
): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    String(values[key] ?? "")
  );
}

function panelClass(): string {
  return "rounded-menu border border-hairline bg-elevated p-4";
}

export function BudgetOverviewView({
  saveId,
  team,
  players,
  playersLoading,
  playersError,
  currentDate,
  seasonYear,
}: BudgetOverviewProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const locale = getActiveLang() === "id" ? "id-ID" : "en-GB";
  const formatMoney = (amount: number) =>
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency: "EUR",
      maximumFractionDigits: 0,
    }).format(Math.round(amount));
  const storageKey = `matchday_budget_plan:${saveId}:${team?.id ?? "no-club"}`;
  const [wageReservePercent, setWageReservePercent] = useState(20);
  const [loadedStorageKey, setLoadedStorageKey] = useState<string | null>(null);
  const [storageError, setStorageError] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved !== null) {
        const parsed: unknown = JSON.parse(saved);
        if (
          typeof parsed !== "number" ||
          !Number.isInteger(parsed) ||
          parsed < 0 ||
          parsed > 60
        ) {
          throw new Error("Saved budget planning allocation is invalid.");
        }
        setWageReservePercent(parsed);
      } else {
        setWageReservePercent(20);
      }
      setStorageError(false);
    } catch (error) {
      setStorageError(true);
      console.error("Could not load budget planning allocation.", error);
    } finally {
      setLoadedStorageKey(storageKey);
    }
  }, [storageKey]);

  useEffect(() => {
    if (loadedStorageKey !== storageKey || storageError) return;
    try {
      window.localStorage.setItem(
        storageKey,
        JSON.stringify(wageReservePercent)
      );
    } catch (error) {
      setStorageError(true);
      console.error("Could not save budget planning allocation.", error);
    }
  }, [loadedStorageKey, storageError, storageKey, wageReservePercent]);

  const calculation = useMemo(
    () =>
      calculateBudgetOverview(
        team?.transfer_budget,
        players,
        currentDate,
        seasonYear,
        wageReservePercent
      ),
    [currentDate, players, seasonYear, team?.transfer_budget, wageReservePercent]
  );
  const hasWageData =
    !playersLoading &&
    !playersError &&
    calculation.topEarners.length > 0;
  const translate = (key: string, fallback: string) => t[key] ?? fallback;
  const weekly = (amount: number) =>
    interpolate(translate("budgetPerWeek", "{amount}/week"), {
      amount: formatMoney(amount),
    });

  if (!team) {
    return (
      <section className="rounded-menu border border-hairline bg-surface p-5">
        <h2 className="text-sm font-bold text-accent-bright">
          {translate("budgetTitle", "Budget Overview")}
        </h2>
        <p className="mt-4 text-sm text-ink-muted">
          {translate("budgetNoClub", "No active club finances are available.")}
        </p>
      </section>
    );
  }

  const statCards = [
    {
      label: translate("budgetTransferBudget", "Transfer budget"),
      value:
        calculation.transferBudget === null
          ? translate("budgetUnavailable", "Not available")
          : formatMoney(calculation.transferBudget),
      detail: translate(
        "budgetTransferUntracked",
        "This is the club's recorded transfer budget. Agreed transfer commitments are not tracked."
      ),
    },
    {
      label: translate("budgetWageAllocation", "Wage allocation"),
      value: hasWageData
        ? weekly(calculation.weeklyWageBill)
        : translate("budgetUnavailable", "Not available"),
      detail: translate(
        "budgetWageNote",
        "Estimated from loaded player wages; staff wages and an official wage ceiling are not available."
      ),
    },
    {
      label: translate("budgetSeasonSpending", "Season spending"),
      value: hasWageData
        ? `~${formatMoney(calculation.accruedWages)}`
        : translate("budgetUnavailable", "Not available"),
      detail: hasWageData
        ? interpolate(
            translate(
              "budgetSeasonSpendingNote",
              "Estimated wages accrued so far. Full-season payroll projection: {amount}."
            ),
            { amount: `~${formatMoney(calculation.projectedSeasonWages)}` }
          )
        : translate(
            "budgetWagesUnavailable",
            "A wage estimate will appear once squad data is available."
          ),
    },
  ];

  const incomeRows: [string, string][] = [
    ["budgetIncomeMatchday", "Matchday and ticket income"],
    ["budgetIncomeBroadcast", "Broadcast income"],
    ["budgetIncomeCompetition", "Competition rewards"],
    ["budgetIncomePlayerSales", "Player sales"],
  ];
  const expenseRows: [string, string, string | null][] = [
    [
      "budgetExpenseWages",
      "Player wages (estimated)",
      hasWageData
        ? `~${formatMoney(calculation.accruedWages)}`
        : translate("budgetUnavailable", "Not available"),
    ],
    ["budgetExpenseTransfers", "Transfers, signing and agent fees", null],
    ["budgetExpenseStaff", "Staff and facilities", null],
  ];
  const wageGroups: [string, string, number | null][] = [
    [
      "budgetFirstTeam",
      "First team (top 18 by OVR)",
      calculation.wageGroups.firstTeam,
    ],
    ["budgetReserves", "Reserves", calculation.wageGroups.reserves],
    ["budgetUnder21", "U21", calculation.wageGroups.under21],
    ["budgetStaff", "Staff", null],
  ];

  return (
    <section className="rounded-menu border border-hairline bg-surface p-5">
      <h2 className="border-b border-hairline pb-3 text-sm font-bold text-accent-bright">
        {translate("budgetTitle", "Budget Overview")}
      </h2>
      <p className="mt-3 max-w-prose text-xs leading-relaxed text-ink-muted">
        {translate(
          "budgetSubtitle",
          "Club-recorded transfer budget and squad wages, with unsupported financial figures clearly identified."
        )}
      </p>

      <dl className="mt-4 grid gap-3 sm:grid-cols-3">
        {statCards.map((stat) => (
          <div key={stat.label} className={panelClass()}>
            <dt className="text-[11px] text-ink-muted">{stat.label}</dt>
            <dd className="tabular mt-1 text-xl font-extrabold text-ink">
              {stat.value}
            </dd>
            <dd className="mt-2 text-[11px] leading-relaxed text-ink-muted">
              {stat.detail}
            </dd>
          </div>
        ))}
      </dl>

      {playersLoading && (
        <p className="mt-4 text-xs text-ink-muted">
          {translate("budgetLoading", "Loading squad wage data...")}
        </p>
      )}
      {playersError && (
        <p
          role="alert"
          className="mt-4 rounded-menu border border-danger/40 bg-danger/10 p-3 text-xs text-danger"
        >
          {interpolate(
            translate(
              "budgetPlayerError",
              "Squad wage data could not be loaded: {error}"
            ),
            { error: playersError }
          )}
        </p>
      )}
      {!playersError && calculation.invalidWagePlayers > 0 && (
        <p
          role="alert"
          className="mt-4 rounded-menu border border-danger/40 bg-danger/10 p-3 text-xs text-danger"
        >
          {interpolate(
            translate(
              "budgetInvalidWages",
              "{count} player wage entries are invalid and were excluded from the estimate."
            ),
            { count: calculation.invalidWagePlayers }
          )}
        </p>
      )}
      {storageError && (
        <p role="alert" className="mt-3 text-xs text-danger">
          {translate(
            "budgetStorageError",
            "Budget planning data could not be loaded or saved."
          )}
        </p>
      )}

      <div className="mt-4 grid gap-3 xl:grid-cols-2">
        <section className={panelClass()}>
          <h3 className="text-xs font-bold text-ink">
            {translate("budgetIncomeTitle", "Income")}
          </h3>
          <dl className="mt-3 space-y-2">
            {incomeRows.map(([key, fallback]) => (
              <div
                key={key}
                className="flex items-center justify-between gap-3 text-xs"
              >
                <dt className="text-ink-muted">{translate(key, fallback)}</dt>
                <dd className="text-ink-muted">
                  {translate("budgetNotTracked", "Not tracked")}
                </dd>
              </div>
            ))}
          </dl>
        </section>
        <section className={panelClass()}>
          <h3 className="text-xs font-bold text-ink">
            {translate("budgetExpenseTitle", "Expenditure")}
          </h3>
          <dl className="mt-3 space-y-2">
            {expenseRows.map(([key, fallback, value]) => (
              <div
                key={key}
                className="flex items-center justify-between gap-3 text-xs"
              >
                <dt className="text-ink-muted">{translate(key, fallback)}</dt>
                <dd className="shrink-0 tabular text-ink">
                  {value ?? translate("budgetNotTracked", "Not tracked")}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      <div className="mt-3 grid gap-3 xl:grid-cols-2">
        <section className={panelClass()}>
          <h3 className="text-xs font-bold text-ink">
            {translate("budgetWageGroupsTitle", "Wage bill by group")}
          </h3>
          <p className="mt-1 text-[11px] text-ink-muted">
            {translate(
              "budgetWageGroupsNote",
              "Squad groups are estimates: top 18 by OVR, remaining U21 players, then other reserves."
            )}
          </p>
          <dl className="mt-3 space-y-2">
            {wageGroups.map(([key, fallback, amount]) => (
              <div
                key={key}
                className="flex items-center justify-between gap-3 text-xs"
              >
                <dt className="text-ink-muted">{translate(key, fallback)}</dt>
                <dd className="tabular text-ink">
                  {!hasWageData
                    ? translate("budgetUnavailable", "Not available")
                    : amount === null
                    ? translate("budgetNotTracked", "Not tracked")
                    : weekly(amount)}
                </dd>
              </div>
            ))}
          </dl>

          <h4 className="mt-5 text-xs font-bold text-ink">
            {translate("budgetTopEarners", "Highest-paid players")}
          </h4>
          {calculation.topEarners.length > 0 ? (
            <ol className="mt-2 space-y-2">
              {calculation.topEarners.map((player) => (
                <li
                  key={player.id}
                  className="flex items-center justify-between gap-3 text-xs"
                >
                  <span className="min-w-0 truncate text-ink">
                    {player.name}
                    <span className="ml-2 text-ink-muted">
                      {player.position}
                    </span>
                  </span>
                  <span className="shrink-0 tabular text-ink">
                    {weekly(player.wage)}
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-2 text-xs text-ink-muted">
              {translate("budgetNoPlayers", "No player wage data is available.")}
            </p>
          )}
          <p className="mt-3 text-[11px] text-ink-muted">
            {translate(
              "budgetContractsUnavailable",
              "Contract expiry dates are not available in the current player data."
            )}
          </p>
        </section>

        <div className="space-y-3">
          <section className={panelClass()}>
            <h3 className="text-xs font-bold text-ink">
              {translate("budgetProjectionTitle", "End-of-season projection")}
            </h3>
            <dl className="mt-3 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-ink-muted">
                  {translate("budgetProjectedWagesLabel", "Projected squad wages")}
                </dt>
                <dd className="tabular font-semibold text-ink">
                  {hasWageData
                    ? `~${formatMoney(calculation.projectedSeasonWages)}`
                    : translate("budgetUnavailable", "Not available")}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-ink-muted">
                  {translate("budgetProjectedBalance", "Projected closing balance")}
                </dt>
                <dd className="text-ink-muted">
                  {translate("budgetNotTracked", "Not tracked")}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-ink-muted">
                  {translate("budgetFinancialRules", "Financial rules risk")}
                </dt>
                <dd className="text-ink-muted">
                  {translate("budgetUnavailable", "Not available")}
                </dd>
              </div>
            </dl>
            <p className="mt-3 text-[11px] leading-relaxed text-ink-muted">
              {translate(
                "budgetProjectionNote",
                "The balance and FFP/PSR risk cannot be calculated because club income, payments and financial limits are not modelled."
              )}
            </p>
          </section>

          <section className={panelClass()}>
            <h3 className="text-xs font-bold text-ink">
              {translate("budgetControlsTitle", "Budget planning allocation")}
            </h3>
            <p className="mt-1 text-[11px] leading-relaxed text-ink-muted">
              {translate(
                "budgetPlanOnly",
                "Planning only. This does not change the club's actual budget or transfer activity."
              )}
            </p>
            <label
              htmlFor="budget-wage-reserve"
              className="mt-4 flex items-center justify-between gap-3 text-xs text-ink"
            >
              <span>{translate("budgetReserveLabel", "Reserve for new wage commitments")}</span>
              <span className="tabular font-bold">{wageReservePercent}%</span>
            </label>
            <input
              id="budget-wage-reserve"
              type="range"
              min="0"
              max="60"
              step="5"
              value={wageReservePercent}
              onChange={(event) =>
                setWageReservePercent(Number(event.target.value))
              }
              disabled={calculation.transferBudget === null}
              className="mt-2 w-full accent-accent-bright disabled:opacity-50"
            />
            <dl className="mt-3 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-ink-muted">
                  {translate("budgetTransferPlan", "Planned transfer allocation")}
                </dt>
                <dd className="tabular text-ink">
                  {calculation.plannedTransferAllocation === null
                    ? translate("budgetUnavailable", "Not available")
                    : formatMoney(calculation.plannedTransferAllocation)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-ink-muted">
                  {translate("budgetAnnualWageReserve", "Planned annual wage reserve")}
                </dt>
                <dd className="tabular text-ink">
                  {calculation.plannedAnnualWageReserve === null
                    ? translate("budgetUnavailable", "Not available")
                    : formatMoney(calculation.plannedAnnualWageReserve)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-ink-muted">
                  {translate("budgetWeeklyEquivalent", "Weekly equivalent")}
                </dt>
                <dd className="tabular text-ink">
                  {calculation.plannedAnnualWageReserve === null
                    ? translate("budgetUnavailable", "Not available")
                    : weekly(calculation.plannedAnnualWageReserve / 52)}
                </dd>
              </div>
            </dl>
          </section>
        </div>
      </div>

      <div className="mt-3 grid gap-3 xl:grid-cols-2">
        <section className={panelClass()}>
          <h3 className="text-xs font-bold text-ink">
            {translate("budgetPendingTitle", "Pending commitments")}
          </h3>
          <p className="mt-2 text-xs text-ink-muted">
            {translate(
              "budgetPendingEmpty",
              "Agreed transfers, instalments, bonuses and signing fees are not tracked by the current save data."
            )}
          </p>
        </section>
        <section className={panelClass()}>
          <h3 className="text-xs font-bold text-ink">
            {translate("budgetLedgerTitle", "Recent ledger")}
          </h3>
          {hasWageData &&
          calculation.elapsedSeasonDays > 0 &&
          calculation.weeklyWageBill > 0 ? (
            <div className="mt-3 flex items-center justify-between gap-3 text-xs">
              <span className="text-ink-muted">
                {translate("budgetLedgerEstimate", "Current squad wages (estimate)")}
              </span>
              <span className="tabular text-ink">
                ~{formatMoney(calculation.accruedWages)}
              </span>
            </div>
          ) : (
            <p className="mt-2 text-xs text-ink-muted">
              {translate(
                "budgetLedgerEmpty",
                "No recorded financial transactions are available."
              )}
            </p>
          )}
          <p className="mt-3 text-[11px] text-ink-muted">
            {translate(
              "budgetLedgerNote",
              "This estimate is not a posted transaction or a club account balance."
            )}
          </p>
        </section>
      </div>
    </section>
  );
}
