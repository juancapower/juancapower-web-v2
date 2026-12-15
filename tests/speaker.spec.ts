import { test, expect } from '@playwright/test';

for (const width of [390, 1440]) {
  test('Speaker request from the gallery at ' + width, async ({page}, info) => {
    await page.setViewportSize({width, height:900});
    const submissions: string[] = [];
    page.on('request', request => {
      if (request.method() === 'POST') submissions.push(request.url());
    });
    await page.goto('/juancapower-web-v2/');
    await page.locator('.reel-next a').click();
    await expect(page).toHaveURL(/\/speaker\/$/);
    await page.locator('main a[href="#solicitud"]').click();
    const form = page.locator('#solicitud form');
    await expect(form).toBeVisible();
    await form.getByLabel('Nombre y apellido').fill('Prueba Ejemplo');
    await form.getByLabel('Organización').fill('Empresa de prueba');
    await form.getByLabel('Correo de contacto').fill('prueba@example.invalid');
    await form.getByLabel('Tipo de actividad').selectOption('Taller');
    await form.getByLabel('Tema y objetivo').fill('Definir las prioridades del equipo.');
    await form.getByRole('button').click();
    await expect(form.getByRole('checkbox')).toBeFocused();
    await form.getByRole('checkbox').check();
    await form.getByRole('button').click();
    await expect(form.getByRole('status')).toContainText('no envió');
    expect(submissions).toEqual([]);
    await page.locator('#solicitud').screenshot({path:info.outputPath('speaker-'+width+'.png')});
  });
}
test('Orientation form validates contact independently of anonymous results', async ({page}) => {
  const sent: string[] = [];
  page.on('request', req => { if (req.method() === 'POST') sent.push(req.url()); });
  await page.goto('/juancapower-web-v2/contacto/#solicitud');
  const form = page.locator('#solicitud form');
  await expect(form.locator('[name="scores"],[name="answers"],[name="marketing"]')).toHaveCount(0);
  await form.getByLabel('Nombre y apellido').fill('Ejemplo');
  await form.getByLabel('Correo de contacto').fill('prueba@example.invalid');
  await form.getByRole('button').click();
  await expect(form.getByRole('checkbox')).toBeFocused();
  await form.getByRole('checkbox').check();
  await form.getByRole('button').click();
  await expect(form.getByRole('status')).toContainText('no envió');
  expect(sent).toEqual([]);
});
