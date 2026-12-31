import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { useTranslation } from "../../../../i18n/useTranslation";
import type { TeamOption } from "../../../2team-picker/TeamPickerScreen";
import type { PlayerRow } from "../../home/HomeTab";
import type { TransferListItem } from "../transferStore";
import { parseTransferPlayer } from "../transferPlayerUtils";

interface PlayerSearchResult {
  player: PlayerRow;
  clubId: string;
  clubName: string;
}

interface PlayerSearchFilters {
  query: string;
  clubId?: string;
  excludeClubId: string;
  position?: string;
  role?: string;
  nationality?: string;
  country?: string;
  league?: string;
  minimumAge?: number;
  minimumOvr?: number;
  maximumAge?: number;
  maximumOvr?: number;
}

type TransferStatusFilter =
  | "any"
  | "shortlisted"
  | "transfer"
  | "loan"
  | "unlisted";

interface PlayerSearchViewProps {
  team: TeamOption;
  clubs: TeamOption[];
  listItems: TransferListItem[];
  onShortlist: (
    entry: { player: PlayerRow; clubId: string; clubName: string },
    listed: boolean
  ) => void;
}

async function searchPlayersThroughDevServer(
  filters: PlayerSearchFilters,
  unavailableMessage: string,
  invalidResponseMessage: string
): Promise<unknown[]> {
  let response: Response;
  try {
    response = await fetch("/__dev-api/players/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(filters),
    });
  } catch {
    throw new Error(unavailableMessage);
  }
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error(invalidResponseMessage);
  }
  if (!response.ok) {
    const message =
      payload &&
      typeof payload === "object" &&
      "error" in payload &&
      typeof payload.error === "string"
        ? payload.error
        : invalidResponseMessage;
    throw new Error(message);
  }
  if (!Array.isArray(payload)) {
    throw new Error(invalidResponseMessage);
  }
  return payload;
}

const KNOWN_POSITIONS = [
  "GK",
  "LB",
  "LCB",
  "CB",
  "RCB",
  "RB",
  "LWB",
  "RWB",
  "DM",
  "CDM",
  "CM",
  "LCM",
  "RCM",
  "CAM",
  "LM",
  "RM",
  "LW",
  "RW",
  "CF",
  "ST",
  "FW",
];

const SEARCH_CONTROL_CLASS =
  "w-full rounded-menu border border-hairline bg-surface px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none";

function SearchFilterCard({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="flex min-h-40 flex-col gap-3 rounded-menu border border-hairline bg-elevated/70 p-4">
      <h3 className="text-center text-sm font-bold text-ink">{title}</h3>
      {children}
    </section>
  );
}

