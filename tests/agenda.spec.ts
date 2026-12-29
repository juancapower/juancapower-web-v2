import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

for (const width of [320, 390, 768, 1024, 1440]) {
  test(`Agenda conserva el acceso a la reserva a ${width}px`, async ({page}, info) => {
    await page.setViewportSize({width, height: 844});
    await page.emulateMedia({reducedMotion: 'reduce'});
    // No consultar disponibilidad real desde CI. El enlace debe servir incluso sin el iframe.
    await page.route('https://calendar.google.com/**', route => route.abort());
    await page.goto('/juancapower-web-v2/agenda/');
    await page.evaluate(() => document.fonts.ready);
    await expect(page.getByRole('heading', {level: 1})).toHaveCount(1);
    const topics = page.locator('.appointment dt');
    await expect(topics).toHaveText([/Tecnología y negocio/, /Desarrollo humano · POWER 4/]);
    await expect(page.locator('.appointment dd').first()).toContainText('marketing con IA');
    await expect(page.locator('.appointment .lead')).toContainText('orientación de coaching es gratuita y no se descuenta');
    await expect(page.locator('.appointment .details')).toContainText('45 min');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(await page.locator('.appointment img').evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    const jump = page.getByRole('link', {name: 'Ver horarios'});
    await expect(page.locator('header .presence-header-cta')).toHaveAttribute('href', '#horarios');
    await expect(jump).toBeInViewport();
    await jump.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#horarios')).toBeFocused();
    const external = page.getByRole('link', {name: /Abrir en Google Calendar/});
    await expect(external).toBeInViewport();
    await expect(external).toHaveAttribute('target', '_blank');
    const source = new URL((await external.getAttribute('href'))!);
    expect(source.origin).toBe('https://calendar.google.com');
    source.pathname = source.pathname.replace('/calendar/u/0/', '/calendar/');
    source.searchParams.set('gv','true');
    const calendar = page.locator('#booking-calendar');
    await expect(page.locator('main iframe')).toHaveCount(1);
    await expect(calendar).toHaveAttribute('src', source.href);
    await expect(calendar).toHaveAttribute('referrerpolicy', 'no-referrer');
    await expect(calendar).toHaveAccessibleDescription(/zona horaria.*Meet.*Google recibe/);
    const help=page.locator('.booking-help');
    await help.locator('summary').press('Enter');
    const support=help.getByRole('link');
    await expect(support).toBeVisible();
    await expect(support).toHaveAttribute('href','/juancapower-web-v2/contacto/#solicitud');
    await expect(help).toContainText('antes de reservar otra');
    await expect(help).toContainText(/Cancelar cita.*confirme la cancelación.*Reservar otra cita/);
    const chat=new URL((await page.getByRole('link',{name:'Escríbeme por WhatsApp'}).getAttribute('href'))!);
    expect(chat.origin+chat.pathname).toBe('https://wa.me/51963335717');
    expect(chat.searchParams.get('text')).toContain('horario');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await expect(page.locator('#calendar-privacy a')).toHaveAttribute('href', '/juancapower-web-v2/privacidad/');
    if (width === 390 || width === 1440) {
      const results = await new AxeBuilder({page}).include('main').exclude('iframe').analyze();
      expect(results.violations).toEqual([]);
      await help.screenshot({path:info.outputPath(`ayuda-${width}.png`)});
      await page.locator('.toolbar').screenshot({path:info.outputPath(`encabezado-${width}.png`)});
      await page.evaluate(() => window.scrollTo(0,0));
      await page.screenshot({path: info.outputPath(`agenda-${width}.png`)});
    }
  });
}

test('Agenda y Contacto admiten texto ampliado al 200 % en móvil', async ({page}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route('https://calendar.google.com/**', route => route.abort());
  for (const route of ['agenda', 'contacto']) {
    await page.goto('/juancapower-web-v2/' + route + '/');
    await page.evaluate(async () => {
      document.documentElement.style.fontSize = '200%';
      await document.fonts.ready;
    });
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 844 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }
  }
});
