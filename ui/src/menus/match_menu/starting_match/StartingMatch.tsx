import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "../../../i18n/useTranslation";
import { CustomSelect } from "../../../components/CustomSelect";
import { TacticsTab } from "../../4career-hub/tactics/TacticsTab";
import type { PlayerRow } from "../../4career-hub/home/HomeTab";
import { displayName, type TeamLineup } from "../matchLineup";
import { PitchLines } from "./PitchLines";
import { computeLivePlayerRatings, ratingColor } from "../logic/player_rating_logic/playerRating";
import { updateMatchFamiliarity } from "../logic/playstyleFamiliarity";
import { computeLivePlayerStamina, staminaColor } from "../logic/player_stamina_logic/playerStamina";
import { getCarrierPassDebugLines } from "../logic/debug/passDebug";
import { getDefendDebugLines } from "../logic/debug/defendDebug";
import { useMatchSimulation } from "../logic/useMatchSimulation";
import type { Mentality, Shout } from "../logic/matchEngine";
import { ballHeight } from "../logic/goalKick";
import { ratingTallies } from "../logic/ratingMemory";
import {
  buildPlayerMatchLines,
  type CompletedMatchResult,
} from "../../4career-hub/office/player_stats/playerStatsLogic";
import {
  createEmptyInjuryWorldState,
  isPlayerEligibleForMatch,
  rollMatchInjuriesForAllTeams,
  type InjuryWorldState,
} from "../../4career-hub/squad/logic/injuries_logic";
import {
  applyPostMatchStaminaForAllTeams,
  createEmptyStaminaWorldState,
  getPlayerStaminaState,
  type StaminaWorldState,
} from "../../4career-hub/squad/logic/stamina_logic";

export interface MatchSide {
  teamId: string;
  name: string;
  shortname: string;
  isHome: boolean;
  lineup: TeamLineup;
  staminaRoster?: PlayerRow[];
}

interface StartingMatchProps {
  /** teams[0] = tuan rumah (kiri), teams[1] = tamu (kanan) */
  teams: [MatchSide, MatchSide];
  userClubName: string;
  saveId: string;
  matchId: string;
  matchDate: string;
  injuryWorldState?: InjuryWorldState | null;
  staminaWorldState?: StaminaWorldState | null;
  onExit: (result?: CompletedMatchResult) => void;
}

const HOME_COLOR = "#1d4ed8";
const AWAY_COLOR = "#dc2626";

