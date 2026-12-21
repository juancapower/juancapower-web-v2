import { expect, test } from './returning';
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
    await expect(main.getByRole('heading', {level:1, name:'Crea tu 2027'})).toBeVisible();
    const guide = main.getByRole('link', {name:/Descargar guía gratis/});
    await expect(guide).toBeInViewport();
    await expect(guide).toHaveAttribute('href', base + 'recursos/crea-tu-2027.pdf');
    await expect(main.locator('a[download],a[href*=".pdf"],a[href*="kit-marca/"]')).toHaveCount(1);
    const [file] = await Promise.all([page.waitForEvent('download'), guide.press('Enter')]);
    expect(file.suggestedFilename()).toBe('Crea-tu-2027.pdf');
    expect((await readFile(await file.path())).equals(await readFile('public/recursos/crea-tu-2027.pdf'))).toBe(true);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(main.getByRole('link', {name:'Ver los recursos'})).toBeInViewport();
    await expect(main.getByRole('link', {name:'Explorar Mapa POWER 4'})).toHaveAttribute('href',base + 'test-power4/');
    await main.getByRole('link', {name:'Ver la guía de contenido'}).click();
    await expect(main.locator('#guia')).toBeInViewport();
    await expect(main.locator('#biblioteca a[download],#biblioteca a[href*=".pdf"]')).toHaveCount(0);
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

test('Los copos no ensanchan la página al balancearse', async ({page}) => {
  await page.clock.setFixedTime(new Date(2026,11,24,12));
  for (const width of [360,390,768,1024,1440]) {
    await page.setViewportSize({width,height:900});
    await page.goto(base + 'libro-de-reclamaciones/');
    const snow = page.locator('.seasonal-snow');
    await expect(snow).toBeVisible();
    const overflow = await snow.evaluate(el => {
      const animations = el.getAnimations({subtree:true});
      if (!animations.length) throw new Error('No hay copos animados');
      return [0,900,1260,2340,2700].map(time => {
        for (const animation of animations) {
          animation.pause();
          animation.currentTime = time;
        }
        return document.documentElement.scrollWidth - innerWidth;
      });
    });
    expect(Math.max(...overflow)).toBe(0);
  }
});

test('Adornos de temporada sin movimiento y con fin automático', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.clock.setFixedTime(new Date(2026,11,24,12));
  await page.goto(base);
  const snow = page.locator('.seasonal-snow');
  await expect(snow).toBeVisible();
  await expect(snow).toHaveCSS('pointer-events','none');
  expect(await snow.evaluate(el => el.getAnimations({subtree:true}).length)).toBe(0);
  await page.clock.setFixedTime(new Date(2027,0,7,12));
  await page.goto(base + 'recursos/');
  await expect(snow).toBeHidden();
  await expect(page.getByRole('link',{name:/Descargar guía gratis/})).toBeVisible();
});
