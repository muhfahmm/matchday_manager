import { useMemo, useState } from "react";
import { useTranslation } from "../../../i18n/useTranslation";
import type { PlayerRow } from "../home/HomeTab";

interface SquadTabProps {
  players: PlayerRow[];
}

type SquadSubTab =
  | "overview"
  | "contracts"
  | "medical"
  | "dynamics"
  | "loans"
  | "development";

export function SquadTab({ players }: SquadTabProps) {
  const t = useTranslation("career-hub");
  const [subTab, setSubTab] = useState<SquadSubTab>("overview");
  const [viewMode, setViewMode] = useState<"table" | "cards">("table");
  const [search, setSearch] = useState("");
  const [posFilter, setPosFilter] = useState<"ALL" | "GK" | "DF" | "MF" | "FW">("ALL");
  const [selectedPlayerId, setSelectedPlayerId] = useState<string>(
    players[0]?.id ?? ""
  );

  const filteredPlayers = useMemo(() => {
    return players.filter((p) => {
      const matchesPos = posFilter === "ALL" || p.position === posFilter;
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
    { key: "overview", label: "Overview" },
    { key: "contracts", label: "Contracts & Wages" },
    { key: "medical", label: "Medical & Load" },
    { key: "dynamics", label: "Dynamics" },
    { key: "loans", label: "Loans & Pathways" },
    { key: "development", label: "Development" },
  ];

  return (
    <div className="flex flex-col gap-4">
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
            1 / 0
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
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-hairline text-[11px] text-ink-muted">
                    <th className="py-2 pr-3">Name</th>
                    <th className="py-2 pr-3">Pos</th>
                    <th className="py-2 pr-3">Age</th>
                    <th className="py-2 pr-3">OVR</th>
                    <th className="py-2 pr-3">POT</th>
                    <th className="py-2 pr-3">Wage</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPlayers.map((p, idx) => {
                    const isSelected = selectedPlayer?.id === p.id;
                    const cond = idx === 4 ? 74 : 94;
                    const status = idx === 4 ? "INJ" : "FIT";
                    return (
                      <tr
                        key={p.id}
                        onClick={() => setSelectedPlayerId(p.id)}
                        className={`cursor-pointer border-b border-hairline/50 transition ${
                          isSelected ? "bg-elevated" : "hover:bg-elevated/60"
                        }`}
                      >
                        <td className="py-2.5 pr-3 font-semibold text-ink">
                          {p.name}
                          <span className="ml-2 text-[10px] text-ink-muted">
                            {p.nationality_iso}
                          </span>
                        </td>
                        <td className="py-2.5 pr-3 text-ink-muted">{p.position}</td>
                        <td className="tabular py-2.5 pr-3 text-ink-muted">{p.age}</td>
                        <td className="tabular py-2.5 pr-3 font-extrabold text-accent-bright">
                          {p.ovr}
                        </td>
                        <td className="tabular py-2.5 pr-3 text-ink">{p.pot}</td>
                        <td className="tabular py-2.5 pr-3 text-ink">
                          {formatWage(p.wage)}
                        </td>
                        <td className="py-2.5">
                          <span
                            className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                              status === "INJ"
                                ? "bg-red-500/20 text-red-300"
                                : "bg-accent/20 text-accent-bright"
                            }`}
                          >
                            {status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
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

          {subTab === "contracts" && (
            <div className="flex flex-col gap-2 text-xs">
              {filteredPlayers.slice(0, 10).map((p, idx) => (
                <div
                  key={p.id}
                  onClick={() => setSelectedPlayerId(p.id)}
                  className="flex cursor-pointer items-center justify-between rounded-menu border border-hairline bg-elevated px-3.5 py-2.5"
                >
                  <div>
                    <span className="font-bold text-ink">{p.name}</span>
                    <span className="ml-2 text-[11px] text-ink-muted">
                      Expires 2028 · {idx < 3 ? "Star Player" : "First Team"}
                    </span>
                  </div>
                  <span className="tabular font-bold text-accent-bright">
                    {formatWage(p.wage)}
                  </span>
                </div>
              ))}
            </div>
          )}

          {subTab === "medical" && (
            <div className="flex flex-col gap-3 text-xs">
              <div className="rounded-menu border border-red-500/40 bg-red-950/20 p-3.5">
                <span className="block font-bold text-red-300">
                  Hamstring Strain · ETA: 12 Days
                </span>
                <span className="text-ink-muted">
                  Workload: High · Physio Note: Avoid full-contact training.
                </span>
              </div>
              <div className="rounded-menu border border-hairline bg-elevated p-3.5 text-ink-muted">
                All other {Math.max(0, players.length - 1)} squad members are
                cleared for full matchday selection.
              </div>
            </div>
          )}

          {subTab === "dynamics" && (
            <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
              <div className="rounded-menu border border-hairline bg-elevated p-3.5">
                <span className="block text-[10px] text-ink-muted">
                  Club Captain
                </span>
                <span className="font-bold text-ink">
                  {players[0]?.name ?? "—"}
                </span>
              </div>
              <div className="rounded-menu border border-hairline bg-elevated p-3.5">
                <span className="block text-[10px] text-ink-muted">
                  Dressing Room Atmosphere
                </span>
                <span className="font-bold text-accent-bright">
                  Harmonious (84%)
                </span>
              </div>
            </div>
          )}

          {subTab === "loans" && (
            <div className="text-xs text-ink-muted">
              No active loan-in or loan-out deals this window.
            </div>
          )}

          {subTab === "development" && (
            <div className="flex flex-col gap-2 text-xs">
              {filteredPlayers
                .filter((p) => p.age <= 22)
                .slice(0, 6)
                .map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between rounded-menu border border-hairline bg-elevated px-3.5 py-2.5"
                  >
                    <div>
                      <span className="font-bold text-ink">{p.name}</span>
                      <span className="ml-2 text-[11px] text-ink-muted">
                        Age {p.age} · Focus: Ball Control
                      </span>
                    </div>
                    <button
                      type="button"
                      className="cursor-pointer rounded border border-hairline bg-surface px-2.5 py-1 text-[11px] font-semibold text-ink hover:border-accent"
                    >
                      Promote / U-21
                    </button>
                  </div>
                ))}
            </div>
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
                {selectedPlayer.position} · {selectedPlayer.age}y ·{" "}
                {selectedPlayer.nationality_iso}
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
    </div>
  );
}
