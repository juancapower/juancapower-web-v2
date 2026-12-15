import { test, expect } from '@playwright/test';

for (const width of [320, 390, 768, 1440]) {
  test(`Contacto dirige a Agenda, orientación y eventos a ${width}px`, async ({page}) => {
    const base = '/juancapower-web-v2/';
    await page.setViewportSize({ width, height: 844 });
    await page.goto(base + 'contacto/');
    await page.evaluate(() => document.fonts.ready);
    const main = page.getByRole('main');
    const book = main.getByRole('link', {name:'Agendar una cita'});
    await expect(book).toBeInViewport();
    await expect(book).toHaveAttribute('href', base + 'agenda/');
    await expect(main.getByRole('link', {name:'Agendar orientación'})).toHaveAttribute('href', base + 'agenda/');
    await expect(main.getByRole('link', {name:'WhatsApp', exact:true})).toHaveAttribute('href', /^https:\/\/wa\.me\/51963335717\?/);
    await expect(main.getByRole('link', {name:'Proponer un evento'})).toHaveAttribute('href', base + 'speaker/#solicitud');
    await expect(main.getByRole('link', {name:'Consultar por WhatsApp'})).toHaveAttribute('href', /conferencia/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await main.getByRole('link', {name:'Solicitar contacto'}).click();
    await expect(page).toHaveURL(/contacto\/#solicitud$/);
    await expect(main.locator('#solicitud form')).toBeInViewport();
  });
}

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
    const request = page.getByRole('link', { name:'Solicita una conferencia o taller' });
    await expect(request).toBeInViewport();
    await expect(page.locator('.formats article')).toHaveCount(3);
    const chat = page.locator('.stage .chat');
    await expect(chat).toHaveAttribute('href', /^https:\/\/wa\.me\/51963335717\?/);
    await expect(page.locator('#solicitud > div a')).toHaveAttribute('href', (await chat.getAttribute('href'))!);
    const topics = page.locator('.themes details');
    await expect(topics).toHaveCount(4);
    await expect(topics.first().locator('p')).toBeVisible();
    const toggle = topics.last().locator('summary');
    await toggle.press('Enter');
    await expect(topics.last().locator('p')).toBeVisible();
    await toggle.press('Space');
    await expect(topics.last().locator('p')).toBeHidden();
    await request.click();
    await expect(page).toHaveURL(/speaker\/#solicitud$/);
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
