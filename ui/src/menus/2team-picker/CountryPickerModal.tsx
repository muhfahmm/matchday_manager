import { useLayoutEffect, useRef, useState } from "react";
import { CONTINENTS, type Continent } from "./continents";

const ALL_COUNTRIES_CONTINENT: Continent = {
  id: "all-countries",
  id_ID: "Seluruh dunia",
  en: "Worldwide",
  icon: "🌍",
  countries: Array.from(
    new Set(CONTINENTS.flatMap((continent) => continent.countries))
  ).sort((a, b) => a.localeCompare(b)),
};

interface Props {
  isId: boolean;
  countries: { name: string; count: number }[];
  selectedCountry: string;
  translate: (name: string) => string;
  hideUnavailableCountries?: boolean;
  allowAllCountries?: boolean;
  showAllCountriesInitially?: boolean;
  hideSearch?: boolean;
  allowAnyCountry?: boolean;
  anyLabel?: string;
  onSelect: (country: string) => void;
  onClose: () => void;
}

export function CountryPickerModal({
  isId,
  countries,
  selectedCountry,
  translate,
  hideUnavailableCountries = false,
  allowAllCountries = false,
  showAllCountriesInitially = false,
  hideSearch = false,
  allowAnyCountry = false,
  anyLabel = "Any",
  onSelect,
  onClose,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [continent, setContinent] = useState<Continent | null>(() =>
    showAllCountriesInitially ? ALL_COUNTRIES_CONTINENT : null
  );
  const [query, setQuery] = useState("");
  const countryCounts = new Map(countries.map(({ name, count }) => [name, count]));
  const listedCountries = new Set(CONTINENTS.flatMap((item) => item.countries));
  const unassignedCountries = countries
    .map(({ name }) => name)
    .filter((name) => !listedCountries.has(name));
  const continentOptions: Continent[] = unassignedCountries.length
    ? [
        ...CONTINENTS,
        {
          id: "other",
          id_ID: "Lainnya",
          en: "Other",
          icon: "🌐",
          countries: unassignedCountries,
        },
      ]
    : CONTINENTS;
  const visibleContinents = hideUnavailableCountries
    ? continentOptions.filter((item) =>
        item.countries.some((name) => (countryCounts.get(name) ?? 0) > 0)
      )
    : continentOptions;

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  const close = () => {
    setContinent(null);
    setQuery("");
    onClose();
  };

  const back = () => {
    setContinent(null);
    setQuery("");
  };

  const availableCountryCount = (item: Continent) =>
    allowAllCountries
      ? item.countries.length
      : item.countries.filter((name) => (countryCounts.get(name) ?? 0) > 0)
          .length;
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const countryRows = (continent?.countries ?? [])
    .filter(
      (name) =>
        (!hideUnavailableCountries || (countryCounts.get(name) ?? 0) > 0) &&
        (!normalizedQuery ||
          translate(name).toLocaleLowerCase().includes(normalizedQuery))
    )
    .sort(
      (a, b) =>
        Number(countryCounts.has(b)) - Number(countryCounts.has(a)) ||
        a.localeCompare(b)
    );

  const buttonClass =
    "h-9 shrink-0 cursor-pointer rounded-menu border border-hairline bg-elevated px-3 text-sm text-ink hover:border-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-bright";
  const title = continent
    ? continent.id === "all-countries"
      ? isId
        ? "Pilih Negara"
        : "Choose Country"
      : isId
        ? `Negara di ${continent.id_ID}`
        : `Countries in ${continent.en}`
    : isId
      ? "Pilih Benua"
      : "Choose Continent";
  const availableCountries = continent
    ? availableCountryCount(continent)
    : allowAllCountries
      ? continentOptions.reduce(
          (count, item) => count + availableCountryCount(item),
          0
        )
      : countries.filter(({ count }) => count > 0).length;
  const availableCountriesLabel = isId
    ? `${availableCountries} negara tersedia`
    : `${availableCountries} countries available`;

  return (
    <dialog
      ref={dialogRef}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        if (continent) back();
        else close();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
      className="m-auto w-[min(560px,calc(100vw-24px))] overflow-hidden rounded-menu border border-hairline bg-surface p-0 text-ink backdrop:bg-black/70"
    >
      <div className="flex max-h-[min(620px,85vh)] flex-col">
        <div className="flex shrink-0 items-center gap-3 border-b border-hairline p-4">
          {continent && (
            <button
              type="button"
              onClick={back}
              aria-label={isId ? "Kembali ke benua" : "Back to continents"}
              className={buttonClass}
            >
              ‹
            </button>
          )}
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-base font-extrabold">{title}</h2>
            <p className="text-[10px] text-ink-muted">
              {availableCountriesLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label={isId ? "Tutup" : "Close"}
            className={buttonClass}
          >
            ✕
          </button>
        </div>

        {!continent ? (
          <div className="grid grid-cols-2 gap-3 overflow-y-auto p-4 sm:grid-cols-3">
            {visibleContinents.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setQuery("");
                  setContinent(item);
                }}
                className="cursor-pointer rounded-menu border border-hairline bg-elevated p-4 text-left transition-colors duration-100 hover:border-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-bright"
              >
                <span aria-hidden="true" className="block text-3xl">
                  {item.icon}
                </span>
                <span className="mt-3 block text-sm font-extrabold">
                  {isId ? item.id_ID : item.en}
                </span>
                <span className="block text-[11px] text-ink-muted">
                  {availableCountryCount(item)}{" "}
                  {isId ? "negara tersedia" : "countries available"}
                </span>
              </button>
            ))}
          </div>
        ) : (
          <>
            {!hideSearch && (
              <div className="shrink-0 p-4 pb-2">
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={isId ? "Cari negara..." : "Search country..."}
                  aria-label={isId ? "Cari negara" : "Search country"}
                  className="h-10 w-full rounded-menu border border-hairline bg-elevated px-3 text-xs text-ink focus:border-accent focus:outline-none"
                />
              </div>
            )}
            <div className="grid min-h-0 grid-cols-1 gap-2 overflow-y-auto p-4 pt-2 sm:grid-cols-2">
              {allowAnyCountry && (
                <button
                  type="button"
                  aria-pressed={!selectedCountry}
                  onClick={() => {
                    onSelect("");
                    close();
                  }}
                  className="col-span-full flex min-h-[52px] cursor-pointer items-center justify-between gap-2 rounded-menu border border-hairline bg-elevated px-3 py-2 text-left text-xs font-bold hover:border-accent"
                >
                  {anyLabel}
                </button>
              )}
              {countryRows.map((name) => {
                const count = countryCounts.get(name);
                const countLabel = allowAllCountries
                  ? ""
                  : count
                  ? `${count} ${isId ? "klub" : "clubs"}`
                  : isId
                    ? "Belum ada data"
                    : "No data";
                const isSelectable = allowAllCountries || Boolean(count);
                return (
                  <button
                    key={name}
                    type="button"
                    disabled={!isSelectable}
                    aria-pressed={selectedCountry === name}
                    onClick={() => {
                      onSelect(name);
                      close();
                    }}
                    className={`flex min-h-[52px] items-center justify-between gap-2 rounded-menu border bg-elevated px-3 py-2 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-bright ${
                      selectedCountry === name
                        ? "border-accent"
                        : "border-hairline"
                    } ${
                      isSelectable
                        ? "cursor-pointer hover:border-accent"
                        : "cursor-not-allowed opacity-40"
                    }`}
                  >
                    <span className="min-w-0 truncate text-xs font-bold">
                      {translate(name)}
                    </span>
                    <span className="shrink-0 text-[10px] text-ink-muted">
                      {countLabel}
                    </span>
                  </button>
                );
              })}
              {countryRows.length === 0 && (
                <p className="col-span-full py-6 text-center text-xs text-ink-muted">
                  {isId ? "Negara tidak ditemukan." : "No country found."}
                </p>
              )}
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
