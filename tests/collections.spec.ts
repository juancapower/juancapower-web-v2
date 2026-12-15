import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';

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
    await expect(main.getByRole('link', {name:'Abrir el kit'})).toHaveAttribute('href','https://juancapower.github.io/recursos/kit-marca/');
    await main.getByRole('link', {name:'Ver la guía de contenido'}).click();
    await expect(main.locator('#guia')).toBeInViewport();
    const filename = 'recursos/guia-contenido-power-digital.pdf';
    const preview = main.getByRole('link', {name:/Vista previa/});
    await expect(preview).toHaveAttribute('target','_blank');
    await expect(preview).toHaveAttribute('href', base + filename);
    const pdf = await page.request.get(base + filename);
    expect(pdf.headers()['content-type']).toMatch(/^application\/pdf/);
    const original = await readFile('public/' + filename);
    expect((await pdf.body()).equals(original)).toBe(true);
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      main.getByRole('link', {name:'Descargar guía gratis'}).click(),
    ]);
    expect((await readFile(await download.path())).equals(original)).toBe(true);
    await expect(main.locator('form')).toHaveCount(0);
  });
}
