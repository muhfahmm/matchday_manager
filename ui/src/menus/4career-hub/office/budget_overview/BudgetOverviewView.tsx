import { useEffect, useMemo, useState } from "react";
import {
  getActiveLang,
  useTranslation,
} from "../../../../i18n/useTranslation";
import {
  careerStorage,
  initializeCareerStorage,
} from "../../careerStorage.ts";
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

function ProgressBar({
  percent,
  tone = "accent",
}: {
  percent: number;
  tone?: "accent" | "muted";
}) {
  const safe = Math.max(0, Math.min(100, percent));
  return (
    <div
      className="h-1.5 w-full overflow-hidden rounded-full bg-hairline/60"
      role="presentation"
    >
      <div
        className={`h-full rounded-full transition-[width] duration-300 ${
          tone === "accent" ? "bg-accent-bright" : "bg-ink-muted/60"
        }`}
        style={{ width: `${safe}%` }}
      />
    </div>
  );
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
    let active = true;
    void initializeCareerStorage(saveId)
      .then(() => {
        if (!active) return;
        try {
          const saved = careerStorage.getItem(storageKey);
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
      })
      .catch((error: unknown) => {
        if (!active) return;
        setStorageError(true);
        console.error("Could not initialize career storage.", error);
      });
    return () => {
      active = false;
    };
  }, [saveId, storageKey]);

  useEffect(() => {
    if (loadedStorageKey !== storageKey || storageError) return;
    try {
      careerStorage.setItem(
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
  const unavailable = translate("budgetUnavailable", "Not available");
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

  const seasonProgress =
    hasWageData && calculation.projectedSeasonWages > 0
      ? (calculation.accruedWages / calculation.projectedSeasonWages) * 100
      : 0;

  const wageGroups: [string, string, number][] = [
    [
      "budgetFirstTeam",
      "First team (top 18 by OVR)",
      calculation.wageGroups.firstTeam,
    ],
    ["budgetReserves", "Reserves", calculation.wageGroups.reserves],
    ["budgetUnder21", "U21", calculation.wageGroups.under21],
  ];
  const wageGroupTotal = wageGroups.reduce(
    (sum, [, , amount]) => sum + (amount ?? 0),
    0
  );

  const untrackedItems: [string, string][] = [
    ["budgetIncomeMatchday", "Matchday and ticket income"],
    ["budgetIncomeBroadcast", "Broadcast income"],
    ["budgetIncomeCompetition", "Competition rewards"],
    ["budgetIncomePlayerSales", "Player sales"],
    ["budgetExpenseTransfers", "Transfers, signing and agent fees"],
    ["budgetExpenseStaff", "Staff and facilities"],
    ["budgetPendingTitle", "Pending commitments"],
    ["budgetFinancialRules", "Financial rules risk"],
  ];

  const notes: [string, string][] = [
    [
      "budgetTransferUntracked",
      "This is the club's recorded transfer budget. Agreed transfer commitments are not tracked.",
    ],
    [
      "budgetWageNote",
      "Estimated from loaded player wages; staff wages and an official wage ceiling are not available.",
    ],
    [
      "budgetWageGroupsNote",
      "Squad groups are estimates: top 18 by OVR, remaining U21 players, then other reserves.",
    ],
    [
      "budgetContractsUnavailable",
      "Contract expiry dates are not available in the current player data.",
    ],
    [
      "budgetProjectionNote",
      "The balance and FFP/PSR risk cannot be calculated because club income, payments and financial limits are not modelled.",
    ],
    [
      "budgetPlanOnly",
      "Planning only. This does not change the club's actual budget or transfer activity.",
    ],
    [
      "budgetLedgerNote",
      "This estimate is not a posted transaction or a club account balance.",
    ],
  ];

  return (
    <section className="rounded-menu border border-hairline bg-surface p-5">
      <h2 className="text-base font-extrabold text-ink">
        {translate("budgetTitle", "Budget Overview")}
      </h2>

      {/* Alerts */}
      {playersLoading && (
        <p className="mt-3 text-xs text-ink-muted">
          {translate("budgetLoading", "Loading squad wage data...")}
        </p>
      )}
      {playersError && (
        <p
          role="alert"
          className="mt-3 rounded-menu border border-danger/40 bg-danger/10 p-3 text-xs text-danger"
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
          className="mt-3 rounded-menu border border-danger/40 bg-danger/10 p-3 text-xs text-danger"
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

      {/* Headline figures */}
      <div className="mt-4 grid gap-3 lg:grid-cols-[1.3fr_1fr_1fr]">
        <div className="rounded-menu border border-accent/30 bg-accent/5 p-4">
          <div className="text-xs text-ink-muted">
            {translate("budgetTransferBudget", "Transfer budget")}
          </div>
          <div className="tabular mt-2 text-3xl font-extrabold leading-none text-accent-bright">
            {calculation.transferBudget === null
              ? unavailable
              : formatMoney(calculation.transferBudget)}
          </div>
        </div>

        <div className={panelClass()}>
          <div className="text-xs text-ink-muted">
            {translate("budgetWageAllocation", "Wage allocation")}
          </div>
          <div className="tabular mt-2 text-xl font-extrabold leading-none text-ink">
            {hasWageData ? weekly(calculation.weeklyWageBill) : unavailable}
          </div>
        </div>

        <div className={panelClass()}>
          <div className="text-xs text-ink-muted">
            {translate("budgetSeasonSpending", "Season spending")}
          </div>
          <div className="tabular mt-2 text-xl font-extrabold leading-none text-ink">
            {hasWageData ? `~${formatMoney(calculation.accruedWages)}` : unavailable}
          </div>
          {hasWageData && (
            <div className="mt-3">
              <ProgressBar percent={seasonProgress} />
              <div className="mt-1.5 flex items-center justify-between text-[11px] text-ink-muted">
                <span>{Math.round(seasonProgress)}%</span>
                <span className="tabular">
                  ~{formatMoney(calculation.projectedSeasonWages)}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Wages + planning */}
      <div className="mt-3 grid gap-3 xl:grid-cols-2">
        <section className={panelClass()}>
          <h3 className="text-sm font-bold text-ink">
            {translate("budgetWageGroupsTitle", "Wage bill by group")}
          </h3>

          <ul className="mt-4 space-y-3">
            {wageGroups.map(([key, fallback, amount]) => (
              <li key={key}>
                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="text-ink-muted">
                    {translate(key, fallback)}
                  </span>
                  <span className="tabular font-semibold text-ink">
                    {hasWageData ? weekly(amount) : unavailable}
                  </span>
                </div>
                {hasWageData && wageGroupTotal > 0 && (
                  <div className="mt-1.5">
                    <ProgressBar
                      percent={(amount / wageGroupTotal) * 100}
                      tone="muted"
                    />
                  </div>
                )}
              </li>
            ))}
          </ul>

          <h4 className="mt-6 border-t border-hairline pt-4 text-sm font-bold text-ink">
            {translate("budgetTopEarners", "Highest-paid players")}
          </h4>
          {calculation.topEarners.length > 0 ? (
            <ol className="mt-2 divide-y divide-hairline/60">
              {calculation.topEarners.map((player) => (
                <li
                  key={player.id}
                  className="flex items-center justify-between gap-3 py-2 text-xs"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="shrink-0 rounded bg-surface px-1.5 py-0.5 text-[10px] font-semibold text-ink-muted">
                      {player.position}
                    </span>
                    <span className="truncate text-ink">{player.name}</span>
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
        </section>

        <section className={panelClass()}>
          <h3 className="text-sm font-bold text-ink">
            {translate("budgetControlsTitle", "Budget planning allocation")}
          </h3>

          <label
            htmlFor="budget-wage-reserve"
            className="mt-4 flex items-center justify-between gap-3 text-xs text-ink-muted"
          >
            <span>
              {translate("budgetReserveLabel", "Reserve for new wage commitments")}
            </span>
            <span className="tabular text-sm font-bold text-ink">
              {wageReservePercent}%
            </span>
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

          {/* Split bar: transfers vs wage reserve */}
          <div
            className="mt-3 flex h-2 w-full overflow-hidden rounded-full bg-hairline/60"
            role="presentation"
          >
            <div
              className="bg-accent-bright transition-[width] duration-300"
              style={{ width: `${100 - wageReservePercent}%` }}
            />
            <div
              className="bg-amber-400 transition-[width] duration-300"
              style={{ width: `${wageReservePercent}%` }}
            />
          </div>

          <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-menu bg-surface p-3">
              <dt className="flex items-center gap-1.5 text-ink-muted">
                <span className="h-2 w-2 rounded-full bg-accent-bright" />
                {translate("budgetTransferPlan", "Planned transfer allocation")}
              </dt>
              <dd className="tabular mt-1.5 text-sm font-bold text-ink">
                {calculation.plannedTransferAllocation === null
                  ? unavailable
                  : formatMoney(calculation.plannedTransferAllocation)}
              </dd>
            </div>
            <div className="rounded-menu bg-surface p-3">
              <dt className="flex items-center gap-1.5 text-ink-muted">
                <span className="h-2 w-2 rounded-full bg-amber-400" />
                {translate("budgetAnnualWageReserve", "Planned annual wage reserve")}
              </dt>
              <dd className="tabular mt-1.5 text-sm font-bold text-ink">
                {calculation.plannedAnnualWageReserve === null
                  ? unavailable
                  : formatMoney(calculation.plannedAnnualWageReserve)}
              </dd>
              {calculation.plannedAnnualWageReserve !== null && (
                <dd className="tabular mt-0.5 text-[11px] text-ink-muted">
                  {weekly(calculation.plannedAnnualWageReserve / 52)}
                </dd>
              )}
            </div>
          </dl>
        </section>
      </div>

      {/* Untracked data, collapsed into one quiet strip */}
      <div className="mt-3 rounded-menu border border-dashed border-hairline px-4 py-3">
        <div className="text-xs font-semibold text-ink-muted">
          {translate("budgetNotTrackedYet", "Not tracked yet")}
        </div>
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {untrackedItems.map(([key, fallback]) => (
            <li
              key={key}
              className="rounded-full bg-elevated px-2.5 py-1 text-[11px] text-ink-muted"
            >
              {translate(key, fallback)}
            </li>
          ))}
        </ul>
      </div>

      {/* All long explanations live here, closed by default */}
      <details className="group mt-3 rounded-menu border border-hairline bg-elevated">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-2.5 text-xs font-semibold text-ink-muted hover:text-ink">
          <span>{translate("budgetNotesTitle", "Data notes")}</span>
          <span
            aria-hidden="true"
            className="text-base leading-none transition-transform group-open:rotate-90"
          >
            ›
          </span>
        </summary>
        <ul className="space-y-2 border-t border-hairline px-4 py-3">
          {notes.map(([key, fallback]) => (
            <li
              key={key}
              className="text-[11px] leading-relaxed text-ink-muted"
            >
              {translate(key, fallback)}
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}