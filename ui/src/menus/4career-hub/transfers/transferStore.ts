import { useCallback, useEffect, useState } from "react";
import {
  CAREER_STORAGE_READY_EVENT,
  CAREER_STORAGE_UPDATED_EVENT,
  careerStorage,
} from "../careerStorage.ts";
import type { TeamOption } from "../../2team-picker/TeamPickerScreen";
import type {
  PlayerContractSource,
  PlayerRow,
} from "../home/HomeTab";

export const TRANSFER_STORE_UPDATED_EVENT = "matchday-transfer-store-updated";
export const OBJECTIVES_TRANSFER_UPDATED_EVENT =
  "matchday-objectives-transfer-updated";

export type TransferKind = "permanent" | "loan";
export type TransferDirection = "incoming" | "outgoing" | "internal";
export type NegotiationStatus = "negotiating" | "countered" | "contract_pending";
export type TransferRecordStatus =
  | "completed"
  | "rejected"
  | "withdrawn"
  | "expired";
export type TransferListCategory = "transfer" | "loan" | "shortlist";

export interface TransferPlayerEntry {
  player: PlayerRow;
  clubId: string;
  clubName: string;
}

export interface TransferListItem extends TransferPlayerEntry {
  playerId: string;
  transferListed: boolean;
  loanListed: boolean;
  shortlisted: boolean;
}

export interface ContractTerms {
  weeklyWage: number;
  years: number;
  releaseClause: number | null;
  sellOnPercent: number;
  appearanceBonus: number;
  loanMonths: number;
}

export interface TransferNegotiation extends TransferPlayerEntry {
  id: string;
  negotiationId: string;
  playerId: string;
  contractId: string | null;
  direction: Exclude<TransferDirection, "internal">;
  kind: TransferKind;
  fromClubId: string;
  fromClubName: string;
  toClubId: string;
  toClubName: string;
  fee: number;
  status: NegotiationStatus;
  terms: ContractTerms;
  termsSaved: boolean;
  createdAt: string;
  expiresAt: string;
  transferWindowId: string;
}

export interface TransferRecord extends TransferPlayerEntry {
  id: string;
  playerId: string;
  contractId: string | null;
  transferWindowId: string | null;
  direction: TransferDirection;
  kind: TransferKind | "contract";
  status: TransferRecordStatus;
  fromClubId: string;
  fromClubName: string;
  toClubId: string;
  toClubName: string;
  fee: number;
  terms: ContractTerms;
  date: string;
  loanUntil?: string;
}

export interface ContractRecord extends ContractTerms {
  contractId: string;
  playerId: string;
  clubId: string;
  clubName: string;
  updatedAt: string;
  expiresAt?: string;
  loanUntil?: string;
  contractSource?: PlayerContractSource;
}

export interface TransferNotification {
  id: string;
  type:
    | "offer_sent"
    | "offer_received"
    | "offer_countered"
    | "deal_completed"
    | "deal_rejected"
    | "deal_withdrawn"
    | "deal_expired"
    | "contract_renewed";
  playerName: string;
  clubName: string;
  date: string;
  read: boolean;
}

export interface TransferCareerStore {
  version: 1;
  lists: TransferListItem[];
  negotiations: TransferNegotiation[];
  history: TransferRecord[];
  contracts: Record<string, ContractRecord>;
  notifications: TransferNotification[];
}

export interface TransferWindow {
  id: string;
  closesOn: string;
}

export interface StartNegotiationInput {
  player: PlayerRow;
  playerClub: TeamOption;
  otherClub: TeamOption;
  direction: Exclude<TransferDirection, "internal">;
  kind: TransferKind;
  fee: number;
  date: string;
}

export const TRANSFER_WINDOW_CLOSED_ERROR = "The transfer window is closed.";

export function createEmptyTransferStore(): TransferCareerStore {
  return {
    version: 1,
    lists: [],
    negotiations: [],
    history: [],
    contracts: {},
    notifications: [],
  };
}

export function getTransferStoreKey(saveId: string): string {
  return `matchday_transfer_store_v1:${saveId}`;
}

export function getContractKey(playerId: string, clubId: string): string {
  return `${clubId}:${playerId}`;
}

