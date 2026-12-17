import {test,expect} from './returning';
import AxeBuilder from '@axe-core/playwright';
for (const width of [320,360,390,768,1024,1440,1920]) test(`coaching ${width}`, async ({page},info) => {
  await page.setViewportSize({width,height:900});
  await page.goto('/juancapower-web-v2/coaching/');
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator('h1')).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect((await new AxeBuilder({page}).analyze()).violations).toEqual([]);
  await expect(page.getByRole('link',{name:/Agenda tu sesión de orientación/}).first()).toHaveAttribute('href','/juancapower-web-v2/agenda/');
  await expect(page.locator('.coach-hero .presence-button')).toBeInViewport();
  await page.locator('.coach-hero img').evaluate((image: HTMLImageElement) => image.decode());
  await expect(page.locator('body')).not.toContainText(/690|1,?190|S\//);
  const photo = page.locator('.process img');
  await photo.scrollIntoViewIfNeeded();
  await photo.evaluate((image: HTMLImageElement) => image.decode());
  await page.evaluate(() => window.scrollTo({top:0,behavior:'instant'}));
  await page.screenshot({path:info.outputPath(`coaching-full-${width}.png`),fullPage:true,animations:'disabled'});
});

test('Programas, FAQ y orientación opcional', async ({page}) => {
  await page.goto('/juancapower-web-v2/coaching/');
  const booking = await page.locator('.coach-hero .presence-button').getAttribute('href');
  expect(booking).toBe('/juancapower-web-v2/agenda/');
  await expect(page.locator('.method-copy h2')).toContainText('Descubre');
  await expect(page.locator('.method-copy a')).toHaveAttribute('href','/juancapower-web-v2/test-power4/');
  await page.getByText('Comparar programas', {exact:false}).click();
  await expect(page).toHaveURL(/#programas$/);
  await expect(page.locator('.coach-lead')).toContainText('orientación gratuita de 45 minutos');
  await expect(page.locator('#programas .terms')).toContainText('no se descuenta de tu bolsa de horas');
  for (const [name, hours] of [['Despierta','5 horas'], ['Vive','10 horas']]) {
    const program = page.locator('#programas article').filter({hasText:name});
    await expect(program.getByRole('heading',{level:3})).toHaveText(name);
    await expect(program.locator('header strong')).toHaveText(hours);
    await expect(program.getByRole('link')).toHaveAttribute('href', booking!);
    await expect(program).not.toContainText('S/');
  }
  await page.locator('.coach-faq summary').first().press('Enter');
  await expect(page.locator('.coach-faq details').first()).toContainText('Es opcional');
  await expect(page.locator('.coach-faq details p').first()).toBeVisible();
  const faq=page.locator('.coach-faq');
  for (const [question,answer] of [
    ['después de la orientación','no te compromete a contratar'],
    ['pagar en cuotas','fechas de pago'],
    ['cambiar o cancelar','al menos 24 horas'],
    ['dejar el programa','según la ley aplicable'],
    ['tratamiento psicológico','no sustituye la atención psicológica']
  ]) {
    const item=faq.locator('details').filter({hasText:question});
    await item.locator('summary').press('Enter');
    await expect(item.locator('p')).toBeVisible();
    await expect(item.locator('p')).toContainText(answer);
  }
  await expect(faq.getByRole('link',{name:'Consultar las condiciones comerciales'})).toHaveAttribute('href','/juancapower-web-v2/terminos/');
  await expect(page.locator('.presence-close a')).toHaveAttribute('href',booking!);
});

test('Las condiciones de la oferta coinciden con las de contratación sin publicar tarifas', async ({page}) => {
  await page.goto('/juancapower-web-v2/coaching/');
  const cases = [['Despierta',5,60,2], ['Vive',10,120,4]] as const;
  for (const [name,hours,days,installments] of cases) {
    const card = page.locator('#programas article').filter({hasText:name});
    await expect(card).toContainText(`${hours} horas`);
    await expect(card).toContainText(`${days} días de vigencia · Hasta ${installments} cuotas`);
  }
  await page.getByRole('link',{name:'Consultar las condiciones comerciales'}).click();
  const terms = page.locator('main');
  for (const [name,hours,days,installments] of cases) {
    await expect(terms).toContainText(`${name} incluye ${hours} horas con ${days} días de vigencia. Puedes pagar hasta en ${installments} cuotas.`);
  }
  await expect(terms).toContainText('cada 30 días');
  await expect(terms).toContainText('al menos 24 horas');
  await expect(terms).toContainText('Conservas tu derecho a reclamar');
  await expect(terms).not.toContainText(/S\/|US\$|690|1,?190/);
  await expect(terms.getByRole('link',{name:'reservar tu orientación'})).toHaveAttribute('href','/juancapower-web-v2/agenda/');
});
