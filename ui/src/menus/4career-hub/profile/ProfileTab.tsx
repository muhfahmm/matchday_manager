import { useState } from "react";
import { useTranslation } from "../../../i18n/useTranslation";
import { CustomSelect } from "../../../components/CustomSelect";
import type { CustomManagerProfile } from "../../3custom-manager/CustomManagerScreen";

interface ProfileTabProps {
  manager?: CustomManagerProfile;
}

export function ProfileTab({ manager }: ProfileTabProps) {
  const t = useTranslation("career-hub");
  const pt = t.profileTab;
  const profileLabel = (key: string): string => {
    const map: Record<string, string | undefined> = {
      Attacking: pt.attacking,
      Defending: pt.defending,
      Fitness: pt.fitness,
      Tactical: pt.tactical,
      Mental: pt.mental,
      Goalkeeping: pt.goalkeeping,
      Youth: pt.youth,
      Motivating: pt.motivating,
      "Man Management": pt.manManagement,
      Discipline: pt.discipline,
      Negotiating: pt.negotiating,
      Adaptability: pt.adaptability,
      "Working with Youngsters": pt.workingWithYoungsters,
      "Judging Ability / Potential": pt.judgingAbilityPotential,
      "Media Handling": pt.mediaHandling,
      "Boardroom Diplomacy": pt.boardroomDiplomacy,
      Ambition: pt.ambition,
      Loyalty: pt.loyalty,
      Determination: pt.determination,
      Controversy: pt.controversy,
    };
    return map[key] ?? key;
  };
  const SEASON_REWARDS = [
    { label: pt.championCup, points: 20 },
    { label: pt.topFourCup, points: 15 },
    { label: pt.topHalfCup, points: 10 },
    { label: pt.leagueSafety, points: 5 },
  ];

  const [attrs, setAttrs] = useState<Record<string, number>>(
    () => manager?.attributes ?? {}
  );
  const [upgradePoints, setUpgradePoints] = useState<number>(0);
  const [selectedTier, setSelectedTier] = useState<number>(20);
  const [milestone, setMilestone] = useState<"mid" | "end">("mid");

  if (!manager) {
    return (
      <section className="rounded-menu border border-hairline bg-surface p-5 text-xs text-ink-muted">
        {pt.empty}
      </section>
    );
  }

  const handleUpgrade = (key: string) => {
    if (upgradePoints <= 0 || attrs[key] >= 20) return;
    setAttrs((prev) => ({ ...prev, [key]: prev[key] + 1 }));
    setUpgradePoints((p) => p - 1);
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <div className="flex flex-col gap-4 lg:col-span-5">
        <section className="flex flex-col gap-3 rounded-menu border border-hairline bg-surface p-5">
          <h2 className="text-sm font-bold text-accent-bright">
            {pt.identityTitle}
          </h2>
          <div className="flex flex-col gap-2 text-xs">
            {[
              { label: pt.background, val: manager.background },
              { label: pt.license, val: manager.license },
              { label: pt.formation, val: manager.formation },
              { label: pt.playingStyle, val: manager.mainStyle },
              { label: pt.transition, val: manager.transition },
              { label: pt.tempo, val: manager.tempo },
              { label: pt.squadPolicy, val: manager.squadPolicy },
              { label: pt.favoriteClub, val: manager.favoriteClub || "—" },
              { label: pt.dislikedRival, val: manager.dislikedRival || "—" },
            ].map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between rounded-menu border border-hairline bg-elevated px-3 py-2"
              >
                <span className="text-ink-muted">{row.label}</span>
                <span className="font-bold text-ink">{row.val}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Mid-Season & End-of-Season Upgrade Evaluation */}
        <section className="flex flex-col gap-3 rounded-menu border border-hairline bg-surface p-5 text-xs">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-accent-bright">
              {pt.seasonUpgrade}
            </h2>
            <span className="tabular rounded-menu border border-accent/40 bg-accent/15 px-2.5 py-0.5 font-bold text-accent-bright">
              +{upgradePoints} {pt.points}
            </span>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setMilestone("mid")}
              className={`flex-1 cursor-pointer rounded-menu border px-3 py-1.5 font-semibold ${
                milestone === "mid"
                  ? "border-accent bg-accent text-canvas"
                  : "border-hairline bg-elevated text-ink-muted"
              }`}
            >
              {pt.midSeason}
            </button>
            <button
              type="button"
              onClick={() => setMilestone("end")}
              className={`flex-1 cursor-pointer rounded-menu border px-3 py-1.5 font-semibold ${
                milestone === "end"
                  ? "border-accent bg-accent text-canvas"
                  : "border-hairline bg-elevated text-ink-muted"
              }`}
            >
              {pt.endSeason}
            </button>
          </div>

          <CustomSelect
            value={String(selectedTier)}
            options={SEASON_REWARDS.map((r) => ({
              value: String(r.points),
              label: `${r.label} (+${r.points} ${pt.points})`,
            }))}
            onChange={(val) => setSelectedTier(Number(val))}
            menuWidthClass="w-56"
          />

          <button
            type="button"
            onClick={() => setUpgradePoints((p) => p + selectedTier)}
            className="cursor-pointer rounded-menu border border-accent bg-accent px-4 py-2 font-bold text-canvas transition hover:border-accent-bright hover:bg-accent-bright"
          >
            {pt.claim} {milestone === "mid" ? pt.midSeason : pt.endSeason} (+
            {selectedTier} {pt.points})
          </button>
        </section>
      </div>

      <section className="flex flex-col gap-4 rounded-menu border border-hairline bg-surface p-5 lg:col-span-7">
        <div>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold text-accent-bright">
              {pt.attributesTitle}
            </h2>
            <span className="tabular text-xs font-semibold text-ink-muted">
              {pt.available}: {upgradePoints} {pt.points}
            </span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {Object.entries(attrs).map(([key, val]) => (
              <div
                key={key}
                className="flex items-center justify-between rounded-menu border border-hairline bg-elevated px-3 py-2 text-xs"
              >
                <span className="text-ink">{profileLabel(key)}</span>
                <div className="flex items-center gap-2">
                  <span className="tabular font-extrabold text-accent-bright">
                    {val}/20
                  </span>
                  <button
                    type="button"
                    disabled={upgradePoints <= 0 || val >= 20}
                    onClick={() => handleUpgrade(key)}
                    className="h-6 w-6 cursor-pointer rounded border border-hairline bg-surface font-bold text-ink hover:border-accent disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    +
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="border-t border-hairline pt-4">
          <h2 className="mb-3 text-sm font-bold text-accent-bright">
            {pt.personalityTitle}
          </h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {Object.entries(manager.personality).map(([key, val]) => (
              <div
                key={key}
                className="flex items-center justify-between rounded-menu border border-hairline bg-elevated px-3 py-2 text-xs"
              >
                <span className="text-ink-muted">{profileLabel(key)}</span>
                <span className="tabular font-bold text-ink">{val}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
