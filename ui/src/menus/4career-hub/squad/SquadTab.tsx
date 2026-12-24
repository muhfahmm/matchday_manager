import { useMemo, useState } from "react";
import { useTranslation } from "../../../i18n/useTranslation";
import type { PlayerRow } from "../home/HomeTab";
import { PlayerProfileScreen } from "./menu/PlayerProfileScreen";
import { OverviewTable } from "./menu/OverviewTable";
import { StatisticsTable } from "./menu/StatisticsTable";
import { AttributesTable } from "./menu/AttributesTable";
import { FinancialTable } from "./menu/FinancialTable";

interface SquadTabProps {
  players: PlayerRow[];
}

type SquadSubTab = "overview" | "statistics" | "attributes" | "financial";

export function SquadTab({ players }: SquadTabProps) {
  const t = useTranslation("career-hub");
  const [subTab, setSubTab] = useState<SquadSubTab>("overview");
  const [viewMode, setViewMode] = useState<"table" | "cards">("table");
  const [search, setSearch] = useState("");
  const [posFilter, setPosFilter] = useState<"ALL" | "GK" | "DF" | "MF" | "FW">("ALL");
  const [selectedPlayerId, setSelectedPlayerId] = useState<string>(
    players[0]?.id ?? ""
  );
  const [profilePlayer, setProfilePlayer] = useState<PlayerRow | null>(null);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    player: PlayerRow;
  } | null>(null);

  const filteredPlayers = useMemo(() => {
    const posToGroup = (pos: string) => {
      if (pos === "GK") return "GK";
      if (["LB", "CB", "LCB", "RCB", "RB", "LWB", "RWB", "DF"].includes(pos)) return "DF";
      if (["LW", "RW", "CF", "ST", "FW"].includes(pos)) return "FW";
      return "MF";
    };
    return players.filter((p) => {
      const matchesPos = posFilter === "ALL" || posToGroup(p.position) === posFilter;
      const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase());
      return matchesPos && matchesSearch;
    });
  }, [players, posFilter, search]);

  const selectedPlayer =
    players.find((p) => p.id === selectedPlayerId) ?? filteredPlayers[0] ?? null;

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
    { key: "attributes", label: t.tabAttributes ?? "Attributes" },
    { key: "financial", label: t.tabFinancial ?? "Financial" },
  ];

  if (profilePlayer) {
    return (
      <PlayerProfileScreen
        player={profilePlayer}
        onBack={() => setProfilePlayer(null)}
      />
    );
  }

  return (
    <div
      className="flex flex-col gap-4"
      onClick={() => contextMenu && setContextMenu(null)}
    >
      {/* Squad Health Strip (4 KPI) */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-menu border border-hairline bg-surface p-3.5">
          <span className="block text-[10px] text-ink-muted">Avg Condition</span>
          <span className="tabular text-lg font-extrabold text-accent-bright">
            92%
          </span>
        </div>
        <div className="rounded-menu border border-hairline bg-surface p-3.5">
          <span className="block text-[10px] text-ink-muted">
            Injured / Suspended
          </span>
          <span className="tabular text-lg font-extrabold text-amber-300">
            0 / 0
          </span>
        </div>
        <div className="rounded-menu border border-hairline bg-surface p-3.5">
          <span className="block text-[10px] text-ink-muted">
            Weekly Wage Bill
          </span>
          <span className="tabular text-lg font-extrabold text-ink">
            {formatWage(totalWageBill)}
          </span>
        </div>
        <div className="rounded-menu border border-hairline bg-surface p-3.5">
          <span className="block text-[10px] text-ink-muted">Avg Age</span>
          <span className="tabular text-lg font-extrabold text-ink">
            {avgAge} yrs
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
              placeholder="Search player..."
              className="w-44 rounded-menu border border-hairline bg-elevated px-3 py-1.5 text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
            />
            {(["ALL", "GK", "DF", "MF", "FW"] as const).map((pos) => (
              <button
                key={pos}
                type="button"
                onClick={() => setPosFilter(pos)}
                className={`cursor-pointer rounded-menu border px-2.5 py-1 text-xs font-semibold ${
                  posFilter === pos
                    ? "border-accent bg-accent text-white"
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
              {viewMode === "table" ? "Cards" : "Table"}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 border-t border-hairline pt-3">
          {subTabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setSubTab(tab.key)}
              className={`cursor-pointer rounded-menu border px-3 py-1.5 text-xs font-semibold transition ${
                subTab === tab.key
                  ? "border-accent bg-accent text-white"
                  : "border-hairline bg-elevated text-ink-muted hover:border-accent hover:text-ink"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </section>

      {/* Main Content + Quick Inspector */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_320px]">
        <div className="rounded-menu border border-hairline bg-surface p-4">
          {subTab === "overview" && viewMode === "table" && (
            <OverviewTable
              players={filteredPlayers}
              selectedPlayerId={selectedPlayer?.id ?? ""}
              formatWage={formatWage}
              onSelect={setSelectedPlayerId}
              onContextMenu={(e, p) =>
                setContextMenu({ x: e.clientX, y: e.clientY, player: p })
              }
            />
          )}

          {subTab === "overview" && viewMode === "cards" && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {filteredPlayers.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedPlayerId(p.id)}
                  className={`flex cursor-pointer items-center justify-between rounded-menu border px-3.5 py-2.5 text-left text-xs ${
                    selectedPlayer?.id === p.id
                      ? "border-accent-bright bg-elevated"
                      : "border-hairline bg-elevated/60 hover:border-accent"
                  }`}
                >
                  <div className="min-w-0">
                    <span className="block truncate font-semibold text-ink">
                      {p.name}
                    </span>
                    <span className="text-[11px] text-ink-muted">
                      {p.position} · {p.nationality_iso} · {p.age}y
                    </span>
                  </div>
                  <span className="tabular ml-2 font-extrabold text-accent-bright">
                    {p.ovr}
                  </span>
                </button>
              ))}
            </div>
          )}

          {subTab === "statistics" && (
            <StatisticsTable
              players={filteredPlayers}
              selectedPlayerId={selectedPlayer?.id ?? ""}
              onSelect={setSelectedPlayerId}
              onContextMenu={(e, p) =>
                setContextMenu({ x: e.clientX, y: e.clientY, player: p })
              }
            />
          )}

          {subTab === "attributes" && (
            <AttributesTable
              players={filteredPlayers}
              selectedPlayerId={selectedPlayer?.id ?? ""}
              onSelect={setSelectedPlayerId}
              onContextMenu={(e, p) =>
                setContextMenu({ x: e.clientX, y: e.clientY, player: p })
              }
            />
          )}

          {subTab === "financial" && (
            <FinancialTable
              players={filteredPlayers}
              selectedPlayerId={selectedPlayer?.id ?? ""}
              formatWage={formatWage}
              onSelect={setSelectedPlayerId}
              onContextMenu={(e, p) =>
                setContextMenu({ x: e.clientX, y: e.clientY, player: p })
              }
            />
          )}
        </div>

        {/* Quick Inspector */}
        {selectedPlayer && (
          <aside className="flex h-fit flex-col gap-3.5 rounded-menu border border-hairline bg-surface p-4">
            <div className="border-b border-hairline pb-3">
              <span className="text-[10px] font-bold tracking-widest text-accent-bright">
                PLAYER INSPECTOR
              </span>
              <h3 className="text-base font-extrabold text-ink">
                {selectedPlayer.name}
              </h3>
              <span className="text-xs text-ink-muted">
                {[
                  selectedPlayer.position,
                  selectedPlayer.secondary_position,
                  selectedPlayer.tertiary_position,
                ]
                  .filter(Boolean)
                  .join(" / ")}{" "}
                · {selectedPlayer.age}y · {selectedPlayer.nationality_iso}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-menu border border-hairline bg-elevated p-2.5">
                <span className="block text-[10px] text-ink-muted">OVR / POT</span>
                <span className="tabular font-extrabold text-accent-bright">
                  {selectedPlayer.ovr} / {selectedPlayer.pot}
                </span>
              </div>
              <div className="rounded-menu border border-hairline bg-elevated p-2.5">
                <span className="block text-[10px] text-ink-muted">Wage</span>
                <span className="tabular font-bold text-ink">
                  {formatWage(selectedPlayer.wage)}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-1.5 text-xs">
              <button
                type="button"
                className="cursor-pointer rounded-menu border border-accent bg-accent px-3 py-2 font-bold text-white transition hover:border-accent-bright hover:bg-accent-bright"
              >
                Offer Contract
              </button>
              <button
                type="button"
                className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3 py-2 font-semibold text-ink transition hover:border-accent"
              >
                List for Transfer / Loan
              </button>
              <button
                type="button"
                className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3 py-2 font-semibold text-ink-muted transition hover:border-accent hover:text-ink"
              >
                Move to U-21
              </button>
            </div>
          </aside>
        )}
      </div>

      {contextMenu && (
        <div
          style={{ left: contextMenu.x, top: contextMenu.y }}
          className="fixed z-50 w-48 rounded-menu border border-hairline bg-surface p-1.5 text-xs shadow-lg"
        >
          <div className="border-b border-hairline px-2.5 py-1.5 font-bold text-accent-bright">
            {contextMenu.player.name}
          </div>
          <button
            type="button"
            onClick={() => {
              setProfilePlayer(contextMenu.player);
              setContextMenu(null);
            }}
            className="mt-1 w-full cursor-pointer rounded px-2.5 py-1.5 text-left font-semibold text-ink hover:bg-elevated"
          >
            Player Profile
          </button>
          <button
            type="button"
            onClick={() => setContextMenu(null)}
            className="w-full cursor-pointer rounded px-2.5 py-1.5 text-left text-ink-muted hover:bg-elevated hover:text-ink"
          >
            Offer Contract
          </button>
          <button
            type="button"
            onClick={() => setContextMenu(null)}
            className="w-full cursor-pointer rounded px-2.5 py-1.5 text-left text-ink-muted hover:bg-elevated hover:text-ink"
          >
            List for Transfer / Loan
          </button>
          <button
            type="button"
            onClick={() => setContextMenu(null)}
            className="w-full cursor-pointer rounded px-2.5 py-1.5 text-left text-ink-muted hover:bg-elevated hover:text-ink"
          >
            Move to U-21
          </button>
        </div>
      )}
    </div>
  );
}
