import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "../../../../i18n/useTranslation";
import type { TeamOption } from "../../../2team-picker/TeamPickerScreen";
import type { PlayerRow } from "../../home/HomeTab";
import {
  applyTransferRoster,
  getTransferWindow,
  type StartNegotiationInput,
  type TransferKind,
  type TransferCareerStore,
  type TransferListCategory,
  type TransferListItem,
} from "../transferStore";

interface TransferListsViewProps {
  saveId: string;
  team: TeamOption;
  clubs: TeamOption[];
  players: PlayerRow[];
  listItems: TransferListItem[];
  transferStore: TransferCareerStore;
  currentDate: string;
  onList: (
    entry: { player: PlayerRow; clubId: string; clubName: string },
    category: TransferListCategory,
    listed: boolean
  ) => void;
  onStartNegotiation: (input: StartNegotiationInput) => void;
}

function parsePlayerRow(value: unknown): PlayerRow | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const age = Number(row.age);
  const ovr = Number(row.ovr);
  const pot = Number(row.pot);
  const wage = Number(row.wage);
  if (
    (typeof row.id !== "string" && typeof row.id !== "number") ||
    !String(row.id) ||
    typeof row.name !== "string" ||
    typeof row.position !== "string" ||
    !Number.isFinite(age) ||
    !Number.isFinite(ovr) ||
    !Number.isFinite(pot) ||
    !Number.isFinite(wage)
  ) {
    return null;
  }
  return {
    id: String(row.id),
    name: row.name,
    nationality: typeof row.nationality === "string" ? row.nationality : "",
    nationality_iso:
      typeof row.nationality_iso === "string" ? row.nationality_iso : "",
    position: row.position,
    primary_position:
      typeof row.primary_position === "string" ? row.primary_position : undefined,
    age,
    ovr,
    pot,
    wage,
  };
}

function estimatedFee(player: PlayerRow): number {
  return Math.round(
    Math.max(1.5, (player.ovr - 65) * 3.2 + (player.pot - player.ovr) * 2.5) *
      1_000_000
  );
}

function formatFee(value: number): string {
  return `€${new Intl.NumberFormat(undefined, {
    maximumFractionDigits: 0,
  }).format(value)}`;
}

