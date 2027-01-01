import { useMemo, useState } from "react";
import { SquadPlayerActionsMenu } from "../../../../components/SquadPlayerActionsMenu";
import { useTranslation } from "../../../../i18n/useTranslation";
import type { PlayerRow } from "../../home/HomeTab";
import { PlayerProfileScreen } from "./menu/PlayerProfileScreen";
import { OverviewTable } from "./menu/OverviewTable";
import { StatisticsTable } from "./menu/StatisticsTable";
import { FinancialTable } from "./menu/FinancialTable";
import { DevelopmentTable } from "./menu/DevelopmentTable";
import { ReleasePlayerAlert } from "./menu/3finacial_menu/ReleasePlayerAlert";
import { ContractExtensionMenu } from "./menu/3finacial_menu/ContractExtensionMenu";
import { ShirtNumberModal } from "./menu/1oriview_menu/ShirtNumberModal";
import { SquadRoleModal } from "./menu/1oriview_menu/SquadRoleModal";
import { PlayerInteractionModal } from "./menu/1oriview_menu/PlayerInteractionModal";
import {
  InjuriesSuspensionsMenu,
  type ActiveSquadInjury,
} from "./menu/InjuriesSuspensionsMenu";
import {
  getPlayerAvailableStamina,
  getPlayerInjuryState,
  usePlayerInjuries,
} from "../logic/injuries_logic";
import { getStaminaRiskBand, usePlayerStamina } from "../logic/stamina_logic";
import {
  getContractExpiryDate,
  renewPlayerContract,
  setListedPlayer,
  useTransferCareerStore,
} from "../../transfers/transferStore";

interface SquadTabProps {
  players: PlayerRow[];
  saveId: string;
  clubId: string;
  clubName: string;
  clubCountry?: string;
  clubLeague?: string;
  currentDate: string;
  careerStartDate: string;
  readOnly?: boolean;
  onProfileViewChange?: (isViewing: boolean) => void;
}

type SquadSubTab = "overview" | "statistics" | "financial" | "development";

