import type { PlayerRow } from "../home/HomeTab";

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
