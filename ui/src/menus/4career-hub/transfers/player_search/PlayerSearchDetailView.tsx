import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useTranslation } from "../../../../i18n/useTranslation";
import type { PlayerRow } from "../../home/HomeTab";
import { ContractSourceBadge } from "../ContractSourceBadge";
import { getSeasonStartYear } from "../../office/fixtures/fixturesData";
import { PlayerCareerStatsTable } from "../../office/player_stats/PlayerCareerStatsTable";
import { getPlayerCareerSeasonStats } from "../../office/player_stats/playerStatsLogic";
import { usePlayerMatchRecords } from "../../office/player_stats/usePlayerMatchRecords";
import {
  getPlayerAvailableStamina,
  getPlayerInjuryState,
  usePlayerInjuries,
} from "../../squad/logic/injuries_logic";
import { getStaminaRiskBand, usePlayerStamina } from "../../squad/logic/stamina_logic";
import { InjuryHistoryView } from "../../squad/squad_hub/menu/InjuryHistoryView";
import {
  estimateTransferFee,
  formatContractRemainingDuration,
  formatTransferCurrency,
  getContractRemainingDuration,
} from "../transferPlayerUtils";

export interface PlayerSearchDetail {
  player: PlayerRow;
  clubId: string;
  clubName: string;
  clubCountry: string;
  clubLeague: string;
}

type DetailTab = "profile" | "attributes" | "stats" | "injuries" | "contract";

interface PlayerSearchDetailViewProps {
  result: PlayerSearchDetail;
  saveId: string;
  careerStartDate: string;
  currentDate: string;
  onBack: () => void;
}