export function SquadTab({
  players,
  saveId,
  clubId,
  clubName,
  clubCountry,
  clubLeague,
  currentDate,
  careerStartDate,
  readOnly = false,
  onProfileViewChange,
}: SquadTabProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const transferCareerStore = useTransferCareerStore(saveId);
  const { worldState: injuryWorldState, error: injuryError } =
    usePlayerInjuries(saveId, currentDate);
  const { worldState: staminaWorldState, error: staminaError } =
    usePlayerStamina(saveId, currentDate);
  const [subTab, setSubTab] = useState<SquadSubTab>("overview");
  const [viewMode, setViewMode] = useState<"table" | "cards">("table");
  const [search, setSearch] = useState("");
  const [posFilter, setPosFilter] = useState<"ALL" | "GK" | "DF" | "MF" | "FW">("ALL");
  const [selectedPlayerId, setSelectedPlayerId] = useState<string>(
    players[0]?.id ?? ""
  );
  const [profilePlayer, setProfilePlayer] = useState<PlayerRow | null>(null);
  const [showInjuriesMenu, setShowInjuriesMenu] = useState(false);
  const [releasedIds, setReleasedIds] = useState<Record<string, boolean>>({});
  const transferListedIds = Object.fromEntries(
    transferCareerStore.store.lists
      .filter((item) => item.clubId === clubId && item.transferListed)
      .map((item) => [item.player.id, true])
  );
  const loanListedIds = Object.fromEntries(
    transferCareerStore.store.lists
      .filter((item) => item.clubId === clubId && item.loanListed)
      .map((item) => [item.player.id, true])
  );
  const signedPlayerIds = new Set(
    transferCareerStore.store.history
      .filter(
        (record) => record.status === "completed" && record.toClubId === clubId
      )
      .map((record) => record.playerId)
  );
  const contractOverrides = Object.fromEntries(
    Object.values(transferCareerStore.store.contracts)
      .filter(
        (contract) =>
          contract.clubId === clubId && signedPlayerIds.has(contract.playerId)
      )
      .map((contract) => [
        contract.playerId,
        {
          years: contract.years,
          wage: contract.weeklyWage,
          expiresAt:
            contract.expiresAt ??
            getContractExpiryDate(contract.updatedAt, contract.years),
          contractSource: "renewed" as const,
        },
      ])
  );
  const [releaseAlertPlayer, setReleaseAlertPlayer] = useState<PlayerRow | null>(null);
  const [extendContractPlayer, setExtendContractPlayer] = useState<PlayerRow | null>(null);
  const [shirtNumbers, setShirtNumbers] = useState<Record<string, string>>({});
  const [squadRoles, setSquadRoles] = useState<Record<string, string>>({});
  const [u21Ids, setU21Ids] = useState<Record<string, boolean>>({});
  const [shirtModalPlayer, setShirtModalPlayer] = useState<PlayerRow | null>(null);
  const [shirtInput, setShirtInput] = useState("");
  const [roleModalPlayer, setRoleModalPlayer] = useState<PlayerRow | null>(null);
  const [interactionModalPlayer, setInteractionModalPlayer] = useState<PlayerRow | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    player: PlayerRow;
    mode: "default" | "financial";
  } | null>(null);

  const filteredPlayers = useMemo(() => {
    const posToGroup = (pos: string) => {
      if (pos === "GK") return "GK";
      if (["LB", "CB", "LCB", "RCB", "RB", "LWB", "RWB", "DF"].includes(pos)) return "DF";
      if (["LW", "RW", "CF", "ST", "FW"].includes(pos)) return "FW";
      return "MF";
    };
    return players.filter((p) => {
      if (releasedIds[p.id]) return false;
      const matchesPos = posFilter === "ALL" || posToGroup(p.position) === posFilter;
      const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase());
      return matchesPos && matchesSearch;
    });
  }, [players, posFilter, search, releasedIds]);

  const selectedPlayer =
    players.find((p) => p.id === selectedPlayerId) ?? filteredPlayers[0] ?? null;
  const activeInjuries: ActiveSquadInjury[] = players.flatMap((player) => {
    const injury = getPlayerInjuryState(player.id, injuryWorldState)?.activeInjury;
    return injury ? [{ player, injury }] : [];
  });

  const avgStamina = useMemo(() => {
    if (players.length === 0) return 95;
    const staminaValues = players.map((player) => {
      return getPlayerAvailableStamina(
        player.id,
        injuryWorldState,
        95,
        staminaWorldState
      );
    });
    return Math.round(
      staminaValues.reduce((sum, stamina) => sum + stamina, 0) /
        staminaValues.length
    );
  }, [injuryWorldState, players, staminaWorldState]);

  const totalMarketValue = useMemo(() => {
    return players.reduce(
      (sum, p) => sum + Math.max(1.5, (p.ovr - 65) * 3.2 + (p.pot - p.ovr) * 2.5),
      0
    );
  }, [players]);

  const totalWageBill = useMemo(() => {
    return players.reduce((s, p) => s + (p.wage ?? 0), 0);
  }, [players]);

  const formatWage = (w: number) =>
    w >= 1_000_000
      ? `€${(w / 1_000_000).toFixed(2)}M/wk`
      : `€${Math.round(w / 1_000)}K/wk`;

  const avgAge = useMemo(() => {
    if (players.length === 0) return "24.5";
    return (players.reduce((s, p) => s + p.age, 0) / players.length).toFixed(1);
  }, [players]);

  const subTabs: { key: SquadSubTab; label: string }[] = [
    { key: "overview", label: t.tabOverview ?? "Overview" },
    { key: "statistics", label: t.tabStatistics ?? "Statistics" },
    { key: "financial", label: t.tabFinancial ?? "Financial" },
    { key: "development", label: t.tabDevelopment ?? "Development" },
  ];
  const contextMenuItems = !readOnly && contextMenu
    ? (() => {
        const player = contextMenu.player;
        if (contextMenu.mode === "financial") {
          return [
            {
              id: "transfer-list",
              label: t.ctxFinTransfer ?? "Add to Transfer List",
              tone: "primary" as const,
              onSelect: () =>
                transferCareerStore.update((store) =>
                  setListedPlayer(
                    store,
                    { player, clubId, clubName },
                    "transfer",
                    !transferListedIds[player.id]
                  )
                ),
            },
            {
              id: "loan-list",
              label: t.ctxFinLoan ?? "Add to Loan List",
              onSelect: () =>
                transferCareerStore.update((store) =>
                  setListedPlayer(
                    store,
                    { player, clubId, clubName },
                    "loan",
                    !loanListedIds[player.id]
                  )
                ),
            },
            {
              id: "release",
              label: t.ctxFinRelease ?? "Release Player",
              tone: "danger" as const,
              onSelect: () => setReleaseAlertPlayer(player),
            },
            {
              id: "extend-contract",
              label: t.ctxFinExtend ?? "Extend Contract",
              tone: "accent" as const,
              onSelect: () => setExtendContractPlayer(player),
            },
          ];
        }

        return [
          {
            id: "profile",
            label: t.ctxProfile ?? "Player Profile",
            tone: "primary" as const,
            onSelect: () => {
              setProfilePlayer(player);
              onProfileViewChange?.(true);
            },
          },
          {
            id: "squad-role",
            label: t.ctxSquadRole ?? "Set Squad Role",
            onSelect: () => setRoleModalPlayer(player),
          },
          {
            id: "shirt-number",
            label: t.ctxShirtNumber ?? "Change Shirt Number",
            onSelect: () => {
              setShirtInput(
                shirtNumbers[player.id] ?? player.id.split("-")[1] ?? "1"
              );
              setShirtModalPlayer(player);
            },
          },
          {
            id: "youth-team",
            label: u21Ids[player.id]
              ? t.ctxPromoteSenior ?? "Promote to Senior"
              : t.ctxU21 ?? "Move to U-21",
            onSelect: () =>
              setU21Ids((previous) => ({
                ...previous,
                [player.id]: !previous[player.id],
              })),
          },
          {
            id: "interaction",
            label: t.ctxInteraction ?? "Player Interaction",
            onSelect: () => setInteractionModalPlayer(player),
          },
        ];
      })()
    : [];

  if (profilePlayer && !readOnly) {
    return (
      <PlayerProfileScreen
        player={profilePlayer}
        saveId={saveId}
        clubId={clubId}
        careerStartDate={careerStartDate}
        currentDate={currentDate}
        clubName={clubName}
        clubCountry={clubCountry}
        clubLeague={clubLeague}
        onBack={() => {
          setProfilePlayer(null);
          onProfileViewChange?.(false);
        }}
      />
    );
  }

  return (
    <div
      className="flex flex-col gap-4"
      onClick={() => contextMenu && setContextMenu(null)}
    >
      {!readOnly && transferCareerStore.error && (
        <p role="alert" className="rounded-menu border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200">
          {t.transferStoreError ?? "Transfer data could not be loaded or saved."}{" "}
          {transferCareerStore.error}
        </p>
      )}
      {injuryError && (
        <p role="alert" className="rounded-menu border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200">
          {t.injuryLoadError ?? "Injury data could not be loaded."} {injuryError}
        </p>
      )}
      {staminaError && (
        <p role="alert" className="rounded-menu border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200">
          {t.staminaLoadError ?? "Player stamina data could not be loaded."} {staminaError}
        </p>
      )}
      {/* Squad Health Strip (5 KPI) */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <div className="rounded-menu border border-hairline bg-surface p-3.5">
          <span className="block text-[10px] text-ink-muted">
            {t.kpiCondition ?? "Avg Condition"}
          </span>
          <span className="tabular text-lg font-extrabold text-accent-bright">
            {avgStamina}%
          </span>
        </div>
        <div className="rounded-menu border border-hairline bg-surface p-3.5">
          <span className="block text-[10px] text-ink-muted">
            {t.kpiInjured ?? "Injured / Suspended"}
          </span>
          <div className="mt-1 flex items-center justify-between gap-2">
            <span className="tabular text-lg font-extrabold text-amber-300">
              {activeInjuries.length} / 0
            </span>
            <button
              type="button"
              onClick={() => setShowInjuriesMenu(true)}
              className="rounded-menu border border-hairline bg-elevated px-2 py-1 text-[10px] font-semibold text-ink hover:border-accent"
            >
              {t.injuryOpenMenu ?? "View"}
            </button>
          </div>
        </div>
        <div className="rounded-menu border border-hairline bg-surface p-3.5">
          <span className="block text-[10px] text-ink-muted">
            {t.kpiWageBill ?? "Weekly Wage Bill"}
          </span>
          <span className="tabular text-lg font-extrabold text-ink">
            {formatWage(totalWageBill)}
          </span>
        </div>
        <div className="rounded-menu border border-hairline bg-surface p-3.5">
          <span className="block text-[10px] text-ink-muted">
            {t.kpiAvgAge ?? "Avg Age"}
          </span>
          <span className="tabular text-lg font-extrabold text-ink">
            {avgAge}
          </span>
        </div>
        <div className="rounded-menu border border-hairline bg-surface p-3.5">
          <span className="block text-[10px] text-ink-muted">
            {t.kpiMarketValue ?? "Total Market Value"}
          </span>
          <span className="tabular text-lg font-extrabold text-accent-bright">
            €{totalMarketValue.toFixed(1)}M
          </span>
        </div>
      </div>

      {/* Header + Filters + Sub-Tabs */}
      <section className="rounded-menu border border-hairline bg-surface p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-extrabold text-accent-bright">
            {t.squad} ({filteredPlayers.length})
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.searchPlayer ?? "Search player..."}
              className="w-44 rounded-menu border border-hairline bg-elevated px-3 py-1.5 text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
            />
            {(["ALL", "GK", "DF", "MF", "FW"] as const).map((pos) => (
              <button
                key={pos}
                type="button"
                onClick={() => setPosFilter(pos)}
                className={`cursor-pointer rounded-menu border px-2.5 py-1 text-xs font-semibold ${posFilter === pos
                    ? "border-accent bg-accent text-canvas"
                    : "border-hairline bg-elevated text-ink-muted hover:border-accent"
                  }`}
              >
                {pos}
              </button>
            ))}
            <button
              type="button"
              onClick={() =>
                setViewMode((m) => (m === "table" ? "cards" : "table"))
              }
              className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3 py-1 text-xs font-semibold text-ink hover:border-accent"
            >
              {viewMode === "table"
                ? t.viewCards ?? "Cards"
                : t.viewTable ?? "Table"}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 border-t border-hairline pt-3">
          {subTabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setSubTab(tab.key)}
              className={`cursor-pointer rounded-menu border px-3 py-1.5 text-xs font-semibold transition ${subTab === tab.key
                  ? "border-accent bg-accent text-canvas"
                  : "border-hairline bg-elevated text-ink-muted hover:border-accent hover:text-ink"
                }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </section>

      {/* Main Content */}
      <div className="rounded-menu border border-hairline bg-surface p-4">
        {subTab === "overview" && viewMode === "table" && (
          <OverviewTable
            players={filteredPlayers}
            selectedPlayerId={selectedPlayer?.id ?? ""}
            formatWage={formatWage}
            shirtNumbers={shirtNumbers}
            squadRoles={squadRoles}
            u21Ids={u21Ids}
            injuryWorldState={injuryWorldState}
            staminaWorldState={staminaWorldState}
            onSelect={setSelectedPlayerId}
            onContextMenu={(e, p) => {
              if (readOnly) return;
              setContextMenu({
                x: e.clientX,
                y: e.clientY,
                player: p,
                mode: "default",
              });
            }}
          />
        )}

        {subTab === "overview" && viewMode === "cards" && (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {filteredPlayers.map((p) => (
              (() => {
                const injury = getPlayerInjuryState(
                  p.id,
                  injuryWorldState
                )?.activeInjury;
                const stamina = getPlayerAvailableStamina(
                  p.id,
                  injuryWorldState,
                  95,
                  staminaWorldState
                );
                const riskBand = getStaminaRiskBand(stamina);
                const riskLabel =
                  t[`staminaRisk_${riskBand}`] ?? riskBand.replace("_", " ");
                return (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedPlayerId(p.id)}
                className={`flex cursor-pointer items-center justify-between rounded-menu border px-3.5 py-2.5 text-left text-xs ${selectedPlayer?.id === p.id
                    ? "border-accent-bright bg-elevated"
                    : "border-hairline bg-elevated/60 hover:border-accent"
                  }`}
              >
                <div className="min-w-0">
                  <span className="flex items-center gap-2 truncate font-semibold text-ink">
                    <span className="truncate">{p.name}</span>
                    {injury && (
                      <span
                        role="img"
                        aria-label={t.injuryUnavailableThrough ?? "Unavailable through injury"}
                        title={`${t.injuryUnavailableThrough ?? "Unavailable through injury"} · ${injury.daysRemaining} ${t.daysShort ?? "days"}`}
                        className="flex size-5 shrink-0 items-center justify-center rounded-full border border-red-500/50 bg-red-500/15 text-red-300"
                      >
                        <svg viewBox="0 0 16 16" aria-hidden="true" className="h-3 w-3">
                          <path d="M6 2h4v4h4v4h-4v4H6v-4H2V6h4V2Z" fill="currentColor" />
                        </svg>
                      </span>
                    )}
                  </span>
                  <span className="text-[11px] text-ink-muted">
                    {p.position} · {p.nationality_iso} · {p.age}y
                  </span>
                </div>
                <span className="ml-2 flex items-center gap-2">
                  <span
                    title={`${t.colStamina ?? "Stamina"} · ${riskLabel}`}
                    className={`tabular text-sm font-extrabold ${
                      stamina < 40 ? "text-red-300" : stamina < 80 ? "text-amber-300" : "text-emerald-300"
                    }`}
                  >
                    {stamina}%
                  </span>
                  <span
                    className={`rounded px-1 py-0.5 text-[9px] font-bold ${
                      riskBand === "critical" || riskBand === "high_risk"
                        ? "bg-red-500/15 text-red-300"
                        : riskBand === "caution"
                          ? "bg-amber-500/15 text-amber-300"
                          : "bg-emerald-500/15 text-emerald-300"
                    }`}
                  >
                    {riskLabel}
                  </span>
                  <span className="tabular font-extrabold text-accent-bright">
                    {p.ovr}
                  </span>
                </span>
              </button>
                );
              })()
            ))}
          </div>
        )}

        {subTab === "statistics" && (
          <StatisticsTable
            players={filteredPlayers}
            selectedPlayerId={selectedPlayer?.id ?? ""}
            saveId={saveId}
            clubId={clubId}
            currentDate={currentDate}
            onSelect={setSelectedPlayerId}
            onContextMenu={() => { }}
          />
        )}

        {subTab === "financial" &&
          (extendContractPlayer ? (
            <ContractExtensionMenu
              player={extendContractPlayer}
              initialYears={contractOverrides[extendContractPlayer.id]?.years ?? 2}
              currentWage={
                contractOverrides[extendContractPlayer.id]?.wage ??
                extendContractPlayer.weekly_wage_eur ??
                extendContractPlayer.wage
              }
              currentDate={currentDate}
              contractExpiresAt={
                contractOverrides[extendContractPlayer.id]?.expiresAt ??
                extendContractPlayer.contract_expires_at
              }
              contractSource={
                contractOverrides[extendContractPlayer.id]?.contractSource ??
                extendContractPlayer.contract_source
              }
              formatWage={formatWage}
              onBack={() => setExtendContractPlayer(null)}
              onSave={(playerId, years, wage) => {
                const player = players.find((item) => item.id === playerId);
                if (!player) return;
                const saved = transferCareerStore.update((store) =>
                  renewPlayerContract(
                    store,
                    { player, clubId, clubName },
                    {
                      weeklyWage: wage,
                      years,
                      releaseClause: null,
                      sellOnPercent: 0,
                      appearanceBonus: 0,
                      loanMonths: 0,
                    },
                    currentDate
                  )
                );
                if (saved) setExtendContractPlayer(null);
              }}
            />
          ) : (
            <FinancialTable
              players={filteredPlayers}
              selectedPlayerId={selectedPlayer?.id ?? ""}
              formatWage={formatWage}
              transferListedIds={transferListedIds}
              loanListedIds={loanListedIds}
              contractOverrides={contractOverrides}
              currentDate={currentDate}
              onSelect={setSelectedPlayerId}
              onContextMenu={(e, p) => {
                if (readOnly) return;
                setContextMenu({
                  x: e.clientX,
                  y: e.clientY,
                  player: p,
                  mode: "financial",
                });
              }}
            />
          ))}

        {subTab === "development" && (
          <DevelopmentTable
            players={filteredPlayers}
            saveId={saveId}
            selectedPlayerId={selectedPlayer?.id ?? ""}
            onSelect={setSelectedPlayerId}
            onContextMenu={(e, p) => {
              if (readOnly) return;
              setContextMenu({
                x: e.clientX,
                y: e.clientY,
                player: p,
                mode: "default",
              });
            }}
          />
        )}
      </div>

      {!readOnly && contextMenu && (
        <SquadPlayerActionsMenu
          x={contextMenu.x}
          y={contextMenu.y}
          title={contextMenu.player.name}
          items={contextMenuItems}
          onClose={() => setContextMenu(null)}
        />
      )}

      {!readOnly && releaseAlertPlayer && (
        <ReleasePlayerAlert
          player={releaseAlertPlayer}
          formatWage={formatWage}
          onCancel={() => setReleaseAlertPlayer(null)}
          onConfirm={(playerId) => {
            setReleasedIds((prev) => ({ ...prev, [playerId]: true }));
            setReleaseAlertPlayer(null);
          }}
        />
      )}

      {!readOnly && shirtModalPlayer && (
        <ShirtNumberModal
          player={shirtModalPlayer}
          initialNumber={shirtInput}
          onCancel={() => setShirtModalPlayer(null)}
          onSave={(playerId, formattedNumber) => {
            setShirtNumbers((prev) => ({
              ...prev,
              [playerId]: formattedNumber,
            }));
            setShirtModalPlayer(null);
          }}
        />
      )}

      {!readOnly && roleModalPlayer && (
        <SquadRoleModal
          player={roleModalPlayer}
          onCancel={() => setRoleModalPlayer(null)}
          onSelectRole={(playerId, role) => {
            setSquadRoles((prev) => ({ ...prev, [playerId]: role }));
            setRoleModalPlayer(null);
          }}
        />
      )}

      {!readOnly && interactionModalPlayer && (
        <PlayerInteractionModal
          player={interactionModalPlayer}
          onCancel={() => setInteractionModalPlayer(null)}
          onPraise={(player) => {
            const msg = (t.toastPraise ?? "Praised {name}. Morale boosted!").replace(
              "{name}",
              player.name
            );
            setToastMessage(msg);
            setInteractionModalPlayer(null);
            setTimeout(() => setToastMessage(null), 3000);
          }}
          onWarn={(player) => {
            const msg = (t.toastWarn ?? "Warned {name} about discipline.").replace(
              "{name}",
              player.name
            );
            setToastMessage(msg);
            setInteractionModalPlayer(null);
            setTimeout(() => setToastMessage(null), 3000);
          }}
        />
      )}

      {showInjuriesMenu && (
        <InjuriesSuspensionsMenu
          injuries={activeInjuries}
          onClose={() => setShowInjuriesMenu(false)}
        />
      )}

      {!readOnly && toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 rounded-menu border border-accent/40 bg-surface px-4 py-2.5 text-xs font-semibold text-ink shadow-xl">
          {toastMessage}
        </div>
      )}
    </div>
  );
}
