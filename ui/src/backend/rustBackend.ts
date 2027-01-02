// rustBackend.ts
import { invoke } from "@tauri-apps/api/core";

export interface RustStandingsInput {
  teams: string[];
  matches: {
    home: string;
    away: string;
    homeScore: number;
    awayScore: number;
  }[];
  zonesByPosition?: Record<number, string>;
  defaultZone?:
    | "ucl"
    | "ucl_playoff"
    | "ucl_qualifying"
    | "uel"
    | "uel_qualifying"
    | "uecl"
    | "uecl_playoff"
    | "uecl_qualifying"
    | "promotion"
    | "promotion_playoff"
    | "relegation";
}

export interface RustStandingRow {
  pos: number;
  club: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  gd: number;
  pts: number;
  form: ("W" | "D" | "L")[];
  zone?: RustStandingsInput["defaultZone"];
}

function isTauriRuntime(): boolean {
  return Boolean(
    (window as Window & { __TAURI_INTERNALS__?: unknown })
      .__TAURI_INTERNALS__
  );
}

export function processCalendar<T>(input: {
  currentDate: string;
  fixtures: T[];
}): Promise<T[]> {
  if (window.matchdayApi?.processCalendar) {
    return window.matchdayApi.processCalendar({
      currentDate: input.currentDate,
      fixtures: input.fixtures as unknown as Record<string, unknown>[],
    }) as Promise<T[]>;
  }
  if (isTauriRuntime()) {
    return invoke<T[]>("process_calendar", { input });
  }
  return Promise.reject(
    new Error(
      "Rust backend is unavailable. Launch the Electron app with its backend or run the Tauri app."
    )
  );
}

export function calculateStandings(
  input: RustStandingsInput
): Promise<RustStandingRow[]> {
  if (window.matchdayApi?.calculateStandings) {
    return window.matchdayApi.calculateStandings(input) as Promise<
      RustStandingRow[]
    >;
  }
  if (isTauriRuntime()) {
    return invoke<RustStandingRow[]>("calculate_standings", { input });
  }
  return Promise.reject(
    new Error(
      "Rust backend is unavailable. Launch the Electron app with its backend or run the Tauri app."
    )
  );
}