export function loadTransferStore(
  storage: Pick<Storage, "getItem">,
  saveId: string
): TransferCareerStore {
  const raw = storage.getItem(getTransferStoreKey(saveId));
  if (!raw) return createEmptyTransferStore();
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("Saved transfer data is not valid JSON.");
  }
  if (
    !parsed ||
    typeof parsed !== "object" ||
    (parsed as TransferCareerStore).version !== 1 ||
    !Array.isArray((parsed as TransferCareerStore).lists) ||
    !Array.isArray((parsed as TransferCareerStore).negotiations) ||
    !Array.isArray((parsed as TransferCareerStore).history) ||
    !Array.isArray((parsed as TransferCareerStore).notifications) ||
    !(parsed as TransferCareerStore).contracts ||
    typeof (parsed as TransferCareerStore).contracts !== "object" ||
    Array.isArray((parsed as TransferCareerStore).contracts)
  ) {
    throw new Error("Saved transfer data has an unsupported structure.");
  }
  return parsed as TransferCareerStore;
}

export function updateTransferStore(
  storage: Pick<Storage, "getItem" | "setItem">,
  saveId: string,
  update: (store: TransferCareerStore) => TransferCareerStore
): TransferCareerStore {
  const next = update(loadTransferStore(storage, saveId));
  storage.setItem(getTransferStoreKey(saveId), JSON.stringify(next));
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent(TRANSFER_STORE_UPDATED_EVENT, { detail: { saveId } })
    );
  }
  return next;
}

export function getTransferWindow(date: string): TransferWindow | null {
  const match = /^(\d{4})-(\d{2})-\d{2}$/.exec(date);
  if (!match) return null;
  const timestamp = Date.parse(`${date}T00:00:00Z`);
  if (
    !Number.isFinite(timestamp) ||
    new Date(timestamp).toISOString().slice(0, 10) !== date
  ) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (month === 7 || month === 8) {
    return { id: `${year}-summer`, closesOn: `${year}-08-31` };
  }
  if (month === 1) {
    return { id: `${year}-winter`, closesOn: `${year}-01-31` };
  }
  return null;
}

