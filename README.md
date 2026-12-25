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

<p align="center"><a href="https://github.com/bugragungoz/adbDebloat/releases/latest"><b>Download</b></a> · <a href="docs/MANUAL.md">User manual</a> · <a href="CHANGELOG.md">Changes</a></p>

![The Apps page: three apps selected and one open in the panel (simulated phone)](docs/screenshot-apps.png)

adbDebloat is a Windows app that connects to an Android phone through adb. It shows every package on the
phone with what it does and how safe it is to remove, and removes, disables or restores the ones you pick.

## Features

- **Connection:** USB, or Wi-Fi with a pairing code on Android 11 and later. If the computer has no adb, one
  button downloads Google's platform-tools.
- **Every package explained:** a name, a description and a level: Recommended, Advanced, Expert or Unsafe.
- **Review first:** nothing is removed or disabled before you have seen what changes, what stays and why.
- **Protected packages:** the core of Android, packages marked Unsafe, and the home screen and keyboard in use
  are never removed or disabled. Expert packages need expert mode.
- **Undo:** Ctrl+Z restores the last batch, and History keeps every batch with the result for each app. Apps you
  installed yourself cannot be restored; the review warns about them.
- **Updates:** a new version shows in the status bar and is downloaded and installed when you say so.
- **Appearance:** 33 themes, an interface size from 90 to 150 %, English and Turkish.

![Three apps are selected and removed after the review; Undo then restores them (simulated phone)](docs/demo-remove-undo.gif)

| Review before a batch | Themes and interface size |
|---|---|
| ![The review: an app not marked Recommended comes first, with a warning](docs/screenshot-review.png) | ![Settings, Appearance: the themes as small windows, and the interface size](docs/screenshot-settings.png) |

## Installation

1. Download **one** of these from [Releases](https://github.com/bugragungoz/adbDebloat/releases/latest):
   `adbDebloat-<version>-x64.msi` (installs the program, asks for administrator rights) or
   `adbDebloat-<version>.exe` (portable, runs from any folder).
2. Run it on Windows 10 or 11. The files are not signed. If SmartScreen asks: **More info** > **Run anyway**.

## How it was made

Version 1 was a PowerShell script (commit `2a74ce1`), developed with assistance from an AI model: Claude
Sonnet. It was later rebuilt as this app with Claude Opus 5.5. The code is Rust with
[Tauri](https://tauri.app), and TypeScript with [Preact](https://preactjs.com).

- The community list with several thousand packages is the work of
  [Universal Android Debloater Next Generation](https://github.com/Universal-Debloater-Alliance/universal-android-debloater-next-generation)
  (GPL-3.0). It is downloaded at run time and not included. For a cross-platform tool with more options, use
  that project.
- adb comes from Google's [platform-tools](https://developer.android.com/tools/releases/platform-tools), downloaded
  under Google's terms and not included.
- Fonts: [Geist](https://vercel.com/font) and [JetBrains Mono](https://www.jetbrains.com/lp/mono/) (SIL Open Font
  License). Settings > About names the authors of the themes.

## License

[MIT](LICENSE)
