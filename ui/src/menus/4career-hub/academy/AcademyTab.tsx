import { useState } from "react";
import { useTranslation } from "../../../i18n/useTranslation";
import { BackButton, HubGrid } from "../shared/HubCards";
import { YouthTournamentView } from "./youth_tournament/YouthTournamentView";
import { YouthSquadView } from "./youth_squad/YouthSquadView";
import { YouthScoutsView } from "./youth_scouts/YouthScoutsView";
import { YouthDevelopmentView } from "./youth_development/YouthDevelopmentView";

type AcademySection =
  | "hub"
  | "tournament"
  | "squad"
  | "scouts"
  | "development";

export function AcademyTab() {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const [section, setSection] = useState<AcademySection>("hub");

  if (section !== "hub") {
    return (
      <div className="flex flex-col gap-3">
        <BackButton label={t.academy ?? "Academy"} onClick={() => setSection("hub")} />
        {section === "tournament" && <YouthTournamentView />}
        {section === "squad" && <YouthSquadView />}
        {section === "scouts" && <YouthScoutsView />}
        {section === "development" && <YouthDevelopmentView />}
      </div>
    );
  }

  return (
    <HubGrid<Exclude<AcademySection, "hub">>
      onOpen={setSection}
      cards={[
        {
          id: "tournament",
          title: t.acadTournament ?? "Youth Tournament",
          tag: t.preSeasonCup ?? "Pre-Season Cup",
          desc: t.noActiveFixture ?? "No Active Fixture",
          action: t.openTournament ?? "Open Tournament",
        },
        {
          id: "squad",
          title: t.acadSquad ?? "Youth Squad",
          tag: t.highestPotential ?? "Highest Potential",
          desc: "0 Prospects",
          action: t.openYouthSquad ?? "Open Youth Squad",
        },
        {
          id: "scouts",
          title: t.acadScouts ?? "Youth Scouts",
          tag: t.available ?? "Available",
          desc: "0 / 3 Youth Scouts Active",
          action: t.openYouthScouts ?? "Open Youth Scouts",
        },
        {
          id: "development",
          title: t.acadDevelopment ?? "Youth Development Plan",
          tag: t.growthEta ?? "Growth & ETA",
          desc: t.trackGrowth ?? "Track Individual Growth Plans",
          action: t.openDevelopment ?? "Open Development",
        },
      ]}
    />
  );
}
