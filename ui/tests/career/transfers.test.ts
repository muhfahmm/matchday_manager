import assert from "node:assert/strict";
import test from "node:test";
import type { TeamOption } from "../../src/menus/2team-picker/TeamPickerScreen";
import type { PlayerRow } from "../../src/menus/4career-hub/home/HomeTab";
import {
  applyTransferRoster,
  closeNegotiation,
  completeNegotiation,
  createEmptyTransferStore,
  createNegotiation,
  expireTransferNegotiations,
  getContractExpiryDate,
  getContractKey,
  getTransferStoreKey,
  getTransferWindow,
  isContractDueForRenewal,
  loadTransferStore,
  proceedToContract,
  renewPlayerContract,
  saveNegotiationTerms,
  updateTransferStore,
} from "../../src/menus/4career-hub/transfers/transferStore.ts";
import {
  estimateTransferFee,
  getContractRemainingDuration,
  parseTransferPlayer,
} from "../../src/menus/4career-hub/transfers/transferPlayerUtils.ts";

const userClub = {
  id: "club-user",
  club_name: "User Club",
} as TeamOption;
const rivalClub = {
  id: "club-rival",
  club_name: "Rival Club",
} as TeamOption;
const player: PlayerRow = {
  id: "player-1",
  name: "Test Player",
  nationality: "England",
  nationality_iso: "ENG",
  position: "ST",
  age: 23,
  ovr: 75,
  pot: 80,
  wage: 12_000,
};
const contractTerms = {
  weeklyWage: 15_000,
  years: 3,
  releaseClause: null,
  sellOnPercent: 0,
  appearanceBonus: 0,
  loanMonths: 0,
};

test("player search parses database rows and skips invalid players", () => {
  const parsed = parseTransferPlayer({
    ...player,
    id: 12,
    nationality: undefined,
    contract_expires_at: "2027-06-30",
    contract_source: "transfermarkt_2026_27",
    weekly_wage_eur: "25000",
    release_clause_eur: "80000000",
    sell_on_pct: "10.5",
    appearance_bonus_eur: "5000",
  });
  assert.equal(parsed?.id, "12");
  assert.equal(parsed?.nationality, "");
  assert.equal(parsed?.contract_expires_at, "2027-06-30");
  assert.equal(parsed?.contract_source, "transfermarkt_2026_27");
  assert.equal(parsed?.weekly_wage_eur, 25_000);
  assert.equal(parsed?.release_clause_eur, 80_000_000);
  assert.equal(parsed?.sell_on_pct, 10.5);
  assert.equal(parsed?.appearance_bonus_eur, 5_000);
  assert.equal(estimateTransferFee(player), 44_500_000);
  assert.equal(parseTransferPlayer({ id: "missing-name" }), null);
});

test("contract renewal dates are read from player data instead of synthetic defaults", () => {
  const store = createEmptyTransferStore();
  const databasePlayer = {
    ...player,
    contract_expires_at: "2028-07-01",
    contract_source: undefined,
  };
  assert.equal(Object.keys(store.contracts).length, 0);
  assert.equal(getContractExpiryDate("2026-07-01", 2), "2028-07-01");
  assert.equal(
    isContractDueForRenewal(databasePlayer.contract_expires_at, "2027-07-01"),
    true
  );
  assert.equal(
    isContractDueForRenewal(databasePlayer.contract_expires_at, "2027-06-30"),
    false
  );
  assert.equal(
    isContractDueForRenewal(databasePlayer.contract_expires_at, "2028-07-01"),
    false
  );

  const staleLocalContract = createEmptyTransferStore();
  staleLocalContract.contracts[getContractKey(player.id, userClub.id)] = {
    ...contractTerms,
    contractId: "legacy-contract",
    playerId: player.id,
    clubId: userClub.id,
    clubName: userClub.club_name,
    updatedAt: "2026-07-01",
    expiresAt: "2028-07-01",
  };
  assert.equal(
    applyTransferRoster(
      [player],
      userClub.id,
      "2026-07-01",
      staleLocalContract
    )[0]?.wage,
    player.wage
  );
});

