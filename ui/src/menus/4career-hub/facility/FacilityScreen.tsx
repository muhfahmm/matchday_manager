import { useCallback, useEffect, useRef, useState } from "react";
import ClubScene from "./ClubScene";
import { ZONES, type ZoneId } from "./Zones";
import StandPicker from "./stadium/StandPicker";
import StadiumView from "./stadium/StadiumView";
import { MAX_LEVEL, STAND_NAMES } from "./stadium/stadiumModel";
import { DEFAULT_ROOF_STYLE, type RoofStyleId } from "./stadium/roofModel";

interface FacilityScreenProps {
  clubName: string;
  onExit: () => void;
}

const RESOURCES = [["Tiket", "9"], ["Emas", "160"], ["Dana", "$23,41J"]];

export default function FacilityScreen({
  clubName,
  onExit,
}: FacilityScreenProps) {
  const [activeId, setActiveId] = useState<ZoneId | null>(null);
  const [arrivedId, setArrivedId] = useState<ZoneId | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const [isExiting, setIsExiting] = useState(false);
  const [exitTarget, setExitTarget] = useState<ZoneId | null>(null);
  const [standIndex, setStandIndex] = useState(0);
  const [levels, setLevels] = useState(() => STAND_NAMES.map(() => MAX_LEVEL));
  const [roofStyle, setRoofStyle] = useState<RoofStyleId>(DEFAULT_ROOF_STYLE);
  const [capacities, setCapacities] = useState<number[]>([]);
  const markerRefs = useRef<Partial<Record<ZoneId, HTMLButtonElement>>>({});

  const isInside = activeId === "stadium" && !hasFailed;
  const activeZone = ZONES.find((zone) => zone.id === activeId);
  const showOverview = useCallback(() => setActiveId(null), []);
  const handleFail = useCallback(() => setHasFailed(true), []);
  const requestExit = useCallback(
    (target: ZoneId | null = null) => {
      if (activeId === "stadium" && !hasFailed) {
        if (isExiting) return;
        setExitTarget(target);
        setIsExiting(true);
        return;
      }
      setActiveId(target);
    },
    [activeId, hasFailed, isExiting],
  );
  const finishExit = useCallback(() => {
    setActiveId(exitTarget);
    setArrivedId(null);
    setIsExiting(false);
  }, [exitTarget]);
  const stepStand = useCallback((step: number) => {
    setStandIndex(
      (index) => (index + step + STAND_NAMES.length) % STAND_NAMES.length,
    );
  }, []);
  const cycleZone = useCallback((step: number) => {
    setActiveId((current) => {
      const index = ZONES.findIndex((zone) => zone.id === current);
      const start = index === -1 && step < 0 ? 0 : index;
      return ZONES[(start + step + ZONES.length) % ZONES.length].id;
    });
  }, []);
  const handleNext = useCallback(() => {
    if (!isInside) {
      cycleZone(1);
      return;
    }
    const index = ZONES.findIndex((zone) => zone.id === activeId);
    requestExit(ZONES[(index + 1 + ZONES.length) % ZONES.length].id);
  }, [activeId, cycleZone, isInside, requestExit]);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === "Escape") requestExit();
      const step =
        event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
      if (step) (isInside ? stepStand : cycleZone)(step);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isInside, stepStand, cycleZone, requestExit]);

  return (
    <main className={`hub ${hasFailed ? "is-flat" : ""}`}>
      {isInside && (
        <StadiumView
          standIndex={standIndex}
          levels={levels}
          roofStyle={roofStyle}
          isExiting={isExiting}
          onRoofStyleChange={setRoofStyle}
          onCapacities={setCapacities}
          onExitComplete={finishExit}
          onFail={handleFail}
          onSelect={requestExit}
        />
      )}
      {!isInside && !hasFailed && (
        <ClubScene
          activeId={activeId}
          levels={levels}
          roofStyle={roofStyle}
          markerRefs={markerRefs}
          onArrive={setArrivedId}
          onFail={handleFail}
          onReset={showOverview}
        />
      )}

      <header className="top-bar">
        <button
          type="button"
          className="icon-button text-2xl"
          onClick={() => (activeId === null ? onExit() : requestExit())}
          aria-label={
            activeId === null ? "Kembali ke karier" : "Kembali ke kawasan"
          }
        >
          &#8249;
        </button>
        <strong className="club-name">{clubName}</strong>
        <dl className="resources">
          {RESOURCES.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <button type="button" className="next-button" onClick={handleNext}>
          Lanjutkan &#8250;
        </button>
      </header>

      {!isInside && (
        <nav aria-label="Fasilitas klub" className="markers">
          {ZONES.map((zone) => (
            <button
              type="button"
              key={zone.id}
              ref={(node) => {
                if (node) markerRefs.current[zone.id] = node;
                else delete markerRefs.current[zone.id];
              }}
              className={`marker ${zone.id === activeId ? "active" : ""}`}
              onClick={() => setActiveId(zone.id)}
            >
              <span className="marker-text">
                {zone.label}
                <em>{zone.metric}</em>
              </span>
              <span className="badge">{zone.badge}</span>
            </button>
          ))}
        </nav>
      )}

      {isInside && !isExiting && (
        <StandPicker
          standIndex={standIndex}
          level={levels[standIndex]}
          capacities={capacities}
          onStep={stepStand}
          onLevel={(level) =>
            setLevels((current) =>
              current.map((value, index) =>
                index === standIndex ? level : value,
              ),
            )
          }
          onExit={() => requestExit()}
        />
      )}

      {!isInside && activeZone && (arrivedId === activeId || hasFailed) && (
        <aside className="drawer" aria-live="polite">
          <h1>{activeZone.label}</h1>
          <p>{activeZone.description}</p>
          <button type="button" onClick={showOverview}>
            Kembali ke kawasan
          </button>
        </aside>
      )}
    </main>
  );
}
