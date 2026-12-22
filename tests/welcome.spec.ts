import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const root = '/juancapower-web-v2/';
const film = 'jc-film dialog';
const source = 'https://res.cloudinary.com/**/presentacion-v4-*.mp4';
const christmas = new Date(2026, 11, 24, 12);
const sleigh = '.sleigh-flight img';

for (const width of [390, 1440]) {
  test(`Navidad a ${width}px · vuelo único en páginas interiores y video independiente en Inicio`, async ({ page }) => {
    await page.clock.setFixedTime(christmas);
    await page.setViewportSize({ width, height: 844 });
    await page.route(source, route => route.abort());
    const flights: string[] = [];
    page.on('request', request => {
      if (request.url().endsWith('/trineo-2026.svg')) flights.push(request.url());
    });
    const video = page.locator(film);
    const santa = page.locator(sleigh);
    const visitHome = async () => {
      await page.goto(root);
      await expect(video).toBeVisible();
      await expect(santa).toHaveCount(0);
      await video.locator('.continue').click();
    };
    if (width === 1440) await visitHome();
    await page.goto(root + (width === 390 ? 'recursos/#crea-tu-2027' : 'speaker/'));
    await expect(santa).toBeAttached();
    await expect(video).not.toBeVisible();
    await expect(santa).toHaveCSS('pointer-events', 'none');
    const [start, middle, end] = await santa.evaluate(img => {
      const flight = img.getAnimations()[0];
      flight.pause();
      const duration = Number(flight.effect!.getTiming().duration);
      return [0, .5, .99].map(fraction => {
        flight.currentTime = fraction * duration;
        return img.getBoundingClientRect().left;
      });
    });
    expect(start).toBeLessThan(0);
    expect(middle).toBeGreaterThan(0);
    expect(end).toBeGreaterThan(middle);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await santa.evaluate(img => img.getAnimations()[0].finish());
    await expect(santa).toHaveCount(0);
    await page.reload();
    for (const route of ['contacto/', 'sobre-mi/', 'comunidad/']) {
      await page.goto(root + route);
      await expect(santa).toHaveCount(0);
      await expect(video).not.toBeVisible();
    }
    if (width === 390) await visitHome();
    expect(flights).toHaveLength(1);
    expect(await page.evaluate(() => ({...sessionStorage}))).toEqual({
      'juancapower.sleigh.2026': '1', 'juancapower.welcome.v1': '1',
    });
  });
}

test('Navidad · sin vuelo ni video automático si se reduce el movimiento o se bloquea la sesión', async ({page}) => {
  await page.clock.setFixedTime(christmas);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto(root + 'speaker/');
  await expect(page.locator(sleigh + ', jc-film dialog[open]')).toHaveCount(0);
  expect(await page.evaluate(() => sessionStorage.length)).toBe(0);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.addInitScript(() => {
    Object.defineProperty(window,'sessionStorage',{ get() { throw new DOMException('Blocked'); } });
  });
  await page.goto(root + 'coaching/');
  await expect(page.locator(sleigh + ', jc-film dialog[open]')).toHaveCount(0);
  await expect(page.getByRole('main')).toBeVisible();
});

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

test('Outside the holidays Speaker starts muted with captions and allows escape on failure', async ({page}) => {
  await page.clock.setFixedTime(new Date(2027, 0, 7, 12));
  await page.route(source, route => route.abort());
  await page.goto(root + 'speaker/');
  await expect(page.locator('.sleigh-flight img')).toHaveCount(0);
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
  await page.goto(root, {waitUntil:'domcontentloaded'});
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
