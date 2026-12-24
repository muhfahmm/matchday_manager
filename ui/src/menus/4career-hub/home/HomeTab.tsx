import { useTranslation } from "../../../i18n/useTranslation";
import type { TeamOption } from "../../2team-picker/TeamPickerScreen";

export interface PlayerRow {
  id: string;
  name: string;
  nationality: string;
  nationality_iso: string;
  position: string;
  primary_position?: string;
  secondary_position?: string | null;
  tertiary_position?: string | null;
  age: number;
  ovr: number;
  pot: number;
  wage: number;
}

interface HomeTabProps {
  team: TeamOption;
  players: PlayerRow[];
}

function formatBudget(amount: number): string {
  if (amount >= 1_000_000) {
    return `€${(amount / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  }
  return `€${amount.toLocaleString()}`;
}

export function HomeTab({ team, players }: HomeTabProps) {
  const t = useTranslation("career-hub");

  const totalPlayers = players.length || 25;
  const fitCount = Math.max(0, totalPlayers - 2);
  const doubtCount = totalPlayers > 2 ? 1 : 0;
  const injuredCount = totalPlayers > 1 ? 1 : 0;
  const suspendedCount = 0;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* 2. Inbox / Action Queue (Prioritas Tinggi) */}
      <section className="flex flex-col gap-3 rounded-menu border border-hairline bg-surface p-5 lg:col-span-7">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-accent-bright">
            {t.actionQueueTitle}
          </h2>
          <span className="tabular rounded-menu border border-accent/40 bg-accent/15 px-2.5 py-0.5 text-[11px] font-bold text-accent-bright">
            {t.actionQueueBadge}
          </span>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-start justify-between gap-3 rounded-menu border border-hairline bg-elevated p-3">
            <div>
              <span className="block text-xs font-bold text-ink">
                {t.actionTransfer}
              </span>
              <span className="text-[11px] text-ink-muted">
                {t.actionTransferDesc}
              </span>
            </div>
            <span className="shrink-0 rounded border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-300">
              URGENT
            </span>
          </div>

          <div className="flex items-start justify-between gap-3 rounded-menu border border-hairline bg-elevated p-3">
            <div>
              <span className="block text-xs font-bold text-ink">
                {t.actionContract}
              </span>
              <span className="text-[11px] text-ink-muted">
                {t.actionContractDesc}
              </span>
            </div>
            <span className="shrink-0 rounded border border-hairline bg-surface px-2 py-0.5 text-[10px] font-semibold text-ink-muted">
              INFO
            </span>
          </div>

          <div className="flex items-start justify-between gap-3 rounded-menu border border-hairline bg-elevated p-3">
            <div>
              <span className="block text-xs font-bold text-ink">
                {t.actionBoard}
              </span>
              <span className="text-[11px] text-ink-muted">
                {t.actionBoardDesc}
              </span>
            </div>
            <span className="shrink-0 rounded border border-accent/40 bg-accent/15 px-2 py-0.5 text-[10px] font-bold text-accent-bright">
              BOARD
            </span>
          </div>
        </div>
      </section>

      {/* 3. Squad & Fitness Snapshot */}
      <section className="flex flex-col justify-between gap-4 rounded-menu border border-hairline bg-surface p-5 lg:col-span-5">
        <h2 className="text-sm font-bold text-accent-bright">{t.fitnessTitle}</h2>

        <div className="grid grid-cols-4 gap-2 text-center">
          <div className="rounded-menu border border-hairline bg-elevated p-2.5">
            <span className="tabular block text-lg font-extrabold text-emerald-400">
              {fitCount}
            </span>
            <span className="text-[10px] text-ink-muted">{t.fitLabel}</span>
          </div>
          <div className="rounded-menu border border-hairline bg-elevated p-2.5">
            <span className="tabular block text-lg font-extrabold text-amber-400">
              {doubtCount}
            </span>
            <span className="text-[10px] text-ink-muted">{t.doubtLabel}</span>
          </div>
          <div className="rounded-menu border border-hairline bg-elevated p-2.5">
            <span className="tabular block text-lg font-extrabold text-red-400">
              {injuredCount}
            </span>
            <span className="text-[10px] text-ink-muted">{t.injuredLabel}</span>
          </div>
          <div className="rounded-menu border border-hairline bg-elevated p-2.5">
            <span className="tabular block text-lg font-extrabold text-ink-muted">
              {suspendedCount}
            </span>
            <span className="text-[10px] text-ink-muted">{t.suspendedLabel}</span>
          </div>
        </div>

        <div className="flex flex-col gap-2.5 text-xs">
          <div className="flex items-center justify-between rounded-menu border border-hairline bg-elevated px-3.5 py-2">
            <span className="text-ink-muted">{t.sharpnessLabel}</span>
            <span className="tabular font-bold text-accent-bright">82%</span>
          </div>
          <div className="flex items-center justify-between rounded-menu border border-hairline bg-elevated px-3.5 py-2">
            <span className="text-ink-muted">{t.workloadLabel}</span>
            <span className="font-bold text-ink">{t.workloadLow}</span>
          </div>
        </div>
      </section>

      {/* 4. Next Match Briefing */}
      <section className="flex flex-col gap-3 rounded-menu border border-hairline bg-surface p-5 lg:col-span-4">
        <h2 className="text-sm font-bold text-accent-bright">
          {t.matchBriefingTitle}
        </h2>
        <div className="flex flex-col gap-2 text-xs">
          <div className="flex justify-between rounded-menu border border-hairline bg-elevated px-3 py-2">
            <span className="text-ink-muted">{t.formationLabel}</span>
            <span className="tabular font-bold text-ink">4-2-3-1</span>
          </div>
          <div className="flex justify-between rounded-menu border border-hairline bg-elevated px-3 py-2">
            <span className="text-ink-muted">{t.h2hLabel}</span>
            <span className="tabular font-bold text-ink">3W · 1D · 1L</span>
          </div>
          <div className="flex justify-between rounded-menu border border-hairline bg-elevated px-3 py-2">
            <span className="text-ink-muted">{t.pitchLabel}</span>
            <span className="font-semibold text-ink">{t.pitchValue}</span>
          </div>
          <div className="flex justify-between rounded-menu border border-hairline bg-elevated px-3 py-2">
            <span className="text-ink-muted">{t.keyPlayerLabel}</span>
            <span className="font-bold text-accent-bright">AM #10 (84 OVR)</span>
          </div>
        </div>
      </section>

      {/* 5. League Standings Mini-Widget */}
      <section className="flex flex-col gap-3 rounded-menu border border-hairline bg-surface p-5 lg:col-span-4">
        <h2 className="text-sm font-bold text-accent-bright">
          {t.standingsTitle}
        </h2>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-menu border border-hairline bg-elevated p-2.5">
            <span className="tabular block text-lg font-extrabold text-accent-bright">
              #1
            </span>
            <span className="text-[10px] text-ink-muted">{t.positionLabel}</span>
          </div>
          <div className="rounded-menu border border-hairline bg-elevated p-2.5">
            <span className="tabular block text-lg font-extrabold text-ink">
              0 pts
            </span>
            <span className="text-[10px] text-ink-muted">{t.gapTitleLabel}</span>
          </div>
          <div className="rounded-menu border border-hairline bg-elevated p-2.5">
            <span className="tabular block text-lg font-extrabold text-ink">
              +0
            </span>
            <span className="text-[10px] text-ink-muted">{t.gapRelLabel}</span>
          </div>
        </div>
        <div className="flex items-center justify-between rounded-menu border border-hairline bg-elevated px-3.5 py-2.5 text-xs">
          <span className="text-ink-muted">{t.formLabel}</span>
          <div className="flex gap-1.5 font-mono text-[11px] font-bold">
            {["W", "W", "D", "W", "L"].map((res, idx) => (
              <span
                key={idx}
                className={`flex h-5 w-5 items-center justify-center rounded ${res === "W"
                    ? "bg-emerald-500/20 text-emerald-300"
                    : res === "D"
                      ? "bg-amber-500/20 text-amber-300"
                      : "bg-red-500/20 text-red-300"
                  }`}
              >
                {res}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Board & Dressing Room Pulse */}
      <section className="flex flex-col gap-3 rounded-menu border border-hairline bg-surface p-5 lg:col-span-4">
        <h2 className="text-sm font-bold text-accent-bright">{t.pulseTitle}</h2>
        <div className="flex flex-col gap-2 text-xs">
          <div className="flex justify-between rounded-menu border border-hairline bg-elevated px-3 py-2">
            <span className="text-ink-muted">{t.boardConfidenceLabel}</span>
            <span className="tabular font-bold text-accent-bright">B+ (78%)</span>
          </div>
          <div className="flex justify-between rounded-menu border border-hairline bg-elevated px-3 py-2">
            <span className="text-ink-muted">{t.moraleLabel}</span>
            <span className="font-bold text-ink">{t.moraleValue}</span>
          </div>
          <div className="rounded-menu border border-hairline bg-elevated px-3 py-2">
            <span className="block text-[10px] text-ink-muted">{t.alertLabel}</span>
            <span className="font-semibold text-ink">{t.alertValue}</span>
          </div>
        </div>
      </section>

      {/* 7. Finance & Transfer Ticker */}
      <section className="flex flex-col gap-3 rounded-menu border border-hairline bg-surface p-5 lg:col-span-6">
        <h2 className="text-sm font-bold text-accent-bright">
          {t.financeTitle}
        </h2>
        <div className="grid grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-menu border border-hairline bg-elevated p-3">
            <span className="block text-[10px] text-ink-muted">
              {t.transferBudget}
            </span>
            <span className="tabular text-sm font-extrabold text-accent-bright">
              {formatBudget(team.transfer_budget)}
            </span>
          </div>
          <div className="rounded-menu border border-hairline bg-elevated p-3">
            <span className="block text-[10px] text-ink-muted">
              {t.wageRemainingLabel}
            </span>
            <span className="tabular text-sm font-extrabold text-ink">
              €420K / wk
            </span>
          </div>
          <div className="rounded-menu border border-hairline bg-elevated p-3">
            <span className="block text-[10px] text-ink-muted">
              {t.cashflowLabel}
            </span>
            <span className="tabular font-bold text-emerald-400">
              {t.cashflowValue}
            </span>
          </div>
          <div className="rounded-menu border border-hairline bg-elevated p-3">
            <span className="block text-[10px] text-ink-muted">
              {t.deadlineLabel}
            </span>
            <span className="tabular font-bold text-ink">{t.deadlineValue}</span>
          </div>
        </div>
      </section>

      {/* 8. Scouting & Academy Feed */}
      <section className="flex flex-col gap-3 rounded-menu border border-hairline bg-surface p-5 lg:col-span-6">
        <h2 className="text-sm font-bold text-accent-bright">
          {t.scoutingTitle}
        </h2>
        <div className="flex flex-col gap-2.5 text-xs">
          <div className="rounded-menu border border-hairline bg-elevated p-3">
            <span className="block text-[10px] text-ink-muted">
              {t.scoutReportLabel}
            </span>
            <span className="font-semibold text-ink">{t.scoutReportValue}</span>
          </div>
          <div className="rounded-menu border border-hairline bg-elevated p-3">
            <span className="block text-[10px] text-ink-muted">
              {t.youthIntakeLabel}
            </span>
            <span className="font-semibold text-ink">{t.youthIntakeValue}</span>
          </div>
        </div>
      </section>
    </div>
  );
}
