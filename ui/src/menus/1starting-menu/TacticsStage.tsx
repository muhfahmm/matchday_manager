import { useState, type CSSProperties, type PointerEvent } from "react";

// [nomor, posisi, x%, y%] — gawang sendiri di bawah
type Spot = [number, string, number, number];
type StageStyle = CSSProperties & { "--turn": string; "--lean": string };
type PlayerStyle = CSSProperties & { "--x": string; "--y": string };

const FORMATIONS: Record<string, Spot[]> = {
  "4-3-3": [
    [1, "GK", 50, 92], [3, "LB", 14, 71], [4, "CB", 36, 76], [5, "CB", 64, 76], [2, "RB", 86, 71],
    [8, "CM", 28, 52], [6, "DM", 50, 61], [10, "CM", 72, 52],
    [11, "LW", 17, 29], [9, "ST", 50, 19], [7, "RW", 83, 29],
  ],
  "4-4-2": [
    [1, "GK", 50, 92], [3, "LB", 14, 72], [4, "CB", 36, 76], [5, "CB", 64, 76], [2, "RB", 86, 72],
    [11, "LM", 15, 48], [8, "CM", 38, 53], [6, "CM", 62, 53], [7, "RM", 85, 48],
    [9, "ST", 37, 24], [10, "ST", 63, 24],
  ],
  "3-5-2": [
    [1, "GK", 50, 92], [3, "CB", 25, 75], [4, "CB", 50, 79], [5, "CB", 75, 75],
    [11, "WB", 11, 51], [8, "CM", 33, 48], [6, "DM", 50, 61], [10, "CM", 67, 48], [2, "WB", 89, 51],
    [9, "ST", 37, 22], [7, "ST", 63, 22],
  ],
};

const INITIAL_STAGE_STYLE: StageStyle = {
  "--turn": "-18deg",
  "--lean": "54deg",
};

