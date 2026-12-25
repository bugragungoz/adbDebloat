# Development

How adbDebloat is built, tested and released. The rules every change keeps are in
[CONTRIBUTING.md](../CONTRIBUTING.md).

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
npm run shots          # the pictures and GIFs of the README and the manual (needs ffmpeg)
npm run build          # the installer (on Windows)
```

`cargo test -p adb-core --test network -- --include-ignored` also downloads the community list and
platform-tools and runs adb; CI runs it on Windows.

## Parts

| Part | What |
|---|---|
| `crates/adb-core` | Everything about adb and Android: devices, packages, safety rules, batches, history. |
| `src-tauri` | The Tauri shell: the window, the commands it calls, the settings, updating. |
| `src` | The interface: TypeScript, Preact and the Bugra design system ([additions](design/ADDED.md)). |

## The window and updates

- `src-tauri/src/window.rs` opens the window hidden, places it, then shows it. `toggle_fullscreen` is the one way
  into and out of full screen.
- `crates/adb-core/src/update.rs` asks GitHub for the newest release, reads the news from `CHANGELOG.md` at its tag and
  checks the download against the digest GitHub gives. `src-tauri/src/update.rs` puts it in place.
- `LICENSE.txt` beside the program marks an installed copy; without it the copy is portable.
- `npm run dev:web` with `?update=installed`, `portable`, `nofile`, `broken` or `offline` shows the states of an update.

## Themes

`src/styles/themes.css` and `themes.json` are copies from the owner's theme page and are not edited here. A theme for
one project is added there first.

## Package list

`crates/adb-core/data/packages.json` is adbDebloat's own list. A new entry needs a name, what the app does and
a level; when in doubt choose the more careful level. Do not copy text from the community list: it is
GPL-3.0 and this project is MIT.

## Releasing

1. Raise the version in `package.json`, `Cargo.toml` and `src-tauri/tauri.conf.json`
   (`npm run check:versions`), and add its section, `## [X.Y.Z] - date`, to `CHANGELOG.md`. The updater
   needs these headings and the file names.
2. Merge into `master`. When every job passes, a version without a release gets one: the tag,
   `adbDebloat-X.Y.Z-x64.msi` and `adbDebloat-X.Y.Z.exe` with `SHA256SUMS.txt`, and the changelog section as the text.