function TransferOfferForm({
  entry,
  team,
  clubs,
  direction,
  currentDate,
  onStart,
}: {
  entry: { player: PlayerRow; clubId: string; clubName: string };
  team: TeamOption;
  clubs: TeamOption[];
  direction: "incoming" | "outgoing";
  currentDate: string;
  onStart: (input: StartNegotiationInput) => void;
}) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const otherClubs = clubs.filter((club) => club.id !== team.id);
  const [targetClubId, setTargetClubId] = useState(otherClubs[0]?.id ?? "");
  const [fee, setFee] = useState(String(estimatedFee(entry.player)));
  const [kind, setKind] = useState<TransferKind>("permanent");
  const targetClub = otherClubs.find((club) => club.id === targetClubId);
  const windowOpen = Boolean(getTransferWindow(currentDate));

  return (
    <div className="mt-3 flex flex-wrap items-end gap-2 border-t border-hairline pt-3">
      {direction === "incoming" && (
        <label className="flex min-w-48 flex-col gap-1 text-[11px] text-ink-muted">
          {t.transferOfferClub ?? "Offering club"}
          <select
            value={targetClubId}
            onChange={(event) => setTargetClubId(event.target.value)}
            className="rounded-menu border border-hairline bg-surface px-2 py-1.5 text-xs text-ink"
          >
            {otherClubs.map((club) => (
              <option key={club.id} value={club.id}>
                {club.club_name}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className="flex flex-col gap-1 text-[11px] text-ink-muted">
        {t.transferOfferFee ?? "Offer fee (€)"}
        <input
          type="number"
          min="0"
          step="50000"
          value={fee}
          onChange={(event) => setFee(event.target.value)}
          className="w-40 rounded-menu border border-hairline bg-surface px-2 py-1.5 text-xs text-ink"
        />
      </label>
      <label className="flex flex-col gap-1 text-[11px] text-ink-muted">
        {t.transferType ?? "Deal type"}
        <select
          value={kind}
          onChange={(event) => setKind(event.target.value as TransferKind)}
          className="rounded-menu border border-hairline bg-surface px-2 py-1.5 text-xs text-ink"
        >
          <option value="permanent">{t.transferPermanent ?? "Permanent"}</option>
          <option value="loan">{t.transferLoan ?? "Loan"}</option>
        </select>
      </label>
      <button
        type="button"
        disabled={
          !windowOpen ||
          !Number.isFinite(Number(fee)) ||
          Number(fee) < 0 ||
          (direction === "incoming" && !targetClub)
        }
        onClick={() => {
          if (direction === "outgoing") {
            onStart({
              player: entry.player,
              playerClub: clubs.find((club) => club.id === entry.clubId) ?? team,
              otherClub: team,
              direction,
              kind,
              fee: Number(fee),
              date: currentDate,
            });
          } else if (targetClub) {
            onStart({
              player: entry.player,
              playerClub: team,
              otherClub: targetClub,
              direction,
              kind,
              fee: Number(fee),
              date: currentDate,
            });
          }
        }}
        className="rounded-menu bg-accent px-3 py-2 text-xs font-bold text-canvas hover:bg-accent-bright disabled:cursor-not-allowed disabled:opacity-50"
      >
        {direction === "incoming"
          ? t.transferReceiveOffer ?? "Record incoming offer"
          : t.transferProposeDeal ?? "Propose deal"}
      </button>
    </div>
  );
}

function ListEntryCard({
  item,
  team,
  clubs,
  currentDate,
  onList,
  onStartNegotiation,
}: {
  item: TransferListItem;
  team: TeamOption;
  clubs: TeamOption[];
  currentDate: string;
  onList: TransferListsViewProps["onList"];
  onStartNegotiation: TransferListsViewProps["onStartNegotiation"];
}) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  return (
    <article className="rounded-menu border border-hairline bg-elevated p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-ink">{item.player.name}</h3>
          <p className="mt-1 text-xs text-ink-muted">
            {item.player.position} · OVR {item.player.ovr} · {item.clubName}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {item.transferListed && (
            <span className="rounded bg-amber-500/15 px-2 py-1 text-[10px] font-bold text-amber-200">
              {t.transferListed ?? "Transfer listed"}
            </span>
          )}
          {item.loanListed && (
            <span className="rounded bg-sky-500/15 px-2 py-1 text-[10px] font-bold text-sky-200">
              {t.transferLoanListed ?? "Loan listed"}
            </span>
          )}
          {item.shortlisted && (
            <span className="rounded bg-accent/15 px-2 py-1 text-[10px] font-bold text-accent-bright">
              {t.transferShortlisted ?? "Shortlisted"}
            </span>
          )}
        </div>
      </div>
      {item.clubId === team.id ? (
        <>
          <div className="mt-3 flex flex-wrap gap-2 border-t border-hairline pt-3">
            <button
              type="button"
              onClick={() =>
                onList(item, "transfer", !item.transferListed)
              }
              className="rounded-menu border border-hairline px-3 py-2 text-xs font-semibold text-ink hover:border-accent"
            >
              {item.transferListed
                ? t.transferRemoveFromList ?? "Remove from transfer list"
                : t.transferAddToList ?? "Add to transfer list"}
            </button>
            <button
              type="button"
              onClick={() => onList(item, "loan", !item.loanListed)}
              className="rounded-menu border border-hairline px-3 py-2 text-xs font-semibold text-ink hover:border-accent"
            >
              {item.loanListed
                ? t.transferRemoveFromLoanList ?? "Remove from loan list"
                : t.transferAddToLoanList ?? "Add to loan list"}
            </button>
          </div>
          {(item.transferListed || item.loanListed) && (
            <TransferOfferForm
              entry={item}
              team={team}
              clubs={clubs}
              direction="incoming"
              currentDate={currentDate}
              onStart={onStartNegotiation}
            />
          )}
        </>
      ) : (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-3">
          <button
            type="button"
            onClick={() => onList(item, "shortlist", false)}
            className="rounded-menu border border-hairline px-3 py-2 text-xs font-semibold text-ink-muted hover:border-accent hover:text-ink"
          >
            {t.transferRemoveShortlist ?? "Remove from shortlist"}
          </button>
          <TransferOfferForm
            entry={item}
            team={team}
            clubs={clubs}
            direction="outgoing"
            currentDate={currentDate}
            onStart={onStartNegotiation}
          />
        </div>
      )}
    </article>
  );
}

export function TransferListsView({
  saveId,
  team,
  clubs,
  players,
  listItems,
  transferStore,
  currentDate,
  onList,
  onStartNegotiation,
}: TransferListsViewProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const availableClubs = useMemo(
    () =>
      clubs
        .filter((club) => club.id !== team.id)
        .sort((first, second) =>
          first.club_name.localeCompare(second.club_name)
        ),
    [clubs, team.id]
  );
  const [selectedClubId, setSelectedClubId] = useState(
    availableClubs[0]?.id ?? ""
  );
  const [targetPlayers, setTargetPlayers] = useState<PlayerRow[]>([]);
  const [playerSearch, setPlayerSearch] = useState("");
  const [loadingPlayers, setLoadingPlayers] = useState(false);
  const [playerLoadError, setPlayerLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedClubId) {
      setTargetPlayers([]);
      return;
    }
    let active = true;
    setLoadingPlayers(true);
    setPlayerLoadError(null);
    const getPlayersByClub = window.matchdayApi?.getPlayersByClub;
    if (!getPlayersByClub) {
      setPlayerLoadError(
        t.transferPlayerApiUnavailable ?? "Player database is unavailable."
      );
      setLoadingPlayers(false);
      return () => {
        active = false;
      };
    }
    getPlayersByClub(selectedClubId)
      .then((rows) => {
        if (!active) return;
        const validRows = rows.flatMap((row) => {
          const parsed = parsePlayerRow(row);
          return parsed ? [parsed] : [];
        });
        setTargetPlayers(validRows);
        const invalidCount = rows.length - validRows.length;
        if (invalidCount > 0) {
          setPlayerLoadError(
            (t.transferInvalidPlayers ??
              "{count} invalid player records were excluded.")
              .replace("{count}", String(invalidCount))
          );
        }
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setPlayerLoadError(
          cause instanceof Error
            ? cause.message
            : t.transferPlayerLoadError ?? "Could not load players."
        );
      })
      .finally(() => {
        if (active) setLoadingPlayers(false);
      });
    return () => {
      active = false;
    };
  }, [selectedClubId, saveId, t]);

  const ownList: TransferListItem[] = players.map((player) => {
    const saved = listItems.find(
      (item) => item.clubId === team.id && item.player.id === player.id
    );
    return {
      player,
      playerId: player.id,
      clubId: team.id,
      clubName: team.club_name,
      transferListed: saved?.transferListed ?? false,
      loanListed: saved?.loanListed ?? false,
      shortlisted: false,
    };
  });
  const listedCount = ownList.filter(
    (item) => item.transferListed || item.loanListed
  ).length;
  const shortlisted = listItems.filter(
    (item) => item.shortlisted && item.clubId !== team.id
  );
  const listedPlayerIds = new Set(
    listItems.map((item) => `${item.clubId}:${item.player.id}`)
  );
  const visibleTargets = useMemo(
    () =>
      applyTransferRoster(
        targetPlayers,
        selectedClubId,
        currentDate,
        transferStore
      ).filter(
        (player) =>
          player.name.toLowerCase().includes(playerSearch.toLowerCase()) &&
          !listedPlayerIds.has(`${selectedClubId}:${player.id}`)
      ),
    [
      currentDate,
      listedPlayerIds,
      playerSearch,
      selectedClubId,
      targetPlayers,
      transferStore,
    ]
  );

  const toggleOwn = (
    player: PlayerRow,
    category: TransferListCategory,
    listed: boolean
  ) => onList({ player, clubId: team.id, clubName: team.club_name }, category, listed);

  return (
    <section className="rounded-menu border border-hairline bg-surface p-5">
      <h2 className="mb-4 border-b border-hairline pb-3 text-sm font-bold text-accent-bright">
        {t.trLists ?? "Lists"}
      </h2>
      <div className="grid gap-5 xl:grid-cols-2">
        <div>
          <h3 className="mb-3 text-sm font-bold text-ink">
            {t.transferMyLists ?? "My listed players"}
          </h3>
          {players.length === 0 ? (
            <p className="rounded-menu border border-dashed border-hairline p-4 text-xs text-ink-muted">
              {t.transferNoSquadPlayers ?? "Squad data is not available."}
            </p>
          ) : (
            <ul className="space-y-3">
              {ownList.map((item) => (
                <li key={`${item.clubId}:${item.player.id}`}>
                  <ListEntryCard
                    item={item}
                    team={team}
                    clubs={availableClubs}
                    currentDate={currentDate}
                    onList={onList}
                    onStartNegotiation={onStartNegotiation}
                  />
                </li>
              ))}
            </ul>
          )}
          {players.length > 0 && listedCount === 0 && (
            <p className="mt-3 text-xs text-ink-muted">
              {t.transferNoListedPlayers ??
                "List a player for a permanent transfer or loan to receive offers."}
            </p>
          )}
        </div>

        <div>
          <h3 className="mb-3 text-sm font-bold text-ink">
            {t.transferPlayerPool ?? "Player pool"}
          </h3>
          <div className="flex flex-wrap gap-2">
            <select
              value={selectedClubId}
              onChange={(event) => setSelectedClubId(event.target.value)}
              className="min-w-52 flex-1 rounded-menu border border-hairline bg-elevated px-3 py-2 text-xs text-ink"
            >
              {availableClubs.map((club) => (
                <option key={club.id} value={club.id}>
                  {club.club_name} · {club.league}
                </option>
              ))}
            </select>
            <input
              value={playerSearch}
              onChange={(event) => setPlayerSearch(event.target.value)}
              placeholder={t.transferSearchPlayers ?? "Search players"}
              className="min-w-40 flex-1 rounded-menu border border-hairline bg-elevated px-3 py-2 text-xs text-ink"
            />
          </div>
          {playerLoadError && (
            <p role="alert" className="mt-3 text-xs text-red-300">
              {playerLoadError}
            </p>
          )}
          {loadingPlayers ? (
            <p className="mt-3 text-xs text-ink-muted">
              {t.transferLoadingPlayers ?? "Loading players..."}
            </p>
          ) : (
            <ul className="mt-3 max-h-80 space-y-2 overflow-y-auto">
              {visibleTargets.slice(0, 40).map((player) => (
                <li
                  key={player.id}
                  className="flex items-center justify-between gap-3 rounded-menu border border-hairline bg-elevated p-3"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-semibold text-ink">
                      {player.name}
                    </span>
                    <span className="text-[11px] text-ink-muted">
                      {player.position} · OVR {player.ovr} · {player.age}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const club = availableClubs.find(
                        (candidate) => candidate.id === selectedClubId
                      );
                      if (club) {
                        onList(
                          { player, clubId: club.id, clubName: club.club_name },
                          "shortlist",
                          true
                        );
                      }
                    }}
                    className="shrink-0 rounded-menu border border-hairline px-2.5 py-1.5 text-[11px] font-semibold text-ink hover:border-accent"
                  >
                    {t.transferShortlist ?? "Shortlist"}
                  </button>
                </li>
              ))}
              {visibleTargets.length === 0 && !loadingPlayers && (
                <li className="rounded-menu border border-dashed border-hairline p-4 text-xs text-ink-muted">
                  {t.transferNoTargetPlayers ?? "No players match this search."}
                </li>
              )}
            </ul>
          )}
        </div>

        <div className="xl:col-span-2">
          <h3 className="mb-3 text-sm font-bold text-ink">
            {t.transferShortlist ?? "Shortlist"} ({shortlisted.length})
          </h3>
          {shortlisted.length === 0 ? (
            <p className="rounded-menu border border-dashed border-hairline p-4 text-xs text-ink-muted">
              {t.transferShortlistEmpty ?? "Shortlisted targets will appear here."}
            </p>
          ) : (
            <ul className="grid gap-3 lg:grid-cols-2">
              {shortlisted.map((item) => (
                <li key={`${item.clubId}:${item.player.id}`}>
                  <ListEntryCard
                    item={item}
                    team={team}
                    clubs={availableClubs}
                    currentDate={currentDate}
                    onList={onList}
                    onStartNegotiation={onStartNegotiation}
                  />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
