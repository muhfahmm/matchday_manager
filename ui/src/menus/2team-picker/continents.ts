export interface Continent {
  id: string;
  id_ID: string;
  en: string;
  icon: string;
  countries: string[];
}

const list = (names: string) => names.split("|");

export const CONTINENTS: Continent[] = [
  {
    id: "asia",
    id_ID: "Asia",
    en: "Asia",
    icon: "🌏",
    countries: list(
      "Afghanistan|Bahrain|Bangladesh|Bhutan|Brunei|Cambodia|China|Chinese Taipei|Guam|Hong Kong|India|Indonesia|Iran|Iraq|Japan|Jordan|Kuwait|Kyrgyzstan|Laos|Lebanon|Macau|Malaysia|Maldives|Mongolia|Myanmar|Nepal|North Korea|Oman|Pakistan|Palestine|Philippines|Qatar|Saudi Arabia|Singapore|South Korea|Sri Lanka|Syria|Tajikistan|Thailand|Timor-Leste|Turkmenistan|United Arab Emirates|Uzbekistan|Vietnam|Yemen"
    ),
  },
  {
    id: "africa",
    id_ID: "Afrika",
    en: "Africa",
    icon: "🌍",
    countries: list(
      "Algeria|Angola|Benin|Botswana|Burkina Faso|Burundi|Cameroon|Cape Verde|Central African Republic|Chad|Comoros|Congo|DR Congo|Djibouti|Egypt|Equatorial Guinea|Eritrea|Eswatini|Ethiopia|Gabon|Gambia|Ghana|Guinea|Guinea-Bissau|Ivory Coast|Kenya|Lesotho|Liberia|Libya|Madagascar|Malawi|Mali|Mauritania|Mauritius|Morocco|Mozambique|Namibia|Niger|Nigeria|Rwanda|Sao Tome and Principe|Senegal|Seychelles|Sierra Leone|Somalia|South Africa|South Sudan|Sudan|Tanzania|Togo|Tunisia|Uganda|Zambia|Zimbabwe"
    ),
  },
  {
    id: "europe",
    id_ID: "Eropa",
    en: "Europe",
    icon: "🏰",
    countries: list(
      "Albania|Andorra|Armenia|Austria|Azerbaijan|Belarus|Belgium|Bosnia and Herzegovina|Bulgaria|Croatia|Cyprus|Czechia|Denmark|England|Estonia|Faroe Islands|Finland|France|Georgia|Germany|Gibraltar|Greece|Hungary|Iceland|Israel|Italy|Kazakhstan|Kosovo|Latvia|Liechtenstein|Lithuania|Luxembourg|Malta|Moldova|Montenegro|Netherlands|North Macedonia|Northern Ireland|Norway|Poland|Portugal|Republic of Ireland|Romania|Russia|San Marino|Scotland|Serbia|Slovakia|Slovenia|Spain|Sweden|Switzerland|Turkey|Ukraine|Wales"
    ),
  },
  {
    id: "south-america",
    id_ID: "Amerika Selatan",
    en: "South America",
    icon: "⛰️",
    countries: list(
      "Argentina|Bolivia|Brazil|Chile|Colombia|Ecuador|Guyana|Paraguay|Peru|Suriname|Uruguay|Venezuela"
    ),
  },
  {
    id: "north-america",
    id_ID: "Amerika Utara",
    en: "North America",
    icon: "🌎",
    countries: list(
      "Anguilla|Antigua and Barbuda|Aruba|Bahamas|Barbados|Belize|Bermuda|British Virgin Islands|Canada|Cayman Islands|Costa Rica|Cuba|Curacao|Dominica|Dominican Republic|El Salvador|Grenada|Guatemala|Haiti|Honduras|Jamaica|Mexico|Montserrat|Nicaragua|Panama|Puerto Rico|Saint Kitts and Nevis|Saint Lucia|Saint Vincent and the Grenadines|Trinidad and Tobago|Turks and Caicos Islands|United States|US Virgin Islands"
    ),
  },
  {
    id: "oceania",
    id_ID: "Oseania",
    en: "Oceania",
    icon: "🏝️",
    countries: list(
      "American Samoa|Australia|Cook Islands|Fiji|New Caledonia|New Zealand|Papua New Guinea|Samoa|Solomon Islands|Tahiti|Tonga|Vanuatu"
    ),
  },
];
