import { useState } from "react";
import { useTranslation } from "../../../../i18n/useTranslation";
import { CustomSelect } from "../../../../components/CustomSelect";
import { CustomInput } from "../../../../components/CustomInput";
import type { TeamOption } from "../../../2team-picker/TeamPickerScreen";
import type { PlayerRow } from "../../home/HomeTab";
import {
  getTransferWindow,
  type StartNegotiationInput,
  type TransferKind,
  type TransferListCategory,
  type TransferListItem,
  type TransferNegotiation,
  type TransferRecord,
} from "../transferStore";
import {
  estimateTransferFee,
  formatTransferCurrency,
} from "../transferPlayerUtils";

interface TransferListsViewProps {
  team: TeamOption;
  clubs: TeamOption[];
  listItems: TransferListItem[];
  negotiations: TransferNegotiation[];
  history: TransferRecord[];
  currentDate: string;
  onList: (
    entry: { player: PlayerRow; clubId: string; clubName: string },
    category: TransferListCategory,
    listed: boolean
  ) => void;
  onStartNegotiation: (input: StartNegotiationInput) => void;
  onOpenNegotiations: () => void;
}

function TransferOfferForm({
  entry,
  team,
  clubs,
  currentDate,
  onStart,
}: {
  entry: { player: PlayerRow; clubId: string; clubName: string };
  team: TeamOption;
  clubs: TeamOption[];
  currentDate: string;
  onStart: (input: StartNegotiationInput) => void;
}) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const [fee, setFee] = useState(String(estimateTransferFee(entry.player)));
  const [kind, setKind] = useState<TransferKind>("permanent");
  const windowOpen = Boolean(getTransferWindow(currentDate));
  const playerClub = clubs.find((club) => club.id === entry.clubId) ?? team;

  return (
    <div className="mt-4 flex flex-wrap items-end gap-2 border-t border-hairline pt-4">
      <label className="flex flex-col gap-1 text-[11px] text-ink-muted">
        {t.transferOfferFee ?? "Offer fee (€)"}
        <CustomInput
          type="number"
          min="0"
          step="50000"
          value={fee}
          onChange={(event) => setFee(event.target.value)}
          className="w-44"
        />
      </label>
      <label className="flex flex-col gap-1 text-[11px] text-ink-muted">
        {t.transferType ?? "Deal type"}
        <CustomSelect
          value={kind}
          onChange={(value) => setKind(value as TransferKind)}
          ariaLabel={t.transferType ?? "Deal type"}
          className="w-44"
          menuWidthClass="w-48"
          options={[
            { value: "permanent", label: t.transferPermanent ?? "Permanent transfer" },
            { value: "loan", label: t.transferLoan ?? "Loan" },
          ]}
        />
      </label>
      <button
        type="button"
        disabled={!windowOpen || !Number.isFinite(Number(fee)) || Number(fee) < 0}
        onClick={() =>
          onStart({
            player: entry.player,
            playerClub,
            otherClub: team,
            direction: "outgoing",
            kind,
            fee: Number(fee),
            date: currentDate,
          })
        }
        className="rounded-menu bg-accent px-3 py-2 text-xs font-bold text-canvas hover:bg-accent-bright disabled:cursor-not-allowed disabled:opacity-50"
      >
        {t.transferProposeDeal ?? "Propose deal"}
      </button>
    </div>
  );
}

