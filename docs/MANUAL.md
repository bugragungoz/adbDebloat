# adbDebloat user manual

[Türkçe](MANUAL.tr.md)

## Use

1. **Phone:** turn on USB debugging (the page lists the steps), connect the phone and allow this computer on it.
2. **Apps:** search or filter, or choose **Select recommended**. Click an app to read what it does, then choose
   **Remove** or **Disable**, read the review and start.
3. **History:** if something stops working, choose **Undo** on the batch, or find the app under **Removed and
   disabled** on the Apps page and restore it alone. Undo and Restore start at once.

![The Phone page with a Redmi 5 Plus connected (simulated phone)](screenshot-phone.png)

![The History page: a batch with the result for each app and an Undo button](screenshot-history.png)

Right click an app for its commands. **Ctrl+K** finds any command or setting, **F1** shows all keys.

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

## Updating

A new version shows at the right of the status bar. A click opens **Settings > About** with what is new.
**Download the update** gets the file and checks it against the SHA-256 sum GitHub publishes. **Close and update**
then closes the program:

- **Installed with the MSI:** Windows asks for permission, and the new version opens. If you refuse or it fails, the
  old version opens again and says so.
- **Portable:** the new version takes the place of the old one, which stays beside it as `adbDebloat-<version>.exe`.

An update waits while the phone is being changed. Updating has not been tried on Windows yet; if it fails, install
the file from [Releases](https://github.com/bugragungoz/adbDebloat/releases) by hand.

Version 2.0.0 cannot update itself. If you installed it with `setup.exe`, uninstall it first. Your settings and
history stay.

## Privacy

No account and no telemetry. The app goes online only for these:

- platform-tools from Google, when you ask;
- the community list from GitHub, at most once a week (Settings > Package list switches it off);
- the number of the newest version from GitHub at each start (Settings > About switches it off), and the update
  itself when you ask.

What it keeps on the computer:

- `%LOCALAPPDATA%\com.bugragungoz.adbdebloat`: the history, the community list, platform-tools and the
  last place of the window.
- `%APPDATA%\com.bugragungoz.adbdebloat\settings.json`: the settings.

## Fonts

[Geist](https://vercel.com/font) and [JetBrains Mono](https://www.jetbrains.com/lp/mono/), both under the SIL Open Font License. Settings > About names the
authors of the themes.
