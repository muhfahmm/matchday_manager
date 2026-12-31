export type Archetype = "courtyard" | "slab" | "tower";
export type ApartmentDensity = "hidden" | "light" | "full";

export interface Volume { x: number; z: number; w: number; d: number; floors: number }
export interface Design { facade: string; floorHeight: number; volumes: Volume[] }
export interface Footprint { id: string; x: number; z: number; halfW: number; halfD: number }
export interface Parcel extends Footprint { base: number; rotation: number; type: Archetype; core: boolean }

// Koordinat lokal: sisi depan menghadap +Z (ke arah jalan)
export const DESIGNS: Record<Archetype, Design> = {
  courtyard: { facade: "#d3ccbd", floorHeight: 0.56, volumes: [
    { x: 0, z: -0.6, w: 3.4, d: 1.3, floors: 4 }, { x: -1.05, z: 0.75, w: 1.3, d: 1.4, floors: 3 }] },
  slab: { facade: "#bfc8d0", floorHeight: 0.52, volumes: [
    { x: -0.55, z: -0.2, w: 2.3, d: 1.6, floors: 5 }, { x: 1.25, z: -0.2, w: 1.3, d: 1.6, floors: 3 }] },
  tower: { facade: "#e0e2df", floorHeight: 0.5, volumes: [
    { x: 0, z: -0.3, w: 1.8, d: 1.8, floors: 7 }, { x: 0, z: 0.9, w: 3, d: 0.9, floors: 1 }] },
};

// side +1 = selatan jalan, -1 = utara. roadIndex merujuk jalan horizontal di ROADS.
export interface Row { prefix: string; roadIndex: number; side: 1 | -1; lots: [x: number, type: Archetype, core: boolean][] }

export const ROWS: Row[] = [
  { prefix: "S", roadIndex: 2, side: 1, lots: [
    [-31.5, "slab", false], [-18, "courtyard", false], [-13, "slab", true],
    [-2.6, "courtyard", true], [2.8, "slab", false], [14, "courtyard", true], [19.4, "tower", false]] },
  { prefix: "T", roadIndex: 2, side: -1, lots: [[-31.5, "courtyard", false], [24, "slab", true], [29.5, "tower", false]] },
  { prefix: "E", roadIndex: 1, side: 1, lots: [[24, "courtyard", true], [29.5, "slab", false]] },
];