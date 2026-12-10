import { expect, test } from '@playwright/test';

for (const width of [320, 360, 390, 414, 768, 1440]) {
  test(`WhatsApp leaves both Home actions clickable at ${width}px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 780 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/juancapower-web-v2/');
    const shortcut = page.getByRole('link', { name: 'Escribir a JuanCa Power por WhatsApp' });
    const actions = page.locator('.presence-actions').first().getByRole('link');
    await expect(actions).toHaveCount(2);
    for (const action of await actions.all()) {
      // Align the action with the height of the former fixed bubble.
      await action.evaluate(el => window.scrollBy(0, el.getBoundingClientRect().bottom - innerHeight + 24));
      const target = await action.boundingBox();
      const bubble = await shortcut.boundingBox();
      expect(target).toBeTruthy();
      expect(bubble).toBeTruthy();
      const a = target!, b = bubble!;
      expect(a.x + a.width <= b.x || b.x + b.width <= a.x ||
        a.y + a.height <= b.y || b.y + b.height <= a.y).toBe(true);
      await action.click({ trial: true });
    }
    if (width === 390) await page.screenshot({ path: info.outputPath('hero-actions-390.png') });
    await shortcut.scrollIntoViewIfNeeded();
    await shortcut.click({ trial: true });
    expect((await shortcut.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await expect(shortcut).toHaveAttribute('href', /wa\.me\/51963335717/);
  });
}
