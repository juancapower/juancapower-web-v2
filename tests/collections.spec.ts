import { expect, test } from './returning';

const base = '/juancapower-web-v2/';
for (const width of [320, 390, 768, 1440]) {
  test('Comunidad y Recursos a ' + width + 'px', async ({page}) => {
    await page.setViewportSize({width, height: 844});
    const main = page.getByRole('main');
    await page.goto(base + 'comunidad/');
    await expect(main.getByRole('link', {name:'Elegir mi grupo'})).toBeInViewport();
    await main.getByRole('link', {name:'Elegir mi grupo'}).press('Enter');
    await expect(main.locator('#grupos')).toBeFocused();
    const invites = main.getByRole('link', {name:/Unirme por WhatsApp/});
    await expect(invites).toHaveCount(2);
    for (const invite of await invites.all()) {
      await expect(invite).toHaveAttribute('target', '_blank');
      await expect(invite).toHaveAttribute('rel', 'noopener noreferrer');
    }
    await main.getByRole('link', {name:/Ver los lives/}).click();
    await expect(page).toHaveURL(base + 'conversaciones-que-despiertan/');

    await page.goto(base + 'recursos/');
    await expect(main.getByRole('link', {name:'Ver los recursos'})).toBeInViewport();
    await expect(main.getByRole('link', {name:'Explorar Mapa POWER 4'})).toHaveAttribute('href',base + 'test-power4/');
    await main.getByRole('link', {name:'Ver la guía de contenido'}).click();
    await expect(main.locator('#guia')).toBeInViewport();
    await expect(main.locator('a[download],a[href*=".pdf"],a[href*="kit-marca/"]')).toHaveCount(0);
    for (const id of ['smart','abundancia','kit','guia']) {
      const button = main.locator('#'+id+' button');
      await button.press('Enter');
      const modal = page.getByRole('dialog');
      await expect(modal).toBeVisible();
      await expect(modal.getByRole('checkbox')).not.toBeChecked();
      await expect(modal.locator('button[type=submit]')).toBeDisabled();
      await page.keyboard.press('Escape');
      await expect(button).toBeFocused();
    }
  });
}
