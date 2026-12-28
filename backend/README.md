# Rust backend

The backend is a Rust workspace member separated from the UI. Electron starts
`matchday-backend` on demand and exchanges newline-delimited JSON over stdin and
stdout. Rust diagnostics go to stderr; each request returns a response with the
same `requestId`.

Current modules:

- `src/calendar`: validates, sorts, and prepares fixture rows for calendar and
  schedule rendering.
- `src/standings`: calculates played, won, drawn, lost, goals, points, form, and
  ranking from the recorded match results supplied by the UI.

Run the backend directly with `cargo run --package matchday-backend`. The UI
requires the Electron bridge to call these processors. Fixture generation and
competition draw rules are still being migrated from TypeScript in stages.
