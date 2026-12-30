import { useEffect, useMemo, useState } from "react";
import type { TeamOption } from "../2team-picker/TeamPickerScreen";
import type { PlayerRow } from "../4career-hub/home/HomeTab";
import type { FixtureItem } from "../4career-hub/office/fixtures/fixturesData";
import { buildLineup, normalizeClub, placeholderSquad } from "./matchLineup";
import { PrematchStarting } from "./prematch_starting/PrematchStarting";
import { StartingMatch } from "./starting_match/StartingMatch";
import type { CompletedMatchResult } from "../4career-hub/office/player_stats/playerStatsLogic";

interface MatchMenuScreenProps {
  team: TeamOption;
  players: PlayerRow[];
  fixture: FixtureItem;
  userFormation?: string;
  onExit: (result?: CompletedMatchResult) => void;
}

type MatchPhase = "prematch" | "match";

export function MatchMenuScreen({
  team,
  players,
  fixture,
  userFormation = "4-3-3",
  onExit,
}: MatchMenuScreenProps) {
  const [phase, setPhase] = useState<MatchPhase>("prematch");
  const [opponentPlayers, setOpponentPlayers] = useState<PlayerRow[] | null>(null);
  const [opponentShort, setOpponentShort] = useState(
    fixture.opponent.slice(0, 3).toUpperCase()
  );

  useEffect(() => {
    let active = true;
    const api = window.matchdayApi;
    if (!api) {
      setOpponentPlayers([]);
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
          if (active) setOpponentPlayers(ps as PlayerRow[]);
        });
      })
      .catch(() => {
        if (active) setOpponentPlayers([]);
      });
    return () => {
      active = false;
    };
  }, [fixture.opponent]);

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
      lineup: buildLineup(players, userFormation),
    };
    const opp = {
      name: fixture.opponent,
      shortname: opponentShort,
      isHome: !fixture.isHome,
      lineup: buildLineup(oppSquad, "4-2-3-1"),
    };
    // Tuan rumah selalu di posisi pertama (kiri).
    return (fixture.isHome ? [user, opp] : [opp, user]) as [typeof user, typeof opp];
  }, [opponentPlayers, players, team, fixture, userFormation, opponentShort]);

  return (
    <div className="fixed inset-0 z-50 bg-canvas text-ink">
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
