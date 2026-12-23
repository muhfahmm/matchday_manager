import { useState } from "react";
import { IntroScreen } from "./menus/intro/IntroScreen";
import { MainMenuScreen } from "./menus/main-menu/MainMenuScreen";

type MenuRoute = "intro" | "main-menu";

export function App() {
  const [route, setRoute] = useState<MenuRoute>("intro");

  if (route === "intro") {
    return <IntroScreen onComplete={() => setRoute("main-menu")} durationMs={6000} />;
  }

  return <MainMenuScreen />;
}
