import type { InjuryRecord, InjuryWorldState } from "../../logic/injuries_logic/types";
import { getPlayerInjuryState } from "../../logic/injuries_logic/injuryEngine";
import { useTranslation } from "../../../../../i18n/useTranslation";

interface InjuryHistoryViewProps {
  playerId: string;
  worldState: InjuryWorldState | null;
  playerName?: string;
}

export function InjuryHistoryView({
  playerId,
  worldState,
  playerName,
}: InjuryHistoryViewProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const state = getPlayerInjuryState(playerId, worldState);
  const history = (state?.history ?? [])
    .slice()
    .sort((first, second) => second.startsAt.localeCompare(first.startsAt));
  const formatDate = (value: string) =>
    /^\d{4}-\d{2}-\d{2}$/.test(value)
      ? value
      : t.injuryUnknownDate ?? "Unknown";

  if (history.length === 0) {
    return (
      <p className="rounded-menu border border-dashed border-hairline p-4 text-sm text-ink-muted">
        {(t.injuryHistoryEmpty ?? "{name} has no recorded injury history.")
          .replace("{name}", playerName ?? (t.injuryHistoryThisPlayer ?? "This player"))}
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-menu border border-hairline bg-elevated p-3">
          <span className="block text-[10px] text-ink-muted">
            {t.injuryHistoryTotal ?? "Injury episodes"}
          </span>
          <span className="tabular mt-1 block text-lg font-extrabold text-ink">
            {history.length}
          </span>
        </div>
        <div className="rounded-menu border border-hairline bg-elevated p-3">
          <span className="block text-[10px] text-ink-muted">
            {t.injuryHistoryRecoveredCount ?? "Recovered"}
          </span>
          <span className="tabular mt-1 block text-lg font-extrabold text-emerald-300">
            {history.filter((record) => !record.isActive).length}
          </span>
        </div>
      </div>
      {history.map((record) => (
        <article
          key={record.injuryId}
          className={`rounded-menu border p-4 ${
            record.isActive
              ? "border-amber-500/35 bg-amber-500/10"
              : "border-hairline bg-elevated"
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-ink">
                {t[`injuryType_${record.injuryType}`] ?? record.injuryType.replace(/_/g, " ")}
              </h3>
              <p className="mt-1 text-xs capitalize text-ink-muted">
                {t[`injurySeverity_${record.severity}`] ?? record.severity.replace(/_/g, " ")}
                {" · "}
                {t[`injurySource_${record.source}`] ?? record.source}
              </p>
            </div>
            <span
              className={`rounded-full border px-2.5 py-1 text-[10px] font-bold ${
                record.isActive
                  ? "border-amber-500/35 text-amber-200"
                  : "border-emerald-500/35 text-emerald-300"
              }`}
            >
              {record.isActive
                ? (t.injuryDaysRemaining ?? "{days} days remaining").replace(
                    "{days}",
                    String(record.daysRemaining)
                  )
                : t.injuryRecovered ?? "Recovered"}
            </span>
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
            <div>
              <dt className="text-ink-muted">{t.injuryStarted ?? "Started"}</dt>
              <dd className="mt-1 font-semibold text-ink">{formatDate(record.startsAt)}</dd>
            </div>
            <div>
              <dt className="text-ink-muted">{t.injuryExpectedRecovery ?? "Expected recovery"}</dt>
              <dd className="mt-1 font-semibold text-ink">{formatDate(record.endsAt)}</dd>
            </div>
            <div>
              <dt className="text-ink-muted">{t.injuryAttributePenalty ?? "Attribute penalty"}</dt>
              <dd className="mt-1 font-semibold text-ink">-{record.attributePenalty}</dd>
            </div>
            <div>
              <dt className="text-ink-muted">{t.injuryStaminaPenalty ?? "Stamina penalty"}</dt>
              <dd className="mt-1 font-semibold text-ink">-{record.staminaPenalty}</dd>
            </div>
          </dl>
        </article>
      ))}
    </div>
  );
}