test("contract duration is calculated from the active game date", () => {
  assert.deepEqual(
    getContractRemainingDuration("2027-07-01", "2026-07-01"),
    { years: 1, months: 0, days: 0, expired: false }
  );
  assert.deepEqual(
    getContractRemainingDuration("2027-06-30", "2026-07-01"),
    { years: 0, months: 11, days: 29, expired: false }
  );
  assert.deepEqual(
    getContractRemainingDuration("2026-06-30", "2026-07-01"),
    { years: 0, months: 0, days: 0, expired: true }
  );
  assert.equal(getContractRemainingDuration(null, "2026-07-01"), null);
});

test("contract countdown decreases day by day and across seasons", () => {
  assert.deepEqual(
    getContractRemainingDuration("2029-07-01", "2026-07-01"),
    { years: 3, months: 0, days: 0, expired: false }
  );
  assert.deepEqual(
    getContractRemainingDuration("2029-07-01", "2026-07-02"),
    { years: 2, months: 11, days: 29, expired: false }
  );
  assert.deepEqual(
    getContractRemainingDuration("2029-07-01", "2027-07-01"),
    { years: 2, months: 0, days: 0, expired: false }
  );
});

function createOutgoingOffer(kind: "permanent" | "loan" = "permanent") {
  return createNegotiation(createEmptyTransferStore(), {
    player,
    playerClub: rivalClub,
    otherClub: userClub,
    direction: "outgoing",
    kind,
    fee: 1_000_000,
    date: "2026-07-15",
  });
}

test("transfer windows are validated and negotiate through contract to roster commit", () => {
  assert.deepEqual(getTransferWindow("2026-08-31"), {
    id: "2026-summer",
    closesOn: "2026-08-31",
  });
  assert.equal(getTransferWindow("2026-09-01"), null);
  assert.equal(getTransferWindow("2026-02-31"), null);

  const negotiating = createOutgoingOffer();
  const offer = negotiating.negotiations[0]!;
  assert.equal(offer.negotiationId, offer.id);
  assert.equal(offer.playerId, player.id);
  assert.equal(offer.transferWindowId, "2026-summer");
  assert.equal(negotiating.notifications[0]?.type, "offer_sent");
  assert.throws(
    () => createNegotiation(negotiating, {
      player,
      playerClub: rivalClub,
      otherClub: userClub,
      direction: "outgoing",
      kind: "permanent",
      fee: 1,
      date: "2026-07-15",
    }),
    /active negotiation/
  );

  const pending = proceedToContract(negotiating, offer.id);
  assert.ok(pending.negotiations[0]?.contractId);
  assert.throws(
    () => completeNegotiation(pending, offer.id, "2026-07-15"),
    /Save contract terms/
  );
  const withTerms = saveNegotiationTerms(
    pending,
    offer.id,
    contractTerms
  );
  const completed = completeNegotiation(withTerms, offer.id, "2026-07-20");
  const record = completed.history[0]!;
  assert.equal(record.status, "completed");
  assert.equal(record.playerId, player.id);
  assert.equal(record.contractId, pending.negotiations[0]?.contractId);
  assert.equal(
    completed.contracts[getContractKey(player.id, userClub.id)]?.expiresAt,
    "2029-07-20"
  );
  assert.equal(
    completed.contracts[getContractKey(player.id, userClub.id)]?.contractSource,
    "renewed"
  );
  assert.equal(record.fromClubId, rivalClub.id);
  assert.equal(record.toClubId, userClub.id);
  assert.equal(completed.negotiations.length, 0);
  assert.equal(
    applyTransferRoster([], userClub.id, "2026-07-20", completed)[0]?.id,
    player.id
  );
  assert.equal(
    applyTransferRoster([player], rivalClub.id, "2026-07-20", completed).length,
    0
  );
});

