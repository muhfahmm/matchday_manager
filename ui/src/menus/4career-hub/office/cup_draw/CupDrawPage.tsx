import { useState } from "react";
import {
  EFL_CUP_RULES,
  FA_CUP_RULES,
  type EnglandCupId,
} from "../../../../competitionLogic/england/rulesLogic";
import {
  ALL_ENGLAND_TEAMS,
  EFL_CHAMPIONSHIP_TEAMS,
  EFL_LEAGUE_ONE_TEAMS,
  EFL_LEAGUE_TWO_TEAMS,
} from "../standings/standingsData";
import { drawCupRound, type CupDrawMatch } from "./cupDrawLogic";

export function CupDrawPage() {
  const [cupId, setCupId] = useState<EnglandCupId>("efl_cup");
  const [roundNumber, setRoundNumber] = useState(1);
  const [seasonSeed, setSeasonSeed] = useState(2026);
  const [matches, setMatches] = useState<CupDrawMatch[]>([]);

  const rules = cupId === "efl_cup" ? EFL_CUP_RULES : FA_CUP_RULES;

  const handleDraw = () => {
    const pool =
      roundNumber === 1
        ? cupId === "efl_cup"
          ? [
              ...EFL_LEAGUE_TWO_TEAMS,
              ...EFL_LEAGUE_ONE_TEAMS,
              ...EFL_CHAMPIONSHIP_TEAMS.slice(8),
            ]
          : [...EFL_LEAGUE_TWO_TEAMS, ...EFL_LEAGUE_ONE_TEAMS.slice(0, 8)]
        : ALL_ENGLAND_TEAMS.slice(0, rules.rounds.find((r) => r.round === roundNumber)?.teamsInRound ?? 32);

    const drawn = drawCupRound({
      competitionId: cupId,
      roundNumber,
      participants: pool,
      seasonSeed,
    });
    setMatches(drawn);
  };

  return (
    <div className="flex flex-col gap-4 rounded-menu border border-hairline bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
        <div>
          <h3 className="text-sm font-extrabold text-ink">Undian Fase Gugur Cup</h3>
          <p className="text-[11px] text-ink-muted">
            Lazy deterministic draw per ronde (Regional North/South di R1–R2 EFL Cup, Open Draw di R3+)
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setCupId("efl_cup");
              setRoundNumber(1);
              setMatches([]);
            }}
            className={`cursor-pointer rounded-menu px-3 py-1.5 text-xs font-semibold ${
              cupId === "efl_cup"
                ? "bg-accent text-white"
                : "border border-hairline bg-elevated text-ink-muted"
            }`}
          >
            Carabao Cup
          </button>
          <button
            type="button"
            onClick={() => {
              setCupId("fa_cup");
              setRoundNumber(1);
              setMatches([]);
            }}
            className={`cursor-pointer rounded-menu px-3 py-1.5 text-xs font-semibold ${
              cupId === "fa_cup"
                ? "bg-accent text-white"
                : "border border-hairline bg-elevated text-ink-muted"
            }`}
          >
            FA Cup
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {rules.rounds.map((r) => (
            <button
              key={r.round}
              type="button"
              onClick={() => {
                setRoundNumber(r.round);
                setMatches([]);
              }}
              className={`cursor-pointer rounded-menu px-2.5 py-1 text-xs font-bold ${
                roundNumber === r.round
                  ? "bg-accent text-white"
                  : "border border-hairline bg-elevated text-ink-muted hover:text-ink"
              }`}
            >
              {r.name}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            setSeasonSeed((s) => s + 1);
            handleDraw();
          }}
          className="cursor-pointer rounded-menu bg-emerald-600 px-3.5 py-1.5 text-xs font-extrabold text-white hover:bg-emerald-500"
        >
          Jalankan Undian
        </button>
      </div>

      {matches.length > 0 && (
        <div className="grid gap-2 sm:grid-cols-2">
          {matches.map((m) => (
            <div
              key={m.id}
              className="flex items-center justify-between rounded-menu border border-hairline bg-elevated/60 px-3 py-2 text-xs"
            >
              <span className="font-bold text-ink">
                {m.home} vs {m.away}
              </span>
              <span className="rounded bg-surface px-1.5 py-0.5 text-[10px] font-semibold text-accent-bright">
                {m.neutralVenue ? "Wembley" : m.zone}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
