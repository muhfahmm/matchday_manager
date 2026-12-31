import { useEffect, useRef } from "react";
import { ROOF_MIN_LEVEL, ROOF_STYLES, type RoofStyleId } from "./roofModel";

interface RoofPickerProps {
  value: RoofStyleId;
  onSelect: (id: RoofStyleId) => void;
  onClose: () => void;
  // Dipakai tombol pembuka untuk aria-controls.
  id?: string;
}

const SKY = "linear-gradient(180deg,#35567f,#b7c8d8)";
const PANEL_LINES = "repeating-linear-gradient(90deg,transparent 0 9px,rgba(255,255,255,0.35) 9px 10px)";

// Pratinjau kecil dibuat murni dengan CSS: langit di belakang, lapisan atap di depan.
function Swatch({ overlay }: { overlay: string | null }) {
  return (
    <span aria-hidden="true" className="relative block h-10 w-14 flex-none overflow-hidden rounded-md border border-white/20" style={{ background: SKY }}>
      {overlay ? (
        <span className="absolute inset-x-0 top-0 h-6 rounded-b-[40%]" style={{ background: overlay }}>
          <span className="absolute inset-0" style={{ background: PANEL_LINES }} />
        </span>
      ) : (
        <span className="absolute inset-x-1 top-1 h-px border-t border-dashed border-white/60" />
      )}
    </span>
  );
}

export default function RoofPicker({ value, onSelect, onClose, id }: RoofPickerProps) {
  const activeRef = useRef<HTMLButtonElement>(null);

  // Fokus awal ke pilihan aktif; Escape menutup panel dari mana pun fokusnya.
  useEffect(() => {
    activeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <section
      id={id}
      role="group"
      aria-label="Desain atap"
      className="absolute top-[17.5rem] right-3 z-[5] max-h-[40%] w-[min(19rem,calc(100%-1.5rem))] overflow-y-auto rounded-2xl border border-white/15 bg-navy/85 p-3 shadow-xl backdrop-blur-md"
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="m-0 text-sm font-extrabold">Desain atap</h2>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg bg-white/15 px-2.5 py-1.5 text-xs font-bold transition-colors hover:bg-white/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal"
        >
          Tutup
        </button>
      </div>
      <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
        {ROOF_STYLES.map((style) => {
          const active = style.id === value;
          return (
            <li key={style.id}>
              <button
                ref={active ? activeRef : undefined}
                type="button"
                aria-pressed={active}
                disabled={!style.available}
                onClick={() => onSelect(style.id)}
                className={`flex w-full items-center gap-3 rounded-xl border p-2 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal disabled:opacity-50 ${
                  active ? "border-teal bg-teal/15" : "border-white/15 bg-white/5 hover:bg-white/10"
                }`}
              >
                <Swatch overlay={style.swatch} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2 text-sm font-bold">
                    {style.label}
                    {active && <span className="rounded bg-teal px-1.5 py-0.5 text-[10px] font-extrabold text-navy">Aktif</span>}
                    {!style.available && <span className="rounded bg-white/20 px-1.5 py-0.5 text-[10px] font-bold">Segera hadir</span>}
                  </span>
                  <span className="block text-[11px] leading-snug text-white/70">{style.description}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="m-0 mt-2 text-[11px] leading-snug text-white/60">
        Pilihan berlaku untuk seluruh stadion. Bagian atap tampil pada tribun level {ROOF_MIN_LEVEL} ke atas dan tidak mengubah kapasitas.
      </p>
    </section>
  );
}