test("loan commit returns the player to the owning club after its saved term", () => {
  const offer = createOutgoingOffer("loan");
  const negotiationId = offer.negotiations[0]!.id;
  const pending = proceedToContract(offer, negotiationId);
  const loanTerms = { ...contractTerms, loanMonths: 1 };
  const withTerms = saveNegotiationTerms(pending, negotiationId, loanTerms);
  const completed = completeNegotiation(
    withTerms,
    negotiationId,
    "2026-07-31"
  );
  assert.equal(completed.history[0]?.loanUntil, "2026-08-31");
  assert.equal(
    applyTransferRoster([], userClub.id, "2026-08-30", completed).length,
    1
  );
  assert.equal(
    applyTransferRoster([], userClub.id, "2026-08-31", completed).length,
    0
  );
  assert.equal(
    applyTransferRoster([player], rivalClub.id, "2026-08-30", completed).length,
    0
  );
  assert.equal(
    applyTransferRoster([player], rivalClub.id, "2026-08-31", completed).length,
    1
  );
});

test("incoming bids can be rejected and expired negotiations are archived", () => {
  const incoming = createNegotiation(createEmptyTransferStore(), {
    player,
    playerClub: userClub,
    otherClub: rivalClub,
    direction: "incoming",
    kind: "permanent",
    fee: 900_000,
    date: "2026-07-15",
  });
  const rejected = closeNegotiation(
    incoming,
    incoming.negotiations[0]!.id,
    "rejected",
    "2026-07-16"
  );
  assert.equal(rejected.history[0]?.status, "rejected");
  assert.equal(rejected.notifications[0]?.type, "deal_rejected");

  const incomingId = incoming.negotiations[0]!.id;
  const incomingPending = proceedToContract(incoming, incomingId);
  const incomingWithTerms = saveNegotiationTerms(
    incomingPending,
    incomingId,
    contractTerms
  );
  const incomingCompleted = completeNegotiation(
    incomingWithTerms,
    incomingId,
    "2026-07-20"
  );
  assert.equal(
    applyTransferRoster([player], userClub.id, "2026-07-20", incomingCompleted)
      .length,
    0
  );
  assert.equal(
    applyTransferRoster([], rivalClub.id, "2026-07-20", incomingCompleted)[0]
      ?.id,
    player.id
  );

  const expired = expireTransferNegotiations(
    createOutgoingOffer(),
    "2026-09-01"
  );
  assert.equal(expired.negotiations.length, 0);
  assert.equal(expired.history[0]?.status, "expired");
  assert.equal(expired.notifications[0]?.type, "deal_expired");
});

test("contract renewals are tied to the club and update the career roster", () => {
  const renewed = renewPlayerContract(
    createEmptyTransferStore(),
    { player, clubId: userClub.id, clubName: userClub.club_name },
    contractTerms,
    "2026-07-10"
  );
  const key = getContractKey(player.id, userClub.id);
  assert.equal(renewed.contracts[key]?.playerId, player.id);
  assert.equal(renewed.contracts[key]?.expiresAt, "2029-07-10");
  assert.equal(renewed.history[0]?.contractId, renewed.contracts[key]?.contractId);
  assert.equal(
    applyTransferRoster([player], userClub.id, "2026-07-10", renewed)[0]?.wage,
    contractTerms.weeklyWage
  );
  assert.equal(
    applyTransferRoster([player], rivalClub.id, "2026-07-10", renewed)[0]?.wage,
    player.wage
  );
});

test("transfer state persists separately for each save", () => {
  const data = new Map<string, string>();
  const storage = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
  };
  updateTransferStore(storage, "save-a", (store) =>
    createNegotiation(store, {
      player,
      playerClub: rivalClub,
      otherClub: userClub,
      direction: "outgoing",
      kind: "permanent",
      fee: 750_000,
      date: "2026-07-01",
    })
  );
  assert.equal(
    loadTransferStore(storage, "save-a").negotiations.length,
    1
  );
  assert.equal(
    loadTransferStore(storage, "save-b").negotiations.length,
    0
  );
  assert.notEqual(getTransferStoreKey("save-a"), getTransferStoreKey("save-b"));
});
