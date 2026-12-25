# Contributing

Thank you for helping. This file says what every change must keep true. How to build, test and release is in
[docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

Run `npm run verify` and `cargo test --workspace` before every commit, and `npm run test:ui` when the interface
changed.

## Rules every change keeps

- **Nothing is removed or disabled without the review dialog**, and a batch runs only on the phone it was made
  for. Restoring takes nothing away and starts at once.
- **Rust owns the safety rules** (`crates/adb-core/src/safety.rs`). They are checked again before each
  command, whatever the interface allowed. When the phone does not answer a question they need, they refuse.
- **No promise the phone does not keep.** What can and cannot be restored is said before the batch, and a
  restore counts only when the APK is there.
- **The simulated phones answer like a real one** (`crates/adb-core/src/simulator.rs`, `src/api/mock.ts`).
  When a real phone answers differently, change them first, then the code.
- **Design system.** Colors only from the 31 names every theme has (`npm run check:colors`), sizes from
  `src/styles/tokens.css`, one filled button on a screen, no all-caps labels, no emoji. New pieces are marked
  "(added)" and listed in `docs/design/ADDED.md`.
- **Every command has one place** and is listed in `src/state/commands.ts`, which feeds the keys, the menu and the
  search.
- **Every visible string** goes through `t()`, with keys in `en.json` and `tr.json`
  (`npm run check:locales`).
- **Commits.** One topic per commit, an imperative subject, a body that says why.