export function TransferListsView({
  team,
  clubs,
  listItems,
  negotiations,
  history,
  currentDate,
  onList,
  onStartNegotiation,
  onOpenNegotiations,
}: TransferListsViewProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const [selectedShortlistId, setSelectedShortlistId] = useState("");
  const shortlisted = listItems.filter(
    (item) => item.shortlisted && item.clubId !== team.id
  );
  const selectedShortlisted =
    shortlisted.find(
      (item) => `${item.clubId}:${item.player.id}` === selectedShortlistId
    ) ?? shortlisted[0];
  const activeNegotiation = selectedShortlisted
    ? negotiations.find(
        (negotiation) =>
          negotiation.player.id === selectedShortlisted.player.id
      )
    : undefined;
  const activeLoan = selectedShortlisted
    ? history.find(
        (record) =>
          record.player.id === selectedShortlisted.player.id &&
          record.status === "completed" &&
          record.kind === "loan" &&
          Boolean(record.loanUntil && record.loanUntil > currentDate)
      )
    : undefined;
  const otherClubs = clubs
    .filter((club) => club.id !== team.id)
    .sort((first, second) => first.club_name.localeCompare(second.club_name));

  return (
    <section className="rounded-menu border border-hairline bg-surface p-5">
      <h2 className="mb-4 border-b border-hairline pb-3 text-sm font-bold text-accent-bright">
        {t.transferShortlist ?? "Shortlist"} ({shortlisted.length})
      </h2>

      <div className="grid gap-3 xl:grid-cols-[minmax(0,1.2fr)_minmax(320px,0.8fr)]">
        <section className="min-w-0 overflow-hidden rounded-menu border border-hairline bg-elevated/50">
          <div className="overflow-x-auto">
            <div className="grid min-w-[560px] grid-cols-[34px_52px_minmax(100px,1fr)_48px_52px_minmax(90px,auto)] gap-2 border-b border-hairline px-3 py-2 text-[10px] font-bold uppercase tracking-wide text-ink-muted">
              <span className="text-center text-base" aria-hidden="true">
                ⌕
              </span>
              <span>{t.transferShortlistPosition ?? "POS"}</span>
              <span>{t.transferShortlistName ?? "Name"}</span>
              <span>{t.transferShortlistAge ?? "Age"}</span>
              <span>{t.transferShortlistOvr ?? "OVR"}</span>
              <span>{t.transferShortlistTeam ?? "Team"}</span>
            </div>
            {shortlisted.length === 0 ? (
              <p className="p-4 text-xs text-ink-muted">
                {t.transferShortlistEmpty ??
                  "Shortlisted players from Search Player will appear here."}
              </p>
            ) : (
              <ul className="max-h-[28rem] min-w-[560px] overflow-y-auto">
                {shortlisted.map((item) => {
                  const itemId = `${item.clubId}:${item.player.id}`;
                  const active =
                    itemId ===
                    (selectedShortlisted
                      ? `${selectedShortlisted.clubId}:${selectedShortlisted.player.id}`
                      : "");
                  return (
                    <li
                      key={itemId}
                      className="border-b border-hairline/70 last:border-b-0"
                    >
                      <button
                        type="button"
                        aria-pressed={active}
                        onClick={() => setSelectedShortlistId(itemId)}
                        className={`grid w-full grid-cols-[34px_52px_minmax(100px,1fr)_48px_52px_minmax(90px,auto)] items-center gap-2 px-3 py-2 text-left text-xs transition-colors duration-100 hover:bg-accent/5 focus-visible:outline-2 focus-visible:outline-accent-bright ${
                          active
                            ? "bg-accent/10 ring-1 ring-inset ring-accent"
                            : ""
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className="text-center text-base text-accent-bright"
                        >
                          ⌕
                        </span>
                        <span className="text-ink-muted">
                          {item.player.position}
                        </span>
                        <span className="truncate font-semibold text-ink">
                          {item.player.name}
                        </span>
                        <span className="text-ink-muted">{item.player.age}</span>
                        <span className="font-bold text-ink">
                          {item.player.ovr}
                        </span>
                        <span className="truncate text-ink-muted">
                          {item.clubName}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>

        <section className="min-w-0 rounded-menu border border-hairline bg-elevated/50 p-4">
          {selectedShortlisted ? (
            <>
              <div className="flex items-start justify-between gap-3 border-b border-hairline pb-4">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                    {selectedShortlisted.player.nationality_iso ||
                      selectedShortlisted.player.nationality}{" "}
                    · {selectedShortlisted.player.position}
                  </p>
                  <h3 className="mt-1 truncate text-lg font-extrabold text-ink">
                    {selectedShortlisted.player.name}
                  </h3>
                  <p className="mt-1 text-xs text-ink-muted">
                    {selectedShortlisted.clubName}
                  </p>
                </div>
                <div className="shrink-0 rounded-menu border border-accent/40 bg-accent/10 px-3 py-2 text-center">
                  <span className="block text-[10px] font-bold text-ink-muted">
                    {t.transferShortlistOvr ?? "OVR"}
                  </span>
                  <span className="text-lg font-extrabold text-accent-bright">
                    {selectedShortlisted.player.ovr}
                  </span>
                </div>
              </div>

              <dl className="grid grid-cols-2 gap-2 py-4 text-xs sm:grid-cols-3">
                <div className="rounded-menu bg-surface p-2.5">
                  <dt className="text-ink-muted">
                    {t.transferShortlistPosition ?? "Position"}
                  </dt>
                  <dd className="mt-1 font-semibold text-ink">
                    {selectedShortlisted.player.position}
                  </dd>
                </div>
                <div className="rounded-menu bg-surface p-2.5">
                  <dt className="text-ink-muted">
                    {t.transferShortlistAge ?? "Age"}
                  </dt>
                  <dd className="mt-1 font-semibold text-ink">
                    {selectedShortlisted.player.age}
                  </dd>
                </div>
                <div className="rounded-menu bg-surface p-2.5">
                  <dt className="text-ink-muted">
                    {t.transferSearchNationality ?? "Nationality"}
                  </dt>
                  <dd className="mt-1 truncate font-semibold text-ink">
                    {selectedShortlisted.player.nationality || "—"}
                  </dd>
                </div>
                <div className="rounded-menu bg-surface p-2.5">
                  <dt className="text-ink-muted">
                    {t.transferPotential ?? "Potential"}
                  </dt>
                  <dd className="mt-1 font-semibold text-ink">
                    {selectedShortlisted.player.pot}
                  </dd>
                </div>
                <div className="rounded-menu bg-surface p-2.5">
                  <dt className="text-ink-muted">
                    {t.transferWeeklyWage ?? "Weekly wage (€)"}
                  </dt>
                  <dd className="mt-1 font-semibold text-ink">
                    {formatTransferCurrency(selectedShortlisted.player.wage)}
                  </dd>
                </div>
                <div className="rounded-menu bg-surface p-2.5">
                  <dt className="text-ink-muted">
                    {t.transferPlayerEstimatedFee ??
                      "Estimated player value (€)"}
                  </dt>
                  <dd className="mt-1 font-semibold text-ink">
                    {formatTransferCurrency(
                      estimateTransferFee(selectedShortlisted.player)
                    )}
                  </dd>
                </div>
              </dl>

              <button
                type="button"
                onClick={() => onList(selectedShortlisted, "shortlist", false)}
                className="rounded-menu border border-hairline px-3 py-2 text-xs font-semibold text-ink-muted hover:border-accent hover:text-ink"
              >
                {t.transferRemoveShortlist ?? "Remove from shortlist"}
              </button>
              {activeNegotiation ? (
                <div
                  role="status"
                  className="mt-4 rounded-menu border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-100"
                >
                  <p>
                    {t.transferPlayerNegotiationActive ??
                      "An active negotiation already exists for this player."}
                  </p>
                  <button
                    type="button"
                    onClick={onOpenNegotiations}
                    className="mt-2 rounded-menu border border-amber-300/30 px-3 py-1.5 font-semibold hover:bg-amber-200/10"
                  >
                    {t.transferViewActiveNegotiation ??
                      "View active negotiation"}
                  </button>
                </div>
              ) : activeLoan ? (
                <p
                  role="status"
                  className="mt-4 rounded-menu border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-100"
                >
                  {(t.transferPlayerOnLoan ?? "This player is on loan until {date}.").replace(
                    "{date}",
                    activeLoan.loanUntil ?? ""
                  )}
                </p>
              ) : (
                <TransferOfferForm
                  key={`${selectedShortlisted.clubId}:${selectedShortlisted.player.id}`}
                  entry={selectedShortlisted}
                  team={team}
                  clubs={otherClubs}
                  currentDate={currentDate}
                  onStart={onStartNegotiation}
                />
              )}
            </>
          ) : (
            <p className="flex min-h-48 items-center justify-center text-center text-xs text-ink-muted">
              {t.transferShortlistSelectPrompt ??
                "Select a shortlisted player to view details."}
            </p>
          )}
        </section>
      </div>
    </section>
  );
}
