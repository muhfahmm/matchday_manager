interface CareerDateStorage {
  readonly length: number;
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  key(index: number): string | null;
}

function getCareerDateStorageKey(saveId: string): string {
  return `matchday_career_date:${saveId}`;
}

function getLatestQualificationSeasonYear(
  storage: CareerDateStorage,
  saveId: string,
  fallbackYear: number
): number {
  const prefix = `matchday_european_qualification:${saveId}:`;
  let latestYear = fallbackYear;
  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index);
    if (!key?.startsWith(prefix)) continue;
    const year = key.slice(prefix.length);
    if (/^\d{4}$/.test(year)) {
      latestYear = Math.max(latestYear, Number(year));
    }
  }
  return latestYear;
}

export function loadCareerDate(
  storage: CareerDateStorage,
  saveId: string,
  fallbackDate: string,
  fallbackSeasonYear: number
): string {
  const savedDate = storage.getItem(getCareerDateStorageKey(saveId));
  if (savedDate && /^\d{4}-\d{2}-\d{2}$/.test(savedDate)) {
    const parsedDate = new Date(`${savedDate}T00:00:00Z`);
    if (
      !Number.isNaN(parsedDate.getTime()) &&
      parsedDate.toISOString().slice(0, 10) === savedDate
    ) {
      return savedDate;
    }
  }
  const latestYear = getLatestQualificationSeasonYear(
    storage,
    saveId,
    fallbackSeasonYear
  );
  return latestYear > fallbackSeasonYear
    ? `${latestYear}-07-01`
    : fallbackDate;
}

export function saveCareerDate(
  storage: CareerDateStorage,
  saveId: string,
  date: string
): void {
  storage.setItem(getCareerDateStorageKey(saveId), date);
}
