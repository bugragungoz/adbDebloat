# adbDebloat

Windows desktop app that removes, disables and restores packages on an Android phone through adb: a Rust core
(`crates/adb-core`), a Tauri v2 shell (`src-tauri`) and a TypeScript + Preact interface on the Bugra design
system (`src`). Read `CONTRIBUTING.md` for the rules every change keeps, `docs/DEVELOPMENT.md`
for the commands, and `docs/design/ADDED.md` before touching the interface.

Talk to the owner in Turkish. Write code, comments, commits and docs in English; `README.tr.md` is Turkish and
says the same as `README.md`, and so do `docs/MANUAL.md` and `docs/MANUAL.tr.md`.

- Evidence over assertion: keep *verified* (you ran it and saw it), *unit-tested* and *not verified* apart in
  every report. The simulated phone is not a real phone; say which one it was.
- Never run a removing command on a real phone without the owner's go-ahead.
- No model or tool names in code, commits or docs; the only exception is the credit in the READMEs.
- Never force-push, rewrite history, delete a branch or merge to `master` without the owner's go-ahead: a push
  to `master` with a new version publishes a release.
