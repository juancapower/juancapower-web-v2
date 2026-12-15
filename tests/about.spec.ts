import { expect, test } from '@playwright/test';

for (const width of [320, 390, 768, 1440]) {
  test(`Sobre mí · recorrido y enlaces a ${width}px`, async ({ page }) => {
    const base = '/juancapower-web-v2/';
    await page.setViewportSize({ width, height: 844 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(base + 'sobre-mi/');
    await page.evaluate(() => document.fonts.ready);
    const main = page.getByRole('main');
    const booking = main.getByRole('link', { name: 'Conversemos' });
    await expect(booking).toHaveAttribute('href', base + 'agenda/');
    await expect(booking).toBeInViewport({ ratio: 1 });
    const story = main.getByRole('link', { name: 'Mi trayectoria' });
    await story.focus();
    await page.keyboard.press('Enter');
    await expect(main.getByRole('heading', { name: /Entender los sistemas/ })).toBeInViewport();
    await expect(main.getByRole('link', { name: /Coaching POWER 4/ })).toHaveAttribute('href', base + 'coaching/');
    await expect(main.getByRole('link', { name: /conferencias y talleres/ })).toHaveAttribute('href', base + 'speaker/');
    await expect(main.getByRole('img')).toHaveCount(3);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}
