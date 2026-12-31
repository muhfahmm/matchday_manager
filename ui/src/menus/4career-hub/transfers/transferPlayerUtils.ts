import type {
  PlayerContractSource,
  PlayerRow,
} from "../home/HomeTab";

export type ContractDisplayTranslations = Partial<
  Record<
    | "transferExpiryNotTracked"
    | "transferContractExpired"
    | "transferContractRemainingFormat"
    | "transferContractSourceVerified"
    | "transferContractSourceRenewed",
    string
  >
>;

function parseNullableNumber(
  value: unknown
): number | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export function parseTransferPlayer(value: unknown): PlayerRow | null {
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
    contract_expires_at:
      typeof row.contract_expires_at === "string"
        ? row.contract_expires_at
        : null,
    contract_source:
      row.contract_source === "transfermarkt_2026_27" ||
      row.contract_source === "renewed"
        ? row.contract_source
        : undefined,
    contract_years: parseNullableNumber(row.contract_years) ?? undefined,
    weekly_wage_eur: parseNullableNumber(row.weekly_wage_eur),
    release_clause_eur: parseNullableNumber(row.release_clause_eur),
    sell_on_pct: parseNullableNumber(row.sell_on_pct),
    appearance_bonus_eur: parseNullableNumber(row.appearance_bonus_eur),
  };
}

export interface ContractRemainingDuration {
  years: number;
  months: number;
  days: number;
  expired: boolean;
}

export function formatContractRemainingDuration(
  duration: ContractRemainingDuration | null,
  translations: ContractDisplayTranslations
): string {
  if (!duration) return translations.transferExpiryNotTracked ?? "Not tracked";
  if (duration.expired) {
    return translations.transferContractExpired ?? "Expired";
  }
  return (
    translations.transferContractRemainingFormat ??
    "{years} years, {months} months, {days} days"
  )
    .replace("{years}", String(duration.years))
    .replace("{months}", String(duration.months))
    .replace("{days}", String(duration.days));
}

export function formatContractSource(
  source: PlayerContractSource | undefined,
  translations: ContractDisplayTranslations
): string | null {
  if (source === "transfermarkt_2026_27") {
    return translations.transferContractSourceVerified ?? "Verified 26/27";
  }
  if (source === "renewed") {
    return translations.transferContractSourceRenewed ?? "Renewed";
  }
  return null;
}

export function getContractRemainingDuration(
  expiresAt: string | null | undefined,
  currentDate: string
): ContractRemainingDuration | null {
  const isValidDate = (value: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const timestamp = Date.parse(`${value}T00:00:00Z`);
    return (
      Number.isFinite(timestamp) &&
      new Date(timestamp).toISOString().slice(0, 10) === value
    );
  };
  if (!expiresAt || !isValidDate(expiresAt) || !isValidDate(currentDate)) {
    return null;
  }
  if (expiresAt < currentDate) {
    return { years: 0, months: 0, days: 0, expired: true };
  }

  const toUtcDate = (value: string) => new Date(`${value}T00:00:00.000Z`);
  const addMonths = (date: Date, months: number) => {
    const monthIndex = date.getUTCFullYear() * 12 + date.getUTCMonth() + months;
    const year = Math.floor(monthIndex / 12);
    const month = monthIndex % 12;
    const day = Math.min(
      date.getUTCDate(),
      new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
    );
    return new Date(Date.UTC(year, month, day));
  };

  const expiry = toUtcDate(expiresAt);
  const current = toUtcDate(currentDate);
  let years = expiry.getUTCFullYear() - current.getUTCFullYear();
  if (addMonths(current, years * 12) > expiry) years -= 1;

  let cursor = addMonths(current, years * 12);
  let months = 0;
  while (months < 11 && addMonths(cursor, 1) <= expiry) {
    cursor = addMonths(cursor, 1);
    months += 1;
  }

  const days = Math.floor(
    (expiry.getTime() - cursor.getTime()) / (24 * 60 * 60 * 1000)
  );
  return {
    years,
    months,
    days,
    expired: false,
  };
}

export function estimateTransferFee(player: PlayerRow): number {
  return Math.round(
    Math.max(1.5, (player.ovr - 65) * 3.2 + (player.pot - player.ovr) * 2.5) *
      1_000_000
  );
}

export function formatTransferCurrency(amount: number): string {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(amount);
}
