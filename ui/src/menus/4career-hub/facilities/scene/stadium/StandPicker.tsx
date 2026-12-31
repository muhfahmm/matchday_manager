import { AVERAGE_ATTENDANCE, MAX_LEVEL, STAND_NAMES } from "./stadiumModel";

interface StandPickerProps {
  standIndex: number;
  level: number;
  capacities: number[];
  onStep: (step: number) => void;
  onLevel: (level: number) => void;
  onExit: () => void;
  // Opsional: bila diisi, kompas mini bisa diklik untuk melompat langsung ke tribun tertentu.
  onJump?: (index: number) => void;
}

const HIDE_IN_TOP = "[.hub:has([data-view=top])_&]:hidden";
const glass = "border border-white/15 bg-navy/60 shadow-lg backdrop-blur-md";
const arrow = `grid h-12 w-12 flex-none place-items-center rounded-full text-3xl leading-none transition-colors hover:bg-navy focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal disabled:opacity-40 ${glass}`;
const stepButton = `grid h-11 w-11 flex-none place-items-center rounded-full text-lg leading-none transition-colors hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal disabled:opacity-40 bg-white/10`;
const tooltip = "pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 whitespace-nowrap rounded-md bg-black/90 px-2 py-1 text-[11px] font-semibold opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100";
const textShadow = "[text-shadow:0_1px_2px_rgb(0_0_0/0.65)]";

// Letak tribun di kompas mini (utara di atas) mengikuti urutan STAND_NAMES.
const COMPASS = [
  { short: "U", x: 60, y: 10 },
  { short: "TL", x: 96, y: 18 },
  { short: "T", x: 108, y: 44 },
  { short: "TG", x: 96, y: 70 },
  { short: "S", x: 60, y: 78 },
  { short: "BD", x: 24, y: 70 },
  { short: "B", x: 12, y: 44 },
  { short: "BL", x: 24, y: 18 },
];

function StandCompass({ standIndex, onJump }: { standIndex: number; onJump?: (index: number) => void }) {
  const active = COMPASS[standIndex];
  return (
    <svg
      viewBox="0 0 120 88"
      role="img"
      aria-label={`Peta mini: tribun ${STAND_NAMES[standIndex]} aktif`}
      className={`h-[4.5rem] w-24 rounded-xl ${glass} ${onJump ? "pointer-events-auto" : "pointer-events-none"}`}
    >
      <rect x="36" y="27" width="48" height="34" rx="3" fill="#2f6b30" opacity="0.85" />
      <line x1="60" y1="27" x2="60" y2="61" stroke="#e8efe8" strokeWidth="0.8" />
      <circle cx="60" cy="44" r="6" fill="none" stroke="#e8efe8" strokeWidth="0.8" />
      <line x1="60" y1="44" x2={active.x} y2={active.y} stroke="#2fd3ac" strokeWidth="1.2" strokeDasharray="3 2" opacity="0.8" />
      {COMPASS.map(({ short, x, y }, index) => {
        const isActive = index === standIndex;
        return (
          <g
            key={short}
            role={onJump ? "button" : undefined}
            tabIndex={onJump ? 0 : undefined}
            aria-label={onJump ? `Pindah ke tribun ${STAND_NAMES[index]}` : undefined}
            className={onJump ? "cursor-pointer" : undefined}
            onClick={onJump ? () => onJump(index) : undefined}
            onKeyDown={onJump ? (event) => { if (event.key === "Enter" || event.key === " ") onJump(index); } : undefined}
          >
            <rect x={x - 11} y={y - 6.5} width="22" height="13" rx="4" fill={isActive ? "#2fd3ac" : "rgba(255,255,255,0.16)"} />
            <text x={x} y={y + 3.2} textAnchor="middle" fontSize="8.5" fontWeight="800" fill={isActive ? "#0d1424" : "#ffffff"}>{short}</text>
          </g>
        );
      })}
    </svg>
  );
}

