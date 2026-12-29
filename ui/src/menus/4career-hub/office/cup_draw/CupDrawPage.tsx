import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "../../../../i18n/useTranslation";
import {
  EFL_CUP_RULES,
  FA_CUP_RULES,
  getDomesticCupRules,
  getEuropeanQualificationRules,
  isEuropeanQualificationCupId,
  type CupCompetitionId,
} from "../../../../competitionLogic/england/rulesLogic";
import {
  CUP_DRAW_UPDATED_EVENT,
  drawCupRound,
  getStoredCupDraw,
  getCupRoundParticipants,
  getCupRoundDrawOptions,
  getQualificationCupName,
  prepareCupRoundParticipants,
  saveCupDraw,
  type CupScheduleSelection,
  type CupDrawMatch,
  type CupDrawTeamRosterEntry,
} from "./cupDrawLogic";
import { normalizeFixtureClubName } from "../fixtures/fixturesData";
import { UserClubMarker } from "../UserClubMarker";

type DrawPhase = "participants" | "ready" | "drawing" | "complete";

interface CupDrawPageProps {
  initialCupId?: CupCompetitionId;
  cupName?: string;
  initialRoundNumber?: number;
  userClubName?: string;
  teamRoster: CupDrawTeamRosterEntry[];
  onSelectMatch?: (selection: CupScheduleSelection) => void;
}

