// Sumber tunggal konfigurasi atap. Tidak berisi JSX maupun objek Three.js.

// Atap mulai dibangun pada tribun dengan level ini (aturan lama, tidak berubah).
export const ROOF_MIN_LEVEL = 5;

export const ROOF_STYLE_IDS = ["open", "membrane", "translucent", "solid"] as const;
export type RoofStyleId = (typeof ROOF_STYLE_IDS)[number];

export interface RoofStyle {
  id: RoofStyleId;
  label: string;
  description: string;
  // Dipakai di UI: apakah desain ini bisa dipilih.
  available: boolean;
  // false = tanpa atap sama sekali: tidak ada lembaran, rangka baja, tiang, maupun lampu atap.
  sheet: boolean;
  // Warna isi dan garis rangka panel pada tekstur atap (CSS color).
  fill: string;
  line: string;
  lineWidth: number;
  // Parameter material.
  opacity: number;
  transparent: boolean;
  alphaTest: number;
  // Warna lapisan pada swatch CSS di panel; null berarti langit terlihat penuh.
  swatch: string | null;
}

export const ROOF_STYLES: readonly RoofStyle[] = [
  {
    id: "open",
    label: "Tanpa atap",
    description: "Langit terbuka, tanpa lembaran maupun rangka atap.",
    available: true,
    sheet: false,
    fill: "rgba(0,0,0,0)",
    line: "rgba(0,0,0,0)",
    lineWidth: 0,
    opacity: 1,
    transparent: true,
    alphaTest: 0.2,
    swatch: null,
  },
  {
    id: "membrane",
    label: "Membran",
    description: "Selaput semi-transparan. Tampilan bawaan stadion.",
    available: true,
    sheet: true,
    fill: "rgba(24,31,50,0.3)",
    line: "#1b2233",
    lineWidth: 14,
    opacity: 1,
    transparent: true,
    alphaTest: 0.2,
    swatch: "rgba(24,31,50,0.45)",
  },
  {
    id: "translucent",
    label: "Panel tembus cahaya",
    description: "Panel terang yang meneruskan cahaya siang.",
    available: true,
    sheet: true,
    fill: "rgba(214,232,245,0.24)",
    line: "rgba(236,246,255,0.95)",
    lineWidth: 6,
    opacity: 0.75,
    transparent: true,
    // Rendah agar isi panel (alfa efektif ~0,18) tidak terbuang.
    alphaTest: 0.05,
    swatch: "rgba(214,232,245,0.55)",
  },
  {
    id: "solid",
    label: "Panel solid",
    description: "Penutup buram yang menaungi seluruh tribun.",
    available: true,
    sheet: true,
    fill: "#4a5470",
    line: "#2b3550",
    lineWidth: 6,
    opacity: 1,
    transparent: false,
    alphaTest: 0.2,
    swatch: "#4a5470",
  },
];

// Gaya awal: paling dekat dengan tampilan atap sebelumnya.
export const DEFAULT_ROOF_STYLE: RoofStyleId = "membrane";

export function isRoofStyleId(value: unknown): value is RoofStyleId {
  return typeof value === "string" && (ROOF_STYLE_IDS as readonly string[]).includes(value);
}

// ID tidak dikenal selalu jatuh ke gaya awal sehingga builder tidak pernah menerima konfigurasi liar.
export function getRoofStyle(id: unknown): RoofStyle {
  const found = ROOF_STYLES.find((style) => style.id === id);
  return found ?? (ROOF_STYLES.find((style) => style.id === DEFAULT_ROOF_STYLE) as RoofStyle);
}