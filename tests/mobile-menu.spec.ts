import { expect, test } from './returning';

test('Mobile menu exposes routes, dismisses on Escape and restores WhatsApp', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/juancapower-web-v2/');
  const trigger = page.locator('.presence-menu summary');
  const shortcut = page.locator('.quick-whatsapp');
  await expect(shortcut).toHaveCSS('position', 'fixed');
  await trigger.click();
  const nav = page.getByRole('navigation', { name: 'Navegación móvil' });
  await expect(nav.getByRole('link')).toHaveCount(9);
  await expect(nav.getByRole('link', { name: 'Media Kit', exact: true })).toHaveAttribute('href', '/juancapower-web-v2/media-kit/');
  await expect(shortcut).toBeHidden();
  await page.screenshot({ path: info.outputPath('menu-390.png') });
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await expect(shortcut).toBeVisible();
  await trigger.click();
  await nav.getByRole('link', { name: 'Comunidad' }).click();
  await expect(page).toHaveURL(/\/comunidad\/$/);
});
