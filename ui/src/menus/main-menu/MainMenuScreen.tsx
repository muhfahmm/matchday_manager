import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import "./main-menu.css";

export function MainMenuScreen() {
  const [statusMessage, setStatusMessage] = useState<string>(
    "Ready. Select an action from the left rail."
  );

  const handlePlay = () => {
    setStatusMessage("PLAY selected — New Career flow will be mounted here.");
  };

  const handleLoadGame = () => {
    setStatusMessage("LOAD GAME selected — SQLite save browser will be mounted here.");
  };

  const handleSetting = () => {
    setStatusMessage("SETTING selected — Audio, display & language preferences.");
  };

  const handleExit = async () => {
    try {
      await invoke("exit_app");
    } catch {
      setStatusMessage("EXIT requested (desktop window closes in Tauri .exe build).");
    }
  };

  return (
    <div className="main-menu-root">
      <aside className="main-menu-rail" aria-label="Main Menu">
        <div>
          <div className="main-menu-brand">
            <span className="main-menu-brand-tag">TACTICAL EDITION</span>
            <h1 className="main-menu-brand-title">Matchday Manager</h1>
          </div>

          <nav className="main-menu-nav">
            <button type="button" className="main-menu-item is-primary" onClick={handlePlay}>
              <span>Play</span>
              <span className="main-menu-shortcut">[1]</span>
            </button>
            <button type="button" className="main-menu-item" onClick={handleLoadGame}>
              <span>Load Game</span>
              <span className="main-menu-shortcut">[2]</span>
            </button>
            <button type="button" className="main-menu-item" onClick={handleSetting}>
              <span>Setting</span>
              <span className="main-menu-shortcut">[3]</span>
            </button>
            <button type="button" className="main-menu-item is-exit" onClick={handleExit}>
              <span>Exit</span>
              <span className="main-menu-shortcut">[ESC]</span>
            </button>
          </nav>
        </div>

        <div className="main-menu-meta tabular">
          <span>CORE v0.1.0</span>
          <span>OFFLINE // READY</span>
        </div>
      </aside>

      <main className="main-menu-stage">
        <header className="stage-header">
          <span>WORKSPACE // MAIN MENU</span>
          <span className="tabular">TAURI 2 + RUST + REACT</span>
        </header>

        <section className="stage-pitch-board">
          <span className="stage-board-title">Tactical Pitch &amp; Broadcast</span>
          <p className="stage-board-copy">
            Prototype shell for Matchday Manager. Simulation, club AI, and persistence run
            in the Rust backend; TypeScript + React renders the tactical workspace.
          </p>
          <div className="stage-status-bar">
            <span>STATUS</span>
            <span>{statusMessage}</span>
          </div>
        </section>

        <footer className="stage-header">
          <span>DETERMINISTIC SEED ENGINE</span>
          <span className="tabular">60 FPS UI / 0.25s TICK</span>
        </footer>
      </main>
    </div>
  );
}
