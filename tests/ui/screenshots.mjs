// The README screenshots, from the simulated phone (a made-up Redmi 5 Plus).
//   npm run shots   ->  docs/images/*.png (English) and *-tr.png (Turkish)
import { mkdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { launch } from './browser.mjs';
import { serve } from './server.mjs';

const OUT = fileURLToPath(new URL('../../docs/images/', import.meta.url));
await mkdir(OUT, { recursive: true });
const server = await serve();
const browser = await launch();

/** A message as the interface shows it, so the steps find the same controls in both languages. */
const messages = async (language) => JSON.parse(await readFile(new URL(`../../src/locales/${language}.json`, import.meta.url), 'utf8'));
const LANGUAGES = { en: { locale: 'en-US', suffix: '' }, tr: { locale: 'tr-TR', suffix: '-tr' } };

async function shoot(name, { colorScheme = 'dark', steps = async () => {} } = {}) {
  for (const [language, { locale, suffix }] of Object.entries(LANGUAGES)) {
    const m = await messages(language);
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2, colorScheme, locale });
    const page = await context.newPage();
    await page.goto(`${server.url}?fast`);
    await page.getByRole('heading', { name: 'Redmi 5 Plus' }).waitFor();
    const ui = {
      page,
      m,
      nav: (to) => page.getByRole('navigation').getByRole('button', { name: new RegExp(`^${m.nav[to]}`) }).click(),
      select: (app) => page.getByRole('checkbox', { name: m.apps.select.replace('{name}', app), exact: true }).check(),
      act: (action, count) =>
        page
          .getByRole('region', { name: m.apps.selectionLabel })
          .getByRole('button', { name: m.action[`${action}Count`].other.replace('{count}', String(count)), exact: true })
          .click(),
    };
    await steps(ui);
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${OUT}${name}${suffix}.png` });
    await context.close();
    console.log(`docs/images/${name}${suffix}.png`);
  }
}

await shoot('phone');
await shoot('apps', {
  steps: async ({ page, nav, select }) => {
    await nav('apps');
    for (const app of ['MIUI Daemon', 'Quick Apps', 'Wallpaper Carousel']) await select(app);
    await page.getByRole('row', { name: /Wallpaper Carousel/ }).click();
  },
});
await shoot('review', {
  colorScheme: 'light',
  steps: async ({ nav, select, act }) => {
    await nav('apps');
    const apps = ['MIUI Daemon', 'Quick Apps', 'Wallpaper Carousel', 'Mi Video', 'Gallery'];
    for (const app of apps) await select(app);
    await act('remove', apps.length);
  },
});
await shoot('history', {
  colorScheme: 'light',
  steps: async ({ page, m, nav, select, act }) => {
    await nav('apps');
    for (const app of ['Weather', 'YouTube', 'Mi Video']) await select(app);
    await act('disable', 3);
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: m.review.start.disable.other.replace('{count}', '3') }).click();
    await dialog.getByText(m.review.finished.replace('{ok}', '2').replace('{failed}', '1')).waitFor();
    await dialog.getByRole('button', { name: m.common.close }).last().click();
    await nav('history');
    await page.getByRole('button', { name: m.history.show }).click();
  },
});

await browser.close();
server.close();
