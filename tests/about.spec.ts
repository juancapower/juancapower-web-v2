import { expect, test } from './returning';

const base = '/juancapower-web-v2/';

test('Inicio y Sobre mí admiten texto al 200 % en móvil', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const route of ['', 'sobre-mi/']) {
    await page.goto(base + route);
    await page.evaluate(async () => {
      document.documentElement.style.fontSize = '200%';
      await document.fonts.ready;
    });
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 844 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      await expect(page.locator('footer').getByRole('link', { name: 'Conversaciones que Despiertan' })).toBeVisible();
    }
  }
});

for (const width of [390, 1440]) {
  test(`Dos perfiles · de la portada a la trayectoria y las ponencias a ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(base);
    const hero = page.locator('.stage-hero');
    await expect(hero).toContainText('Power Digital');
    await expect(hero).toContainText('Mapa POWER 4');
    const paths = page.locator('#caminos');
    await expect(paths.getByRole('heading', { level: 3 })).toHaveText(['TI, IA y marketing', 'Desarrollo humano']);
    await expect(paths.getByRole('link', { name: /ponencias/ })).toHaveAttribute('href', base + 'speaker/#tecnologia');
    await expect(paths.getByRole('link', { name: /Coaching/ })).toHaveAttribute('href', base + 'coaching/');
    await paths.getByRole('link', { name: 'Conoce mi historia' }).click();
    await expect(page).toHaveURL(/\/sobre-mi\/$/);
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { level: 3 })).toHaveText(['Tecnología y negocio', 'Desarrollo humano']);
    await expect(main.getByRole('link', { name: 'Ver Media Kit' })).toHaveAttribute('href', base + 'media-kit/');
    for (const [topic, id] of [['Incidentes críticos, decisiones inteligentes', 'tecnologia'], ['Comunicación bajo presión', 'coaching']]) {
      const link = main.getByRole('link', { name: topic });
      await expect(link).toHaveAttribute('href', base + 'speaker/#' + id);
      await link.click();
      await expect(page.locator('#' + id)).toBeInViewport();
      await expect(page.locator('#' + id)).toContainText(topic);
      await page.goBack();
    }
  });
}

for (const width of [320, 390, 768, 1440]) {
  test(`Sobre mí · recorrido y enlaces a ${width}px`, async ({ page }) => {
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
