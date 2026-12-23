import { useEffect, useState } from "react";
import "./intro.css";

interface IntroScreenProps {
  onComplete: () => void;
  durationMs?: number;
}

export function IntroScreen({ onComplete, durationMs = 6000 }: IntroScreenProps) {
  const [elapsedMs, setElapsedMs] = useState(0);

  useEffect(() => {
    const start = performance.now();
    const interval = window.setInterval(() => {
      const next = performance.now() - start;
      if (next >= durationMs) {
        setElapsedMs(durationMs);
        window.clearInterval(interval);
        onComplete();
      } else {
        setElapsedMs(next);
      }
    }, 50);

    return () => window.clearInterval(interval);
  }, [durationMs, onComplete]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.code === "Space" || event.code === "Escape" || event.code === "Enter") {
        event.preventDefault();
        onComplete();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onComplete]);

  const progressPct = Math.min(100, (elapsedMs / durationMs) * 100);
  const remainingSec = Math.max(0, Math.ceil((durationMs - elapsedMs) / 1000));

  return (
    <main className="intro-root">
      <header className="intro-topbar mono">
        <span>MATCHDAY ENGINE // RUST CORE</span>
        <span className="tabular">BUILD 0.1.0-PROTOTYPE</span>
      </header>

      <section className="intro-center" aria-label="Game Intro">
        <div className="intro-pitch-mark">
          <svg width="128" height="80" viewBox="0 0 128 80" fill="none" aria-hidden="true">
            <rect x="4" y="4" width="120" height="72" stroke="#2D3A34" strokeWidth="1.5" />
            <line x1="64" y1="4" x2="64" y2="76" stroke="#2D3A34" strokeWidth="1.5" />
            <circle cx="64" cy="40" r="12" stroke="#10B981" strokeWidth="1.5" />
            <circle cx="64" cy="40" r="2" fill="#34D399" />
            <rect x="4" y="22" width="16" height="36" stroke="#2D3A34" strokeWidth="1.5" />
            <rect x="108" y="22" width="16" height="36" stroke="#2D3A34" strokeWidth="1.5" />
          </svg>
        </div>

        <div className="intro-title-block">
          <span className="intro-kicker">TACTICAL FOOTBALL SIMULATION</span>
          <h1 className="intro-title">Matchday Manager</h1>
          <p className="intro-subtitle">Offline Deterministic Club &amp; Match Engine</p>
        </div>
      </section>

      <footer className="intro-bottombar">
        <div className="intro-progress-track">
          <div className="intro-progress-fill" style={{ width: `${progressPct}%` }} />
        </div>
        <div className="intro-footer-meta">
          <span className="mono tabular">INITIALIZING WORKSPACE... {remainingSec}s</span>
          <button type="button" className="intro-skip-btn" onClick={onComplete}>
            Skip [Space]
          </button>
        </div>
      </footer>
    </main>
  );
}
