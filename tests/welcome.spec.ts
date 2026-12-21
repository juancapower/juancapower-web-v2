import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const root = '/juancapower-web-v2/';
const film = 'jc-film dialog';
const source = 'https://res.cloudinary.com/**/presentacion-v4-*.mp4';

for (const width of [320, 390, 1440]) {
  test(`Welcome is skippable before any video download at ${width}px`, async ({page}, info) => {
    await page.setViewportSize({ width, height: 844 });
    const requests: string[] = [];
    await page.route(source, route => {
      requests.push(route.request().url());
      return route.abort();
    });
    await page.clock.install();
    await page.clock.pauseAt(new Date(Date.now() + 2000));
    await page.goto(root);
    const dialog = page.locator(film);
    await expect(dialog.locator('.emblem')).toBeVisible();
    await expect(dialog.locator('video')).toHaveCount(0);
    await expect(dialog.locator('.continue')).toBeFocused();
    expect(await page.evaluate(() => ({...sessionStorage}))).toEqual({'juancapower.welcome.v1': '1'});
    expect(await page.evaluate(() => localStorage.length)).toBe(0);
    await page.clock.runFor(1050);
    expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await page.screenshot({path: info.outputPath('welcome.png')});
    await dialog.locator('.continue').click();
    await page.clock.fastForward(3000);
    await expect(dialog).not.toBeVisible();
    for (const route of ['', 'sobre-mi/', 'coaching/']) {
      if (route) await page.goto(root + route);
      else await page.reload();
      await page.clock.fastForward(3000);
      await expect(page.locator(film)).not.toBeVisible();
    }
    expect(requests).toEqual([]);
  });
}

test('New session enters through Speaker, starts muted with captions, allows escape on failure', async ({page}) => {
  await page.route(source, route => route.abort());
  await page.goto(root + 'speaker/');
  const dialog = page.locator(film);
  await expect(dialog).toBeVisible();
  const video = dialog.locator('video');
  await expect(video).toHaveJSProperty('muted', true);
  expect(await video.evaluate((v: HTMLVideoElement) => v.textTracks[0].mode)).toBe('showing');
  await expect(dialog.getByRole('alert')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(video).toHaveCount(0);
  await page.goto(root);
  await expect(page.locator(film)).not.toBeVisible();
});

test('Reduced motion waits for play and skips the reveal animation', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'});
  const media: string[] = [];
  await page.route(source, route => {
    media.push(route.request().url());
    return route.abort();
  });
  await page.goto(root);
  const dialog = page.locator(film);
  await expect(dialog.locator('video')).toHaveJSProperty('paused',true);
  expect(media).toEqual([]);
  expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa']).analyze()).violations).toEqual([]);
  await dialog.locator('.continue').click();
  await expect(dialog).not.toBeVisible();
});

test('The opening can be started with sound by choice', async ({page}) => {
  await page.route(source, route => route.abort());
  await page.goto(root + 'comunidad/', {waitUntil:'domcontentloaded'});
  await page.getByRole('button', {name:'Ver con sonido'}).click();
  await expect(page.locator(film + ' video')).toHaveJSProperty('muted', false);
});

test('Deep links, direct actions, legal documents and unavailable session storage remain accessible', async ({page}) => {
  for (const route of ['#experiencia', 'recursos/#crea-tu-2027', 'agenda/', 'test-power4/', 'contacto/', 'libro-de-reclamaciones/', 'privacidad/']) {
    await page.goto(root + route, {waitUntil:'domcontentloaded'});
    await expect(page.locator(film)).not.toBeVisible();
  }
  await page.addInitScript(() => {
    Object.defineProperty(window, 'sessionStorage', { get() { throw new DOMException('Blocked','SecurityError'); } });
  });
  await page.goto(root);
  await expect(page.locator(film)).not.toBeVisible();
  await expect(page.locator('jc-film .play')).toBeVisible();
});
