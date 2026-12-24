> [!WARNING]
> **Not tested on a real phone yet.** Version 2 has passed its automated tests against a simulated phone, and CI downloads Google's real adb on Windows and runs it. Start with a few apps marked Recommended and check the phone before removing more. If something does not work, open an issue.

<p align="center">
  <img src="docs/design/icon.svg" width="96" alt="adbDebloat logo: a green phone outline with a minus sign on a dark square">
</p>

<h1 align="center">adbDebloat</h1>
<p align="center"><b>Remove the apps your Android phone came with</b> - no root, a review before every change, and a way back.</p>

<p align="center">
  <b>English</b> |
  <a href="README.tr.md">Türkçe</a>
</p>

<p align="center"><a href="https://github.com/bugragungoz/adbDebloat/releases/latest"><b>Download</b></a> · <a href="CHANGELOG.md">Changes</a> · <a href="CONTRIBUTING.md">Contributing</a></p>

![The Apps page: three apps selected and one open in the panel (simulated phone)](docs/images/apps.png)

adbDebloat is a Windows app that connects to an Android phone through adb. It shows every package on the
phone with what it does and how safe it is to remove, and removes, disables or restores the ones you pick.

## Features

- **Easy connection:** USB, or Wi-Fi with a pairing code on Android 11 and later. If the computer has no adb,
  one button downloads Google's platform-tools.
- **Every package explained:** a name, a description and a level: Recommended, Advanced, Expert or Unsafe.
  The levels come from adbDebloat's own list and the
  [community list](https://github.com/Universal-Debloater-Alliance/universal-android-debloater-next-generation)
  of several thousand packages.
- **Review first:** you see what will change, what is left alone and why before anything is sent to the phone.
- **Protected packages:** the core of Android, packages marked Unsafe, and the home screen and keyboard in use
  are never removed or disabled. Expert packages need expert mode.
- **History and undo:** every batch is kept, with the result for each app.
- **English and Turkish**, dark and light theme.

| Review before a batch | History and undo |
|---|---|
| ![The review: apps not marked Recommended come first, with a warning](docs/images/review.png) | ![History: a batch with the result for each app and an Undo button](docs/images/history.png) |

## Installation

1. Download **one** of these from [Releases](https://github.com/bugragungoz/adbDebloat/releases/latest):
   `adbDebloat_<version>_x64-setup.exe` (no administrator rights, recommended) or
   `adbDebloat_<version>_x64_en-US.msi`.
2. Run it on Windows 10 or 11. The installers are not signed. If SmartScreen asks: **More info** >
   **Run anyway**.

## Use

1. **Phone:** turn on USB debugging (the page lists the steps), connect the phone and allow this computer on it.
2. **Apps:** search or filter, or choose **Select recommended**. Click an app to read what it does, then choose
   **Remove** or **Disable**, read the review and start.
3. **History:** if something stops working, choose **Undo** on the batch, or find the app under **Removed and
   disabled** on the Apps page and restore it alone.

![The Phone page with a Redmi 5 Plus connected (simulated phone)](docs/images/phone.png)

## What removing does

Without root, nothing can be deleted from the phone's system partition. adbDebloat changes apps for the main
user (user 0) only:

| Action | Command | What happens |
|---|---|---|
| Remove | `pm uninstall -k --user 0 <package>` | The app is uninstalled for you and its data is kept. |
| Disable | `pm disable-user --user 0 <package>` | The app stays installed but never runs, and its icon disappears. |
| Restore | `pm install-existing --user 0 <package>` or `pm enable --user 0 <package>` | The app is installed or switched on again. |

- **Apps that came with the phone** can always be restored, because their APK stays in the system. A factory
  reset brings them back too. Removing them does not free the space of that APK.
- **Apps you installed yourself** cannot be restored: Android deletes their APK. The review warns about them.
  Disable them instead, or install them from their store again.
- Some makers, Xiaomi among them, do not let adb disable their own apps. Remove those instead.
- Android 7 or later is needed. Older versions cannot say which home screen is in use, so adbDebloat lists their
  packages but removes nothing.

## Privacy

No account and no telemetry. The app goes online only to download platform-tools from Google (when you ask) and
the community list from GitHub (at most once a week; Settings can switch it off).

- `%LOCALAPPDATA%\com.bugragungoz.adbdebloat`: the history, the community list and platform-tools.
- `%APPDATA%\com.bugragungoz.adbdebloat\settings.json`: the settings.

## Development

```bash
npm ci                 # install
npm run dev            # the app
npm run dev:web        # the interface in a browser, with a simulated phone
npm run verify         # versions, locales, lint, colors, types, unit tests
cargo test --workspace # the Rust core and the shell
npm run test:ui        # the built interface in Chromium
```

A Rust core (`crates/adb-core`), a [Tauri](https://tauri.app) shell (`src-tauri`) and a
[Preact](https://preactjs.com) interface (`src`). Requirements and rules: [CONTRIBUTING.md](CONTRIBUTING.md).

## How it was made

Version 1 was a PowerShell script (commit `2a74ce1`), developed with assistance from an AI model: Claude
Sonnet. It was later rebuilt as this app with Claude Opus 5.5.

## Credits

- The community list is maintained by
  [Universal Android Debloater Next Generation](https://github.com/Universal-Debloater-Alliance/universal-android-debloater-next-generation)
  (GPL-3.0). It is downloaded at run time and not included. For a cross-platform tool with more options, use
  that project.
- adb comes from Google's [platform-tools](https://developer.android.com/tools/releases/platform-tools), downloaded
  under Google's terms and not included.
- Fonts: [Geist](https://vercel.com/font) and [JetBrains Mono](https://www.jetbrains.com/lp/mono/) (SIL Open Font
  License). GitHub mark: [Primer Octicons](https://github.com/primer/octicons) (MIT).

## License

[MIT](LICENSE)
