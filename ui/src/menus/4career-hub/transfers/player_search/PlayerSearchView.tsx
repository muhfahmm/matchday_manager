import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { useTranslation } from "../../../../i18n/useTranslation";
import type { TeamOption } from "../../../2team-picker/TeamPickerScreen";
import type { PlayerRow } from "../../home/HomeTab";
import type { TransferListItem } from "../transferStore";
import { parseTransferPlayer } from "../transferPlayerUtils";
import { CustomSelect } from "../../../../components/CustomSelect";
import { CustomInput } from "../../../../components/CustomInput";
import { CountryPickerModal } from "../../../2team-picker/CountryPickerModal";
import {
  TeamFilterSelectionModal,
} from "./TeamFilterSelectionModal";
import {
  PlayerSearchDetailView,
  type PlayerSearchDetail,
} from "./PlayerSearchDetailView";

type PlayerSearchResult = PlayerSearchDetail;

interface PlayerSearchFilters {
  query: string;
  careerStartDate: string;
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
  offset?: number;
}

const PLAYER_SEARCH_PAGE_SIZE = 500;

type TransferStatusFilter =
  | "any"
  | "shortlisted"
  | "transfer"
  | "loan"
  | "unlisted";

interface PlayerSearchViewProps {
  saveId: string;
  team: TeamOption;
  clubs: TeamOption[];
  listItems: TransferListItem[];
  careerStartDate: string;
  currentDate: string;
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

async function requestPlayerSearch(
  filters: PlayerSearchFilters,
  unavailableMessage: string,
  invalidResponseMessage: string
): Promise<unknown[]> {
  return window.matchdayApi?.searchPlayers
    ? window.matchdayApi.searchPlayers(filters)
    : searchPlayersThroughDevServer(
        filters,
        unavailableMessage,
        invalidResponseMessage
      );
}

function parsePlayerSearchRows(
  rows: unknown[],
  clubs: TeamOption[]
): { results: PlayerSearchResult[]; invalidCount: number } {
  const results = rows.flatMap((row): PlayerSearchResult[] => {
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
    const club = clubs.find((candidate) => candidate.id === clubId);
    const clubCountry =
      typeof record.country === "string"
        ? record.country
        : club?.country ?? "";
    const clubLeague =
      typeof record.league === "string" ? record.league : club?.league ?? "";
    return player && clubId && clubName
      ? [{ player, clubId, clubName, clubCountry, clubLeague }]
      : [];
  });
  return { results, invalidCount: rows.length - results.length };
}

function filterPlayerSearchStatus(
  results: PlayerSearchResult[],
  listItems: TransferListItem[],
  status: TransferStatusFilter
): PlayerSearchResult[] {
  return results.filter((result) => {
    const listItem = listItems.find(
      (item) =>
        item.clubId === result.clubId && item.player.id === result.player.id
    );
    switch (status) {
      case "shortlisted":
        return Boolean(listItem?.shortlisted);
      case "transfer":
        return Boolean(listItem?.transferListed);
      case "loan":
        return Boolean(listItem?.loanListed);
      case "unlisted":
        return (
          !listItem?.shortlisted &&
          !listItem?.transferListed &&
          !listItem?.loanListed
        );
      default:
        return true;
    }
  });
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
  saveId,
  team,
  clubs,
  listItems,
  careerStartDate,
  currentDate,
  onShortlist,
}: PlayerSearchViewProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const teamPickerT = useTranslation("team-picker");
  const countryNames = teamPickerT.values as Record<string, string>;
  const isId = teamPickerT.chooseTeam === "Pilih Tim";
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
  const [selectedClubId, setSelectedClubId] = useState("");
  const [country, setCountry] = useState("");
  const [league, setLeague] = useState("");
  const [showTeamPicker, setShowTeamPicker] = useState(false);
  const [showNationalityPicker, setShowNationalityPicker] = useState(false);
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
  const [viewingPlayer, setViewingPlayer] =
    useState<PlayerSearchResult | null>(null);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const requestId = useRef(0);
  const viewRef = useRef<HTMLElement | null>(null);
  const selectedClub = targetClubs.find(
    (club) => club.id === selectedClubId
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

  useEffect(() => {
    if (showSearchResults || viewingPlayer) {
      viewRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
    }
  }, [showSearchResults, viewingPlayer]);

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
    setShowSearchResults(true);
    setLoading(true);
    setLoadError(null);
    setSearchResults(null);

    try {
      const filters: PlayerSearchFilters = {
        query: search.trim(),
        careerStartDate,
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
      let offset = 0;
      const rows: unknown[] = [];
      while (true) {
        const page = await requestPlayerSearch(
          { ...filters, offset },
          t.transferPlayerApiUnavailable ?? "Player database is unavailable.",
          t.transferSearchInvalidResponse ??
            "Player database returned an invalid response."
        );
        if (activeRequest !== requestId.current) return;
        rows.push(...page);
        offset += page.length;
        if (page.length < PLAYER_SEARCH_PAGE_SIZE) break;
      }
      const { results, invalidCount } = parsePlayerSearchRows(rows, clubs);
      setSearchResults(
        filterPlayerSearchStatus(results, listItems, transferStatus)
      );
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

  const handleEditFilters = () => {
    requestId.current += 1;
    setLoading(false);
    setShowSearchResults(false);
    setSearchResults(null);
    setLoadError(null);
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

  if (viewingPlayer) {
    return (
      <section
        ref={viewRef}
        className="rounded-menu border border-hairline bg-surface p-5"
      >
        <PlayerSearchDetailView
          result={viewingPlayer}
          saveId={saveId}
          careerStartDate={careerStartDate}
          currentDate={currentDate}
          onBack={() => setViewingPlayer(null)}
        />
      </section>
    );
  }

  return (
    <section
      ref={viewRef}
      className="rounded-menu border border-hairline bg-surface p-5"
    >
      <h2 className="mb-4 border-b border-hairline pb-3 text-sm font-bold text-accent-bright">
        {t.transferSearchTitle ?? "Search Player"}
      </h2>
      {!showSearchResults && (
        <form onSubmit={handleSearch} className="flex flex-col gap-4">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <SearchFilterCard title={t.transferSearchName ?? "Player Name"}>
            <label className="mt-auto flex flex-col items-center gap-2 text-xs text-ink-muted">
              <span aria-hidden="true" className="text-4xl text-accent-bright">
                ◉
              </span>
              <CustomInput
                aria-label={t.transferSearchName ?? "Player Name"}
                value={search}
                maxLength={100}
                onChange={(event) =>
                  updateFilter(() => setSearch(event.target.value))
                }
                placeholder={t.transferSearchAny ?? "Any"}
                className="text-center"
              />
            </label>
          </SearchFilterCard>

          <SearchFilterCard title={t.transferSearchPosition ?? "Position"}>
            <label className="flex flex-col gap-1 text-[11px] text-ink-muted">
              {t.transferSearchPosition ?? "Position"}
              <CustomSelect
                value={position}
                onChange={(value) =>
                  updateFilter(() => setPosition(value))
                }
                ariaLabel={t.transferSearchPosition ?? "Position"}
                className="w-full"
                menuWidthClass="w-full"
                options={[
                  { value: "", label: t.transferSearchAny ?? "Any" },
                  ...availablePositions.map((item) => ({
                    value: item,
                    label: item,
                  })),
                ]}
              />
            </label>
            <label className="flex flex-col gap-1 text-[11px] text-ink-muted">
              {t.transferSearchRole ?? "Role"}
              <CustomSelect
                value={role}
                onChange={(value) =>
                  updateFilter(() => setRole(value))
                }
                ariaLabel={t.transferSearchRole ?? "Role"}
                className="w-full"
                menuWidthClass="w-full"
                options={[
                  { value: "", label: t.transferSearchAny ?? "Any" },
                  {
                    value: "goalkeeper",
                    label: t.transferSearchRoleGoalkeeper ?? "Goalkeeper",
                  },
                  {
                    value: "defender",
                    label: t.transferSearchRoleDefender ?? "Defender",
                  },
                  {
                    value: "midfielder",
                    label: t.transferSearchRoleMidfielder ?? "Midfielder",
                  },
                  {
                    value: "forward",
                    label: t.transferSearchRoleForward ?? "Forward",
                  },
                ]}
              />
            </label>
          </SearchFilterCard>

          <SearchFilterCard
            title={t.transferSearchNationality ?? "Nationality/Region"}
          >
            <button
              type="button"
              onClick={() => setShowNationalityPicker(true)}
              aria-haspopup="dialog"
              aria-label={`${t.transferSearchNationality ?? "Nationality/Region"}: ${
                nationality
                  ? countryNames[nationality] ?? nationality
                  : t.transferSearchAny ?? "Any"
              }`}
              className="mt-auto flex w-full cursor-pointer flex-col items-center gap-2 rounded-menu border border-hairline bg-surface px-3 py-3 text-xs text-ink-muted hover:border-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-bright"
            >
              <span aria-hidden="true" className="text-3xl text-accent-bright">
                ⚑
              </span>
              <span className="max-w-full truncate">
                {nationality
                  ? countryNames[nationality] ?? nationality
                  : t.transferSearchAny ?? "Any"}
              </span>
              <svg
                viewBox="0 0 20 20"
                fill="currentColor"
                aria-hidden="true"
                className="h-4 w-4 text-ink-muted"
              >
                <path
                  fillRule="evenodd"
                  d="M7.21 5.23a.75.75 0 011.06.02l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 11-1.04-1.08L11.17 10 7.23 6.29a.75.75 0 01-.02-1.06z"
                  clipRule="evenodd"
                />
              </svg>
            </button>
          </SearchFilterCard>

          <SearchFilterCard title={t.transferSearchAge ?? "Age"}>
            <div className="flex flex-col gap-2">
              <label className="flex items-center justify-between gap-2 rounded-menu border border-hairline bg-surface px-3 py-2 text-xs text-ink-muted">
                <span>{t.transferSearchMin ?? "MIN"}</span>
                <CustomInput
                  aria-label={t.transferSearchMinimumAge ?? "Minimum age"}
                  type="number"
                  min="15"
                  max="100"
                  value={minimumAge}
                  onChange={(event) =>
                    updateFilter(() => setMinimumAge(event.target.value))
                  }
                  variant="bare"
                  className="w-16 text-right"
                />
              </label>
              <label className="flex items-center justify-between gap-2 rounded-menu border border-hairline bg-surface px-3 py-2 text-xs text-ink-muted">
                <span>{t.transferSearchMax ?? "MAX"}</span>
                <CustomInput
                  aria-label={t.transferSearchMaximumAge ?? "Maximum age"}
                  type="number"
                  min="15"
                  max="100"
                  value={maximumAge}
                  onChange={(event) =>
                    updateFilter(() => setMaximumAge(event.target.value))
                  }
                  variant="bare"
                  className="w-16 text-right"
                />
              </label>
            </div>
          </SearchFilterCard>

          <SearchFilterCard title={t.transferSearchTeam ?? "Team"}>
            <button
              type="button"
              onClick={() => setShowTeamPicker(true)}
              aria-haspopup="dialog"
              aria-label={`${t.transferSearchTeam ?? "Team"}: ${
                country
                  ? countryNames[country] ?? country
                  : t.transferSearchAny ?? "Any"
              }, ${league || t.transferSearchAny || "Any"}, ${
                selectedClub?.club_name ?? t.transferSearchAny ?? "Any"
              }`}
              className="mt-auto flex w-full cursor-pointer flex-col rounded-menu border border-hairline bg-surface px-3 py-1 text-left hover:border-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-bright"
            >
              {[
                {
                  label: t.transferSearchCountry ?? "Country/Region",
                  value: country
                    ? countryNames[country] ?? country
                    : t.transferSearchAny ?? "Any",
                },
                {
                  label: t.transferSearchLeague ?? "League",
                  value: league || t.transferSearchAny || "Any",
                },
                {
                  label: t.transferSearchTeam ?? "Team",
                  value: selectedClub?.club_name ?? t.transferSearchAny ?? "Any",
                },
              ].map((item) => (
                <span
                  key={item.label}
                  className="flex min-h-11 items-center justify-between gap-3 border-b border-hairline/70 py-2 last:border-b-0"
                >
                  <span className="text-[11px] text-ink-muted">
                    {item.label}
                  </span>
                  <span className="flex min-w-0 items-center gap-2 text-xs font-semibold text-ink">
                    <span className="max-w-40 truncate">{item.value}</span>
                    <span aria-hidden="true" className="text-lg text-ink-muted">
                      ›
                    </span>
                  </span>
                </span>
              ))}
            </button>
          </SearchFilterCard>

          <SearchFilterCard title={t.transferSearchBaselineOvr ?? "Baseline OVR"}>
            <div className="flex flex-col gap-2">
              <label className="flex items-center justify-between gap-2 rounded-menu border border-hairline bg-surface px-3 py-2 text-xs text-ink-muted">
                <span>{t.transferSearchMin ?? "MIN"}</span>
                <CustomInput
                  aria-label={t.transferSearchMinimumOvr ?? "Minimum OVR"}
                  type="number"
                  min="0"
                  max="100"
                  value={minimumOvr}
                  onChange={(event) =>
                    updateFilter(() => setMinimumOvr(event.target.value))
                  }
                  variant="bare"
                  className="w-16 text-right"
                />
              </label>
              <label className="flex items-center justify-between gap-2 rounded-menu border border-hairline bg-surface px-3 py-2 text-xs text-ink-muted">
                <span>{t.transferSearchMax ?? "MAX"}</span>
                <CustomInput
                  aria-label={t.transferSearchMaximumOvr ?? "Maximum OVR"}
                  type="number"
                  min="0"
                  max="100"
                  value={maximumOvr}
                  onChange={(event) =>
                    updateFilter(() => setMaximumOvr(event.target.value))
                  }
                  variant="bare"
                  className="w-16 text-right"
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
              <CustomSelect
                aria-label={t.transferSearchTransferStatus ?? "Transfer Status"}
                value={transferStatus}
                onChange={(value) =>
                  updateFilter(() =>
                    setTransferStatus(value as TransferStatusFilter)
                  )
                }
                className="w-full"
                menuWidthClass="w-full"
                options={transferStatusOptions.map((option) => ({
                  value: option.value,
                  label: option.label,
                }))}
              />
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
      )}

      {showSearchResults && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-3">
          <h3 className="text-sm font-bold text-ink">
            {t.transferSearchResultsTitle ?? "Search Results"}
          </h3>
          <button
            type="button"
            onClick={handleEditFilters}
            className="rounded-menu border border-hairline bg-elevated px-3 py-2 text-xs font-semibold text-ink hover:border-accent"
          >
            {t.transferSearchEditFilters ?? "Edit filters"}
          </button>
        </div>
      )}
      {loadError && (
        <p role="alert" className="mt-3 text-xs text-red-300">
          {loadError}
        </p>
      )}
      {showSearchResults && (
        <>
          {loading && (
            <p className="mt-3 text-sm text-ink-muted">
              {t.transferLoadingPlayers ?? "Loading players..."}
            </p>
          )}
          {!loading && searchResults !== null && (
            <>
              <p className="mt-4 text-xs text-ink-muted" aria-live="polite">
                {(
                  t.transferSearchResultCount ?? "{count} players shown"
                ).replace("{count}", String(searchResults.length))}
              </p>
              {searchResults.length === 0 ? (
                <p className="mt-3 rounded-menu border border-dashed border-hairline p-4 text-xs text-ink-muted">
                  {t.transferSearchNoResults ??
                    "No players match these filters."}
                </p>
              ) : (
                <ul className="mt-3 space-y-2">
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
                      className="rounded-menu border border-hairline bg-elevated p-3"
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-menu border border-accent/30 bg-surface text-sm font-extrabold text-accent-bright">
                            {result.player.ovr}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-ink">
                              {result.player.name}
                            </p>
                            <p className="mt-1 truncate text-[11px] text-ink-muted">
                              {result.player.position} ·{" "}
                              {result.player.nationality} · {result.clubName}
                            </p>
                          </div>
                        </div>
                        <div className="grid grid-cols-3 gap-3 text-[11px] sm:w-44">
                          <span>
                            <span className="block text-ink-muted">
                              {t.transferShortlistAge ?? "Age"}
                            </span>
                            <span className="font-semibold text-ink">
                              {result.player.age}
                            </span>
                          </span>
                          <span>
                            <span className="block text-ink-muted">
                              {t.transferShortlistOvr ?? "OVR"}
                            </span>
                            <span className="font-semibold text-ink">
                              {result.player.ovr}
                            </span>
                          </span>
                          <span>
                            <span className="block text-ink-muted">
                              {t.transferPotential ?? "Potential"}
                            </span>
                            <span className="font-semibold text-ink">
                              {result.player.pot}
                            </span>
                          </span>
                        </div>
                        <div className="flex shrink-0 flex-wrap gap-2 sm:justify-end">
                          <button
                            type="button"
                            onClick={() => setViewingPlayer(result)}
                            className="rounded-menu border border-hairline px-3 py-2 text-[11px] font-semibold text-ink hover:border-accent"
                          >
                            {t.transferViewPlayer ?? "View player"}
                          </button>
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
                            className={`rounded-menu border px-3 py-2 text-[11px] font-semibold ${
                              shortlisted
                                ? "border-accent/50 bg-accent/10 text-accent-bright"
                                : "border-hairline text-ink hover:border-accent"
                            }`}
                          >
                            {shortlisted
                              ? t.transferRemoveShortlist ??
                                "Remove from shortlist"
                              : t.transferSearchAddShortlist ??
                                "Add to shortlist"}
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
                </ul>
              )}
            </>
          )}
        </>
      )}
      {!showSearchResults && (
        <p className="mt-4 rounded-menu border border-dashed border-hairline p-4 text-xs text-ink-muted">
          {t.transferSearchInitialPrompt ??
            "Adjust the filters, then search the player database."}
        </p>
      )}
      {showTeamPicker && (
        <TeamFilterSelectionModal
          clubs={targetClubs}
          selectedCountry={country}
          selectedLeague={league}
          selectedClubId={selectedClubId}
          translateCountry={(name) => countryNames[name] ?? name}
          title={t.transferSearchChooseTeam ?? "Choose Team"}
          anyLabel={t.transferSearchAny ?? "Any"}
          countryLabel={t.transferSearchCountry ?? "Country/Region"}
          leagueLabel={t.transferSearchLeague ?? "League"}
          teamLabel={t.transferSearchTeam ?? "Team"}
          previousLabel={
            t.transferSearchPreviousOption ?? "Previous option"
          }
          nextLabel={t.transferSearchNextOption ?? "Next option"}
          positionLabel={
            t.transferSearchOptionPosition ?? "{current} of {total}"
          }
          cancelLabel={t.transferSearchCancel ?? "Cancel"}
          applyLabel={t.transferSearchSelectOption ?? "Select"}
          onApply={(selection) => {
            const selectedTeam = targetClubs.find(
              (club) => club.id === selection.clubId
            );
            updateFilter(() => {
              setCountry(selectedTeam?.country ?? selection.country);
              setLeague(selectedTeam?.league ?? selection.league);
              setSelectedClubId(selection.clubId);
            });
            setShowTeamPicker(false);
          }}
          onClose={() => setShowTeamPicker(false)}
        />
      )}
      {showNationalityPicker && (
        <CountryPickerModal
          isId={isId}
          countries={[]}
          selectedCountry={nationality}
          translate={(name) => countryNames[name] ?? name}
          allowAllCountries
          showAllCountriesInitially
          hideSearch
          allowAnyCountry
          anyLabel={t.transferSearchAny ?? "Any"}
          onSelect={(selectedCountry) => {
            updateFilter(() => setNationality(selectedCountry));
            setShowNationalityPicker(false);
          }}
          onClose={() => setShowNationalityPicker(false)}
        />
      )}
    </section>
  );
}
