// The built interface in Chromium against the simulated phone (src/api/mock.ts): every page opens
// without an error, nothing changes before the review, protected apps cannot be picked, a batch
// shows each result and lands in History, undo restores, adb can be downloaded, a phone can be
// paired over Wi-Fi, updates go through their states, every theme is readable, and nothing is cut
// off in a small window or at the largest interface size.
//   npm run test:ui   (builds first; CHROMIUM_PATH picks a browser when Playwright finds none)
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { launch } from './browser.mjs';
import { serve } from './server.mjs';

let server;
let browser;

before(async () => {
  server = await serve();
  browser = await launch();
});
after(async () => {
  await browser?.close();
  server?.close();
});

async function open({ scenario, query = '', settings, width = 1280, height = 800, locale = 'en-US', colorScheme = 'dark' } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, locale, colorScheme });
  const page = await context.newPage();
  const problems = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') problems.push(m.text());
  });
  page.on('response', (r) => {
    if (r.status() >= 400) problems.push(`${r.status()} ${r.url()}`);
  });
  if (settings) {
    await page.goto(`${server.url}?fast`);
    await page.evaluate((s) => localStorage.setItem('adbdebloat-demo-settings', JSON.stringify(s)), settings);
  }
  await page.goto(`${server.url}?fast${scenario ? `&scenario=${scenario}` : ''}${query}`);
  await page.getByRole('heading', { name: /^(Phone|Telefon)$/ }).waitFor();
  return { page, context, problems };
}

const nav = (page, name) => page.getByRole('navigation', { name: /^(Pages|Sayfalar)$/ }).getByRole('button', { name: new RegExp(`^${name}`) }).click();
const SETTINGS = /^(Settings|Ayarlar)$/;
async function settings(page, section) {
  await page.keyboard.press('Control+,');
  const dialog = page.getByRole('dialog', { name: SETTINGS });
  if (section) await dialog.getByRole('navigation').getByRole('button', { name: section }).click();
  return dialog;
}
const themeOf = (page) => page.evaluate(() => document.documentElement.dataset.theme);
const row = (page, name) => page.getByRole('row', { name: new RegExp(name) });

