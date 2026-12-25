import { useState } from "react";
import { useTranslation } from "../../../i18n/useTranslation";
import { CustomSelect } from "../../../components/CustomSelect";
import { TacticsTab } from "../../4career-hub/tactics/TacticsTab";
import { displayName, type TeamLineup } from "../matchLineup";
import { PitchLines } from "./PitchLines";
import { getCarrierPassDebugLines } from "../logic/debug/passDebug";
import { getDefendDebugLines } from "../logic/debug/defendDebug";
import { useMatchSimulation } from "../logic/useMatchSimulation";
import type { Mentality, Shout } from "../logic/matchEngine";

export interface MatchSide {
  name: string;
  shortname: string;
  isHome: boolean;
  lineup: TeamLineup;
}

interface StartingMatchProps {
  /** teams[0] = tuan rumah (kiri), teams[1] = tamu (kanan) */
  teams: [MatchSide, MatchSide];
  userClubName: string;
  onExit: () => void;
}

const HOME_COLOR = "#1d4ed8";
const AWAY_COLOR = "#dc2626";

function formatClock(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function MiniFormation({ side, color }: { side: MatchSide; color: string }) {
  const t = useTranslation("match-menu");
  return (
    <div className="flex flex-col rounded-menu border border-hairline bg-surface p-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-extrabold uppercase tracking-wide text-ink">
          {t.smFormation ?? "Formation"} {side.shortname}
        </span>
        <span className="text-[11px] font-bold text-ink-muted">
          ({side.lineup.formation})
        </span>
      </div>
      <svg viewBox="0 0 68 105" className="w-full rounded bg-canvas/70">
        <g fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth={0.4}>
          <rect x={0.5} y={0.5} width={67} height={104} />
          <line x1={0.5} y1={52.5} x2={67.5} y2={52.5} />
          <circle cx={34} cy={52.5} r={9.15} />
          <rect x={13.84} y={0.5} width={40.32} height={16.5} />
          <rect x={13.84} y={88} width={40.32} height={16.5} />
        </g>
        {side.lineup.starters.map((e) => (
          <g
            key={e.player.id}
            transform={`translate(${e.slot.y * 0.68}, ${105 - e.slot.d * 1.02 - 4})`}
          >
            <circle r={4.2} fill={color} stroke="#fff" strokeWidth={0.5} />
            <text
              y={1.4}
              textAnchor="middle"
              fontSize={4}
              fontWeight={800}
              fill="#fff"
            >
              {e.shirt}
            </text>
            <text
              y={9}
              textAnchor="middle"
              fontSize={3.4}
              fontWeight={600}
              fill="rgba(255,255,255,0.8)"
            >
              {displayName(e.player.name).split(" ").slice(-1)[0]}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

export function StartingMatch({ teams, userClubName, onExit }: StartingMatchProps) {
  const t = useTranslation("match-menu");
  const [running, setRunning] = useState(true);
  const [mentality, setMentality] = useState("balanced");
  const [shout, setShout] = useState("encourage");
  const [showInstructions, setShowInstructions] = useState(false);
  const [home, away] = teams;

  const toSlots = (side: MatchSide) =>
    side.lineup.starters.map((e) => ({
      id: String(e.player.id),
      depth: e.slot.d,
      lateral: e.slot.y,
    }));
  const { state, restart, isFinished: finished, clockSeconds: seconds } =
    useMatchSimulation({
      lineups: [toSlots(home), toSlots(away)],
      userTeamIndex: away.name.toLowerCase() === userClubName.toLowerCase() ? 1 : 0,
      mentality: mentality as Mentality,
      shout: shout as Shout,
      running,
    });

  if (showInstructions) {
    return (
      <div className="flex h-screen w-screen flex-col gap-3 bg-canvas p-4 text-ink">
        <div className="flex items-center justify-between rounded-menu border border-hairline bg-surface px-4 py-2">
          <button
            type="button"
            onClick={() => setShowInstructions(false)}
            className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3 py-1.5 text-xs font-semibold text-ink hover:border-accent"
          >
            &larr; Back to Match
          </button>
          <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
            {t.smInstructions ?? "Team Instructions"}
          </span>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <TacticsTab players={[]} onlyTeamInstructions />
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full w-full flex-col gap-4 overflow-hidden bg-canvas p-5">
      {/* Bar atas */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-menu border border-hairline bg-surface px-3 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3 py-1.5 text-xs font-semibold text-ink hover:border-accent"
          >
            {t.smTactics ?? "Tactics"}
          </button>
          <button
            type="button"
            onClick={() => {
              setRunning(false);
              setShowInstructions(true);
            }}
            className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3 py-1.5 text-xs font-semibold text-accent-bright hover:border-accent"
          >
            {t.smInstructions ?? "Instructions"}
          </button>
          <CustomSelect
            value={mentality}
            options={[
              { value: "cautious", label: t.smMentalityCautious ?? "Cautious" },
              { value: "balanced", label: t.smMentalityBalanced ?? "Balanced" },
              { value: "attacking", label: t.smMentalityAttacking ?? "Attacking" },
            ]}
            onChange={setMentality}
            menuWidthClass="w-40"
          />
          <CustomSelect
            value={shout}
            options={[
              { value: "encourage", label: t.smShoutEncourage ?? "Encourage" },
              { value: "focus", label: t.smShoutFocus ?? "Focus" },
              { value: "demand", label: t.smShoutDemand ?? "Demand More" },
            ]}
            onChange={setShout}
            menuWidthClass="w-44"
          />
        </div>

        {/* Jam + skor */}
        <div className="flex items-center gap-2">
          <span className="tabular rounded bg-elevated px-3 py-1.5 text-sm font-extrabold text-ink">
            {formatClock(seconds)}
          </span>
          <div className="flex items-center gap-2 rounded bg-white px-3 py-1 text-zinc-900">
            <span className="text-sm font-extrabold">{home.shortname}</span>
            <span className="h-5 w-1.5 rounded-sm" style={{ background: HOME_COLOR }} />
            <span className="tabular rounded bg-zinc-900 px-2 py-0.5 text-sm font-extrabold text-white">
              {state.homeScore} - {state.awayScore}
            </span>
            <span className="h-5 w-1.5 rounded-sm" style={{ background: AWAY_COLOR }} />
            <span className="text-sm font-extrabold">{away.shortname}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {finished ? (
            <button
              type="button"
              onClick={onExit}
              className="cursor-pointer rounded-menu border border-emerald-500 bg-emerald-600 px-4 py-1.5 text-xs font-extrabold uppercase text-white hover:bg-emerald-500"
            >
              {t.smFullTime ?? "Full Time"} &raquo;
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3 py-1.5 text-xs font-semibold text-ink hover:border-accent"
            >
              {running ? t.smPause ?? "Pause" : t.smPlay ?? "Play"}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              restart();
              setRunning(true);
            }}
            className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3 py-1.5 text-xs font-semibold text-ink hover:border-amber-400 hover:text-amber-400"
          >
            Restart
          </button>
          <button
            type="button"
            onClick={onExit}
            className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3 py-1.5 text-xs font-semibold text-ink-muted hover:border-red-400 hover:text-red-400"
          >
            {t.smExit ?? "Exit Match"}
          </button>
        </div>
      </div>

      {/* Isi */}
      <div className="grid min-h-0 flex-1 grid-cols-[220px_1fr_220px] gap-4">
        <MiniFormation side={home} color={HOME_COLOR} />

        <div className="flex min-h-0 items-center justify-center rounded-menu border border-hairline bg-surface p-3">
          <svg
            viewBox="-3 -3 111 74"
            className="max-h-full w-full rounded"
            style={{ background: "#14532d" }}
          >
            <PitchLines />
            {getDefendDebugLines(state).map((line, idx) => (
              <line
                key={`def-${line.defenderId}-${line.targetId ?? line.kind}-${idx}`}
                x1={line.from.x}
                y1={line.from.y}
                x2={line.to.x}
                y2={line.to.y}
                stroke={line.color}
                strokeWidth={line.kind === "press" ? 0.35 : 0.22}
                strokeDasharray={line.kind === "press" ? undefined : "0.7 0.7"}
                strokeOpacity={line.kind === "press" ? 0.9 : 0.6}
              />
            ))}
            {getCarrierPassDebugLines(state).map((line, idx) => (
              <line
                key={`${line.passerId}-${line.receiverId ?? line.kind}-${idx}`}
                x1={line.from.x}
                y1={line.from.y}
                x2={line.to.x}
                y2={line.to.y}
                stroke={line.color}
                strokeWidth={line.isChosen ? 0.45 : 0.25}
                strokeDasharray={line.isChosen ? undefined : "1 0.8"}
                strokeOpacity={line.isChosen ? 0.95 : 0.65}
              />
            ))}
            {[home, away].map((side, sIdx) =>
              side.lineup.starters.map((entry) => {
                const pos = state.players.find(
                  (p) => p.id === `${sIdx}-${entry.player.id}`
                )?.pos;
                if (!pos) return null;
                const color = sIdx === 0 ? HOME_COLOR : AWAY_COLOR;
                const isUser =
                  side.name.toLowerCase() === userClubName.toLowerCase();
                if (showInstructions) {
    return (
      <div className="flex h-screen w-screen flex-col gap-3 bg-canvas p-4 text-ink">
        <div className="flex items-center justify-between rounded-menu border border-hairline bg-surface px-4 py-2">
          <button
            type="button"
            onClick={() => setShowInstructions(false)}
            className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3 py-1.5 text-xs font-semibold text-ink hover:border-accent"
          >
            &larr; Back to Match
          </button>
          <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
            {t.smInstructions ?? "Team Instructions"}
          </span>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <TacticsTab players={[]} onlyTeamInstructions />
        </div>
      </div>
    );
  }

  return (
                  <g
                    key={`${sIdx}-${entry.player.id}`}
                    transform={`translate(${pos.x}, ${pos.y})`}
                  >
                    <circle
                      r={2.1}
                      fill={color}
                      stroke={isUser ? "#fbbf24" : "#fff"}
                      strokeWidth={0.35}
                    />
                    <text
                      y={0.8}
                      textAnchor="middle"
                      fontSize={2.2}
                      fontWeight={800}
                      fill="#fff"
                    >
                      {entry.shirt}
                    </text>
                    <text
                      y={4.4}
                      textAnchor="middle"
                      fontSize={1.7}
                      fontWeight={600}
                      fill="rgba(255,255,255,0.9)"
                    >
                      {displayName(entry.player.name).split(" ").slice(-1)[0]}
                    </text>
                  </g>
                );
              })
            )}
            {/* Bola */}
            <circle
              cx={state.ball.pos.x}
              cy={state.ball.pos.y}
              r={0.8}
              fill="#fff"
              stroke="#111"
              strokeWidth={0.15}
            />
          </svg>
        </div>

        <MiniFormation side={away} color={AWAY_COLOR} />
      </div>
    </div>
  );
}
