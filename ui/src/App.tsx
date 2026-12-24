import { useState } from "react";
import { IntroScreen } from "./menus/0intro/IntroScreen";
import { MainMenuScreen } from "./menus/1starting-menu/MainMenuScreen";
import { TeamPickerScreen, type TeamOption } from "./menus/2team-picker/TeamPickerScreen";
import { PreferenceScreen } from "./menus/preference/PreferenceScreen";
import { CareerHubScreen } from "./menus/4career-hub/CareerHubScreen";
import {
  CustomManagerScreen,
  type CustomManagerProfile,
} from "./menus/3custom-manager/CustomManagerScreen";

type MenuRoute =
  | "intro"
  | "main-menu"
  | "team-picker"
  | "custom-manager"
  | "preference"
  | "career-hub";

export function App() {
  const [route, setRoute] = useState<MenuRoute>("intro");
  const [prefReturnRoute, setPrefReturnRoute] = useState<MenuRoute>("main-menu");
  const [activeCareer, setActiveCareer] = useState<{
    team: TeamOption;
    startDate: string;
    manager?: CustomManagerProfile;
  } | null>(null);

  if (route === "intro") {
    return <IntroScreen onComplete={() => setRoute("main-menu")} durationMs={6000} />;
  }

  if (route === "team-picker") {
    return (
      <TeamPickerScreen
        onBack={() => setRoute("main-menu")}
        onConfirmTeam={(team, startDate) => {
          setActiveCareer({ team, startDate });
          setRoute("custom-manager");
        }}
      />
    );
  }

  if (route === "custom-manager" && activeCareer) {
    return (
      <CustomManagerScreen
        clubName={activeCareer.team.club_name}
        onBack={() => setRoute("team-picker")}
        onConfirm={(manager) => {
          setActiveCareer((prev) => (prev ? { ...prev, manager } : prev));
          setRoute("career-hub");
        }}
      />
    );
  }

  if (route === "career-hub" && activeCareer) {
    return (
      <CareerHubScreen
        team={activeCareer.team}
        startDate={activeCareer.startDate}
        manager={activeCareer.manager}
        onOpenPreferences={() => {
          setPrefReturnRoute("career-hub");
          setRoute("preference");
        }}
        onExitToMenu={() => setRoute("main-menu")}
      />
    );
  }

  if (route === "preference") {
    return <PreferenceScreen onBack={() => setRoute(prefReturnRoute)} />;
  }

  return (
    <MainMenuScreen
      onStartNewCareer={() => setRoute("team-picker")}
      onOpenPreferences={() => {
        setPrefReturnRoute("main-menu");
        setRoute("preference");
      }}
    />
  );
}
