interface PitchLinesProps {
  className?: string;
}

/**
 * Garis lapangan sepak bola realistis (skala FIFA 105 x 68 m):
 * garis tepi, garis tengah, lingkaran kickoff, kotak penalti 16,5 m,
 * kotak gawang 5,5 m, titik & busur penalti, lingkaran sepak pojok, dan gawang.
 */
export function PitchLines({ className = "" }: PitchLinesProps) {
  const stripes = Array.from({ length: 10 }, (_, i) => i);

  return (
    <g className={className} fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth={0.28}>
      {stripes.map((i) => (
        <rect
          key={i}
          x={i * 10.5}
          y={0}
          width={10.5}
          height={68}
          fill={i % 2 === 0 ? "rgba(255,255,255,0.045)" : "rgba(0,0,0,0.045)"}
          stroke="none"
        />
      ))}

      {/* Garis tepi */}
      <rect x={0} y={0} width={105} height={68} />
      {/* Garis tengah + lingkaran kickoff */}
      <line x1={52.5} y1={0} x2={52.5} y2={68} />
      <circle cx={52.5} cy={34} r={9.15} />
      <circle cx={52.5} cy={34} r={0.45} fill="rgba(255,255,255,0.9)" stroke="none" />

      {/* Kotak penalti kiri & kanan */}
      <rect x={0} y={13.84} width={16.5} height={40.32} />
      <rect x={88.5} y={13.84} width={16.5} height={40.32} />
      {/* Kotak gawang */}
      <rect x={0} y={24.84} width={5.5} height={18.32} />
      <rect x={99.5} y={24.84} width={5.5} height={18.32} />
      {/* Titik penalti */}
      <circle cx={11} cy={34} r={0.4} fill="rgba(255,255,255,0.9)" stroke="none" />
      <circle cx={94} cy={34} r={0.4} fill="rgba(255,255,255,0.9)" stroke="none" />
      {/* Busur penalti */}
      <path d="M16.5 26.688 A9.15 9.15 0 0 1 16.5 41.312" />
      <path d="M88.5 26.688 A9.15 9.15 0 0 0 88.5 41.312" />
      {/* Lingkaran sepak pojok */}
      <path d="M0 1 A1 1 0 0 0 1 0" />
      <path d="M104 0 A1 1 0 0 0 105 1" />
      <path d="M1 68 A1 1 0 0 0 0 67" />
      <path d="M105 67 A1 1 0 0 0 104 68" />
      {/* Gawang */}
      <rect x={-2} y={30.34} width={2} height={7.32} strokeWidth={0.22} />
      <rect x={105} y={30.34} width={2} height={7.32} strokeWidth={0.22} />
    </g>
  );
}