export function PlayerSearchView({
  team,
  clubs,
  listItems,
  onShortlist,
}: PlayerSearchViewProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const targetClubs = useMemo(
    () =>
      clubs
        .filter((club) => club.id !== team.id)
        .slice()
        .sort((first, second) =>
          first.club_name.localeCompare(second.club_name)
        ),
    [clubs, team.id]
  );
  const countries = useMemo(
    () =>
      Array.from(new Set(clubs.map((club) => club.country))).sort((a, b) =>
        a.localeCompare(b)
      ),
    [clubs]
  );
  const [selectedClubId, setSelectedClubId] = useState("");
  const [country, setCountry] = useState("");
  const [league, setLeague] = useState("");
  const [search, setSearch] = useState("");
  const [nationality, setNationality] = useState("");
  const [position, setPosition] = useState("");
  const [role, setRole] = useState("");
  const [minimumAge, setMinimumAge] = useState("16");
  const [maximumAge, setMaximumAge] = useState("50");
  const [minimumOvr, setMinimumOvr] = useState("60");
  const [maximumOvr, setMaximumOvr] = useState("95");
  const [transferStatus, setTransferStatus] =
    useState<TransferStatusFilter>("any");
  const [searchResults, setSearchResults] = useState<
    PlayerSearchResult[] | null
  >(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const requestId = useRef(0);
  const selectedClub = targetClubs.find(
    (club) => club.id === selectedClubId
  );
  const availableLeagues = Array.from(
    new Set(
      clubs
        .filter((club) => !country || club.country === country)
        .map((club) => club.league)
    )
  ).sort((a, b) => a.localeCompare(b));
  const availableClubs = targetClubs.filter(
    (club) =>
      (!country || club.country === country) &&
      (!league || club.league === league)
  );

  useEffect(() => {
    if (
      selectedClubId &&
      !targetClubs.some((club) => club.id === selectedClubId)
    ) {
      setSelectedClubId("");
    }
  }, [selectedClubId, targetClubs]);

  useEffect(() => {
    requestId.current += 1;
    setSearchResults(null);
    setLoading(false);
    setLoadError(null);
    return () => {
      requestId.current += 1;
    };
  }, [selectedClub?.id]);

  const handleSearch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const minAge = minimumAge === "" ? undefined : Number(minimumAge);
    const maxAge = maximumAge === "" ? undefined : Number(maximumAge);
    const minOvr = minimumOvr === "" ? undefined : Number(minimumOvr);
    const maxOvr = maximumOvr === "" ? undefined : Number(maximumOvr);
    const hasCriteria = Boolean(
      search.trim() ||
        nationality.trim() ||
        selectedClub ||
        country ||
        league ||
        position ||
        role ||
        transferStatus !== "any" ||
        minimumAge !== "" ||
        minimumOvr !== "" ||
        maximumAge !== "" ||
        maximumOvr !== ""
    );
    if (!hasCriteria) {
      setSearchResults(null);
      setLoadError(
        t.transferSearchFilterRequired ??
          "Enter a search term or choose at least one filter."
      );
      return;
    }
    if (
      (minAge !== undefined &&
        (!Number.isInteger(minAge) || minAge < 15 || minAge > 100)) ||
      (maxAge !== undefined &&
        (!Number.isInteger(maxAge) || maxAge < 15 || maxAge > 100)) ||
      (minOvr !== undefined &&
        (!Number.isInteger(minOvr) || minOvr < 0 || minOvr > 100)) ||
      (maxOvr !== undefined &&
        (!Number.isInteger(maxOvr) || maxOvr < 0 || maxOvr > 100)) ||
      (minAge !== undefined && maxAge !== undefined && minAge > maxAge) ||
      (minOvr !== undefined && maxOvr !== undefined && minOvr > maxOvr)
    ) {
      setSearchResults(null);
      setLoadError(
        t.transferSearchInvalidNumber ??
          "Check the OVR and age filter values."
      );
      return;
    }

    const activeRequest = ++requestId.current;
    setLoading(true);
    setLoadError(null);
    setSearchResults(null);

    try {
      const filters: PlayerSearchFilters = {
        query: search.trim(),
        ...(selectedClub ? { clubId: selectedClub.id } : {}),
        excludeClubId: team.id,
        ...(position ? { position } : {}),
        ...(role ? { role } : {}),
        ...(nationality.trim()
          ? { nationality: nationality.trim() }
          : {}),
        ...(country ? { country } : {}),
        ...(league ? { league } : {}),
        ...(minAge !== undefined ? { minimumAge: minAge } : {}),
        ...(minOvr !== undefined ? { minimumOvr: minOvr } : {}),
        ...(maxAge !== undefined ? { maximumAge: maxAge } : {}),
        ...(maxOvr !== undefined ? { maximumOvr: maxOvr } : {}),
      };
      const rows = window.matchdayApi?.searchPlayers
        ? await window.matchdayApi.searchPlayers(filters)
        : await searchPlayersThroughDevServer(
            filters,
            t.transferPlayerApiUnavailable ??
              "Player database is unavailable.",
            t.transferSearchInvalidResponse ??
              "Player database returned an invalid response."
          );
      if (activeRequest !== requestId.current) return;

      const validResults = rows.flatMap((row): PlayerSearchResult[] => {
        if (!row || typeof row !== "object") return [];
        const record = row as Record<string, unknown>;
        const player = parseTransferPlayer(record);
        const clubId =
          typeof record.club_id === "string" ||
          typeof record.club_id === "number"
            ? String(record.club_id)
            : "";
        const clubName =
          typeof record.club_name === "string" ? record.club_name : "";
        return player && clubId && clubName
          ? [{ player, clubId, clubName }]
          : [];
      });
      const filteredResults = validResults.filter((result) => {
        const listItem = listItems.find(
          (item) =>
            item.clubId === result.clubId &&
            item.player.id === result.player.id
        );
        switch (transferStatus) {
          case "shortlisted":
            return Boolean(listItem?.shortlisted);
          case "transfer":
            return Boolean(listItem?.transferListed);
          case "loan":
            return Boolean(listItem?.loanListed);
          case "unlisted":
            return !listItem?.shortlisted &&
              !listItem?.transferListed &&
              !listItem?.loanListed;
          default:
            return true;
        }
      });
      setSearchResults(filteredResults);

      const invalidCount = rows.length - validResults.length;
      if (invalidCount > 0) {
        setLoadError(
          (t.transferInvalidPlayers ??
            "{count} invalid player records were excluded.")
            .replace("{count}", String(invalidCount))
        );
      }
    } catch (cause: unknown) {
      if (activeRequest !== requestId.current) return;
      setSearchResults(null);
      setLoadError(
        cause instanceof Error
          ? cause.message
          : t.transferPlayerLoadError ?? "Could not load players."
      );
    } finally {
      if (activeRequest === requestId.current) setLoading(false);
    }
  };

  const updateFilter = (update: () => void) => {
    requestId.current += 1;
    setLoading(false);
    update();
    setSearchResults(null);
    setLoadError(null);
  };
  const availablePositions = Array.from(
    new Set([
      ...KNOWN_POSITIONS,
      ...(searchResults ?? []).map((result) => result.player.position),
    ])
  ).sort();
  const transferStatusOptions: {
    value: TransferStatusFilter;
    label: string;
  }[] = [
    { value: "any", label: t.transferSearchAny ?? "Any" },
    {
      value: "shortlisted",
      label: t.transferSearchShortlisted ?? "Shortlisted",
    },
    {
      value: "transfer",
      label: t.transferSearchTransferListed ?? "Transfer listed",
    },
    { value: "loan", label: t.transferSearchLoanListed ?? "Loan listed" },
    { value: "unlisted", label: t.transferSearchUnlisted ?? "Not listed" },
  ];

  return (
    <section className="rounded-menu border border-hairline bg-surface p-5">
      <h2 className="mb-4 border-b border-hairline pb-3 text-sm font-bold text-accent-bright">
        {t.transferSearchTitle ?? "Search Player"}
      </h2>
      <form onSubmit={handleSearch} className="flex flex-col gap-4">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <SearchFilterCard title={t.transferSearchName ?? "Player Name"}>
            <label className="mt-auto flex flex-col items-center gap-2 text-xs text-ink-muted">
              <span aria-hidden="true" className="text-4xl text-accent-bright">
                ◉
              </span>
              <input
                aria-label={t.transferSearchName ?? "Player Name"}
                value={search}
                maxLength={100}
                onChange={(event) =>
                  updateFilter(() => setSearch(event.target.value))
                }
                placeholder={t.transferSearchAny ?? "Any"}
                className={`${SEARCH_CONTROL_CLASS} text-center`}
              />
            </label>
          </SearchFilterCard>

          <SearchFilterCard title={t.transferSearchPosition ?? "Position"}>
            <label className="flex flex-col gap-1 text-[11px] text-ink-muted">
              {t.transferSearchPosition ?? "Position"}
              <select
                value={position}
                onChange={(event) =>
                  updateFilter(() => setPosition(event.target.value))
                }
                className={SEARCH_CONTROL_CLASS}
              >
                <option value="">{t.transferSearchAny ?? "Any"}</option>
                {availablePositions.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-[11px] text-ink-muted">
              {t.transferSearchRole ?? "Role"}
              <select
                value={role}
                onChange={(event) =>
                  updateFilter(() => setRole(event.target.value))
                }
                className={SEARCH_CONTROL_CLASS}
              >
                <option value="">{t.transferSearchAny ?? "Any"}</option>
                <option value="goalkeeper">
                  {t.transferSearchRoleGoalkeeper ?? "Goalkeeper"}
                </option>
                <option value="defender">
                  {t.transferSearchRoleDefender ?? "Defender"}
                </option>
                <option value="midfielder">
                  {t.transferSearchRoleMidfielder ?? "Midfielder"}
                </option>
                <option value="forward">
                  {t.transferSearchRoleForward ?? "Forward"}
                </option>
              </select>
            </label>
          </SearchFilterCard>

          <SearchFilterCard
            title={t.transferSearchNationality ?? "Nationality/Region"}
          >
            <label className="mt-auto flex flex-col items-center gap-2 text-xs text-ink-muted">
              <span aria-hidden="true" className="text-3xl text-accent-bright">
                ⚑
              </span>
              <input
                aria-label={t.transferSearchNationality ?? "Nationality/Region"}
                value={nationality}
                maxLength={64}
                onChange={(event) =>
                  updateFilter(() => setNationality(event.target.value))
                }
                placeholder={t.transferSearchAny ?? "Any"}
                className={`${SEARCH_CONTROL_CLASS} text-center`}
              />
            </label>
          </SearchFilterCard>

          <SearchFilterCard title={t.transferSearchAge ?? "Age"}>
            <div className="flex flex-col gap-2">
              <label className="flex items-center justify-between gap-2 rounded-menu border border-hairline bg-surface px-3 py-2 text-xs text-ink-muted">
                <span>{t.transferSearchMin ?? "MIN"}</span>
                <input
                  aria-label={t.transferSearchMinimumAge ?? "Minimum age"}
                  type="number"
                  min="15"
                  max="100"
                  value={minimumAge}
                  onChange={(event) =>
                    updateFilter(() => setMinimumAge(event.target.value))
                  }
                  className="w-16 bg-transparent text-right text-ink outline-none"
                />
              </label>
              <label className="flex items-center justify-between gap-2 rounded-menu border border-hairline bg-surface px-3 py-2 text-xs text-ink-muted">
                <span>{t.transferSearchMax ?? "MAX"}</span>
                <input
                  aria-label={t.transferSearchMaximumAge ?? "Maximum age"}
                  type="number"
                  min="15"
                  max="100"
                  value={maximumAge}
                  onChange={(event) =>
                    updateFilter(() => setMaximumAge(event.target.value))
                  }
                  className="w-16 bg-transparent text-right text-ink outline-none"
                />
              </label>
            </div>
          </SearchFilterCard>

          <SearchFilterCard
            title={t.transferSearchCountryRegion ?? "Country/Region"}
          >
            <label className="flex flex-col gap-1 text-[11px] text-ink-muted">
              {t.transferSearchCountry ?? "Country/Region"}
              <select
                value={country}
                onChange={(event) =>
                  updateFilter(() => {
                    setCountry(event.target.value);
                    setLeague("");
                    setSelectedClubId("");
                  })
                }
                className={SEARCH_CONTROL_CLASS}
              >
                <option value="">{t.transferSearchAny ?? "Any"}</option>
                {countries.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-[11px] text-ink-muted">
              {t.transferSearchLeague ?? "League"}
              <select
                value={league}
                onChange={(event) =>
                  updateFilter(() => {
                    setLeague(event.target.value);
                    setSelectedClubId("");
                  })
                }
                className={SEARCH_CONTROL_CLASS}
              >
                <option value="">{t.transferSearchAny ?? "Any"}</option>
                {availableLeagues.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-[11px] text-ink-muted">
              {t.transferSearchTeam ?? "Team"}
              <select
                value={selectedClubId}
                onChange={(event) =>
                  updateFilter(() => setSelectedClubId(event.target.value))
                }
                className={SEARCH_CONTROL_CLASS}
              >
                <option value="">{t.transferSearchAny ?? "Any"}</option>
                {availableClubs.map((club) => (
                  <option key={club.id} value={club.id}>
                    {club.club_name}
                  </option>
                ))}
              </select>
            </label>
          </SearchFilterCard>

          <SearchFilterCard title={t.transferSearchBaselineOvr ?? "Baseline OVR"}>
            <div className="flex flex-col gap-2">
              <label className="flex items-center justify-between gap-2 rounded-menu border border-hairline bg-surface px-3 py-2 text-xs text-ink-muted">
                <span>{t.transferSearchMin ?? "MIN"}</span>
                <input
                  aria-label={t.transferSearchMinimumOvr ?? "Minimum OVR"}
                  type="number"
                  min="0"
                  max="100"
                  value={minimumOvr}
                  onChange={(event) =>
                    updateFilter(() => setMinimumOvr(event.target.value))
                  }
                  className="w-16 bg-transparent text-right text-ink outline-none"
                />
              </label>
              <label className="flex items-center justify-between gap-2 rounded-menu border border-hairline bg-surface px-3 py-2 text-xs text-ink-muted">
                <span>{t.transferSearchMax ?? "MAX"}</span>
                <input
                  aria-label={t.transferSearchMaximumOvr ?? "Maximum OVR"}
                  type="number"
                  min="0"
                  max="100"
                  value={maximumOvr}
                  onChange={(event) =>
                    updateFilter(() => setMaximumOvr(event.target.value))
                  }
                  className="w-16 bg-transparent text-right text-ink outline-none"
                />
              </label>
            </div>
          </SearchFilterCard>

          <SearchFilterCard
            title={t.transferSearchTransferStatus ?? "Transfer Status"}
          >
            <label className="mt-auto flex flex-col items-center gap-2 text-xs text-ink-muted">
              <span aria-hidden="true" className="text-4xl text-accent-bright">
                ⇄
              </span>
              <select
                aria-label={t.transferSearchTransferStatus ?? "Transfer Status"}
                value={transferStatus}
                onChange={(event) =>
                  updateFilter(() =>
                    setTransferStatus(
                      event.target.value as TransferStatusFilter
                    )
                  )
                }
                className={`${SEARCH_CONTROL_CLASS} text-center`}
              >
                {transferStatusOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </SearchFilterCard>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="self-end rounded-menu bg-accent px-5 py-2.5 text-xs font-bold text-canvas hover:bg-accent-bright disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading
            ? t.transferSearchSearching ?? "Searching..."
            : t.transferSearchButton ?? "Search"}
        </button>
      </form>

      {loadError && (
        <p role="alert" className="mt-3 text-xs text-red-300">
          {loadError}
        </p>
      )}
      {loading ? (
        <p className="mt-3 text-sm text-ink-muted">
          {t.transferLoadingPlayers ?? "Loading players..."}
        </p>
      ) : searchResults === null ? (
        <p className="mt-4 rounded-menu border border-dashed border-hairline p-4 text-xs text-ink-muted">
          {t.transferSearchInitialPrompt ??
            "Adjust the filters, then search the player database."}
        </p>
      ) : (
        <>
          <p className="mt-4 text-xs text-ink-muted" aria-live="polite">
            {(t.transferSearchResultCount ?? "{count} players found").replace(
              "{count}",
              String(searchResults.length)
            )}
          </p>
          {searchResults.length === 0 ? (
            <p className="mt-3 rounded-menu border border-dashed border-hairline p-4 text-xs text-ink-muted">
              {t.transferSearchNoResults ?? "No players match these filters."}
            </p>
          ) : (
            <>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {searchResults.map((result) => {
                  const shortlisted = listItems.some(
                    (item) =>
                      item.clubId === result.clubId &&
                      item.player.id === result.player.id &&
                      item.shortlisted
                  );
                  return (
                    <li
                      key={`${result.clubId}:${result.player.id}`}
                      className="flex items-center justify-between gap-3 rounded-menu border border-hairline bg-elevated p-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-ink">
                          {result.player.name}
                        </p>
                        <p className="mt-1 text-[11px] text-ink-muted">
                          {result.player.position} · OVR {result.player.ovr} ·
                          POT {result.player.pot} · {result.player.age}
                        </p>
                        <p className="text-[11px] text-ink-muted">
                          {result.player.nationality} · {result.clubName}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onShortlist(
                            {
                              player: result.player,
                              clubId: result.clubId,
                              clubName: result.clubName,
                            },
                            !shortlisted
                          )
                        }
                        className={`shrink-0 rounded-menu border px-2.5 py-1.5 text-[11px] font-semibold ${
                          shortlisted
                            ? "border-accent/50 bg-accent/10 text-accent-bright"
                            : "border-hairline text-ink hover:border-accent"
                        }`}
                      >
                        {shortlisted
                          ? t.transferRemoveShortlist ?? "Remove shortlist"
                          : t.transferSearchAddShortlist ?? "Add to shortlist"}
                      </button>
                    </li>
                  );
                })}
              </ul>
              {searchResults.length === 100 && (
                <p className="mt-3 text-xs text-ink-muted">
                  {t.transferSearchLimitNotice ??
                    "Showing the first 100 matches. Add filters to narrow results."}
                </p>
              )}
            </>
          )}
        </>
      )}
    </section>
  );
}
