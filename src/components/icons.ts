/**
 * UI icons: single-stroke outlines on a 24 px grid, drawn by the Icon component (1.6 px stroke,
 * round caps and joins, currentColor), the Bugra icon style. Most come from component-inventory and netSwitch.
 */
const C = (cx: number, cy: number, r: number) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
const R = (x: number, y: number, w: number, h: number, r = 0) =>
  r ? `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}z` : `M${x} ${y}h${w}v${h}h${-w}z`;

export const UI_ICONS: Record<string, string[]> = {
  search: [C(10.5, 10.5, 6.5), 'M15.5 15.5L20 20'],
  close: ['M6 6l12 12', 'M18 6L6 18'],
  check: ['M5 12.5l4.5 4.5L19 7.5'],
  minimize: ['M6 12h12'],
  maximize: [R(6, 6, 12, 12, 1.5)],
  unmaximize: ['M8.5 8.5v-2.5h9.5v9.5h-2.5', R(6, 8.5, 9.5, 9.5, 1.5)],
  appearance: [C(12, 12, 8), 'fill:M12 4a8 8 0 0 0 0 16z'],
  shield: ['M12 3.5l7 2.5v5.5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z', 'M9 12l2.2 2.2L15.2 10'],
  list: ['M8.5 6h11.5M8.5 12h11.5M8.5 18h11.5', 'M4 6h.01M4 12h.01M4 18h.01'],
  tool: ['M5 7l5 5-5 5', 'M12.5 17H19'],
  chevronRight: ['M9 6l6 6-6 6'],
  chevronDown: ['M6 9l6 6 6-6'],
  settings: ['M4 8h9M17 8h3M4 16h3M11 16h9', C(15, 8, 2), C(9, 16, 2)],
  alert: ['M12 4l9 15.5H3z', 'M12 10v4', 'M12 17h.01'],
  info: [C(12, 12, 9), 'M12 11v5', 'M12 8h.01'],
  checkCircle: [C(12, 12, 9), 'M8 12.5l2.7 2.7L16 10'],
  external: ['M14 4h6v6', 'M20 4l-9 9', 'M18 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10'],
  apps: [R(4, 4, 7, 7, 2), R(13, 4, 7, 7, 2), R(4, 13, 7, 7, 2), R(13, 13, 7, 7, 2)],
  // (added) adbDebloat
  phone: [R(6.5, 2.5, 11, 19, 2.5), 'M10.5 18.5h3'],
  usb: ['M12 3v14', 'M9 6l3-3 3 3', 'M12 13l-4-2.5V8', 'M12 11l4-2V7', R(14.5, 5.5, 3, 2), C(8, 7.2, 1.2), C(12, 19, 2)],
  wifi: ['M2.5 9a14 14 0 0 1 19 0', 'M5.5 12.5a9.5 9.5 0 0 1 13 0', 'M8.7 16a5 5 0 0 1 6.6 0', 'M12 19.5h.01'],
  trash: ['M4 7h16', 'M9.5 7V4.5h5V7', 'M6 7l1 12.5a1.5 1.5 0 0 0 1.5 1.5h7a1.5 1.5 0 0 0 1.5-1.5L18 7', 'M10 11v6', 'M14 11v6'],
  ban: [C(12, 12, 8.5), 'M6 6l12 12'],
  restore: ['M4 12a8 8 0 1 0 2.4-5.7', 'M4 4.5v4h4'],
  history: [C(12, 12, 8.5), 'M12 7.5V12l3 2'],
  download: ['M12 4v11', 'M7 10.5l5 5 5-5', 'M5 19.5h14'],
  refresh: ['M20 12a8 8 0 1 1-2.4-5.7', 'M20 4.5v4h-4'],
  power: ['M12 3.5V11', 'M7 6.5a7.5 7.5 0 1 0 10 0'],
  lock: [R(5, 11, 14, 9, 2), 'M8 11V8a4 4 0 0 1 8 0v3'],
  unlink: ['M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-3.4-7.6', 'M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 3.4 7.6', 'M4 4l16 16'],
};
