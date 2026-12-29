/**
 * Ronde masuk kualifikasi UCL per musim.
 * Ronde 1-3 = Q1-Q3, ronde 4 = play-off.
 *
 * Sumber pola 2026/27: https://en.wikipedia.org/wiki/2026%E2%80%9327_UEFA_Champions_League
 * Batasnya memakai peringkat koefisien di europeanSlotsLogic.ts, yang urutannya
 * tidak sama persis dengan peringkat UEFA asli.
 * Untuk musim lain, tambahkan entri baru; musim tanpa entri memakai entri
 * terakhir sebelumnya.
 */
export type UclEntryRound = 1 | 2 | 3 | 4;

export interface UclAccessList {
  champion: (coefficientRank: number) => UclEntryRound;
  nonChampion: (coefficientRank: number) => UclEntryRound;
  /** Pengecualian per negara (mis. rebalancing juara Ukraina). */
  championByCountry?: Record<string, UclEntryRound>;
}

export const UCL_ACCESS_LISTS: Record<number, UclAccessList> = {
  2026: {
    champion: (rank) => (rank <= 14 ? 4 : rank <= 23 ? 2 : 1),
    nonChampion: (rank) => (rank === 10 || rank >= 13 ? 2 : 3),
    championByCountry: { Ukraine: 2 },
  },
};

export function getUclAccessList(seasonYear: number): UclAccessList {
  const years = Object.keys(UCL_ACCESS_LISTS).map(Number).sort((a, b) => a - b);
  const year = [...years].reverse().find((y) => y <= seasonYear) ?? years[0];
  return UCL_ACCESS_LISTS[year];
}

/** placeInCountry: 0 = wakil teratas (juara), 1 = wakil kedua, dst. */
export function getUclEntryRound(
  country: string,
  coefficientRank: number,
  placeInCountry: number,
  seasonYear = 2026
): UclEntryRound {
  const list = getUclAccessList(seasonYear);
  if (placeInCountry > 0) return list.nonChampion(coefficientRank);
  return list.championByCountry?.[country] ?? list.champion(coefficientRank);
}