# Season engine contract (schema version 1)

The request is a serializable career snapshot:

- `careerId`: 32-character hexadecimal ID, matching the career save directory.
- `saveRevision`: safe, non-negative revision supplied by Electron after reading
  the MySQL save revision. It is checked again against the save manifest when a
  checkpoint is committed; Rust does not update the MySQL revision.
- `seasonYear` and `seed`: explicit season identity and deterministic RNG input.
  Match seeds are derived from `(careerId, saveRevision, seasonYear, seed,
  fixtureId, date)` so a retry at the same save revision reproduces results.
- `fixtures`: stable fixture IDs, date, home/away identity, the manager's side,
  effective ratings, rest days, knockout rule, and an optional existing result.
- `injuryWorldState` and `staminaWorldState`: the existing save-scoped world
  states, including injury episodes/recovery ticks and per-player stamina
  values. Their `saveId` must match `careerId`.
- `europeanQualification`: UCL/UEL/UECL qualification entries, stages, routes,
  tie results, and byes. Schema v1 carries these snapshots through unchanged.
- `europeanRosters`: declare UCL, UEL, and UECL exactly once. A scheduled
  League Phase competition must contain exactly 36 distinct, non-empty club
  names. An unscheduled competition is not required to have participants.
- `cupDraws`: round identity, seed, participants, and explicit bye teams.

The result is a pure `SeasonSkipPlan`. Cancellation returns no plan, so callers
must not persist partial simulation output. `commit_checkpoint` writes an
immutable per-run checkpoint only after validating identity, revision, and the
save manifest; it writes and syncs a unique temporary file before renaming it
into place. This checkpoint is not yet a replacement for the active save
records.

Schema v1 extracts deterministic score generation and the shared seeded
shuffle, not the complete TypeScript cup rules, roster rotation, player stats,
injuries, stamina, or European qualification pipeline. Those inputs and side
effects must be ported and parity-tested before Electron switches the active
skip path to Rust.

The backend sidecar accepts `season.skip` as a worker job and emits NDJSON
progress records shaped as
`{ "eventType":"progress", "requestId":1, "progress":{...} }`, followed by
the normal terminal response. A `season.cancel` request uses
`{ "targetRequestId":1 }`. Electron's current RPC reader does not yet dispatch
progress events; Phase 3 must update that reader and expose only a typed,
career-scoped API through preload.
