import { useMemo, useState, type ReactNode } from "react";
import type { PlayerRow } from "../../../home/HomeTab";
import { useTranslation } from "../../../../../i18n/useTranslation";
import { ContractSourceBadge } from "../../../transfers/ContractSourceBadge";
import { getSeasonStartYear } from "../../../office/fixtures/fixturesData";
import {
  getPlayerCareerSeasonStats,
} from "../../../office/player_stats/playerStatsLogic";
import { PlayerCareerStatsTable } from "../../../office/player_stats/PlayerCareerStatsTable";
import { usePlayerMatchRecords } from "../../../office/player_stats/usePlayerMatchRecords";
import {
  estimateTransferFee,
  formatContractRemainingDuration,
  formatTransferCurrency,
  getContractRemainingDuration,
} from "../../../transfers/transferPlayerUtils";
import { InjuryHistoryView } from "./InjuryHistoryView";
import {
  getPlayerAvailableStamina,
  getPlayerInjuryState,
  usePlayerInjuries,
} from "../../logic/injuries_logic";
import { getStaminaRiskBand, usePlayerStamina } from "../../logic/stamina_logic";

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

type DetailTab = "profile" | "attributes" | "stats" | "injuries" | "contract";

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
  const {
    records: matchRecords,
    loadError: matchStatsLoadError,
  } = usePlayerMatchRecords(saveId);
  const { worldState: injuryWorldState } = usePlayerInjuries(
    saveId,
    currentDate ?? careerStartDate
  );
  const { worldState: staminaWorldState } = usePlayerStamina(
    saveId,
    currentDate ?? careerStartDate
  );
  const activeInjury = getPlayerInjuryState(
    player.id,
    injuryWorldState
  )?.activeInjury;
  const stamina = getPlayerAvailableStamina(
    player.id,
    injuryWorldState,
    95,
    staminaWorldState
  );
  const staminaRisk = getStaminaRiskBand(stamina);
  const staminaRiskLabel =
    t[`staminaRisk_${staminaRisk}`] ?? staminaRisk.replace("_", " ");
  const seasonStats = useMemo(
    () =>
      matchRecords === null
        ? null
        : getPlayerCareerSeasonStats(
            matchRecords,
            player,
            undefined,
            getSeasonStartYear(careerStartDate),
            getSeasonStartYear(currentDate ?? careerStartDate)
          ),
    [careerStartDate, currentDate, matchRecords, player]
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
    { id: "injuries", label: t.injuryHistoryTab ?? "Injury history" },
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
          <div className="relative shrink-0">
            <span className="flex h-12 w-12 items-center justify-center rounded-menu border border-accent/40 bg-accent/10 text-lg font-extrabold text-accent-bright">
              {player.ovr}
            </span>
            {activeInjury && (
              <span
                role="img"
                aria-label={t.injuryUnavailableThrough ?? "Unavailable through injury"}
                title={`${t.injuryUnavailableThrough ?? "Unavailable through injury"} · ${activeInjury.daysRemaining} ${t.daysShort ?? "days"}`}
                className="absolute -right-1 -top-1 flex size-5 items-center justify-center rounded-full border-2 border-surface bg-red-500 text-xs font-black text-white"
              >
                <svg viewBox="0 0 16 16" aria-hidden="true" className="h-3 w-3">
                  <path d="M6 2h4v4h4v4h-4v4H6v-4H2V6h4V2Z" fill="currentColor" />
                </svg>
              </span>
            )}
          </div>
          <div className="min-w-0">
            <h2 className="truncate text-base font-extrabold sm:text-lg">
              {player.name}
            </h2>
            <p className="truncate text-xs text-ink-muted">
              {player.nationality} · {clubName}
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-[11px]">
              <span className="font-semibold text-ink">
                {t.colStamina ?? "Stamina"}: {stamina}%
              </span>
              <span
                className={`rounded px-1.5 py-0.5 font-bold ${
                  staminaRisk === "critical" || staminaRisk === "high_risk"
                    ? "bg-red-500/15 text-red-300"
                    : staminaRisk === "caution"
                      ? "bg-amber-500/15 text-amber-300"
                      : "bg-emerald-500/15 text-emerald-300"
                }`}
              >
                {staminaRiskLabel}
              </span>
              {activeInjury && (
                <span className="text-red-300">
                  · {(t.injuryDaysRemaining ?? "{days} days remaining").replace(
                    "{days}",
                    String(activeInjury.daysRemaining)
                  )}
                </span>
              )}
            </p>
          </div>
        </div>
      </header>

      <nav
        aria-label={t.transferPlayerDetailTabs ?? "Player detail sections"}
        role="tablist"
        className="grid grid-cols-5 border-b border-hairline"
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
              <PlayerCareerStatsTable seasons={seasonStats} translations={t} />
            )}
          </div>
        )}

        {activeTab === "injuries" && (
          <div className="py-3">
            <InjuryHistoryView
              playerId={player.id}
              worldState={injuryWorldState}
              playerName={player.name}
            />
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
