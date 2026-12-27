import type { PlayerRow } from "../../../home/HomeTab";
import { useTranslation } from "../../../../../i18n/useTranslation";

interface PlayerProfileScreenProps {
  player: PlayerRow;
  onBack: () => void;
}

export function PlayerProfileScreen({ player, onBack }: PlayerProfileScreenProps) {
  const t = useTranslation("career-hub") as unknown as Record<string,string>;
  const positions = [
    player.position,
    player.secondary_position,
    player.tertiary_position,
  ]
    .filter(Boolean)
    .join(" / ");

  const wageFormatted =
    player.wage >= 1_000_000
      ? `€${(player.wage / 1_000_000).toFixed(2)}M/wk`
      : `€${Math.round(player.wage / 1_000)}K/wk`;

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-menu border border-hairline bg-surface p-5">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-menu border border-hairline bg-elevated text-lg font-extrabold text-accent-bright">
            {player.ovr}
          </div>
          <div>
            <span className="text-[10px] font-bold tracking-widest text-accent-bright">
              {t.playerProfile ?? "PLAYER PROFILE"}
            </span>
            <h2 className="text-xl font-extrabold text-ink">{player.name}</h2>
            <span className="text-xs text-ink-muted">
              {positions} · {player.age} {t.ageYearsShort ?? "yrs"} · {player.nationality} (
              {player.nationality_iso})
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onBack}
          className="cursor-pointer rounded-menu border border-hairline bg-elevated px-5 py-2.5 text-sm font-semibold text-ink transition hover:border-accent"
        >
          ‹ {t.backToSquad ?? "Back to Squad"}
        </button>
      </header>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <section className="rounded-menu border border-hairline bg-surface p-5 text-xs">
          <h3 className="mb-3 text-sm font-bold text-accent-bright">
            {t.abilityPotential ?? "Ability & Potential"}
          </h3>
          <div className="flex flex-col gap-2">
            <div className="flex justify-between rounded-menu border border-hairline bg-elevated px-3 py-2">
              <span className="text-ink-muted">{t.currentAbility ?? "Current Ability (OVR)"}</span>
              <span className="tabular font-extrabold text-accent-bright">
                {player.ovr}
              </span>
            </div>
            <div className="flex justify-between rounded-menu border border-hairline bg-elevated px-3 py-2">
              <span className="text-ink-muted">{t.potential ?? "Potential (POT)"}</span>
              <span className="tabular font-extrabold text-ink">{player.pot}</span>
            </div>
            <div className="flex justify-between rounded-menu border border-hairline bg-elevated px-3 py-2">
              <span className="text-ink-muted">{t.positions ?? "Positions"}</span>
              <span className="font-bold text-ink">{positions}</span>
            </div>
          </div>
        </section>

        <section className="rounded-menu border border-hairline bg-surface p-5 text-xs">
          <h3 className="mb-3 text-sm font-bold text-accent-bright">
            {t.contractWages ?? "Contract & Wages"}
          </h3>
          <div className="flex flex-col gap-2">
            <div className="flex justify-between rounded-menu border border-hairline bg-elevated px-3 py-2">
              <span className="text-ink-muted">{t.weeklyWage ?? "Weekly Wage"}</span>
              <span className="tabular font-bold text-ink">{wageFormatted}</span>
            </div>
            <div className="flex justify-between rounded-menu border border-hairline bg-elevated px-3 py-2">
              <span className="text-ink-muted">{t.contractExpiry ?? "Contract Expiry"}</span>
              <span className="tabular font-bold text-ink">30 Jun 2028</span>
            </div>
            <div className="flex justify-between rounded-menu border border-hairline bg-elevated px-3 py-2">
              <span className="text-ink-muted">{t.squadRole ?? "Squad Role"}</span>
              <span className="font-bold text-accent-bright">{t.firstTeam ?? "First Team"}</span>
            </div>
          </div>
        </section>

        <section className="rounded-menu border border-hairline bg-surface p-5 text-xs">
          <h3 className="mb-3 text-sm font-bold text-accent-bright">
            {t.fitnessForm ?? "Fitness & Form"}
          </h3>
          <div className="flex flex-col gap-2">
            <div className="flex justify-between rounded-menu border border-hairline bg-elevated px-3 py-2">
              <span className="text-ink-muted">{t.condition ?? "Condition"}</span>
              <span className="tabular font-bold text-accent-bright">94%</span>
            </div>
            <div className="flex justify-between rounded-menu border border-hairline bg-elevated px-3 py-2">
              <span className="text-ink-muted">{t.matchSharpness ?? "Match Sharpness"}</span>
              <span className="tabular font-bold text-ink">86%</span>
            </div>
            <div className="flex justify-between rounded-menu border border-hairline bg-elevated px-3 py-2">
              <span className="text-ink-muted">{t.morale ?? "Morale"}</span>
              <span className="font-bold text-ink">{t.veryGood ?? "Very Good"}</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
