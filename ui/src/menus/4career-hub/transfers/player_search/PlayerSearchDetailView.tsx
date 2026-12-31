import { useState } from "react";
import { useTranslation } from "../../../../i18n/useTranslation";
import type { PlayerRow } from "../../home/HomeTab";
import {
  estimateTransferFee,
  formatTransferCurrency,
} from "../transferPlayerUtils";

export interface PlayerSearchDetail {
  player: PlayerRow;
  clubId: string;
  clubName: string;
  clubCountry: string;
  clubLeague: string;
}

type DetailTab = "profile" | "attributes" | "stats" | "contract";

interface PlayerSearchDetailViewProps {
  result: PlayerSearchDetail;
  onBack: () => void;
}

export function PlayerSearchDetailView({
  result,
  onBack,
}: PlayerSearchDetailViewProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const [activeTab, setActiveTab] = useState<DetailTab>("profile");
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
    { id: "contract", label: t.transferPlayerContractTab ?? "Contract" },
  ];

  const detailValue = (label: string, value: string | number) => (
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
          <div className="flex min-h-48 items-center justify-center">
            <p className="max-w-lg rounded-menu border border-dashed border-hairline p-5 text-center text-sm text-ink-muted">
              {t.transferPlayerStatsUnavailable ??
                "Match statistics for players at other clubs are not tracked in this career yet."}
            </p>
          </div>
        )}

        {activeTab === "contract" && (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              {detailValue(
                t.transferWeeklyWage ?? "Weekly wage (€)",
                formatTransferCurrency(result.player.wage)
              )}
              {detailValue(
                t.transferPlayerEstimatedFee ?? "Estimated transfer fee",
                formatTransferCurrency(estimateTransferFee(result.player))
              )}
              {detailValue(
                t.transferPlayerContractExpiry ?? "Contract expiry",
                t.transferExpiryNotTracked ?? "Not tracked"
              )}
            </div>
            <p className="rounded-menu border border-hairline bg-surface p-3 text-xs text-ink-muted">
              {t.transferPlayerContractUnavailable ??
                "Contract length, clauses, and expiry are not provided by the player database."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