function createId(prefix: string): string {
  const suffix =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}-${suffix}`;
}

function addNotification(
  store: TransferCareerStore,
  notice: Omit<TransferNotification, "id" | "read">
): TransferCareerStore {
  return {
    ...store,
    notifications: [
      { ...notice, id: createId("notice"), read: false },
      ...store.notifications,
    ].slice(0, 100),
  };
}

function isActivePlayerNegotiation(
  store: TransferCareerStore,
  playerId: string,
  excludingId?: string,
  date?: string
): boolean {
  return (
    store.negotiations.some(
      (negotiation) =>
        negotiation.player.id === playerId && negotiation.id !== excludingId
    ) ||
    (date
      ? store.history.some(
          (record) =>
            record.player.id === playerId &&
            record.status === "completed" &&
            record.kind === "loan" &&
            Boolean(record.loanUntil && record.loanUntil > date)
        )
      : false)
  );
}

function makeTerms(
  kind: TransferKind,
  player: PlayerRow
): ContractTerms {
  return {
    weeklyWage: player.wage,
    years: 3,
    releaseClause: null,
    sellOnPercent: 0,
    appearanceBonus: 0,
    loanMonths: kind === "loan" ? 6 : 0,
  };
}

export function setListedPlayer(
  store: TransferCareerStore,
  entry: TransferPlayerEntry,
  category: TransferListCategory,
  listed: boolean
): TransferCareerStore {
  const key = `${entry.clubId}:${entry.player.id}`;
  const existing = store.lists.find((item) => `${item.clubId}:${item.player.id}` === key);
  const nextItem: TransferListItem = {
    ...existing,
    ...entry,
    playerId: entry.player.id,
    transferListed:
      category === "transfer" ? listed : existing?.transferListed ?? false,
    loanListed: category === "loan" ? listed : existing?.loanListed ?? false,
    shortlisted:
      category === "shortlist" ? listed : existing?.shortlisted ?? false,
  };
  const lists = store.lists.filter((item) => `${item.clubId}:${item.player.id}` !== key);
  if (
    nextItem.transferListed ||
    nextItem.loanListed ||
    nextItem.shortlisted
  ) {
    lists.push(nextItem);
  }
  return { ...store, lists };
}

export function createNegotiation(
  store: TransferCareerStore,
  input: StartNegotiationInput
): TransferCareerStore {
  const window = getTransferWindow(input.date);
  if (!window) throw new Error(TRANSFER_WINDOW_CLOSED_ERROR);
  if (!Number.isFinite(input.fee) || input.fee < 0) {
    throw new Error("Transfer fee must be a non-negative number.");
  }
  if (input.playerClub.id === input.otherClub.id) {
    throw new Error("The selected player and offer direction do not match.");
  }
  if (isActivePlayerNegotiation(store, input.player.id, undefined, input.date)) {
    throw new Error("This player already has an active negotiation.");
  }
  const fromClub = input.playerClub;
  const toClub = input.otherClub;
  const negotiationId = createId("negotiation");
  const negotiation: TransferNegotiation = {
    id: negotiationId,
    negotiationId,
    playerId: input.player.id,
    contractId: null,
    ...{ player: input.player, clubId: input.playerClub.id, clubName: input.playerClub.club_name },
    direction: input.direction,
    kind: input.kind,
    fromClubId: fromClub.id,
    fromClubName: fromClub.club_name,
    toClubId: toClub.id,
    toClubName: toClub.club_name,
    fee: input.fee,
    status: "negotiating",
    terms: makeTerms(input.kind, input.player),
    termsSaved: false,
    createdAt: input.date,
    expiresAt: window.closesOn,
    transferWindowId: window.id,
  };
  const next = {
    ...store,
    negotiations: [negotiation, ...store.negotiations],
  };
  return addNotification(next, {
    type: input.direction === "incoming" ? "offer_received" : "offer_sent",
    playerName: input.player.name,
    clubName: input.direction === "incoming" ? toClub.club_name : fromClub.club_name,
    date: input.date,
  });
}

export function counterNegotiation(
  store: TransferCareerStore,
  negotiationId: string,
  fee: number,
  date: string
): TransferCareerStore {
  if (!Number.isFinite(fee) || fee < 0) {
    throw new Error("Counteroffer must be a non-negative number.");
  }
  const negotiation = store.negotiations.find(
    (item) => item.id === negotiationId
  );
  if (!negotiation) throw new Error("Negotiation could not be found.");
  if (negotiation.status === "contract_pending") {
    throw new Error("Contract terms have already been submitted.");
  }
  const next = {
    ...store,
    negotiations: store.negotiations.map((item) =>
      item.id === negotiationId
        ? { ...item, fee, status: "countered" as const }
        : item
    ),
  };
  return addNotification(next, {
    type: "offer_countered",
    playerName: negotiation.player.name,
    clubName:
        negotiation.direction === "incoming"
          ? negotiation.toClubName
          : negotiation.fromClubName,
    date,
  });
}

export function proceedToContract(
  store: TransferCareerStore,
  negotiationId: string
): TransferCareerStore {
  const negotiation = store.negotiations.find(
    (item) => item.id === negotiationId
  );
  if (!negotiation) throw new Error("Negotiation could not be found.");
  if (negotiation.status === "contract_pending") {
    throw new Error("Contract terms are already being prepared.");
  }
  const contractId = negotiation.contractId ?? createId("contract");
  return {
    ...store,
    negotiations: store.negotiations.map((item) =>
      item.id === negotiationId
        ? { ...item, contractId, status: "contract_pending" }
        : item
    ),
  };
}

export function saveNegotiationTerms(
  store: TransferCareerStore,
  negotiationId: string,
  terms: ContractTerms
): TransferCareerStore {
  if (
    !Number.isFinite(terms.weeklyWage) ||
    terms.weeklyWage < 0 ||
    !Number.isInteger(terms.years) ||
    terms.years < 1 ||
    terms.years > 5 ||
    (terms.releaseClause !== null &&
      (!Number.isFinite(terms.releaseClause) || terms.releaseClause < 0)) ||
    !Number.isFinite(terms.sellOnPercent) ||
    terms.sellOnPercent < 0 ||
    terms.sellOnPercent > 100 ||
    !Number.isFinite(terms.appearanceBonus) ||
    terms.appearanceBonus < 0 ||
    !Number.isInteger(terms.loanMonths) ||
    terms.loanMonths < 0 ||
    terms.loanMonths > 24
  ) {
    throw new Error("Contract terms contain invalid values.");
  }
  const negotiation = store.negotiations.find(
    (item) => item.id === negotiationId
  );
  if (!negotiation || negotiation.status !== "contract_pending") {
    throw new Error("This negotiation is not ready for contract terms.");
  }
  if (negotiation.kind === "loan" && terms.loanMonths < 1) {
    throw new Error("Loan duration must be between 1 and 24 months.");
  }
  return {
    ...store,
    negotiations: store.negotiations.map((item) =>
      item.id === negotiationId
        ? { ...item, terms, termsSaved: true }
        : item
    ),
  };
}

function addMonths(date: string, months: number): string {
  const [year, month, day] = date.split("-").map(Number);
  const targetMonth = new Date(Date.UTC(year, month - 1 + months, 1));
  const finalDay = new Date(
    Date.UTC(targetMonth.getUTCFullYear(), targetMonth.getUTCMonth() + 1, 0)
  ).getUTCDate();
  const result = new Date(
    Date.UTC(
      targetMonth.getUTCFullYear(),
      targetMonth.getUTCMonth(),
      Math.min(day, finalDay)
    )
  );
  return `${result.getUTCFullYear()}-${String(result.getUTCMonth() + 1).padStart(2, "0")}-${String(result.getUTCDate()).padStart(2, "0")}`;
}

function isValidIsoDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const timestamp = Date.parse(`${date}T00:00:00Z`);
  return (
    Number.isFinite(timestamp) &&
    new Date(timestamp).toISOString().slice(0, 10) === date
  );
}

export function getContractExpiryDate(startDate: string, years: number): string {
  if (
    !isValidIsoDate(startDate) ||
    !Number.isInteger(years) ||
    years < 1 ||
    years > 5
  ) {
    throw new Error("Contract start date or duration is invalid.");
  }
  return addMonths(startDate, years * 12);
}

export function isContractDueForRenewal(
  expiresAt: string | undefined,
  currentDate: string
): boolean {
  if (
    !expiresAt ||
    !isValidIsoDate(expiresAt) ||
    !isValidIsoDate(currentDate)
  ) {
    return false;
  }
  return (
    expiresAt > currentDate &&
    expiresAt <= getContractExpiryDate(currentDate, 1)
  );
}

export function completeNegotiation(
  store: TransferCareerStore,
  negotiationId: string,
  date: string
): TransferCareerStore {
  const currentWindow = getTransferWindow(date);
  if (!currentWindow) throw new Error(TRANSFER_WINDOW_CLOSED_ERROR);
  const negotiation = store.negotiations.find(
    (item) => item.id === negotiationId
  );
  if (!negotiation || negotiation.status !== "contract_pending") {
    throw new Error("Save contract terms before completing this deal.");
  }
  if (currentWindow.id !== negotiation.transferWindowId) {
    throw new Error("This negotiation expired with its transfer window.");
  }
  if (isActivePlayerNegotiation(
    store,
    negotiation.player.id,
    negotiationId,
    date
  )) {
    throw new Error("This player is locked by another negotiation.");
  }
  if (!negotiation.termsSaved) {
    throw new Error("Save contract terms before completing this deal.");
  }
  if (!negotiation.contractId) {
    throw new Error("Contract ID is missing for this negotiation.");
  }
  const loanUntil =
    negotiation.kind === "loan"
      ? addMonths(date, negotiation.terms.loanMonths)
      : undefined;
  const record: TransferRecord = {
    id: createId("transfer"),
    playerId: negotiation.player.id,
    contractId: negotiation.contractId,
    transferWindowId: negotiation.transferWindowId,
    player: negotiation.player,
    clubId: negotiation.clubId,
    clubName: negotiation.clubName,
    direction: negotiation.direction,
    kind: negotiation.kind,
    status: "completed",
    fromClubId: negotiation.fromClubId,
    fromClubName: negotiation.fromClubName,
    toClubId: negotiation.toClubId,
    toClubName: negotiation.toClubName,
    fee: negotiation.fee,
    terms: negotiation.terms,
    date,
    loanUntil,
  };
  const contracts = { ...store.contracts };
  if (negotiation.kind === "permanent") {
    delete contracts[getContractKey(negotiation.player.id, negotiation.fromClubId)];
  }
  contracts[getContractKey(negotiation.player.id, negotiation.toClubId)] = {
    ...negotiation.terms,
    contractId: negotiation.contractId,
    playerId: negotiation.player.id,
    clubId: negotiation.toClubId,
    clubName: negotiation.toClubName,
    updatedAt: date,
    expiresAt: getContractExpiryDate(date, negotiation.terms.years),
    loanUntil,
    contractSource: "renewed" as const,
  };
  const next: TransferCareerStore = {
    ...store,
    negotiations: store.negotiations.filter(
      (item) => item.id !== negotiationId
    ),
    history: [record, ...store.history],
    contracts,
    lists: store.lists.filter(
      (item) => item.player.id !== negotiation.player.id
    ),
  };
  return addNotification(next, {
    type: "deal_completed",
    playerName: negotiation.player.name,
    clubName: negotiation.toClubName,
    date,
  });
}

export function closeNegotiation(
  store: TransferCareerStore,
  negotiationId: string,
  status: "rejected" | "withdrawn",
  date: string
): TransferCareerStore {
  const negotiation = store.negotiations.find(
    (item) => item.id === negotiationId
  );
  if (!negotiation) throw new Error("Negotiation could not be found.");
  const record: TransferRecord = {
    id: createId("transfer"),
    playerId: negotiation.player.id,
    contractId: negotiation.contractId,
    transferWindowId: negotiation.transferWindowId,
    player: negotiation.player,
    clubId: negotiation.clubId,
    clubName: negotiation.clubName,
    direction: negotiation.direction,
    kind: negotiation.kind,
    status,
    fromClubId: negotiation.fromClubId,
    fromClubName: negotiation.fromClubName,
    toClubId: negotiation.toClubId,
    toClubName: negotiation.toClubName,
    fee: negotiation.fee,
    terms: negotiation.terms,
    date,
  };
  const next = {
    ...store,
    negotiations: store.negotiations.filter(
      (item) => item.id !== negotiationId
    ),
    history: [record, ...store.history],
  };
  return addNotification(next, {
    type: status === "rejected" ? "deal_rejected" : "deal_withdrawn",
    playerName: negotiation.player.name,
    clubName: negotiation.toClubName,
    date,
  });
}

export function expireTransferNegotiations(
  store: TransferCareerStore,
  date: string
): TransferCareerStore {
  const expired = store.negotiations.filter(
    (negotiation) => negotiation.expiresAt < date
  );
  if (expired.length === 0) return store;
  let next: TransferCareerStore = {
    ...store,
    negotiations: store.negotiations.filter(
      (negotiation) => negotiation.expiresAt >= date
    ),
    history: [
      ...expired.map((negotiation): TransferRecord => ({
        id: createId("transfer"),
        playerId: negotiation.player.id,
        contractId: negotiation.contractId,
        transferWindowId: negotiation.transferWindowId,
        player: negotiation.player,
        clubId: negotiation.clubId,
        clubName: negotiation.clubName,
        direction: negotiation.direction,
        kind: negotiation.kind,
        status: "expired",
        fromClubId: negotiation.fromClubId,
        fromClubName: negotiation.fromClubName,
        toClubId: negotiation.toClubId,
        toClubName: negotiation.toClubName,
        fee: negotiation.fee,
        terms: negotiation.terms,
        date,
      })),
      ...store.history,
    ],
  };
  for (const negotiation of expired) {
    next = addNotification(next, {
      type: "deal_expired",
      playerName: negotiation.player.name,
      clubName: negotiation.toClubName,
      date,
    });
  }
  return next;
}

export function renewPlayerContract(
  store: TransferCareerStore,
  entry: TransferPlayerEntry,
  terms: ContractTerms,
  date: string
): TransferCareerStore {
  if (
    !Number.isFinite(terms.weeklyWage) ||
    terms.weeklyWage < 0 ||
    !Number.isInteger(terms.years) ||
    terms.years < 1 ||
    terms.years > 5 ||
    (terms.releaseClause !== null &&
      (!Number.isFinite(terms.releaseClause) || terms.releaseClause < 0)) ||
    !Number.isFinite(terms.sellOnPercent) ||
    terms.sellOnPercent < 0 ||
    terms.sellOnPercent > 100 ||
    !Number.isFinite(terms.appearanceBonus) ||
    terms.appearanceBonus < 0
  ) {
    throw new Error("Contract terms contain invalid values.");
  }
  const contractId = createId("contract");
  const record: TransferRecord = {
    id: contractId,
    playerId: entry.player.id,
    contractId,
    transferWindowId: null,
    ...entry,
    direction: "internal",
    kind: "contract",
    status: "completed",
    fromClubId: entry.clubId,
    fromClubName: entry.clubName,
    toClubId: entry.clubId,
    toClubName: entry.clubName,
    fee: 0,
    terms,
    date,
  };
  const next = {
    ...store,
    contracts: {
      ...store.contracts,
      [getContractKey(entry.player.id, entry.clubId)]: {
        ...terms,
        contractId,
        playerId: entry.player.id,
        clubId: entry.clubId,
        clubName: entry.clubName,
        updatedAt: date,
        expiresAt: getContractExpiryDate(date, terms.years),
        contractSource: "renewed" as const,
      },
    },
    history: [record, ...store.history],
  };
  return addNotification(next, {
    type: "contract_renewed",
    playerName: entry.player.name,
    clubName: entry.clubName,
    date,
  });
}

export function applyTransferRoster(
  databasePlayers: PlayerRow[],
  clubId: string,
  currentDate: string,
  store: TransferCareerStore
): PlayerRow[] {
  const roster = new Map(databasePlayers.map((player) => [player.id, player]));
  const completedTransfers = store.history
    .filter((record) => record.status === "completed" && record.kind !== "contract")
    .slice()
    .reverse()
    .sort((first, second) => first.date.localeCompare(second.date));

  for (const record of completedTransfers) {
    if (record.kind === "loan" && record.loanUntil && currentDate >= record.loanUntil) {
      continue;
    }
    if (record.fromClubId === clubId) roster.delete(record.player.id);
    if (record.toClubId === clubId) {
      roster.set(record.player.id, {
        ...record.player,
        wage: record.terms.weeklyWage,
        weekly_wage_eur: record.terms.weeklyWage,
        contract_expires_at: getContractExpiryDate(
          record.date,
          record.terms.years
        ),
        contract_source: "renewed",
      });
    }
  }

  const completedContractPlayerIds = new Set(
    store.history
      .filter(
        (record) =>
          record.status === "completed" && record.toClubId === clubId
      )
      .map((record) => record.playerId)
  );
  for (const contract of Object.values(store.contracts)) {
    if (
      contract.clubId !== clubId ||
      !completedContractPlayerIds.has(contract.playerId) ||
      (contract.loanUntil && currentDate >= contract.loanUntil)
    ) {
      continue;
    }
    const player = roster.get(contract.playerId);
    if (player) {
      roster.set(contract.playerId, {
        ...player,
        wage: contract.weeklyWage,
        weekly_wage_eur: contract.weeklyWage,
        contract_expires_at:
          contract.expiresAt ??
          getContractExpiryDate(contract.updatedAt, contract.years),
        contract_source: "renewed",
      });
    }
  }
  return Array.from(roster.values()).sort(
    (first, second) =>
      second.ovr - first.ovr || first.name.localeCompare(second.name)
  );
}

export function markTransferNotificationsRead(
  store: TransferCareerStore
): TransferCareerStore {
  return {
    ...store,
    notifications: store.notifications.map((notice) => ({
      ...notice,
      read: true,
    })),
  };
}

export function useTransferCareerStore(saveId: string) {
  const [store, setStore] = useState<TransferCareerStore>(
    createEmptyTransferStore
  );
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(() => {
    try {
      setStore(loadTransferStore(careerStorage, saveId));
      setError(null);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not load transfer data."
      );
    }
  }, [saveId]);

  useEffect(() => {
    setStore(createEmptyTransferStore());
    refresh();
    const onUpdated = (event: Event) => {
      const eventSaveId = (event as CustomEvent<{ saveId: string }>).detail
        ?.saveId;
      if (eventSaveId === saveId) refresh();
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === getTransferStoreKey(saveId)) refresh();
    };
    window.addEventListener(TRANSFER_STORE_UPDATED_EVENT, onUpdated);
    window.addEventListener(CAREER_STORAGE_READY_EVENT, refresh);
    window.addEventListener(CAREER_STORAGE_UPDATED_EVENT, refresh);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(TRANSFER_STORE_UPDATED_EVENT, onUpdated);
      window.removeEventListener(CAREER_STORAGE_READY_EVENT, refresh);
      window.removeEventListener(CAREER_STORAGE_UPDATED_EVENT, refresh);
      window.removeEventListener("storage", onStorage);
    };
  }, [refresh, saveId]);

  const update = useCallback(
    (mutate: (current: TransferCareerStore) => TransferCareerStore) => {
      try {
        const next = updateTransferStore(careerStorage, saveId, mutate);
        setStore(next);
        setError(null);
        return true;
      } catch (cause) {
        setError(
          cause instanceof Error ? cause.message : "Could not save transfer data."
        );
        return false;
      }
    },
    [saveId]
  );

  const clearError = useCallback(() => setError(null), []);

  return { store, error, update, clearError };
}
