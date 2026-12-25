# The interface

adbDebloat follows the owner's desktop standard: one title bar that is also the toolbar, Settings as a window with
sections, a status bar, and themes that share 31 color names. This file lists what is where and what this project
adds. Added pieces are marked "(added)" in the code. No color is added: `npm run check:colors` refuses colors outside
`src/styles/themes.css`.

## From the standard

| Piece | Where |
|---|---|
| Sizes, spacing, type, shadows, times | `src/styles/tokens.css` |
| Themes and their picker | `src/styles/themes.css`, `themes.json`, `components/ThemePicker.tsx` |
| Title bar, menu on the logo, status bar | `components/TitleBar.tsx`, `Menu.tsx`, `StatusBar.tsx` |
| Settings, About, update panel | `pages/Settings.tsx`, `components/UpdatePanel.tsx` |
| Commands, their keys, the search | `state/commands.ts`, `components/CommandSearch.tsx`, `Keys.tsx` |
| Notice with Undo | `components/Notice.tsx`, `state/toasts.ts` |

## Added

| Piece | Where | Why |
|---|---|---|
| Review before removing or disabling | `pages/Review.tsx` | The standard prefers undo to a question. A wrong removal can break the phone and some apps cannot come back, so the list is read first. |
| Interface in Turkish | `src/locales/tr.json` | The standard is English only; version 2.0 already had both. |
| Button `quiet` and `danger` | `components/Button.tsx` | Quiet has no outline; danger has the `warn` outline and text. |
| Checkbox | `components/Switch.tsx` | Picks rows, with a state for "some selected". |
| Badge | `components.css` | A small outlined pill, always a word and an icon with the color. |
| Safety badge | `components/Safety.tsx` | Recommended (`ok`), Advanced (`info`), Expert (`caution`), Unsafe (`warn`, lock), Unknown (neutral). |
| Filter chip | `components.css` | A chosen one shows a check with empty alternative text, so a screen reader says "pressed" once. |
| List dialog | `.bg-dialog-list` | 760 px wide, for the review and its results. |
| Selection bar, detail panel | `layout.css` | Under and beside the table; the panel floats over it below 1080 px. |

On the selected ground quiet text and badges take the full text color: in some themes they would be under 4.5:1.

## Icons (`components/icons.ts`)

Line icons on a 24 px grid, 1.6 px stroke with round caps. The mark (`components/Icon.tsx`) is the app icon
(`docs/design/icon.svg`, rendered into `src-tauri/icons`) in the accent of the theme.