// Each test has a browser context of its own, so a few run at the same time.
describe('interface', { concurrency: 4 }, () => {
test('every page opens without an error', async () => {
  const { page, context, problems } = await open();
  await page.getByRole('heading', { name: 'Redmi 5 Plus' }).waitFor();
  for (const [name, heading] of [
    ['Apps', 'Apps'],
    ['History', 'History'],
    ['Phone', 'Phone'],
  ]) {
    await nav(page, name);
    // An empty History says so in its own heading.
    await page.getByRole('heading', { name: heading === 'History' ? 'Nothing changed yet' : heading, exact: true }).waitFor();
  }
  assert.deepEqual(problems, []);
  await context.close();
});

test('protected apps cannot be picked and say why', async () => {
  const { page, context } = await open();
  await nav(page, 'Apps');
  await row(page, 'MIUI System Ads|Weather').first().waitFor();
  // The launcher and the keyboard in use, and an Unsafe package, have no checkbox.
  for (const name of ['System Launcher', 'Gboard', 'System UI']) {
    const r = row(page, name);
    assert.equal(await r.getByRole('checkbox').count(), 0, name);
  }
  await row(page, 'Gboard').click();
  const panel = page.getByRole('complementary', { name: 'Gboard' });
  await panel.getByText('It is the keyboard in use').waitFor();
  assert.equal(await panel.getByRole('button', { name: 'Remove' }).count(), 0);
  // Expert ones too, until expert mode is on.
  await row(page, 'Battery & Performance').click();
  await page.getByRole('complementary', { name: 'Battery & Performance' }).getByText('Turn on expert mode').waitFor();
  await context.close();
});

test('nothing changes before the review, and the batch lands in History where it can be undone', async () => {
  const { page, context, problems } = await open();
  await nav(page, 'Apps');
  await row(page, 'Weather').first().waitFor();
  await page.getByRole('checkbox', { name: 'Select Weather' }).check();
  await page.getByRole('checkbox', { name: 'Select YouTube', exact: true }).check();
  await page.getByRole('checkbox', { name: 'Select Facebook Services' }).check();
  const bar = page.getByRole('region', { name: 'Selection' });
  await bar.getByText('3 selected').waitFor();

  // Cancel the review: nothing changed.
  await bar.getByRole('button', { name: 'Remove 3' }).click();
  let dialog = page.getByRole('dialog', { name: 'Remove 3 apps?' });
  await dialog.getByText('3 apps will be removed').waitFor();
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await dialog.waitFor({ state: 'detached' });
  assert.equal(await row(page, 'Select Weather').getByText('Installed', { exact: true }).count(), 1);

  // Disable: MIUI refuses it for its weather app, and the result says so.
  await bar.getByRole('button', { name: 'Disable 3' }).click();
  dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Disable 3 apps' }).click();
  await dialog.getByText('Done: 2 changed, 1 not changed.').waitFor();
  await dialog.getByText("The phone's maker does not let adb disable this app").waitFor();
  await dialog.getByText('Remove them instead').waitFor();
  await dialog.getByRole('button', { name: 'Close' }).last().click();

  // A notice offers the way back too.
  await page.getByRole('status').getByRole('button', { name: 'Undo' }).waitFor();

  // History lists the batch; Undo starts at once and restores both.
  await nav(page, 'History');
  await page.getByText('Disabled 3 apps').waitFor();
  await page.getByRole('main').getByRole('button', { name: 'Undo' }).click();
  // The title follows the batch: "Restoring 2 apps", then "Finished".
  dialog = page.getByRole('dialog', { name: 'Finished' });
  await dialog.getByText('Done: 2 changed, 0 not changed.').waitFor();
  await dialog.getByRole('button', { name: 'Close' }).last().click();
  await page.getByText('Restored 2 apps').waitFor();
  assert.deepEqual(problems, []);
  await context.close();
});

test('an app the owner installed gets a warning, and undo says it is gone', async () => {
  const { page, context, problems } = await open();
  await nav(page, 'Apps');
  await page.getByPlaceholder('Search name or package').fill('spotify');
  await page.getByRole('checkbox', { name: /^Select .*spotify/i }).check();
  await page.getByRole('region', { name: 'Selection' }).getByRole('button', { name: 'Remove 1' }).click();
  let dialog = page.getByRole('dialog');
  await dialog.getByText('1 app here cannot be restored').waitFor();
  await dialog.getByRole('button', { name: 'Remove 1 app' }).click();
  await dialog.getByText('Done: 1 changed, 0 not changed.').waitFor();
  await dialog.getByRole('button', { name: 'Close' }).last().click();
  await nav(page, 'History');
  await page.keyboard.press('Control+z');
  dialog = page.getByRole('dialog', { name: 'Finished' });
  await dialog.getByText('Done: 0 changed, 1 not changed.').waitFor();
  await dialog.getByText('The phone no longer has its APK').waitFor();
  assert.deepEqual(problems, []);
  await context.close();
});

test('select recommended picks only what may go', async () => {
  const { page, context } = await open();
  await nav(page, 'Apps');
  const select = page.getByRole('button', { name: /^Select \d+ recommended$/ });
  await select.waitFor();
  const n = Number((await select.innerText()).match(/\d+/)[0]);
  await select.click();
  await page.getByRole('region', { name: 'Selection' }).getByText(`${n} selected`).waitFor();
  await page.getByRole('region', { name: 'Selection' }).getByRole('button', { name: `Remove ${n}` }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByText(`${n} apps will be removed`).waitFor();
  // Every app in the list is marked Recommended, so there is no warning about others.
  assert.equal(await dialog.getByText('not marked Recommended').count(), 0);
  // Nor one the owner installed, which could not be restored.
  assert.equal(await dialog.getByText('cannot be restored').count(), 0);
  // Tab stays in the dialog, also when the focus was on nothing.
  await page.evaluate(() => document.activeElement.blur());
  await page.keyboard.press('Shift+Tab');
  assert.equal(await page.evaluate(() => !!document.activeElement.closest('[role=dialog]')), true);
  await context.close();
});

test('expert mode asks first and then lets Expert apps through', async () => {
  const { page, context } = await open();
  await settings(page, 'Safety');
  await page.getByRole('switch', { name: 'Expert mode' }).click();
  const dialog = page.getByRole('dialog', { name: 'Turn on expert mode?' });
  await dialog.getByRole('button', { name: 'Turn on' }).click();
  await page.getByRole('switch', { name: 'Expert mode', checked: true }).waitFor();
  await page.getByRole('button', { name: 'Done' }).click();
  await nav(page, 'Apps');
  await row(page, 'Battery & Performance').getByRole('checkbox').waitFor();
  await context.close();
});

test('without adb, platform-tools can be downloaded', async () => {
  const { page, context, problems } = await open({ scenario: 'noadb' });
  await page.getByRole('heading', { name: 'adbDebloat needs adb' }).waitFor();
  await page.getByRole('button', { name: 'Download platform-tools' }).click();
  await page.getByText(/adb 35\.0\.2 is ready/).waitFor();
  await page.getByRole('heading', { name: 'Connect your phone' }).waitFor();
  assert.deepEqual(problems, []);
  await context.close();
});

test('a phone waiting for permission says what to do, then comes in', async () => {
  const { page, context } = await open({ scenario: 'unauthorized' });
  await page.getByText('Allow USB debugging on the phone').waitFor();
  await page.getByRole('heading', { name: 'Redmi 5 Plus' }).waitFor({ timeout: 8000 });
  await page.getByRole('button', { name: 'Choose apps to remove' }).waitFor();
  await context.close();
});

test('pairing and connecting over Wi-Fi', async () => {
  const { page, context } = await open({ scenario: 'nophone' });
  await page.getByRole('heading', { name: 'Connect your phone' }).waitFor();
  await page.getByLabel('Pairing address').fill('192.168.1.23:37145');
  await page.getByLabel('Pairing code').fill('000000');
  await page.getByRole('button', { name: 'Pair', exact: true }).click();
  await page.getByText(/Wrong password/).waitFor();
  await page.getByLabel('Pairing code').fill('123456');
  await page.getByRole('button', { name: 'Pair', exact: true }).click();
  await page.getByText(/^Paired\./).waitFor();
  await page.getByLabel('Address', { exact: true }).fill('192.168.1.23:41235');
  await page.getByRole('button', { name: 'Connect', exact: true }).click();
  await page.getByText('Connected over Wi-Fi', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Disconnect' }).waitFor();
  await context.close();
});

test('theme, size and language change at once and are kept', async () => {
  const { page, context } = await open({ colorScheme: 'light' });
  assert.equal(await themeOf(page), 'bugra-light');
  await settings(page);
  await page.getByRole('radio', { name: 'Nord' }).click();
  assert.equal(await themeOf(page), 'nord');
  await page.getByRole('radio', { name: '125 %' }).click();
  await page.keyboard.press('Control+-');
  await page.getByRole('radio', { name: '110 %', checked: true }).waitFor();
  await page.getByRole('radio', { name: 'Türkçe' }).click();
  await page.getByRole('heading', { name: 'Ayarlar', exact: true }).waitFor();
  await page.reload();
  await page.getByRole('heading', { name: 'Telefon' }).waitFor();
  assert.equal(await themeOf(page), 'nord');
  assert.equal(await page.evaluate(() => document.documentElement.lang), 'tr');
  assert.equal(await page.evaluate(() => document.documentElement.style.zoom), '110%');
  await context.close();
});

test('Settings opens and closes in each way, and every section opens at its top', async () => {
  const { page, context, problems } = await open({ height: 620 });
  let dialog = await settings(page);
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'detached' });
  await page.getByRole('button', { name: 'Settings (Ctrl+,)' }).click();
  await dialog.getByRole('button', { name: 'Done' }).click();
  await dialog.waitFor({ state: 'detached' });
  dialog = await settings(page);
  await page.mouse.click(8, 300);
  await dialog.waitFor({ state: 'detached' });

  await settings(page);
  const size = () => dialog.evaluate((el) => `${el.offsetWidth}x${el.offsetHeight}`);
  const top = () => page.locator('.settings-scroll').evaluate((el) => el.scrollTop);
  const first = await size();
  for (const section of ['Safety', 'Package list', 'adb', 'About', 'Appearance']) {
    await page.locator('.settings-scroll').evaluate((el) => (el.scrollTop = 9999));
    await dialog.getByRole('navigation').getByRole('button', { name: section, exact: true }).click();
    await dialog.getByRole('heading', { name: section, exact: true }).waitFor();
    assert.equal(await top(), 0, section);
    assert.equal(await size(), first, `${section} changes the size of the window`);
  }
  assert.deepEqual(problems, []);
  await context.close();
});

test('a path that is not adb is refused below the field, and the old one stays', async () => {
  const { page, context } = await open();
  const dialog = await settings(page, 'adb');
  await dialog.getByLabel('adb to use').fill('C:\\nothing\\here.exe');
  await page.keyboard.press('Enter');
  await dialog.getByText('adb does not run from there').waitFor();
  await dialog.getByText(/^Using adb/).waitFor();
  await context.close();
});

test('the keys work, and wait while a window is open', async () => {
  const { page, context, problems } = await open();
  await page.getByRole('heading', { name: 'Redmi 5 Plus' }).waitFor();
  await page.keyboard.press('Control+2');
  await page.getByRole('heading', { name: 'Apps', exact: true }).waitFor();
  // Ctrl+K: the first result runs on Enter, other words find it too, settings lead to their section.
  await page.keyboard.press('Control+k');
  await page.keyboard.type('shortcuts');
  await page.keyboard.press('Enter');
  await page.getByRole('dialog', { name: 'All keys' }).waitFor();
  await page.keyboard.press('Control+3');
  await page.keyboard.press('Escape');
  await page.getByRole('heading', { name: 'Apps', exact: true }).waitFor();
  await page.keyboard.press('Control+k');
  await page.keyboard.type('expert');
  await page.keyboard.press('Enter');
  await page.getByRole('switch', { name: 'Expert mode' }).waitFor();
  await page.keyboard.press('Escape');
  // F11 leaves full screen the way it came: a window that filled the screen fills it again.
  const size = page.getByRole('button', { name: /^(Maximize|Restore)$/ });
  await size.click();
  assert.equal(await size.getAttribute('title'), 'Maximize');
  await size.click();
  await page.keyboard.press('F11');
  assert.equal(await page.locator('.titlebar').getAttribute('data-tauri-drag-region'), 'false');
  await size.click();
  assert.equal(await page.locator('.titlebar').getAttribute('data-tauri-drag-region'), 'deep');
  assert.equal(await size.getAttribute('title'), 'Restore');
  assert.deepEqual(problems, []);
  await context.close();
});

test('the menu on the logo and the menu of an app', async () => {
  const { page, context } = await open();
  await page.getByRole('heading', { name: 'Redmi 5 Plus' }).waitFor();
  await page.getByRole('button', { name: /^adbDebloat/ }).click();
  await page.getByRole('menuitem', { name: /All keys/ }).click();
  await page.keyboard.press('Escape');
  await nav(page, 'Apps');
  // A protected app: the commands are there, dimmed, and say why.
  await row(page, 'Gboard').click({ button: 'right' });
  const remove = page.getByRole('menuitem', { name: 'Remove' });
  assert.equal(await remove.getAttribute('aria-disabled'), 'true');
  assert.match(await remove.getAttribute('title'), /keyboard in use/);
  await page.keyboard.press('Escape');
  await row(page, 'Select Weather').click({ button: 'right' });
  await remove.click();
  await page.getByRole('dialog', { name: 'Remove 1 app?' }).waitFor();
  await context.close();
});

test('without its own title bar the window buttons are the system\'s', async () => {
  const { page, context } = await open();
  const minimize = page.getByRole('button', { name: 'Minimize' });
  assert.equal(await minimize.count(), 1);
  await settings(page);
  await page.getByRole('switch', { name: 'Its own title bar' }).click();
  await minimize.waitFor({ state: 'detached' });
  await context.close();
});

test('an update is offered, downloaded and refused when it is broken', async () => {
  const { page, context, problems } = await open({ query: '&update=installed' });
  await page.getByRole('button', { name: /9\.9\.0 is available/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Settings' });
  await dialog.getByText('An example of a line').waitFor();
  await dialog.getByRole('button', { name: 'Download the update' }).click();
  await dialog.getByText(/^Downloading version 9\.9\.0/).waitFor();
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await dialog.getByRole('button', { name: 'Download the update' }).click();
  await dialog.getByText('Version 9.9.0 is downloaded and checked.').waitFor();
  await dialog.getByRole('button', { name: 'Close and update' }).waitFor();
  assert.deepEqual(problems, []);
  await context.close();

  const broken = await open({ query: '&update=broken' });
  await broken.page.getByRole('button', { name: /9\.9\.0 is available/ }).click();
  await broken.page.getByRole('button', { name: 'Download the update' }).click();
  await broken.page.getByText('The downloaded file is not the one that was published').waitFor();
  await broken.page.getByRole('button', { name: 'Try again' }).waitFor();
  await broken.context.close();
});

test('without a connection the start is silent and the button says why', async () => {
  const { page, context } = await open({ query: '&update=offline' });
  await page.getByRole('heading', { name: 'Redmi 5 Plus' }).waitFor();
  await page.waitForTimeout(700);
  assert.equal(await page.getByText('could not be reached').count(), 0);
  await settings(page, 'About');
  await page.getByRole('button', { name: 'Look for a new version' }).click();
  await page.getByText('github.com could not be reached').waitFor();
  await context.close();
});

/** Elements whose text is wider than their box without an ellipsis, or that stick out of the window. */
const cutOff = (page) =>
  page.evaluate(() => {
    const out = [];
    const width = innerWidth;
    for (const el of document.querySelectorAll('.titlebar *, .statusbar *, .main *, [role=dialog], [role=dialog] *')) {
      if (el.closest('svg') || !el.getClientRects().length) continue;
      const box = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      if (box.right > width + 1 || box.left < -1) out.push(`${el.className || el.tagName} leaves the window: ${el.textContent.slice(0, 30)}`);
      if (s.overflowX === 'hidden' && s.textOverflow !== 'ellipsis' && el.scrollWidth > el.clientWidth + 1) out.push(`${el.className} cuts off: ${el.textContent.slice(0, 30)}`);
    }
    return out;
  });

test('nothing is cut off at 1280 x 720, at 150 % and in the smallest window', async () => {
  // 150 % leaves 1280 x 720 with the room of 853 x 480; 860 x 500 is the smallest window.
  for (const [width, height, zoom] of [
    [1280, 720, 100],
    [1280, 720, 150],
    [860, 500, 100],
  ]) {
    const at = `${width}x${height} at ${zoom} %`;
    const { page, context, problems } = await open({ width: Math.round((width * 100) / zoom), height: Math.round((height * 100) / zoom), locale: 'tr-TR', query: '&update=installed' });
    await page.getByRole('heading', { name: 'Redmi 5 Plus' }).waitFor();
    for (const name of ['Telefon', 'Uygulamalar', 'Geçmiş']) {
      await nav(page, name);
      await page.waitForTimeout(100);
      assert.deepEqual(await cutOff(page), [], `${name}, ${at}`);
    }
    const dialog = await settings(page);
    for (const section of ['Görünüm', 'Güvenlik', 'Paket listesi', 'adb', 'Hakkında']) {
      await dialog.getByRole('navigation').getByRole('button', { name: section, exact: true }).click();
      assert.deepEqual(await cutOff(page), [], `${section}, ${at}`);
    }
    assert.deepEqual(problems, []);
    await context.close();
  }
});

test('text is readable in every theme', async () => {
  const themes = JSON.parse(await readFile(new URL('../../src/styles/themes.json', import.meta.url), 'utf8'));
  const { page, context } = await open();
  // Without the fade between two themes, every color is the final one.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await nav(page, 'Apps');
  await row(page, 'Gboard').click();
  await settings(page);
  const low = await page.evaluate((ids) => {
    const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const rgba = (color) => {
      c.clearRect(0, 0, 1, 1);
      c.fillStyle = color;
      c.fillRect(0, 0, 1, 1);
      return [...c.getImageData(0, 0, 1, 1).data];
    };
    const light = ([r, g, b]) => {
      const [x, y, z] = [r, g, b].map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
      return 0.2126 * x + 0.7152 * y + 0.0722 * z;
    };
    const ground = (el) => {
      for (let e = el; e; e = e.parentElement) {
        const color = rgba(getComputedStyle(e).backgroundColor);
        if (color[3] === 255) return color;
      }
      return rgba('white');
    };
    const found = new Set();
    for (const id of ids) {
      document.documentElement.dataset.theme = id;
      for (const el of document.querySelectorAll('#app *')) {
        if (el.closest('svg, :disabled, [aria-disabled=true]') || ![...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim())) continue;
        const [a, b] = [light(rgba(getComputedStyle(el).color)), light(ground(el))];
        const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        if (ratio < 4.5) found.add(`${id}: ${el.className || el.tagName} ${ratio.toFixed(2)}`);
      }
    }
    return [...found];
  }, themes.map((t) => t.id));
  assert.deepEqual(low, []);
  await context.close();
});
});
