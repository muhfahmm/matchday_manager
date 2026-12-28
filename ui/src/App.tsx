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
import { resetCareerMatchData } from "./menus/4career-hub/office/fixtures/fixturesData";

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
    saveId?: string;
  } | null>(null);
  const [creatingSave, setCreatingSave] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const handleManagerConfirm = async (manager: CustomManagerProfile) => {
    if (!activeCareer) return;
    const api = window.matchdayApi;
    if (!api?.createCareerSave) {
      setSaveError("Database bridge unavailable; career save could not be created.");
      return;
    }

    setCreatingSave(true);
    setSaveError(null);
    try {
      const { saveId } = await api.createCareerSave({
        clubId: activeCareer.team.id,
        managerName: "Manager",
        gameDate: activeCareer.startDate,
        seed: manager.seed,
      });
      setActiveCareer({ ...activeCareer, manager, saveId });
      setRoute("career-hub");
    } catch (error: unknown) {
      setSaveError(
        error instanceof Error ? error.message : "Career save could not be created."
      );
    } finally {
      setCreatingSave(false);
    }
  };

  if (route === "intro") {
    return <IntroScreen onComplete={() => setRoute("main-menu")} durationMs={6000} />;
  }

  if (route === "team-picker") {
    return (
      <TeamPickerScreen
        onBack={() => setRoute("main-menu")}
        onConfirmTeam={(team, startDate) => {
          setActiveCareer({ team, startDate });
          setSaveError(null);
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
        onConfirm={handleManagerConfirm}
        saving={creatingSave}
        saveError={saveError}
      />
    );
  }

  if (route === "career-hub" && activeCareer?.saveId) {
    return (
      <CareerHubScreen
        team={activeCareer.team}
        startDate={activeCareer.startDate}
        saveId={activeCareer.saveId}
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
      onStartNewCareer={() => {
        resetCareerMatchData();
        setActiveCareer(null);
        setRoute("team-picker");
      }}
      onOpenPreferences={() => {
        setPrefReturnRoute("main-menu");
        setRoute("preference");
      }}
    />
  );
}
