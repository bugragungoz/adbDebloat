# Contributing

Thank you for helping. This file says how the project is built and what every change must keep true.

## Setup

You need [Node.js](https://nodejs.org) 22.22.2 or newer (22.x), [Rust](https://rustup.rs) stable and, on
Windows, the [Tauri prerequisites](https://tauri.app/start/prerequisites/). On Linux the shell needs
`libwebkit2gtk-4.1-dev libgtk-3-dev librsvg2-dev`.

```bash
npm ci                 # install
npm run dev            # the app, with live reload
npm run dev:web        # the interface alone in a browser, with a simulated phone
npm run verify         # versions, locales, lint, colors, types and unit tests
cargo test --workspace # the Rust core (against a simulated phone) and the shell
npm run test:ui        # the built interface in Chromium (CHROMIUM_PATH picks one)
npm run shots          # the README screenshots
npm run build          # the installers (on Windows)
```

`cargo test -p adb-core --test network -- --include-ignored` also downloads the community list and
platform-tools and runs adb; CI runs it on Windows.

Run `npm run verify` and the Rust tests before every commit, and `npm run test:ui` when the interface
changed.

## Parts

| Part | What |
|---|---|
| `crates/adb-core` | Everything about adb and Android: devices, packages, safety rules, batches, history. |
| `src-tauri` | The Tauri shell: the window, the commands it calls, the settings. |
| `src` | The interface: TypeScript, Preact and the Bugra design system ([additions](docs/design/ADDED.md)). |

## Rules every change keeps

- **Nothing reaches the phone without the review dialog**, and a batch runs only on the phone it was
  reviewed for.
- **Rust owns the safety rules** (`crates/adb-core/src/safety.rs`). They are checked again before each
  command, whatever the interface allowed. When the phone does not answer a question they need, they refuse.
- **No promise the phone does not keep.** What can and cannot be restored is said before the batch, and a
  restore counts only when the APK is there.
- **The simulated phones answer like a real one** (`crates/adb-core/src/simulator.rs`, `src/api/mock.ts`).
  When a real phone answers differently, change them first, then the code.
- **Design system.** Colors only from the tokens (`npm run check:colors`), pills for buttons and badges,
  borders rather than shadows except on floating layers, no all-caps labels, no emoji. New pieces are marked
  "(added)" and listed in `docs/design/ADDED.md`.
- **Every visible string** goes through `t()`, with keys in `en.json` and `tr.json`
  (`npm run check:locales`).
- **Commits.** One topic per commit, an imperative subject, a body that says why.

## Package list

`crates/adb-core/data/packages.json` is adbDebloat's own list. A new entry needs a name, what the app does and
a level; when in doubt choose the more careful level. Do not copy text from the community list: it is
GPL-3.0 and this project is MIT.

## Releasing

1. Raise the version in `package.json`, `Cargo.toml` and `src-tauri/tauri.conf.json`
   (`npm run check:versions`), and add its section to `CHANGELOG.md`.
2. Merge into `master`. When every job passes, a version without a release gets one: the tag, both installers
   with `SHA256SUMS.txt`, and the changelog section as the text.
