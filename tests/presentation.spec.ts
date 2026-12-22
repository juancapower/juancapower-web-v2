import { test, expect } from '@playwright/test';

for (const [route, christmas] of [['', true], ['sobre-mi/', true], ['sobre-mi/', false]] as const) {
  test(`Presentation opens on demand and returns focus (${route || 'home'} · ${christmas ? 'Navidad' : 'enero'})`, async ({page, request}) => {
    await page.clock.setFixedTime(christmas ? new Date(2026, 11, 24, 12) : new Date(2027, 0, 7, 12));
    await page.setViewportSize({width: route ? 1440 : 390, height: 844});
    const requests: string[] = [];
    await page.route('https://res.cloudinary.com/**', async request => {
      requests.push(request.request().url());
      await request.abort();
    });
    await page.goto('/juancapower-web-v2/' + route);
    const open = page.locator('jc-film').getByRole('link', {name: /Ver video/i});
    const modal = page.getByRole('dialog', {name: 'Presentación de JuanCa Power'});
    if (route && christmas) {
      await expect(page.locator('.sleigh-flight img')).toBeAttached();
      await expect(modal).not.toBeVisible();
    } else {
      await page.locator('jc-film .continue').click();
    }
    await expect(open).toHaveAttribute('aria-haspopup', 'dialog');
    await expect(open).toHaveAttribute('href', /^https:\/\/res\.cloudinary\.com\/ddn6qh7ve\/video\/upload\/.+\.mp4$/);
    await expect(page.locator('jc-film video')).toHaveCount(0);
    expect(requests).toEqual([]);

    await open.focus();
    await open.press('Enter');
    await expect(modal).toBeVisible();
    await expect(modal.getByRole('alert')).toBeVisible();
    expect(requests).toContain(await open.getAttribute('href'));
    const video = modal.locator('video[controls][playsinline]');
    await expect(video).toBeVisible();
    const subtitles = await video.locator('track[kind="captions"][srclang="es"]').getAttribute('src');
    const track = await request.get(subtitles!);
    expect(track.ok()).toBeTruthy();
    expect(await track.text()).toMatch(/^WEBVTT[\s\S]+Porque construir una vida Power/);
    await page.keyboard.press('Escape');
    await expect(open).toBeFocused();
    await expect(page.locator('jc-film video')).toHaveCount(0);
    await open.click();
    await modal.getByRole('button', {name:'Cerrar video y continuar'}).click();
    await expect(modal).not.toBeVisible();
    await expect(open).toBeFocused();
  });
}
