import type { PlayerContractSource } from "../home/HomeTab";
import {
  formatContractSource,
  type ContractDisplayTranslations,
} from "./transferPlayerUtils";

interface ContractSourceBadgeProps {
  source: PlayerContractSource | undefined;
  translations: ContractDisplayTranslations;
}

export function ContractSourceBadge({
  source,
  translations,
}: ContractSourceBadgeProps) {
  const label = formatContractSource(source, translations);
  if (!label) {
    return (
      <span className="text-[10px] text-ink-muted">
        {translations.transferExpiryNotTracked ?? "Not tracked"}
      </span>
    );
  }

  const className =
    source === "transfermarkt_2026_27"
      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
      : "border-sky-500/30 bg-sky-500/10 text-sky-200";

  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-semibold ${className}`}
    >
      {label}
    </span>
  );
}
