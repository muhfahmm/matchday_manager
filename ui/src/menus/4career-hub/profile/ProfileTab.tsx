import { useState } from "react";
import { useTranslation } from "../../../i18n/useTranslation";
import { CustomSelect } from "../../../components/CustomSelect";
import type { CustomManagerProfile } from "../../3custom-manager/CustomManagerScreen";

const panel = "rounded-menu border border-hairline bg-surface p-5 shadow-lg shadow-black/20";
const heading = "text-sm font-bold text-accent-bright";

export function ProfileTab({ manager }: { manager?: CustomManagerProfile }) {
  const t = useTranslation("career-hub");
  const pt = t.profileTab;
  const [attrs, setAttrs] = useState<Record<string, number>>(
    () => manager?.attributes ?? {}
  );
  const [upgradePoints, setUpgradePoints] = useState(0);
  const [selectedTier, setSelectedTier] = useState(20);
  const [milestone, setMilestone] = useState<"mid" | "end">("mid");

  const profileLabel = (key: string): string => {
    const camel = key
      .split(/[^A-Za-z]+/)
      .map((word, index) =>
        index
          ? word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
          : word.toLowerCase()
      )
      .join("");
    return (pt as unknown as Record<string, string>)[camel] ?? key;
  };

  if (!manager) {
    return (
      <section
        className={`${panel} py-12 text-center text-sm text-ink-muted`}
      >
        {pt.empty}
      </section>
    );
  }

  const rewards = [
    { label: pt.championCup, points: 20 },
    { label: pt.topFourCup, points: 15 },
    { label: pt.topHalfCup, points: 10 },
    { label: pt.leagueSafety, points: 5 },
  ];
  const identity = [
    [pt.background, manager.background],
    [pt.license, manager.license],
    [pt.formation, manager.formation],
    [pt.playingStyle, manager.mainStyle],
    [pt.transition, manager.transition],
    [pt.tempo, manager.tempo],
    [pt.squadPolicy, manager.squadPolicy],
    [pt.favoriteClub, manager.favoriteClub || "—"],
    [pt.dislikedRival, manager.dislikedRival || "—"],
  ];

  const handleUpgrade = (key: string) => {
    if (upgradePoints <= 0 || attrs[key] >= 20) return;
    setAttrs((previous) => ({ ...previous, [key]: previous[key] + 1 }));
    setUpgradePoints((points) => points - 1);
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <div className="flex flex-col gap-4 lg:col-span-5">
        <section className={panel}>
          <h2 className={`${heading} mb-2`}>{pt.identityTitle}</h2>
          <dl className="divide-y divide-hairline text-xs">
            {identity.map(([label, value]) => (
              <div
                key={label}
                className="flex items-center justify-between gap-4 py-2.5"
              >
                <dt className="text-ink-muted">{label}</dt>
                <dd className="text-right font-bold text-ink">{value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className={`${panel} flex flex-col gap-3 text-xs`}>
          <div className="flex items-center justify-between">
            <h2 className={heading}>{pt.seasonUpgrade}</h2>
            <span className="rounded-menu border border-accent/40 bg-accent/15 px-2.5 py-1 font-bold tabular-nums text-accent-bright">
              +{upgradePoints} {pt.points}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1 rounded-menu bg-elevated p-1">
            {(["mid", "end"] as const).map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={milestone === value}
                onClick={() => setMilestone(value)}
                className={`cursor-pointer rounded-menu py-1.5 font-semibold transition ${
                  milestone === value
                    ? "bg-accent text-canvas"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                {value === "mid" ? pt.midSeason : pt.endSeason}
              </button>
            ))}
          </div>
          <CustomSelect
            value={String(selectedTier)}
            options={rewards.map((reward) => ({
              value: String(reward.points),
              label: `${reward.label} (+${reward.points} ${pt.points})`,
            }))}
            onChange={(value) => setSelectedTier(Number(value))}
            menuWidthClass="w-56"
          />
          <button
            type="button"
            onClick={() => setUpgradePoints((points) => points + selectedTier)}
            className="cursor-pointer rounded-menu bg-accent px-4 py-2.5 font-bold text-canvas transition-colors duration-100 hover:bg-accent-bright"
          >
            {pt.claim} {milestone === "mid" ? pt.midSeason : pt.endSeason} (+
            {selectedTier} {pt.points})
          </button>
        </section>
      </div>

      <section className={`${panel} lg:col-span-7`}>
        <div className="mb-3 flex items-center justify-between">
          <h2 className={heading}>{pt.attributesTitle}</h2>
          <span className="text-xs font-semibold tabular-nums text-ink-muted">
            {pt.available}: {upgradePoints} {pt.points}
          </span>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {Object.entries(attrs).map(([key, value]) => (
            <div
              key={key}
              className="rounded-menu border border-hairline bg-elevated px-3 py-2 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-ink">{profileLabel(key)}</span>
                <span className="flex items-center gap-2">
                  <span className="font-extrabold tabular-nums text-accent-bright">
                    {value}/20
                  </span>
                  <button
                    type="button"
                    aria-label={`+1 ${profileLabel(key)}`}
                    disabled={upgradePoints <= 0 || value >= 20}
                    onClick={() => handleUpgrade(key)}
                    className="size-6 cursor-pointer rounded border border-hairline bg-surface font-bold text-ink hover:border-accent disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    +
                  </button>
                </span>
              </div>
              <div aria-hidden="true" className="mt-2 flex gap-px">
                {Array.from({ length: 20 }, (_, index) => (
                  <span
                    key={index}
                    className={`h-1 flex-1 ${
                      index < value ? "bg-accent" : "bg-hairline"
                    }`}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>

        <h2 className={`${heading} mb-3 mt-4 border-t border-hairline pt-4`}>
          {pt.personalityTitle}
        </h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {Object.entries(manager.personality).map(([key, value]) => (
            <div
              key={key}
              className="rounded-menu border border-hairline bg-elevated px-3 py-2"
            >
              <span className="block text-[11px] text-ink-muted">
                {profileLabel(key)}
              </span>
              <span className="text-lg font-extrabold tabular-nums text-ink">
                {value}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