export function CupDrawPage({
  initialCupId = "efl_cup",
  initialRoundNumber = 1,
  userClubName,
  cupName,
  teamRoster,
  onSelectMatch,
}: CupDrawPageProps) {
  const t = useTranslation("career-hub");
  const cupId = initialCupId;
  const roundNumber = initialRoundNumber;
  const [seasonSeed, setSeasonSeed] = useState(2026);
  const [matches, setMatches] = useState<CupDrawMatch[]>(() =>
    getStoredCupDraw(initialCupId, initialRoundNumber)
  );
  const [animationMatches, setAnimationMatches] = useState<CupDrawMatch[]>([]);
  const [visibleMatches, setVisibleMatches] = useState<CupDrawMatch[]>([]);
  const [participantRevision, setParticipantRevision] = useState(0);
  const [phase, setPhase] = useState<DrawPhase>(() =>
    getStoredCupDraw(initialCupId, initialRoundNumber).length > 0
      ? "complete"
      : "participants"
  );
  const [showParticipants, setShowParticipants] = useState(false);

  const rules =
    cupId === "efl_cup"
      ? EFL_CUP_RULES
      : cupId === "fa_cup"
        ? FA_CUP_RULES
        : isEuropeanQualificationCupId(cupId)
          ? getEuropeanQualificationRules(teamRoster.length, cupId)
          : getDomesticCupRules(cupName ?? "Domestic Cup", teamRoster.length);
  const isSingleRoundEuropeanQualification =
    isEuropeanQualificationCupId(cupId) && rules.rounds.length === 1;
  const dict = t as unknown as Record<string, string>;
  const userTeamMarkerLabel =
    dict.cupDrawUserTeam ?? "Your club in this draw";

  useEffect(() => {
    if (getStoredCupDraw(cupId, roundNumber).length === 0) {
      prepareCupRoundParticipants(cupId, roundNumber, teamRoster);
    }
    setParticipantRevision((revision) => revision + 1);
    const refreshMatches = () => {
      const stored = getStoredCupDraw(cupId, roundNumber);
      setMatches(stored);
      setVisibleMatches(stored);
      setPhase((current) => {
        if (stored.length > 0) return "complete";
        return current === "drawing" ? current : "participants";
      });
      setParticipantRevision((revision) => revision + 1);
    };
    refreshMatches();
    window.addEventListener(CUP_DRAW_UPDATED_EVENT, refreshMatches);
    return () =>
      window.removeEventListener(CUP_DRAW_UPDATED_EVENT, refreshMatches);
  }, [cupId, roundNumber, teamRoster]);

  const participants = useMemo(
    () => getCupRoundParticipants(cupId, roundNumber, teamRoster),
    [cupId, roundNumber, participantRevision, teamRoster]
  );
  const participantsToShow = Array.from(
    new Set(
      matches.length > 0
        ? matches.flatMap((match) =>
            match.isBye ? [match.home] : [match.home, match.away]
          )
        : participants
    )
  );
  const getRoundName = (round: number, fallback: string) =>
    cupId === "domestic_cup" || isEuropeanQualificationCupId(cupId)
      ? fallback
      : dict[`${cupId === "fa_cup" ? "cupFaRound" : "cupEflRound"}${round}`] ??
        fallback;
  const getZoneName = (zone: CupDrawMatch["zone"]) =>
    dict[
      zone === "North"
        ? "cupDrawZoneNorth"
        : zone === "South"
          ? "cupDrawZoneSouth"
          : "cupDrawZoneOpen"
    ] ?? zone;
  const participantsButtonLabel = (
    t.cupDrawParticipants ?? "Participants ({count})"
  ).replace("{count}", String(participantsToShow.length));
  const getParticipantPot = (club: string): 1 | 2 | undefined => {
    if (cupId !== "ucl_qualifying") return undefined;
    const index = participants.indexOf(club);
    if (index < 0) return undefined;
    return index < participants.length / 2 ? 1 : 2;
  };

  const createDraw = () => {
    const nextSeed = seasonSeed + 1;
    setSeasonSeed(nextSeed);
    return drawCupRound({
      competitionId: cupId,
      roundNumber,
      participants,
      seasonSeed: nextSeed,
      ...(isEuropeanQualificationCupId(cupId)
        ? { stage: "QUALIFYING_PLAYOFF" as const }
        : {}),
      ...getCupRoundDrawOptions(cupId, roundNumber, teamRoster),
    });
  };

  const startDraw = () => {
    const drawn = createDraw();
    setAnimationMatches(drawn);
    setVisibleMatches([]);
    setPhase("drawing");
  };

  const skipDraw = () => {
    const drawn = phase === "drawing" ? animationMatches : createDraw();
    if (drawn.length === 0) return;
    setAnimationMatches(drawn);
    setVisibleMatches(drawn);
    saveCupDraw(cupId, roundNumber, drawn);
    setMatches(drawn);
    setPhase("complete");
  };

  useEffect(() => {
    if (phase !== "drawing" || animationMatches.length === 0) return;
    let revealed = 0;
    const timer = window.setInterval(() => {
      revealed += 1;
      const shown = animationMatches.slice(0, revealed);
      setVisibleMatches(shown);
      if (revealed >= animationMatches.length) {
        window.clearInterval(timer);
        saveCupDraw(cupId, roundNumber, animationMatches);
        setMatches(animationMatches);
        setPhase("complete");
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase, animationMatches, cupId, roundNumber]);

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col gap-4 rounded-menu border border-hairline bg-surface p-4">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
        <div>
          <h3 className="text-sm font-extrabold text-ink">
            {isEuropeanQualificationCupId(cupId)
              ? `${getQualificationCupName(cupId)} Draw`
              : t.cupDrawPageTitle ?? "Cup Knockout Draw"}
          </h3>
          <p className="text-[11px] text-ink-muted">
            {cupId === "fa_cup"
              ? t.cupDrawHelpFa
              : cupId === "efl_cup"
                ? t.cupDrawHelpEfl
                : isEuropeanQualificationCupId(cupId)
                  ? "Draw clubs from different countries into qualifying ties."
                  : "Each round is decided by aggregate score."}
          </p>
        </div>
        <span className="rounded-menu bg-accent px-3 py-1.5 text-xs font-semibold text-canvas">
          {cupId === "efl_cup"
            ? "Carabao Cup"
            : cupId === "fa_cup"
              ? "FA Cup"
              : isEuropeanQualificationCupId(cupId)
                ? getQualificationCupName(cupId)
                : cupName ?? "Domestic Cup"}
        </span>
      </div>

      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {rules.rounds.map((r) => (
            <button
              key={r.round}
              type="button"
              disabled
              aria-current={roundNumber === r.round ? "step" : undefined}
              className={`cursor-default rounded-menu px-2.5 py-1 text-xs font-bold ${
                roundNumber === r.round
                  ? "bg-accent text-canvas"
                  : "border border-hairline bg-elevated text-ink-muted opacity-60"
              }`}
            >
              {getRoundName(r.round, r.name)}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {phase !== "participants" && (
            <button
              type="button"
              aria-expanded={showParticipants}
              onClick={() => setShowParticipants((visible) => !visible)}
              className={`cursor-pointer rounded-menu border px-3 py-1.5 text-xs font-bold ${
                showParticipants
                  ? "border-accent bg-accent/15 text-accent-bright"
                  : "border-hairline bg-elevated text-ink-muted hover:text-ink"
              }`}
            >
              {participantsButtonLabel}
            </button>
          )}
          {phase === "participants" && (
            <button
              type="button"
              disabled={participants.length < 2}
              onClick={() => setPhase("ready")}
              className="cursor-pointer rounded-menu bg-accent px-3.5 py-1.5 text-xs font-extrabold text-canvas hover:bg-accent-bright disabled:cursor-not-allowed disabled:opacity-50"
            >
              {t.continueToDrawing ?? "Continue to Drawing"}
            </button>
          )}
          {phase === "ready" && (
            <>
              <button
                type="button"
                disabled={participants.length < 2}
                onClick={startDraw}
                className="cursor-pointer rounded-menu bg-emerald-600 px-3.5 py-1.5 text-xs font-extrabold text-white hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {t.runCupDraw ?? "Start Draw"}
              </button>
              <button
                type="button"
                disabled={participants.length < 2}
                onClick={skipDraw}
                className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3.5 py-1.5 text-xs font-bold text-ink-muted hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
              >
                {t.skipCupDraw ?? "Skip Drawing"}
              </button>
            </>
          )}
          {phase === "drawing" && (
            <>
              <button
                type="button"
                disabled
                className="cursor-wait rounded-menu bg-emerald-700 px-3.5 py-1.5 text-xs font-extrabold text-white"
              >
                {t.cupDrawInProgress ?? "Drawing..."}
              </button>
              <button
                type="button"
                onClick={skipDraw}
                className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3.5 py-1.5 text-xs font-bold text-ink-muted hover:text-ink"
              >
                {t.skipCupDraw ?? "Skip Drawing"}
              </button>
            </>
          )}
          {phase === "complete" && (
            <span className="rounded-menu border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-bold text-emerald-300">
              {t.cupDrawComplete ?? "Draw complete"}
            </span>
          )}
        </div>
      </div>

      {(phase === "participants" || showParticipants) && (
        <section
          className={`rounded-menu border border-hairline bg-elevated/40 p-3 ${
            phase === "participants" ? "flex min-h-0 flex-1 flex-col" : ""
          }`}
        >
          <h4 className="mb-2 shrink-0 text-xs font-extrabold text-accent-bright">
            {t.cupDrawParticipantTitle ?? "Participating Teams"}
          </h4>
          {phase === "participants" && (
            <p className="mb-2 shrink-0 text-xs text-ink-muted">
              {t.cupDrawParticipantIntro ??
                "Review the teams entering this round before continuing to the draw."}
            </p>
          )}
          {participantsToShow.length > 0 ? (
            <div
              className={`grid grid-cols-1 gap-x-4 gap-y-1 overflow-y-auto text-xs sm:grid-cols-2 lg:grid-cols-3 ${
                phase === "participants" ? "min-h-0 flex-1" : "max-h-48"
              }`}
            >
              {participantsToShow.map((club, index) => (
                <div
                  key={club}
                  className="flex items-center gap-2 rounded px-2 py-1 text-ink"
                >
                  <span className="tabular w-6 text-right text-[10px] text-ink-muted">
                    {index + 1}.
                  </span>
                  <span className="truncate font-semibold">{club}</span>
                  {getParticipantPot(club) && (
                    <span className="shrink-0 rounded bg-accent/10 px-1.5 py-0.5 text-[9px] font-bold text-accent-bright">
                      Pot {getParticipantPot(club)}
                    </span>
                  )}
                  {userClubName &&
                    normalizeFixtureClubName(club) ===
                      normalizeFixtureClubName(userClubName) && (
                      <UserClubMarker label={userTeamMarkerLabel} />
                    )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-ink-muted">
              {t.cupDrawWaiting ??
                dict.cupDrawWaitingRecorded ??
                "This round's draw is available after the previous round's results are recorded."}
            </p>
          )}
        </section>
      )}

      {participants.length < 2 && (
        <p className="text-xs text-ink-muted">
          {t.cupDrawWaiting ??
            dict.cupDrawWaitingRecorded ??
            "This round's draw is available after the previous round's results are recorded."}
        </p>
      )}

      {phase !== "participants" && (
      <section className="flex min-h-0 flex-1 flex-col rounded-menu border border-hairline bg-surface p-3">
        <h4 className="mb-3 text-xs font-extrabold uppercase tracking-wide text-ink-muted">
          {t.cupDrawBracket ?? "Tournament Bracket"}
        </h4>
        {phase === "drawing" && (
          <p className="mb-2 text-xs font-semibold text-cyan-300">
            {(t.cupDrawProgress ?? "{shown} / {total} pairings drawn")
              .replace("{shown}", String(visibleMatches.length))
              .replace("{total}", String(animationMatches.length))}
          </p>
        )}
        <div className="min-h-0 flex-1 overflow-x-auto pb-2">
          <div
            className={`flex h-full gap-3 ${
              isSingleRoundEuropeanQualification
                ? "w-full min-w-0"
                : "min-w-max items-stretch"
            }`}
          >
            {rules.rounds.map((round) => {
              const storedRoundMatches =
                round.round === roundNumber
                  ? phase === "drawing"
                    ? visibleMatches
                    : matches
                  : getStoredCupDraw(cupId, round.round);
              const roundMatches =
                cupId === "domestic_cup"
                  ? storedRoundMatches.filter((match) => !match.isBye)
                  : storedRoundMatches;
              return (
                <div
                  key={round.round}
                  className={`flex h-full min-h-0 ${
                    isSingleRoundEuropeanQualification
                      ? "w-full min-w-0"
                      : "w-64 shrink-0"
                  } flex-col rounded-menu border p-2 ${
                    round.round === roundNumber
                      ? "border-accent/60 bg-accent/5"
                      : "border-hairline bg-elevated/30"
                  }`}
                >
                  <h5 className="mb-2 border-b border-hairline px-1 pb-2 text-xs font-extrabold text-accent-bright">
                    {getRoundName(round.round, round.name)}
                    {roundMatches.length > 0 && (
                      <span className="ml-1 font-semibold text-ink-muted">
                        ({roundMatches.length})
                      </span>
                    )}
                  </h5>
                  <div
                    className={`min-h-0 flex-1 overflow-y-auto pr-1 ${
                      isSingleRoundEuropeanQualification
                        ? "grid grid-cols-1 content-start gap-2 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4"
                        : "flex flex-col gap-2"
                    }`}
                  >
                    {roundMatches.length > 0 ? (
                      roundMatches.map((match) => {
                        const isUserHome =
                          userClubName !== undefined &&
                          normalizeFixtureClubName(match.home) ===
                            normalizeFixtureClubName(userClubName);
                        const isUserAway =
                          !match.isBye &&
                          userClubName !== undefined &&
                          normalizeFixtureClubName(match.away) ===
                            normalizeFixtureClubName(userClubName);
                        const isUserMatch = isUserHome || isUserAway;
                        return (
                          <button
                            key={match.id}
                            type="button"
                            onClick={() =>
                              onSelectMatch?.({
                                competitionId: cupId,
                                roundNumber: round.round,
                                matchId: match.id,
                              })
                            }
                            aria-label={
                              match.isBye
                                ? (dict.cupDrawReceivesBye ?? "{club} receives a bye").replace("{club}", match.home)
                                : (dict.cupDrawVs ?? "{home} vs {away}")
                                    .replace("{home}", match.home)
                                    .replace("{away}", match.away) +
                                  ` — ${t.cupDrawOpenSchedule ?? "Open cup schedule"}`
                            }
                            title={
                              isUserMatch && !match.isBye
                                ? t.cupDrawOpenSchedule ?? "Open cup schedule"
                                : dict.cupDrawMatchNotMine ??
                                  "This match does not involve your club"
                            }
                            disabled={
                              match.isBye ||
                              !onSelectMatch ||
                              !isUserMatch ||
                              phase === "drawing"
                            }
                            className="w-full cursor-pointer rounded-menu border border-hairline bg-surface p-2 text-left text-[11px] transition hover:border-accent hover:bg-elevated disabled:cursor-default disabled:opacity-60"
                          >
                            <div className="flex items-center justify-between gap-2 py-0.5">
                              <span className="flex min-w-0 items-center gap-1.5">
                                <span className="truncate font-semibold text-ink">
                                  {match.home}
                                </span>
                                {isUserHome && (
                                  <UserClubMarker label={userTeamMarkerLabel} />
                                )}
                              </span>
                              <span className="text-[10px] text-ink-muted">
                                {t.cupDrawHome ?? "Home"}
                              </span>
                            </div>
                            <div className="my-1 border-t border-hairline/60" />
                            <div className="flex items-center justify-between gap-2 py-0.5">
                              <span className="flex min-w-0 items-center gap-1.5">
                                <span className="truncate font-semibold text-ink">
                                  {match.isBye ? (dict.cupDrawByeShort ?? "BYE") : match.away}
                                </span>
                                {isUserAway && (
                                  <UserClubMarker label={userTeamMarkerLabel} />
                                )}
                              </span>
                              <span className="text-[10px] text-ink-muted">
                                {match.isBye ? (dict.cupDrawBye ?? "Bye") : t.cupDrawAway ?? "Away"}
                              </span>
                            </div>
                            <div className="mt-2 flex items-center justify-between gap-2">
                              <div className="flex min-w-0 flex-wrap items-center gap-2">
                                {match.score && (
                                  <span className="shrink-0 rounded bg-accent/10 px-1.5 py-0.5 text-[10px] font-extrabold text-accent-bright">
                                    {(dict.cupDrawAggregate ?? t.cupDrawScore ?? "Score")} {match.score}
                                  </span>
                                )}
                                {match.firstLegScore && match.secondLegScore && (
                                  <span className="flex shrink-0 items-center gap-1.5 text-[9px] tabular-nums text-ink-muted">
                                    <span>{match.firstLegScore}</span>
                                    <span aria-hidden="true">—</span>
                                    <span>{match.secondLegScore}</span>
                                  </span>
                                )}
                                {match.winner && (
                                  <span className="truncate text-[10px] font-bold text-emerald-300">
                                    {match.isBye
                                      ? (dict.cupDrawByeAdvance ?? "Bye: {club} advances").replace(
                                          "{club}",
                                          match.winner
                                        )
                                      : `${t.cupDrawWinner ?? "Winner"}: ${match.winner}`}
                                  </span>
                                )}
                              </div>
                              <span className="shrink-0 rounded bg-elevated px-1.5 py-0.5 text-[9px] font-semibold text-accent-bright">
                                {match.neutralVenue
                                  ? "Wembley"
                                  : getZoneName(match.zone)}
                              </span>
                            </div>
                          </button>
                        );
                      })
                    ) : (
                      <div className="flex min-h-24 items-center justify-center rounded-menu border border-dashed border-hairline px-3 text-center text-xs text-ink-muted">
                        {t.cupDrawNotMade ?? "Draw not made yet."}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
      )}
    </div>
  );
}
