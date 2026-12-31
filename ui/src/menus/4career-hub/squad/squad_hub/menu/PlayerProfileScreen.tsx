import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { PlayerRow } from "../../../home/HomeTab";
import { useTranslation } from "../../../../../i18n/useTranslation";
import { ContractSourceBadge } from "../../../transfers/ContractSourceBadge";
import { getSeasonStartYear } from "../../../office/fixtures/fixturesData";
import {
  getPlayerCareerSeasonStats,
  parsePlayerMatchRecords,
  PLAYER_STATS_UPDATED_EVENT,
  type PlayerMatchRecord,
} from "../../../office/player_stats/playerStatsLogic";
import {
  estimateTransferFee,
  formatContractRemainingDuration,
  formatTransferCurrency,
  getContractRemainingDuration,
} from "../../../transfers/transferPlayerUtils";

interface PlayerProfileScreenProps {
  player: PlayerRow;
  saveId: string;
  clubId: string;
  careerStartDate: string;
  currentDate?: string;
  clubName?: string;
  clubCountry?: string;
  clubLeague?: string;
  onBack: () => void;
}

type DetailTab = "profile" | "attributes" | "stats" | "contract";

export function PlayerProfileScreen({
  player,
  saveId,
  clubId,
  careerStartDate,
  currentDate,
  clubName = "",
  clubCountry = "",
  clubLeague = "",
  onBack,
}: PlayerProfileScreenProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const [activeTab, setActiveTab] = useState<DetailTab>("profile");
  const [matchRecords, setMatchRecords] = useState<PlayerMatchRecord[] | null>(
    null
  );
  const [matchStatsLoadError, setMatchStatsLoadError] = useState<string | null>(
    null
  );
  useEffect(() => {
    const loadRecords = () => {
      try {
        setMatchRecords(
          parsePlayerMatchRecords(
            window.localStorage.getItem(`matchday_player_stats_v1:${saveId}`)
          )
        );
        setMatchStatsLoadError(null);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Unknown player stats error.";
        setMatchRecords(null);
        setMatchStatsLoadError(message);
        console.error("Could not load player profile statistics.", error);
      }
    };

    loadRecords();
    window.addEventListener(PLAYER_STATS_UPDATED_EVENT, loadRecords);
    window.addEventListener("storage", loadRecords);
    return () => {
      window.removeEventListener(PLAYER_STATS_UPDATED_EVENT, loadRecords);
      window.removeEventListener("storage", loadRecords);
    };
  }, [saveId]);
  const seasonStats = useMemo(
    () =>
      matchRecords === null
        ? null
        : getPlayerCareerSeasonStats(
            matchRecords,
            player,
            clubId,
            getSeasonStartYear(careerStartDate),
            getSeasonStartYear(currentDate ?? careerStartDate)
          ),
    [careerStartDate, clubId, currentDate, matchRecords, player]
  );
  const positions = Array.from(
    new Set(
      [
        player.primary_position ?? player.position,
        player.secondary_position,
        player.tertiary_position,
      ].filter((position): position is string => Boolean(position))
    )
  );
  const positionLabel = positions.join(" / ") || player.position;
  const tabs: { id: DetailTab; label: string }[] = [
    { id: "profile", label: t.transferPlayerProfileTab ?? "Profile" },
    { id: "attributes", label: t.transferPlayerAttributesTab ?? "Attributes" },
    { id: "stats", label: t.transferPlayerStatsTab ?? "Stats" },
    { id: "contract", label: t.transferPlayerContractTab ?? "Contract" },
  ];
  const expiry = player.contract_expires_at;
  const remaining = getContractRemainingDuration(expiry, currentDate ?? "");
  const remainingLabel = formatContractRemainingDuration(remaining, t);
  const unavailable = t.transferExpiryNotTracked ?? "Not tracked";

  const detailValue = (label: string, value: ReactNode) => (
    <div className="rounded-menu border border-hairline bg-elevated p-3">
      <dt className="text-[11px] text-ink-muted">{label}</dt>
      <dd className="mt-1 break-words text-sm font-semibold text-ink">
        {value}
      </dd>
    </div>
  );

  return (
    <section className="rounded-menu border border-hairline bg-surface p-5 text-ink">
      <header className="flex flex-col gap-4 border-b border-hairline pb-4 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={onBack}
          className="w-fit rounded-menu border border-hairline bg-elevated px-3 py-2 text-xs font-semibold text-ink hover:border-accent"
        >
          {t.backToSquad ?? "Back to Squad"}
        </button>
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-menu border border-accent/40 bg-accent/10 text-lg font-extrabold text-accent-bright">
            {player.ovr}
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-base font-extrabold sm:text-lg">
              {player.name}
            </h2>
            <p className="truncate text-xs text-ink-muted">
              {player.nationality} · {clubName}
            </p>
          </div>
        </div>
      </header>

      <nav
        aria-label={t.transferPlayerDetailTabs ?? "Player detail sections"}
        role="tablist"
        className="grid grid-cols-4 border-b border-hairline"
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`border-b-2 px-2 py-3 text-xs font-bold transition sm:text-sm ${
              activeTab === tab.id
                ? "border-accent-bright text-accent-bright"
                : "border-transparent text-ink-muted hover:text-ink"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      <div role="tabpanel" className="min-h-0 p-1 sm:p-2">
        {activeTab === "profile" && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {detailValue(
              t.transferSearchPosition ?? "Position",
              positionLabel
            )}
            {detailValue(
              t.transferSearchAge ?? "Age",
              `${player.age} ${t.ageYearsShort ?? "yrs"}`
            )}
            {detailValue(
              t.transferSearchNationality ?? "Nationality/Region",
              player.nationality || "—"
            )}
            {detailValue(t.transferSearchTeam ?? "Team", clubName || "—")}
            {detailValue(
              t.transferSearchCountry ?? "Country/Region",
              clubCountry || "—"
            )}
            {detailValue(
              t.transferSearchLeague ?? "League",
              clubLeague || "—"
            )}
            {detailValue(t.transferShortlistOvr ?? "OVR", player.ovr)}
            {detailValue(t.transferPotential ?? "Potential", player.pot)}
          </div>
        )}

        {activeTab === "attributes" && (
          <div className="space-y-4">
            <p className="rounded-menu border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-100">
              {t.transferPlayerAttributesUnavailable ??
                "Detailed technical, physical, and mental attributes are not available in the player database."}
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              {detailValue(t.transferShortlistOvr ?? "OVR", player.ovr)}
              {detailValue(t.transferPotential ?? "Potential", player.pot)}
              {detailValue(
                t.transferSearchPosition ?? "Position",
                positionLabel
              )}
            </div>
          </div>
        )}

        {activeTab === "stats" && (
          <div className="space-y-4 py-3">
            {matchStatsLoadError && (
              <p
                role="alert"
                className="rounded-menu border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200"
              >
                {t.playerStatsLoadError ??
                  "Player statistics could not be loaded. Check the error details."}{" "}
                {matchStatsLoadError}
              </p>
            )}
            {!matchStatsLoadError && matchRecords === null && (
              <p className="rounded-menu border border-hairline bg-elevated p-3 text-center text-sm text-ink-muted">
                {t.playerMatchStatsLoading ??
                  "Loading player match statistics..."}
              </p>
            )}
            {seasonStats && !matchStatsLoadError && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-hairline text-[11px] text-ink-muted">
                      <th className="py-2 pr-3">
                        {t.playerStatsSeason ?? "Season"}
                      </th>
                      <th className="py-2 pr-3 text-center">
                        {t.colApp ?? "App"}
                      </th>
                      <th className="py-2 pr-3 text-center">
                        {t.colMinutes ?? "Minutes"}
                      </th>
                      <th className="py-2 pr-3 text-center">
                        {t.colGoals ?? "Goals"}
                      </th>
                      <th className="py-2 pr-3 text-center">
                        {t.colAssists ?? "Assists"}
                      </th>
                      <th className="py-2 pr-3 text-center">
                        {t.colAvg ?? "Avg"}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {seasonStats.map(({ seasonNumber, stats }) => (
                      <tr
                        key={seasonNumber}
                        className="border-b border-hairline/50"
                      >
                        <td className="py-2.5 pr-3 font-semibold text-ink">
                          {(t.playerStatsSeasonNumber ?? "Season {season}").replace(
                            "{season}",
                            String(seasonNumber)
                          )}
                        </td>
                        <td className="tabular py-2.5 pr-3 text-center text-ink">
                          {stats.appearances}
                        </td>
                        <td className="tabular py-2.5 pr-3 text-center text-ink">
                          {stats.minutes.toLocaleString()}
                        </td>
                        <td className="tabular py-2.5 pr-3 text-center text-ink">
                          {stats.goals}
                        </td>
                        <td className="tabular py-2.5 pr-3 text-center text-ink">
                          {stats.assists}
                        </td>
                        <td className="tabular py-2.5 pr-3 text-center font-bold text-accent-bright">
                          {stats.appearances > 0
                            ? stats.averageRating.toFixed(2)
                            : "0.00"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === "contract" && (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              {detailValue(
                t.transferWeeklyWage ?? "Weekly wage (€)",
                formatTransferCurrency(
                  player.weekly_wage_eur ?? player.wage
                )
              )}
              {detailValue(
                t.transferPlayerEstimatedFee ?? "Estimated transfer fee",
                formatTransferCurrency(estimateTransferFee(player))
              )}
              {detailValue(
                t.transferPlayerContractExpiry ?? "Contract expiry",
                expiry ?? unavailable
              )}
              {detailValue(
                t.transferContractRemaining ?? "Time remaining",
                remainingLabel
              )}
              {detailValue(
                t.transferContractSource ?? "Data source",
                <ContractSourceBadge
                  source={player.contract_source}
                  translations={t}
                />
              )}
              {detailValue(
                t.transferReleaseClause ?? "Release clause (€)",
                player.release_clause_eur == null
                  ? unavailable
                  : formatTransferCurrency(player.release_clause_eur)
              )}
              {detailValue(
                t.transferSellOnClause ?? "Sell-on clause (%)",
                player.sell_on_pct == null
                  ? unavailable
                  : `${player.sell_on_pct}%`
              )}
              {detailValue(
                t.transferAppearanceBonus ?? "Appearance bonus (€)",
                player.appearance_bonus_eur == null
                  ? unavailable
                  : formatTransferCurrency(player.appearance_bonus_eur)
              )}
            </div>
            <p className="rounded-menu border border-hairline bg-surface p-3 text-xs text-ink-muted">
              {t.transferPlayerContractUnavailable ??
                "Some contract terms may not be available in the player database."}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
