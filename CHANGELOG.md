# Changelog

## [2.1.0] - 2026-12-25

### Added

- New versions show in the status bar and can be downloaded and installed from Settings > About. The program
  asks github.com at the start; this can be switched off, and nothing is downloaded without you.
- Settings is a window with sections (Ctrl+,). About says which version it is, what it does and the keys.
- 33 themes, an interface size from 90 to 150 % and full screen (F11).
- Find any command or setting with Ctrl+K, all keys with F1, and a menu on the logo and on each app.
- A message with Undo after apps are removed or disabled; Ctrl+Z works after it is gone.
- A portable program beside the installer, a user manual in English and Turkish, and `SHA256SUMS.txt` in
  every release.

### Changed

- The toolbar is the title bar: pages, state, settings and the window buttons are on one line. The bar of the
  system can be switched back on in Settings > Appearance.
- The window fills the screen at the start; when switched off it opens with its last size and place.
- Undo and Restore start at once. Removing and disabling still show a review first.
- Releases carry an MSI installer and a portable program. The `setup.exe` installer is gone: if you used it,
  uninstall adbDebloat 2.0.0 before installing this version. Your settings and history stay.

### Fixed

- An app you installed yourself was said to be restorable. Android deletes its APK when it is removed and
  still answers "installed" to a restore. The review now warns about such apps, and a restore counts only
  when the APK is really there.
- When the phone did not say which home screen it uses, the home screen lost its protection. Nothing is
  removed or disabled now until the phone says it.
- With two phones, a review made for one could have run on the other. A review now belongs to its phone and
  closes when that phone goes away, and a selection does not carry over.
- A slow answer from one phone could replace the app list of another, and a slow adb was asked again every
  two seconds.
- "Select recommended" also picked apps you installed yourself, which cannot be restored. It now picks only
  apps that came with the phone.
- Apps left out because you pressed Stop say so, instead of "The phone did not answer".

## [2.0.0] - 2026-10-16

adbDebloat is now a Windows app with a window instead of a PowerShell menu.

- Connect by USB or over Wi-Fi (pairing code on Android 11 and later, or switch a cable connection
  to Wi-Fi), and download Google's platform-tools when the computer has no adb.
- Every package on the phone with a name, a description and a safety level, from adbDebloat's own
  list and, when allowed, the community list of Universal Android Debloater Next Generation.
- Remove, disable and restore many apps at once, always after a review of what will change.
- Safety rules checked in the backend: the core of Android, packages marked Unsafe, the home screen
  and the keyboard in use are never removed or disabled; Expert ones need expert mode.
- A history of every batch, with undo.
- English and Turkish, light and dark theme, on the Bugra design system.
- Removed: "Permanent Remove", which failed for system apps without root and deleted the data of
  installed apps; every removal is now reversible. Also removed: the "Danger Zone" that offered to
  disable System UI, Settings and launchers.
- Fixed package levels from version 1: the Samsung phone and messages apps, the Galaxy Store,
  Xiaomi Account and the Google sync adapters are no longer listed as plain bloat.

## [1.0.0] - 2026-03-02

- First version: a PowerShell script with brand-aware package lists, safe disable, permanent
  remove and JSON backups for restore. Tested on a Xiaomi Redmi 5 Plus.
