// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import json from '../styles/themes.json';
import { resolveTheme, THEMES, themeName } from './themes';

const css = readFileSync(new URL('../styles/themes.css', import.meta.url), 'utf8');

describe('themes', () => {
  it('has the same themes, with the same 31 color names, in the CSS and the JSON', () => {
    const names = Object.keys(json[0]!.colors);
    expect(names).toHaveLength(31);
    for (const theme of json) {
      const block = css.split(`[data-theme="${theme.id}"] {`)[1]?.split('}')[0];
      expect(block, theme.id).toBeDefined();
      for (const name of names) {
        const value = (theme.colors as Record<string, string>)[name];
        expect(block, `${theme.id} ${name}`).toContain(`--${name}: ${value};`);
      }
      expect(block).toContain(`color-scheme: ${theme.dark ? 'dark' : 'light'};`);
    }
  });

  it('follows the system until one is chosen, and falls back from an unknown one', () => {
    expect(resolveTheme('system', true)).toBe('bugra');
    expect(resolveTheme('system', false)).toBe('bugra-light');
    expect(resolveTheme('nord', false)).toBe('nord');
    expect(resolveTheme('neon', true)).toBe('bugra');
  });

  it('gives every theme an English name', () => {
    for (const theme of THEMES) {
      expect(themeName(theme)).not.toMatch(/^themes\.|açık|koyu|ı/);
    }
  });
});