export default function StandPicker({ standIndex, level, capacities, onStep, onLevel, onExit, onJump }: StandPickerProps) {
  const format = (value: number) => value.toLocaleString("id-ID");
  const standName = STAND_NAMES[standIndex];
  const previousName = STAND_NAMES[(standIndex + STAND_NAMES.length - 1) % STAND_NAMES.length];
  const nextName = STAND_NAMES[(standIndex + 1) % STAND_NAMES.length];
  const standCapacity = capacities[standIndex] ?? 0;
  const total = capacities.reduce((sum, seats) => sum + seats, 0);
  const share = total ? Math.round((standCapacity / total) * 100) : 0;
  const occupancy = total ? Math.round((AVERAGE_ATTENDANCE / total) * 100) : 0;
  // Pendapatan dan penggemar adalah data contoh.
  const stats: { icon: string; label: string; value: string; note?: string }[] = [
    { icon: "\u2194", label: `Kapasitas ${standName}`, value: format(standCapacity), note: `${share}% dari total` },
    { icon: "\u2725", label: "Total Kapasitas", value: format(total), note: "Seluruh tribun" },
    { icon: "$", label: "Pendapatan Semusim", value: "$12,16J" },
    { icon: "\u265B", label: "Basis Penggemar", value: "52.150", note: "Maks 132.305" },
    { icon: "\u263B", label: "Penonton Rata-rata", value: format(AVERAGE_ATTENDANCE), note: `${occupancy}% terisi` },
  ];

  return (
    <>
      <div className={`absolute top-[34%] left-4 z-[4] flex flex-col items-center gap-1 ${HIDE_IN_TOP}`}>
        <button type="button" className={arrow} onClick={() => onStep(-1)} aria-label={`Tribun sebelumnya: ${previousName}`} title={`Tribun sebelumnya: ${previousName}`}>&#8249;</button>
        <span className={`text-[10px] font-bold ${textShadow}`}>{previousName}</span>
      </div>
      <div className={`absolute top-[34%] right-4 z-[4] flex flex-col items-center gap-1 ${HIDE_IN_TOP}`}>
        <button type="button" className={arrow} onClick={() => onStep(1)} aria-label={`Tribun berikutnya: ${nextName}`} title={`Tribun berikutnya: ${nextName}`}>&#8250;</button>
        <span className={`text-[10px] font-bold ${textShadow}`}>{nextName}</span>
      </div>

      <div className="absolute top-[9rem] left-3 z-[4]">
        <StandCompass standIndex={standIndex} onJump={onJump} />
      </div>

      <section aria-label="Informasi tribun" className="pointer-events-none absolute inset-x-0 bottom-0 z-[4] bg-gradient-to-t from-black/95 via-black/70 to-transparent px-3 pt-20 pb-3 sm:px-4">
        <dl className={`pointer-events-auto m-0 mb-3 flex snap-x gap-2 overflow-x-auto text-left ${HIDE_IN_TOP}`}>
          {stats.map(({ icon, label, value, note }) => (
            <div key={label} className={`min-w-[8.75rem] flex-1 snap-start rounded-xl px-3 py-2 ${glass} ${textShadow}`}>
              <div className="flex items-center gap-2">
                <span aria-hidden="true" className="grid h-7 w-7 flex-none place-items-center rounded-full bg-teal/20 text-sm text-teal">{icon}</span>
                <dt className="text-[10px] font-bold leading-tight text-white/80">{label}</dt>
              </div>
              <dd className="m-0 mt-1 text-base font-extrabold tabular-nums">{value}</dd>
              {note && <p className="m-0 text-[10px] text-white/60">{note}</p>}
            </div>
          ))}
        </dl>

        <div className={`pointer-events-auto flex items-center gap-3 rounded-2xl p-2 ${glass}`}>
          <div className="group relative flex-none">
            <button type="button" className={stepButton} onClick={() => onLevel(level - 1)} disabled={level <= 1} aria-label={`Turunkan level tribun ${standName}`}>
              <span aria-hidden="true">&#9660;</span>
            </button>
            <span role="tooltip" className={tooltip}>{level <= 1 ? "Level minimum" : `Turunkan level tribun ${standName}`}</span>
          </div>
          <div className="min-w-0 flex-1 text-center">
            <p className="m-0 text-[10px] font-semibold text-white/70">Level tribun (upgrade)</p>
            <strong aria-live="polite" className="text-sm">
              {standName} · Level {level}{level >= MAX_LEVEL ? " (Maks)" : ""}
            </strong>
            <div
              className="mx-auto mt-1.5 flex max-w-sm gap-0.5"
              role="progressbar"
              aria-label={`Level tribun ${standName}`}
              aria-valuemin={1}
              aria-valuemax={MAX_LEVEL}
              aria-valuenow={level}
            >
              {Array.from({ length: MAX_LEVEL }, (_, step) => (
                <span key={step} className={`h-1.5 flex-1 rounded-sm ${step < level ? "bg-teal" : "bg-white/20"}`} />
              ))}
            </div>
          </div>
          <div className="group relative flex-none">
            <button type="button" className={stepButton} onClick={() => onLevel(level + 1)} disabled={level >= MAX_LEVEL} aria-label={`Naikkan level tribun ${standName}`}>
              <span aria-hidden="true">&#9650;</span>
            </button>
            <span role="tooltip" className={tooltip}>{level >= MAX_LEVEL ? "Level maksimum" : `Naikkan level tribun ${standName}`}</span>
          </div>
          <button type="button" className="flex-none rounded-lg bg-white/15 px-3 py-2 text-xs font-bold transition-colors hover:bg-white/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal" onClick={onExit}>Keluar</button>
        </div>
      </section>
    </>
  );
}