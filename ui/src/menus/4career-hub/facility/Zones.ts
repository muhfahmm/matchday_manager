export type ZoneId = "stadium" | "training" | "academy" | "club" | "scouting";

export interface Zone {
  id: ZoneId;
  label: string;
  metric: string;
  badge: string;
  anchorWorldPos: [number, number, number];
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
  description: string;
  accentColor: string;
  fov: number;
}

const zone = (
  id: ZoneId,
  label: string,
  metric: string,
  badge: string,
  anchorWorldPos: [number, number, number],
  cameraPos: [number, number, number],
  description: string,
  accentColor: string,
): Zone => ({
  id,
  label,
  metric,
  badge,
  anchorWorldPos,
  cameraPos,
  cameraTarget: [anchorWorldPos[0], 1, anchorWorldPos[2]],
  description,
  accentColor,
  fov: 38,
});

export const ZONES: Zone[] = [
  zone("stadium", "Stadion Utama", "48.620", "01", [0, 3.7, -6.2], [13, 15, 19], "Arena pertandingan klub dengan tribun utama, lapangan, dan lampu sorot.", "#2fd3ac"),
  zone("training", "Pusat Latihan", "06", "02", [-15, 1.9, 0.5], [-5, 11, 17], "Lapangan latihan, fasilitas pemulihan, dan area persiapan pemain.", "#ff914d"),
  zone("academy", "Akademi Muda", "128", "03", [-14, 3.1, -12], [-3, 11, 0], "Kampus pengembangan pemain muda dan jalur pembinaan talenta klub.", "#f6d365"),
  zone("club", "Markas Klub", "A+", "04", [15, 3.5, 4.5], [25, 11, 18], "Pusat operasi, fasilitas klub, dan area aktivitas komunitas.", "#8da9ff"),
  zone("scouting", "Jaringan Scout", "34", "05", [15.4, 3.8, -10], [25, 11, 3], "Pusat pemantauan talenta dan jaringan pencarian pemain.", "#ed91d2"),
];