export function TacticsStage() {
  const [formation, setFormation] = useState("4-3-3");

  const tilt = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType !== "mouse") return;
    const bounds = event.currentTarget.getBoundingClientRect();
    if (bounds.width === 0 || bounds.height === 0) return;
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    event.currentTarget.style.setProperty("--turn", `${-18 + x * 14}deg`);
    event.currentTarget.style.setProperty("--lean", `${54 - y * 8}deg`);
  };

  const resetTilt = (event: PointerEvent<HTMLElement>) => {
    event.currentTarget.style.setProperty("--turn", INITIAL_STAGE_STYLE["--turn"]);
    event.currentTarget.style.setProperty("--lean", INITIAL_STAGE_STYLE["--lean"]);
  };

  return (
    <section
      className="relative flex h-[440px] min-h-0 min-w-0 overflow-hidden [container-type:size] [background:radial-gradient(ellipse_70%_45%_at_50%_52%,#17372a,transparent_75%),linear-gradient(var(--color-surface),var(--color-canvas))] md:h-auto"
      aria-label="Formation preview"
      onPointerMove={tilt}
      onPointerLeave={resetTilt}
      style={INITIAL_STAGE_STYLE}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-[10%] left-[4%] h-[85%] w-[26%] [clip-path:polygon(42%_0,58%_0,100%_100%,0_100%)] [background:linear-gradient(color-mix(in_srgb,var(--color-ink)_13%,transparent),transparent)] [transform:rotate(-24deg)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-[10%] right-[4%] h-[85%] w-[26%] [clip-path:polygon(42%_0,58%_0,100%_100%,0_100%)] [background:linear-gradient(color-mix(in_srgb,var(--color-ink)_13%,transparent),transparent)] [transform:rotate(24deg)]"
      />

      <div className="absolute inset-0 grid place-items-center [perspective:1500px]">
        <div className="relative mb-[4cqh] aspect-[68/92] w-[min(58cqw,62cqh,600px)] [transform:rotateX(var(--lean))_rotateZ(var(--turn))] [transform-style:preserve-3d] [transition:transform_0.5s] motion-reduce:transition-none">
          <div className="absolute inset-0 rounded-[6px] bg-canvas shadow-[0_0_80px_30px_rgba(0,0,0,0.6)] [transform:translateZ(-22px)]" />
          <div className="absolute inset-0 rounded-[6px] bg-[repeating-linear-gradient(#1d6b41_0_10%,#185c38_10%_20%)] [transform:translateZ(-1px)] shadow-[0_0_0_1px_rgba(255,255,255,0.12)]" />
          <svg
            className="absolute inset-0 h-full w-full fill-none stroke-white/55 stroke-[0.45]"
            viewBox="0 0 68 105"
            preserveAspectRatio="none"
          >
            <rect x="2" y="2" width="64" height="101" />
            <path d="M2 52.5H66M14 2v16h40V2M25 2v6h18V2M14 103V87h40v16M25 103v-6h18v6M27 18q7 7 14 0M27 87q7-7 14 0" />
            <circle cx="34" cy="52.5" r="9" />
          </svg>

          {FORMATIONS[formation].map(([number, role, x, y], index) => (
            <div
              key={index}
              className="absolute left-[var(--x)] top-[var(--y)] h-0 w-0 [transform-style:preserve-3d] [transition:left_0.7s_cubic-bezier(0.3,0.8,0.2,1),top_0.7s_cubic-bezier(0.3,0.8,0.2,1)] motion-reduce:transition-none"
              style={{ "--x": `${x}%`, "--y": `${y}%` } as PlayerStyle}
            >
              <span className="absolute top-[-8px] left-[-16px] h-4 w-8 rounded-[50%] bg-black/45 blur-[3px]" />
              <span className="absolute bottom-0 left-[-28px] flex w-14 origin-bottom flex-col items-center gap-0.5 [transform:rotateZ(calc(var(--turn)*-1))_rotateX(calc(var(--lean)*-1))] [transition:transform_0.5s] motion-reduce:transition-none">
                <svg
                  viewBox="0 0 40 38"
                  className={`w-[clamp(28px,6.5cqh,46px)] fill-ink drop-shadow-[0_4px_3px_rgba(0,0,0,0.4)] ${
                    number === 1 ? "fill-accent" : ""
                  }`}
                >
                  <path d="M12 3l5 3q3 2 6 0l5-3 10 7-4 8-5-2v19H11V16l-5 2-4-8z" />
                  <text
                    x="20"
                    y="26"
                    className="fill-canvas text-[14px] font-extrabold [font-family:Barlow_Condensed,Bahnschrift,Roboto_Condensed,Arial_Narrow,sans-serif] [text-anchor:middle]"
                  >
                    {number}
                  </text>
                </svg>
                <span className="rounded-[3px] bg-canvas/80 px-1.5 py-px text-[10px] font-bold">
                  {role}
                </span>
              </span>
            </div>
          ))}

          <div className="absolute left-[57%] top-[43%] h-0 w-0 [transform-style:preserve-3d]">
            <span className="absolute top-[-8px] left-[-16px] h-4 w-8 rounded-[50%] bg-black/45 blur-[3px]" />
            <span className="absolute bottom-0 left-[-10px] h-5 w-5 origin-bottom animate-bounce rounded-full bg-[radial-gradient(circle_at_32%_30%,#fff_20%,#cfd8d3_55%,#56645d)] [animation-duration:1.6s] [animation-timing-function:ease-in-out] motion-reduce:animate-none" />
          </div>
        </div>
      </div>

      <div
        className="absolute bottom-5 left-1/2 flex -translate-x-1/2 gap-1 rounded-full border border-hairline bg-canvas/85 p-1"
        role="group"
        aria-label="Formation"
      >
        {Object.keys(FORMATIONS).map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={formation === name}
            onClick={() => setFormation(name)}
            className={`min-h-9 cursor-pointer whitespace-nowrap rounded-full px-[18px] font-[Barlow_Condensed,Bahnschrift,Roboto_Condensed,Arial_Narrow,sans-serif] text-base font-bold transition-colors motion-reduce:transition-none ${
              formation === name
                ? "bg-accent text-canvas"
                : "text-ink-muted hover:text-accent"
            }`}
          >
            {name}
          </button>
        ))}
      </div>
    </section>
  );
}