export function PlayerSearchDetailView({
  result,
  saveId,
  careerStartDate,
  currentDate,
  onBack,
}: PlayerSearchDetailViewProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const [activeTab, setActiveTab] = useState<DetailTab>("profile");
  const { records, loadError } = usePlayerMatchRecords(saveId);
  const { worldState: injuryWorldState } = usePlayerInjuries(
    saveId,
    currentDate
  );
  const { worldState: staminaWorldState } = usePlayerStamina(
    saveId,
    currentDate
  );
  const activeInjury = getPlayerInjuryState(
    result.player.id,
    injuryWorldState
  )?.activeInjury;
  const stamina = getPlayerAvailableStamina(
    result.player.id,
    injuryWorldState,
    95,
    staminaWorldState
  );
  const staminaRisk = getStaminaRiskBand(stamina);
  const staminaRiskLabel =
    t[`staminaRisk_${staminaRisk}`] ?? staminaRisk.replace("_", " ");
  const seasonStats = useMemo(
    () =>
      records === null
        ? null
        : getPlayerCareerSeasonStats(
            records,
            result.player,
            undefined,
            getSeasonStartYear(careerStartDate),
            getSeasonStartYear(currentDate)
          ),
    [careerStartDate, currentDate, records, result.player]
  );
  const positions = Array.from(
    new Set(
      [
        result.player.primary_position ?? result.player.position,
        result.player.secondary_position,
        result.player.tertiary_position,
      ].filter((position): position is string => Boolean(position))
    )
  );
  const tabs: { id: DetailTab; label: string }[] = [
    { id: "profile", label: t.transferPlayerProfileTab ?? "Profile" },
    { id: "attributes", label: t.transferPlayerAttributesTab ?? "Attributes" },
    { id: "stats", label: t.transferPlayerStatsTab ?? "Stats" },
    { id: "injuries", label: t.injuryHistoryTab ?? "Injury history" },
    { id: "contract", label: t.transferPlayerContractTab ?? "Contract" },
  ];
  const expiry = result.player.contract_expires_at;
  const remaining = getContractRemainingDuration(expiry, currentDate);
  const source = result.player.contract_source;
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
    <div className="flex flex-col gap-4 text-ink">
      <header className="flex flex-col gap-4 border-b border-hairline pb-4 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={onBack}
          className="w-fit rounded-menu border border-hairline bg-elevated px-3 py-2 text-xs font-semibold text-ink hover:border-accent"
        >
          {t.transferSearchBackToResults ?? "Back to search results"}
        </button>
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-menu border border-accent/40 bg-accent/10 text-lg font-extrabold text-accent-bright">
            {result.player.ovr}
          </span>
          <div className="min-w-0">
            <h2
              id="transfer-player-detail-title"
              className="truncate text-base font-extrabold sm:text-lg"
            >
              {result.player.name}
            </h2>
            <p className="truncate text-xs text-ink-muted">
              {result.player.nationality} · {result.clubName}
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
              positions.join(" / ") || result.player.position
            )}
            {detailValue(
              t.transferSearchAge ?? "Age",
              `${result.player.age} ${t.ageYearsShort ?? "yrs"}`
            )}
            {detailValue(
              t.transferSearchNationality ?? "Nationality/Region",
              result.player.nationality || "—"
            )}
            {detailValue(t.transferSearchTeam ?? "Team", result.clubName)}
            {detailValue(
              t.medicalStatus ?? "Medical status",
              `${activeInjury
                ? `${t.injuryUnavailable ?? "Unavailable"} · ${
                    t[`injuryType_${activeInjury.injuryType}`] ??
                    activeInjury.injuryType.replace(/_/g, " ")
                  } · ${(t.injuryDaysRemaining ?? "{days} days remaining").replace(
                    "{days}",
                    String(activeInjury.daysRemaining)
                  )}`
                : t.injuryAvailable ?? "Available"} · ${t.colStamina ?? "Stamina"} ${stamina}% (${staminaRiskLabel})`
            )}
            {detailValue(
              t.transferSearchCountry ?? "Country/Region",
              result.clubCountry || "—"
            )}
            {detailValue(
              t.transferSearchLeague ?? "League",
              result.clubLeague || "—"
            )}
            {detailValue(t.transferShortlistOvr ?? "OVR", result.player.ovr)}
            {detailValue(t.transferPotential ?? "Potential", result.player.pot)}
          </div>
        )}

        {activeTab === "attributes" && (
          <div className="space-y-4">
            <p className="rounded-menu border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-100">
              {t.transferPlayerAttributesUnavailable ??
                "Detailed technical, physical, and mental attributes are not available in the player database."}
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              {detailValue(t.transferShortlistOvr ?? "OVR", result.player.ovr)}
              {detailValue(
                t.transferPotential ?? "Potential",
                result.player.pot
              )}
              {detailValue(
                t.transferSearchPosition ?? "Position",
                positions.join(" / ") || result.player.position
              )}
            </div>
          </div>
        )}

        {activeTab === "stats" && (
          <div className="space-y-4 py-3">
            {loadError && (
              <p
                role="alert"
                className="rounded-menu border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200"
              >
                {t.playerStatsLoadError ??
                  "Player statistics could not be loaded. Check the error details."}{" "}
                {loadError}
              </p>
            )}
            {!loadError && records === null && (
              <p className="rounded-menu border border-hairline bg-elevated p-3 text-center text-sm text-ink-muted">
                {t.playerMatchStatsLoading ??
                  "Loading player match statistics..."}
              </p>
            )}
            {seasonStats && !loadError && (
              <PlayerCareerStatsTable seasons={seasonStats} translations={t} />
            )}
          </div>
        )}

        {activeTab === "injuries" && (
          <div className="py-3">
            <InjuryHistoryView
              playerId={result.player.id}
              worldState={injuryWorldState}
              playerName={result.player.name}
            />
          </div>
        )}

        {activeTab === "contract" && (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              {detailValue(
                t.transferWeeklyWage ?? "Weekly wage (€)",
                formatTransferCurrency(
                  result.player.weekly_wage_eur ?? result.player.wage
                )
              )}
              {detailValue(
                t.transferPlayerEstimatedFee ?? "Estimated transfer fee",
                formatTransferCurrency(estimateTransferFee(result.player))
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
                <ContractSourceBadge source={source} translations={t} />
              )}
              {detailValue(
                t.transferReleaseClause ?? "Release clause (€)",
                result.player.release_clause_eur == null
                  ? unavailable
                  : formatTransferCurrency(result.player.release_clause_eur)
              )}
              {detailValue(
                t.transferSellOnClause ?? "Sell-on clause (%)",
                result.player.sell_on_pct == null
                  ? unavailable
                  : `${result.player.sell_on_pct}%`
              )}
              {detailValue(
                t.transferAppearanceBonus ?? "Appearance bonus (€)",
                result.player.appearance_bonus_eur == null
                  ? unavailable
                  : formatTransferCurrency(result.player.appearance_bonus_eur)
              )}
            </div>
            <p className="rounded-menu border border-hairline bg-surface p-3 text-xs text-ink-muted">
              {t.transferPlayerContractUnavailable ??
                "Some contract terms may not be available in the player database."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