function formatClock(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function MiniFormation({
  side,
  sideIndex,
  color,
  liveRatings,
  liveStamina,
}: {
  side: MatchSide;
  sideIndex: 0 | 1;
  color: string;
  liveRatings: Map<string, number>;
  liveStamina: Map<string, number>;
}) {
  const t = useTranslation("match-menu");
  const [infoMode, setInfoMode] = useState<"pos" | "rating" | "stamina">("pos");
  const nextInfoMode = () =>
    setInfoMode((m) => (m === "pos" ? "rating" : m === "rating" ? "stamina" : "pos"));
  const infoLabel = infoMode === "pos" ? t.smModePos : infoMode === "rating" ? t.smModeRtg : t.smModeStm;
  return (
    <div className="flex min-h-0 flex-col overflow-hidden rounded-menu border border-hairline bg-surface p-3">
      <div className="mb-2 flex items-center justify-between border-b border-hairline pb-1.5">
        <span className="text-xs font-extrabold uppercase tracking-wide text-ink">
          {side.shortname}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={nextInfoMode}
            className="cursor-pointer rounded border border-hairline bg-elevated px-1.5 py-0.5 text-[10px] font-bold text-ink hover:border-accent"
          >
            {infoLabel}
          </button>
          <span className="text-[11px] font-bold text-ink-muted">
            ({side.lineup.formation})
          </span>
        </div>
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-1 text-[11px]">
        <div className="flex flex-col gap-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
            {t.smPlaying}
          </span>
          {side.lineup.starters.map((e) => (
            <div
              key={e.player.id}
              className="flex items-center justify-between rounded bg-canvas/60 px-2 py-1"
            >
              <div className="flex min-w-0 items-center gap-1.5">
                <span
                  className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[9px] font-extrabold text-white"
                  style={{ backgroundColor: color }}
                >
                  {e.shirt}
                </span>
                <span className="truncate font-medium text-ink">
                  {displayName(e.player.name)}
                </span>
              </div>
              <span
                className="ml-1 shrink-0 text-[10px] font-bold"
                style={
                  infoMode === "rating"
                    ? { color: ratingColor(liveRatings.get(`${sideIndex}-${e.player.id}`) ?? 6.5) }
                    : infoMode === "stamina"
                    ? { color: staminaColor(liveStamina.get(`${sideIndex}-${e.player.id}`) ?? 100) }
                    : undefined
                }
              >
                {infoMode === "pos"
                  ? e.slot.slot
                  : infoMode === "rating"
                  ? (liveRatings.get(`${sideIndex}-${e.player.id}`) ?? 6.5).toFixed(1)
                  : `${liveStamina.get(`${sideIndex}-${e.player.id}`) ?? 100}%`}
              </span>
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-1 border-t border-hairline pt-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
            {t.pmSubstitutes}
          </span>
          {side.lineup.substitutes.map((e) => (
            <div
              key={e.player.id}
              className="flex items-center justify-between rounded bg-canvas/40 px-2 py-1 text-ink-muted"
            >
              <div className="flex min-w-0 items-center gap-1.5">
                <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-hairline text-[9px] font-bold">
                  {e.shirt}
                </span>
                <span className="truncate">{displayName(e.player.name)}</span>
              </div>
              <span className="ml-1 shrink-0 text-[10px] font-bold text-ink-muted">
                {infoMode === "pos"
                  ? (e.player.primary_position ?? e.player.position)
                  : infoMode === "stamina"
                  ? "100%"
                  : "-"}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function StartingMatch({
  teams,
  userClubName,
  saveId,
  matchId,
  matchDate,
  injuryWorldState,
  staminaWorldState,
  onExit,
}: StartingMatchProps) {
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
  const aiLineups = useMemo(
    () => [home.lineup, away.lineup] as [TeamLineup, TeamLineup],
    [home.lineup, away.lineup]
  );
  const { state, restart, isFinished: finished, clockSeconds: seconds } =
    useMatchSimulation({
      lineups: [toSlots(home), toSlots(away)],
      aiLineups,
      userTeamIndex: away.name.toLowerCase() === userClubName.toLowerCase() ? 1 : 0,
      mentality: mentality as Mentality,
      shout: shout as Shout,
      running,
    });

  const height = ballHeight(state.memoryKey, state.elapsedSeconds);
  const pausedHalfRef = useRef(false);
  useEffect(() => {
    if (state.rules.phase === "HalfTime" && !pausedHalfRef.current) {
      pausedHalfRef.current = true;
      setRunning(false);
    } else if (state.rules.phase === "Playing") {
      pausedHalfRef.current = false;
    }
  }, [state.rules.phase]);
  const ratingSecond = Math.floor(state.elapsedSeconds);
  const liveRatings = useMemo(() => computeLivePlayerRatings(state), [ratingSecond]);
  const liveStamina = useMemo(() => computeLivePlayerStamina(state), [ratingSecond]);
  const userSideIndex = away.name.toLowerCase() === userClubName.toLowerCase() ? 1 : 0;
  const userTeamIndex: 0 | 1 = userSideIndex === 1 ? 1 : 0;
  const displaySides = useMemo(
    () =>
      teams.map((side, sideIndex) => {
        const allPlayers = [
          ...side.lineup.starters.map((entry) => entry.player),
          ...side.lineup.substitutes.map((entry) => entry.player),
        ];
        const playerById = new Map(allPlayers.map((player) => [player.id, player]));
        const activePlayers = state.players.filter(
          (player) => player.teamIndex === sideIndex
        );
        const activeIds = new Set(
          activePlayers.map((player) =>
            player.id.startsWith(`${sideIndex}-`)
              ? player.id.slice(2)
              : player.id
          )
        );
        const substitutedOut = new Set(
          state.rules.substitutedOut.map((playerId) =>
            playerId.startsWith(`${sideIndex}-`)
              ? playerId.slice(2)
              : playerId
          )
        );
        const starters = side.lineup.starters.flatMap((entry) => {
          const depthX = 5 + entry.slot.d * 0.45;
          const expectedX = sideIndex === 0 ? depthX : 105 - depthX;
          const lateral =
            sideIndex === 0 ? entry.slot.y : 100 - entry.slot.y;
          const expectedY = (lateral / 100) * 68;
          const active = activePlayers.find(
            (player) =>
              Math.abs(player.basePos.x - expectedX) < 0.001 &&
              Math.abs(player.basePos.y - expectedY) < 0.001
          );
          if (!active) return [];
          const currentId = active.id.startsWith(`${sideIndex}-`)
            ? active.id.slice(2)
            : active.id;
          const currentPlayer = playerById.get(currentId);
          if (!currentPlayer) return [];
          const shirt =
            side.lineup.substitutes.find(
              (substitute) => substitute.player.id === currentId
            )?.shirt ?? entry.shirt;
          return [{ ...entry, player: currentPlayer, shirt }];
        });
        const substitutes = side.lineup.substitutes.filter(
          ({ player }) =>
            !activeIds.has(player.id) && !substitutedOut.has(player.id)
        );
        return {
          ...side,
          lineup: { ...side.lineup, starters, substitutes },
        };
      }),
    [teams, state.players, state.rules.substitutedOut]
  ) as [MatchSide, MatchSide];
  const completedMatchResult = (): CompletedMatchResult => {
    const tallies = ratingTallies(state.memoryKey);
    const playerStats = buildPlayerMatchLines(
      [
        ...teams[userTeamIndex].lineup.starters.map((entry) => entry.player),
        ...teams[userTeamIndex].lineup.substitutes.map((entry) => entry.player),
      ],
      userTeamIndex,
      tallies,
      computeLivePlayerRatings(state),
      new Set(
        teams[userTeamIndex].lineup.starters.map((entry) => entry.player.id)
      )
    );
    const staminaBeforeMatch =
      staminaWorldState ??
      createEmptyStaminaWorldState(saveId, matchDate);
    const staminaTeams = teams.map((side, sideIndex) => {
      const roster = new Map(
        (side.staminaRoster ?? []).map((player) => [player.id, player])
      );
      for (const entry of [
        ...side.lineup.starters,
        ...side.lineup.substitutes,
      ]) {
        roster.set(entry.player.id, entry.player);
      }
      return {
        teamId: side.teamId,
        players: [...roster.values()].map((player) => ({
          playerId: player.id,
          minutesPlayed: Math.round(
            (tallies.get(`${sideIndex}-${player.id}`)?.seconds ?? 0) / 60
          ),
          age: player.age,
          isInjured: !isPlayerEligibleForMatch(
            player.id,
            matchDate,
            injuryWorldState
          ),
        })),
      };
    });
    const staminaTick = applyPostMatchStaminaForAllTeams(
      staminaTeams,
      staminaBeforeMatch,
      matchId,
      matchDate
    );
    const daysBetween = (date: string | null): number => {
      if (!date) return 30;
      return Math.max(
        0,
        Math.floor(
          (Date.parse(`${matchDate}T00:00:00.000Z`) -
            Date.parse(`${date}T00:00:00.000Z`)) /
            86_400_000
        )
      );
    };
    const matchInjuries = rollMatchInjuriesForAllTeams(
      staminaTeams.map((team, sideIndex) => ({
        teamId: team.teamId,
        players: team.players.map((input) => {
          const player = teams[sideIndex].staminaRoster?.find(
            (row) => row.id === input.playerId
          ) ?? [
            ...teams[sideIndex].lineup.starters,
            ...teams[sideIndex].lineup.substitutes,
          ].find((entry) => entry.player.id === input.playerId)?.player;
          const previousStamina = getPlayerStaminaState(
            input.playerId,
            staminaBeforeMatch,
            matchDate
          );
          const updatedStamina = getPlayerStaminaState(
            input.playerId,
            staminaTick.worldState,
            matchDate
          );
          return {
            playerId: input.playerId,
            playerName: player?.name ?? input.playerId,
            minutesPlayed: input.minutesPlayed,
            recentMinutes: 0,
            daysSinceLastMatch: daysBetween(previousStamina.lastMatchDate),
            currentStamina: updatedStamina.currentStamina,
            matchFitness: updatedStamina.matchFitness,
            fatigueDebt: updatedStamina.fatigueDebt,
            age: input.age,
          };
        }),
      })),
      injuryWorldState ??
        createEmptyInjuryWorldState(saveId, matchDate),
      matchId,
      matchDate
    );
    return {
      homeScore: state.homeScore,
      awayScore: state.awayScore,
      playerStats,
      injuryWorldState: matchInjuries.worldState,
      staminaWorldState: staminaTick.worldState,
    };
  };

  const familiarityUpdatedRef = useRef(false);
  useEffect(() => {
    if (!finished || familiarityUpdatedRef.current) return;
    familiarityUpdatedRef.current = true;
    const userSide = teams[userSideIndex];
    const participants = [
      ...userSide.lineup.starters.map((entry) => entry.player),
      ...userSide.lineup.substitutes.map((entry) => entry.player),
    ];
    const tallies = ratingTallies(state.memoryKey);
    for (const player of participants) {
      const tally = tallies.get(`${userSideIndex}-${player.id}`);
      if (!tally || tally.seconds <= 0) continue;
      const rating = liveRatings.get(`${userSideIndex}-${player.id}`) ?? 6.5;
      updateMatchFamiliarity({
        playerId: String(player.id),
        minutesPlayed: Math.max(1, Math.round(tally.seconds / 60)),
        matchRating: rating,
      });
    }
  }, [finished, away.name, userClubName, teams, liveRatings, state.memoryKey]);

  if (showInstructions) {
    return (
      <div className="flex h-screen w-screen flex-col gap-3 bg-canvas p-4 text-ink">
        <div className="flex items-center justify-between rounded-menu border border-hairline bg-surface px-4 py-2">
          <button
            type="button"
            onClick={() => setShowInstructions(false)}
            className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3 py-1.5 text-xs font-semibold text-ink hover:border-accent"
          >
            &larr; {t.smBackToMatch}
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
              onClick={() => onExit(completedMatchResult())}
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
              familiarityUpdatedRef.current = false;
              restart();
              setRunning(true);
            }}
            className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3 py-1.5 text-xs font-semibold text-ink hover:border-amber-400 hover:text-amber-400"
          >
            Restart
          </button>
          <button
            type="button"
            onClick={() =>
              onExit(
                finished
                  ? completedMatchResult()
                  : undefined
              )
            }
            className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3 py-1.5 text-xs font-semibold text-ink-muted hover:border-red-400 hover:text-red-400"
          >
            {t.smExit ?? "Exit Match"}
          </button>
        </div>
      </div>

      {/* Isi */}
      <div className="grid min-h-0 flex-1 grid-cols-[220px_1fr_220px] gap-4">
        <MiniFormation side={displaySides[0]} sideIndex={0} color={HOME_COLOR} liveRatings={liveRatings} liveStamina={liveStamina} />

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
            {/* Bayangan tetap di tanah, bola naik dan membesar saat melayang */}
            {height > 0 && (
              <ellipse
                cx={state.ball.pos.x}
                cy={state.ball.pos.y}
                rx={0.8}
                ry={0.5}
                fill="#000"
                fillOpacity={Math.max(0.15, 0.45 - height * 0.03)}
              />
            )}
            <circle
              cx={state.ball.pos.x}
              cy={state.ball.pos.y - height * 0.35}
              r={0.8 * (1 + height * 0.07)}
              fill="#fff"
              stroke="#111"
              strokeWidth={0.15}
            />
          </svg>
        </div>

        <MiniFormation side={displaySides[1]} sideIndex={1} color={AWAY_COLOR} liveRatings={liveRatings} liveStamina={liveStamina} />
      </div>
    </div>
  );
}