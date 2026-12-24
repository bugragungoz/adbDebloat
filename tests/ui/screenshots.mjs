// The pictures in the README and the manual, from the simulated phone (a made-up Redmi 5 Plus).
//   npm run shots   ->  docs/screenshot-*.png and docs/demo-*.gif, English and -tr (needs ffmpeg)
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from './browser.mjs';
import { serve } from './server.mjs';

const OUT = fileURLToPath(new URL('../../docs/', import.meta.url));
const server = await serve();
const browser = await launch();

/** A message as the interface shows it, so the steps find the same controls in both languages. */
const messages = async (language) => JSON.parse(await readFile(new URL(`../../src/locales/${language}.json`, import.meta.url), 'utf8'));
const LANGUAGES = { en: { locale: 'en-US', suffix: '' }, tr: { locale: 'tr-TR', suffix: '-tr' } };

async function open(language, { theme = 'bugra', scale = 2 } = {}) {
  const m = await messages(language);
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: scale, locale: LANGUAGES[language].locale });
  const page = await context.newPage();
  await page.addInitScript((s) => {
    if (!localStorage.getItem('adbdebloat-demo-settings')) localStorage.setItem('adbdebloat-demo-settings', JSON.stringify(s));
  }, { theme, hintsSeen: true });
  await page.goto(`${server.url}?fast`);
  await page.getByRole('heading', { name: 'Redmi 5 Plus' }).waitFor();
  const bar = page.getByRole('region', { name: m.apps.selectionLabel });
  return {
    m,
    page,
    context,
    tab: (to) => page.getByRole('navigation').getByRole('button', { name: new RegExp(`^${m.nav[to]}`) }),
    box: (app) => page.getByRole('checkbox', { name: m.apps.select.replace('{name}', app), exact: true }),
    act: (action, count) => bar.getByRole('button', { name: m.action[`${action}Count`].other.replace('{count}', String(count)), exact: true }),
    start: (action, count) => page.getByRole('dialog').getByRole('button', { name: m.review.start[action].other.replace('{count}', String(count)) }),
    done: (ok, failed) => page.getByText(m.review.finished.replace('{ok}', String(ok)).replace('{failed}', String(failed))),
    close: () => page.getByRole('dialog').getByRole('button', { name: m.common.close, exact: true }),
  };
}

async function shoot(name, theme, steps = async () => {}) {
  for (const [language, { suffix }] of Object.entries(LANGUAGES)) {
    const ui = await open(language, { theme });
    await steps(ui);
    await ui.page.mouse.move(640, 780);
    await ui.page.waitForTimeout(400);
    await ui.page.screenshot({ path: `${OUT}screenshot-${name}${suffix}.png` });
    await ui.context.close();
    console.log(`docs/screenshot-${name}${suffix}.png`);
  }
}

/** One GIF: apps picked, the review, removed, and brought back with Undo. Each step stays a second. */
async function demo(language) {
  const ui = await open(language, { scale: 1 });
  const { page } = ui;
  const dir = await mkdtemp(path.join(tmpdir(), 'demo-'));
  let frame = 0;
  const film = async (count) => {
    for (let i = 0; i < count; i++) await page.screenshot({ path: path.join(dir, `${String(frame++).padStart(4, '0')}.png`) });
  };
  // The page has no mouse of its own in a picture, so a drawn arrow follows it.
  await page.evaluate(() => {
    const arrow = document.createElement('div');
    arrow.id = 'arrow';
    arrow.innerHTML = '<svg width="22" height="22" viewBox="0 0 22 22"><path d="M3 2l14 9-6 1.2-3 6z" fill="black" stroke="white" stroke-width="1.5"/></svg>';
    arrow.style.cssText = 'position:fixed;left:640px;top:420px;z-index:999;pointer-events:none';
    document.body.append(arrow);
  });
  let at = { x: 640, y: 420 };
  const click = async (locator) => {
    const b = await locator.boundingBox();
    const to = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
    for (let i = 1; i <= 4; i++) {
      const [x, y] = [at.x + ((to.x - at.x) * i) / 4, at.y + ((to.y - at.y) * i) / 4];
      await page.mouse.move(x, y);
      await page.evaluate(([left, top]) => Object.assign(document.getElementById('arrow').style, { left: `${left}px`, top: `${top}px` }), [x, y]);
      await film(1);
    }
    at = to;
    await locator.click();
    await page.waitForTimeout(200);
  };
  await film(8);
  await click(ui.tab('apps'));
  await film(10);
  for (const app of ['MIUI Daemon', 'Quick Apps', 'Weather']) await click(ui.box(app));
  await film(10);
  await click(ui.act('remove', 3));
  await film(16);
  await click(ui.start('remove', 3));
  await ui.done(3, 0).waitFor();
  await film(12);
  await click(ui.close().last());
  await film(10);
  await click(page.getByRole('status').getByRole('button', { name: ui.m.history.undo }));
  await ui.done(3, 0).waitFor();
  await film(18);
  await ui.context.close();
  const file = `${OUT}demo-remove-undo${LANGUAGES[language].suffix}.gif`;
  const filter = 'scale=1000:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=200:stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle';
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', '10', '-i', path.join(dir, '%04d.png'), '-vf', filter, file]);
  await rm(dir, { recursive: true });
  console.log(`${path.relative(process.cwd(), file)}: ${frame / 10} s`);
}

await Promise.all([
  shoot('apps', 'bugra', async ({ page, tab, box }) => {
    await tab('apps').click();
    for (const app of ['MIUI Daemon', 'Quick Apps', 'Wallpaper Carousel']) await box(app).check();
    await page.getByRole('row', { name: /Wallpaper Carousel/ }).click();
  }),
  shoot('review', 'bugra-light', async ({ tab, box, act }) => {
    await tab('apps').click();
    for (const app of ['MIUI Daemon', 'Quick Apps', 'Wallpaper Carousel', 'Mi Video', 'Gallery']) await box(app).check();
    await act('remove', 5).click();
  }),
  shoot('settings', 'nord', async ({ page }) => {
    await page.keyboard.press('Control+,');
  }),
  shoot('phone', 'bugra'),
  shoot('history', 'bugra-light', async ({ page, m, tab, box, act, start, done, close }) => {
    await tab('apps').click();
    for (const app of ['Weather', 'YouTube', 'Mi Video']) await box(app).check();
    await act('disable', 3).click();
    await start('disable', 3).click();
    await done(2, 1).waitFor();
    await close().last().click();
    await page.getByRole('status').getByRole('button', { name: m.common.close, exact: true }).click();
    await tab('history').click();
    await page.getByRole('button', { name: m.history.show }).click();
  }),
  demo('en'),
  demo('tr'),
]);

await browser.close();
server.close();
