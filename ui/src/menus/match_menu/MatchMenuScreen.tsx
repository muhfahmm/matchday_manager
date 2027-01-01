import { useEffect, useMemo, useState } from "react";
import type { TeamOption } from "../2team-picker/TeamPickerScreen";
import type { PlayerRow } from "../4career-hub/home/HomeTab";
import type { FixtureItem } from "../4career-hub/office/fixtures/fixturesData";
import { normalizeClub, placeholderSquad } from "./matchLineup";
import { PrematchStarting } from "./prematch_starting/PrematchStarting";
import { StartingMatch } from "./starting_match/StartingMatch";
import type { CompletedMatchResult } from "../4career-hub/office/player_stats/playerStatsLogic";
import { useTranslation } from "../../i18n/useTranslation";
import {
  applyTransferRoster,
  loadTransferStore,
} from "../4career-hub/transfers/transferStore";
import { usePlayerMatchRecords } from "../4career-hub/office/player_stats/usePlayerMatchRecords";
import { buildWeeklyRotatedLineup } from "./rotation_squad/weeklyRotation";

interface MatchMenuScreenProps {
  saveId: string;
  team: TeamOption;
  players: PlayerRow[];
  fixture: FixtureItem;
  userFormation?: string;
  onExit: (result?: CompletedMatchResult) => void;
}

type MatchPhase = "prematch" | "match";

export function MatchMenuScreen({
  saveId,
  team,
  players,
  fixture,
  userFormation = "4-3-3",
  onExit,
}: MatchMenuScreenProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const [phase, setPhase] = useState<MatchPhase>("prematch");
  const [opponentPlayers, setOpponentPlayers] = useState<PlayerRow[] | null>(null);
  const [opponentError, setOpponentError] = useState<string | null>(null);
  const [opponentShort, setOpponentShort] = useState(
    fixture.opponent.slice(0, 3).toUpperCase()
  );
  const { records } = usePlayerMatchRecords(saveId);

  useEffect(() => {
    let active = true;
    const api = window.matchdayApi;
    if (!api) {
      setOpponentPlayers([]);
      setOpponentError(t.transferPlayerApiUnavailable ?? "Player database is unavailable.");
      return;
    }
    api
      .getTeams()
      .then((rows) => {
        const teams = rows as TeamOption[];
        const opp = teams.find(
          (tm) => normalizeClub(tm.club_name) === normalizeClub(fixture.opponent)
        );
        if (!opp) {
          if (active) setOpponentPlayers([]);
          return;
        }
        if (active) setOpponentShort(opp.shortname);
        return api.getPlayersByClub(opp.id).then((ps) => {
          if (!active) return;
          const transferStore = loadTransferStore(window.localStorage, saveId);
          setOpponentPlayers(
            applyTransferRoster(
              ps as PlayerRow[],
              opp.id,
              fixture.date,
              transferStore
            )
          );
        });
      })
      .catch((cause: unknown) => {
        if (!active) return;
        const message =
          cause instanceof Error ? cause.message : "Unknown player data error.";
        setOpponentError(
          (t.transferOpponentLoadError ??
            "Opponent squad data could not be loaded: {error}")
            .replace("{error}", message)
        );
        setOpponentPlayers([]);
        console.error("Could not load opponent squad for this career match.", cause);
      });
    return () => {
      active = false;
    };
  }, [fixture.date, fixture.opponent, saveId, t]);

  const sides = useMemo(() => {
    if (opponentPlayers === null) return null;
    const oppSquad =
      opponentPlayers.length >= 11
        ? opponentPlayers
        : placeholderSquad(fixture.opponent.slice(0, 3).toLowerCase());

    const user = {
      name: team.club_name,
      shortname: team.shortname,
      isHome: fixture.isHome,
      lineup: buildWeeklyRotatedLineup(
        players,
        userFormation,
        records ?? [],
        fixture.date
      ),
    };
    const opp = {
      name: fixture.opponent,
      shortname: opponentShort,
      isHome: !fixture.isHome,
      lineup: buildWeeklyRotatedLineup(
        oppSquad,
        "4-2-3-1",
        records ?? [],
        fixture.date
      ),
    };
    // Tuan rumah selalu di posisi pertama (kiri).
    return (fixture.isHome ? [user, opp] : [opp, user]) as [typeof user, typeof opp];
  }, [opponentPlayers, players, team, fixture, userFormation, opponentShort, records]);

  return (
    <div className="fixed inset-0 z-50 bg-canvas text-ink">
      {opponentError && (
        <p
          role="alert"
          className="absolute left-1/2 top-4 z-20 w-[min(90%,40rem)] -translate-x-1/2 rounded-menu border border-red-500/30 bg-surface p-3 text-xs text-red-200"
        >
          {opponentError}
        </p>
      )}
      {!sides ? (
        <div className="flex h-full items-center justify-center text-sm text-ink-muted">
          ...
        </div>
      ) : phase === "prematch" ? (
        <PrematchStarting teams={sides} onStartMatch={() => setPhase("match")} />
      ) : (
        <StartingMatch teams={sides} userClubName={team.club_name} onExit={onExit} />
      )}
    </div>
  );
}
