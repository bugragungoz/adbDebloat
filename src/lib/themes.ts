/**
 * The themes, from the owner's theme page: src/styles/themes.css holds their colors, themes.json
 * their names. Both are copies of its files; the color names never change here.
 */
import list from '../styles/themes.json';
import { t } from '../i18n';

export interface Theme {
  id: string;
  name: string;
  dark: boolean;
}

export const THEMES: Theme[] = list.map(({ id, name, dark }) => ({ id, name, dark }));

/** Themes whose name on the page is a Turkish word; the others are proper names. */
const TRANSLATED = new Set([
  'bugra-light',
  'gruvbox-light',
  'everforest-light',
  'solarized-light',
  'solarized-dark',
  'tonal-mor',
  'tonal-mor-acik',
  'tonal-yesil',
  'seftali',
  'tunc',
  'murekkep',
  'ozalit',
]);

export function themeName(theme: Theme): string {
  return TRANSLATED.has(theme.id) ? t(`themes.${theme.id}`) : theme.name;
}

/** The theme to draw: the one chosen, or Bugra in the system's light or dark. */
export function resolveTheme(setting: string, systemDark: boolean): string {
  if (setting !== 'system' && THEMES.some((x) => x.id === setting)) return setting;
  return systemDark ? 'bugra' : 'bugra-light';
}
