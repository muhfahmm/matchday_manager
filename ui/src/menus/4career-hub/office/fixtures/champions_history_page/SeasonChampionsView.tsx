import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "../../../../../i18n/useTranslation";
import { BackButton } from "../../../shared/HubCards";
import { careerStorage } from "../../../careerStorage.ts";
import { loadCareerSeasonRecords } from "../../my_career/careerRecords";
import { TopAssistProvidersPage } from "./player_stats/assists/TopAssistProvidersPage";
import { TopScorersPage } from "./player_stats/goals/TopScorersPage";
import { usePlayerMatchRecords } from "../../player_stats/usePlayerMatchRecords";
import { getCompetitionTopPlayers } from "../../player_stats/playerStatsLogic";
import {
  loadSeasonChampionRecords,
  SEASON_CHAMPIONS_UPDATED_EVENT,
  filterSeasonChampionRecords,
  type SeasonChampionRecord,
} from "./seasonChampions";

interface SeasonChampionsViewProps {
  saveId: string;
  firstSeasonYear: number;
  competitionId: string;
  competitionName: string;
  onBack: () => void;
}

export function SeasonChampionsView({
  saveId,
  firstSeasonYear,
  competitionId,
  competitionName,
  onBack,
}: SeasonChampionsViewProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const [records, setRecords] = useState<SeasonChampionRecord[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [selectedChampion, setSelectedChampion] =
    useState<SeasonChampionRecord | null>(null);
  const [playerStatsPage, setPlayerStatsPage] = useState<"goals" | "assists">(
    "goals"
  );
  const {
    records: playerMatchRecords,
    loadError: playerMatchRecordsError,
  } = usePlayerMatchRecords(saveId);

  useEffect(() => {
    let active = true;
    const refresh = () => {
      try {
        const savedRecords = loadSeasonChampionRecords(careerStorage, saveId);
        const mergedRecords = new Map(
          savedRecords.map((record) => [
            `${record.seasonYear}:${record.competitionId}`,
            record,
          ])
        );
        const slug = (value: string) =>
          value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
        for (const season of loadCareerSeasonRecords(careerStorage, saveId)) {
          for (const trophy of season.trophies) {
            const isLeagueTitle = trophy === season.league;
            const continentalId =
              /champions|ucl/i.test(trophy)
                ? "ucl"
                : /europa|uel/i.test(trophy)
                  ? "uel"
                  : /conference|uecl/i.test(trophy)
                    ? "uecl"
                    : undefined;
            const competitionId = isLeagueTitle
              ? `league:${slug(season.country)}:${slug(trophy)}`
              : continentalId
                ? `continental:${continentalId}`
                : `domestic-cup:${slug(season.country)}:${slug(trophy)}`;
            const key = `${season.seasonYear}:${competitionId}`;
            if (mergedRecords.has(key)) continue;
            mergedRecords.set(key, {
              seasonYear: season.seasonYear,
              competitionId,
              competitionName: trophy,
              competitionType: isLeagueTitle
                ? "league"
                : continentalId
                  ? "continental"
                  : "domestic-cup",
              country: continentalId ? "Europe" : season.country,
              championClub: season.clubName,
            });
          }
        }
        const displayedRecords = [...mergedRecords.values()].sort(
          (first, second) =>
            second.seasonYear - first.seasonYear ||
            first.competitionName.localeCompare(second.competitionName)
        );
        if (active) {
          setRecords(displayedRecords);
          setError(null);
        }
      } catch (loadError) {
        if (!active) return;
        const message =
          loadError instanceof Error
            ? loadError.message
            : String(loadError);
        console.error("Could not load season champions.", loadError);
        setError(message);
      }
    };

    refresh();
    window.addEventListener(SEASON_CHAMPIONS_UPDATED_EVENT, refresh);
    return () => {
      active = false;
      window.removeEventListener(SEASON_CHAMPIONS_UPDATED_EVENT, refresh);
    };
  }, [saveId]);

  const groupedRecords = useMemo(() => {
    const grouped = new Map<number, SeasonChampionRecord[]>();
    for (const record of filterSeasonChampionRecords(records, competitionId)) {
      const seasonRecords = grouped.get(record.seasonYear) ?? [];
      seasonRecords.push(record);
      grouped.set(record.seasonYear, seasonRecords);
    }
    return [...grouped.entries()].sort(
      ([firstSeason], [secondSeason]) => secondSeason - firstSeason
    );
  }, [competitionId, records]);
  const topScorers = useMemo(
    () =>
      selectedChampion && playerMatchRecords
        ? getCompetitionTopPlayers(
            playerMatchRecords,
            selectedChampion.seasonYear,
            selectedChampion.competitionName,
            "goals"
          )
        : [],
    [playerMatchRecords, selectedChampion]
  );
  const topAssistProviders = useMemo(
    () =>
      selectedChampion && playerMatchRecords
        ? getCompetitionTopPlayers(
            playerMatchRecords,
            selectedChampion.seasonYear,
            selectedChampion.competitionName,
            "assists"
          )
        : [],
    [playerMatchRecords, selectedChampion]
  );

  if (selectedChampion && playerStatsPage === "goals") {
    return (
      <TopScorersPage
        competitionName={selectedChampion.competitionName}
        seasonYear={selectedChampion.seasonYear}
        leaders={topScorers}
        loading={playerMatchRecords === null && !playerMatchRecordsError}
        error={playerMatchRecordsError}
        onBack={() => setSelectedChampion(null)}
        onShowAssists={() => setPlayerStatsPage("assists")}
      />
    );
  }
  if (selectedChampion) {
    return (
      <TopAssistProvidersPage
        competitionName={selectedChampion.competitionName}
        seasonYear={selectedChampion.seasonYear}
        leaders={topAssistProviders}
        loading={playerMatchRecords === null && !playerMatchRecordsError}
        error={playerMatchRecordsError}
        onBack={() => setSelectedChampion(null)}
        onShowGoals={() => setPlayerStatsPage("goals")}
      />
    );
  }

  return (
    <div className="flex min-h-0 flex-col gap-3">
      <BackButton
        label={t.standings ?? "Standings"}
        onClick={onBack}
      />
      <section className="min-h-0 flex-1 overflow-y-auto rounded-menu border border-hairline bg-surface p-4">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-hairline pb-3">
          <div>
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-ink">
              {t.seasonChampionsTitle ?? "Season Champions"}
            </h2>
            <p className="mt-1 text-sm font-bold text-accent-bright">
              {competitionName}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              {(t.seasonChampionsDescription ??
                "Winners recorded from your first season ({year}) onward."
              ).replace("{year}", String(firstSeasonYear))}
            </p>
          </div>
        </div>

        {error && (
          <p className="mb-3 rounded-menu border border-red-400/30 bg-red-500/10 p-3 text-xs text-red-200" role="alert">
            {error}
          </p>
        )}

        {groupedRecords.length === 0 ? (
          <div className="rounded-menu border border-dashed border-hairline p-8 text-center">
            <p className="text-sm font-bold text-ink">
              {t.noSeasonChampions ?? "No season champions recorded yet."}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              {t.seasonChampionsSavedAtEnd ??
                "Competition winners are saved when a season is completed."}
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            {groupedRecords.map(([seasonYear, seasonRecords]) => (
              <div key={seasonYear}>
                <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-accent-bright">
                  {t.seasonLabel ?? "Season"} {seasonYear}/
                  {String(seasonYear + 1).slice(-2)}
                </h3>
                <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                  {seasonRecords.map((record) => (
                    <button
                      key={record.competitionId}
                      type="button"
                      onClick={() => {
                        setSelectedChampion(record);
                        setPlayerStatsPage("goals");
                      }}
                      aria-label={`${record.competitionName}: ${record.championClub}. ${t.viewChampionPlayerStats ?? "View top scorers and assists"}`}
                      className="w-full cursor-pointer rounded-menu border border-hairline bg-elevated/50 p-3 text-left transition hover:border-accent/60 hover:bg-elevated focus-visible:outline-2 focus-visible:outline-accent-bright"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="text-xs font-bold text-ink">
                          {record.competitionName}
                        </h4>
                        <span className="shrink-0 rounded bg-accent/10 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-accent-bright">
                          {record.competitionType === "league"
                            ? t.championTypeLeague ?? "League"
                            : record.competitionType === "domestic-cup"
                              ? t.championTypeDomesticCup ?? "Domestic Cup"
                              : t.championTypeContinental ?? "Continental"}
                        </span>
                      </div>
                      <p className="mt-3 text-base font-extrabold text-emerald-300">
                        {record.championClub}
                      </p>
                      {record.country && (
                        <p className="mt-1 text-[10px] font-semibold text-ink-muted">
                          {record.country}
                        </p>
                      )}
                      <p className="mt-2 text-[10px] font-semibold text-accent-bright">
                        {t.viewChampionPlayerStats ??
                          "View top scorers and assists"}{" "}
                        →
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
