import {test,expect} from '@playwright/test';import AxeBuilder from '@axe-core/playwright';
for(const width of [360,390,768,1024,1440])for(const route of ['speaker','test-power4','comunidad','recursos','sobre-mi','contacto','privacidad','cookies','terminos','aviso-legal','libro-de-reclamaciones'])test(`${route} ${width}`,async({page},info)=>{await page.setViewportSize({width,height:900});expect((await page.goto(`/juancapower-web-v2/${route}/`))?.status()).toBe(200);await page.evaluate(()=>document.fonts.ready);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa']).analyze()).violations).toEqual([]);for(const image of await page.locator('img').all()){await image.scrollIntoViewIfNeeded();await expect.poll(()=>image.evaluate((i:HTMLImageElement)=>i.complete && i.naturalWidth>0)).toBe(true);await image.evaluate((i:HTMLImageElement)=>i.decode());}await page.evaluate(()=>scrollTo(0,0));await expect(page.locator('footer')).toHaveCount(1);if(width===390||width===1440)await page.screenshot({path:info.outputPath(`${route}-${width}.png`),fullPage:true});});
async function answerMap(page: import('@playwright/test').Page, answers: number[]) {
 for (const [index, value] of answers.entries()) {
  await expect(page.locator('.power-step:visible fieldset')).toHaveCount(1);
  await expect(page.locator('#step-meter')).toHaveAttribute('max', '12');
  await expect(page.locator('#step-meter')).toHaveJSProperty('value', index + 1);
  await page.locator('.power-step').nth(index).locator('.choice').nth(value - 1).click();
 }
 await expect(page.locator('#power-result')).toBeVisible();
}

for (const value of [1,3,5]) test('12 answers score ' + value, async ({page}) => {
 await page.goto('/juancapower-web-v2/test-power4/');
 await expect(page.locator('fieldset')).toHaveCount(12);
 await expect(page.locator('#capture-entry')).toHaveCount(0);
 await page.locator('#start-map').click();
 await answerMap(page, Array(12).fill(value));
 await expect(page.locator('.result-row h3')).toHaveText(['Espíritu','Mentalidad','Cuerpo','Emoción'].map(p => p + ': ' + (value - 1) * 25 + '%'));
 await expect(page.locator('#score-summary')).toContainText('Las cuatro áreas tienen el mismo porcentaje');
 const stage = value === 1 ? 'por fortalecer' : value === 3 ? 'en construcción' : 'sólida';
 await expect(page.locator('.map-band')).toHaveText(['Base', 'Base', 'Columna', 'Columna'].map(role => role + ' ' + stage));
 expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([]);
 await page.getByRole('button', {name:'Repetir mi mapa',exact:true}).click();
 await expect(page.locator('.choice[aria-pressed="true"]')).toHaveCount(0);
 await expect(page.locator('#step-label')).toHaveText('Pregunta 1 de 12 · Espiritualidad');
});

test('mixed answers, single activation, back, keyboard and reset', async ({page}, info) => {
 const submissions: string[] = [];
 page.on('request', request => { if (request.method() !== 'GET') submissions.push(request.url()); });
 await page.setViewportSize({width:390,height:844});
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('/juancapower-web-v2/test-power4/');
 await expect(page.locator('#power-form')).toBeHidden();
 await page.locator('#start-map').press('Enter');
 expect((await new AxeBuilder({page}).analyze()).violations).toEqual([]);
 const first = page.locator('.choice').first();
 await page.keyboard.press('Tab');
 await expect(first).toBeFocused();
 await page.keyboard.press('Space');
 await expect(page.locator('#step-meter')).toHaveJSProperty('value', 2);
 await expect(page.locator('#step-label')).toBeFocused();
 await page.locator('#previous-step').press('Enter');
 await expect(first).toHaveAttribute('aria-pressed', 'true');
 await answerMap(page, [1,2,3,2,2,3,3,3,4,3,4,4]);
 await expect(page.locator('.result-row h3')).toHaveText(['Espíritu: 25%','Mentalidad: 33%','Cuerpo: 58%','Emoción: 67%']);
 await expect(page.locator('#score-summary')).toContainText('Tu mayor puntuación está en Emoción. Para empezar, explora Espíritu.');
 await expect(page.locator('#power-result')).toBeFocused();
 await expect(page.locator('#result-title')).toHaveAccessibleDescription(/no está validado científicamente/);
 const resultLinks = page.locator('#power-result');
 await expect(resultLinks.getByRole('link',{name:'Agenda tu sesión POWER 4'})).toHaveAttribute('href', '/juancapower-web-v2/agenda/');
 await expect(resultLinks.getByRole('link',{name:'Solicitar contacto sin compartir mi mapa'})).toHaveAttribute('href','/juancapower-web-v2/contacto/#solicitud');
 expect((await new AxeBuilder({page}).analyze()).violations).toEqual([]);
 expect(submissions).toEqual([]);
 await page.screenshot({path:info.outputPath('map-result-390.png'),fullPage:true});
 await page.reload();
 await expect(page.locator('.choice[aria-pressed="true"]')).toHaveCount(0);
});

for (const width of [360, 390, 768, 1440]) {
  test(`Mapa POWER 4 · ejemplos y acciones a ${width}px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 844 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/juancapower-web-v2/test-power4/');
    await page.evaluate(() => document.fonts.ready);
    await page.locator('#start-map').click();
    const question = page.locator('fieldset:visible');
    const examples = new Map([[5, /propuesta/], [8, /caminar/], [12, /cómo te tratas/]]);
    for (let step = 1; step <= 12; step++) {
      await expect(page.locator('#step-meter')).toHaveJSProperty('value', step);
      await expect(page.locator('#chapter-title')).toHaveText(['Espiritualidad','Mentalidad','Cuerpo','Emoción'][Math.floor((step-1)/3)]);
      const example = examples.get(step);
      if (example) {
        await expect(question).toHaveAccessibleDescription(example);
        if (step === 5) await expect(question).toHaveAccessibleName(/intentarlo de otra manera/);
        await page.locator('#power-form').screenshot({ path: info.outputPath(`pregunta-${step}-${width}.png`) });
      }
      if (step === 12) break;
      await question.locator('.choice').nth(2).click();
    }
    await page.reload();
    await page.locator('#start-map').click();
    await answerMap(page, [5, 4, 5, 4, 1, 5, 3, 1, 3, 4, 4, 2]);
    await expect(page.locator('.map-band')).toHaveText([
      'Base sólida', 'Base en construcción', 'Columna por fortalecer', 'Columna en construcción',
    ]);
    await expect(page.locator('.result-row').nth(1)).toContainText('qué podrías probar');
    await expect(page.locator('.result-row').nth(2)).toContainText('moverte');
    await expect(page.locator('.result-row').nth(3)).toContainText('escucharte');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.locator('#power-result').screenshot({ path: info.outputPath(`mapa-${width}.png`) });
    for (const action of await page.locator('#power-result .step-actions > *').all()) {
      await action.evaluate(el => window.scrollBy(0, el.getBoundingClientRect().bottom - innerHeight + 20));
      const button = (await action.boundingBox())!;
      const bubble = (await page.locator('.quick-whatsapp').boundingBox())!;
      expect(button.x + button.width).toBeLessThanOrEqual(bubble.x);
    }
  });
}

test('commercial funnels, footer and intent specific community links',async({page})=>{
 await page.goto('/juancapower-web-v2/');await page.getByRole('navigation',{name:'Navegación principal',exact:true}).getByRole('link',{name:'Coaching POWER 4'}).click();await expect(page).toHaveURL(/coaching\/$/);await expect(page.getByRole('link',{name:/Agenda tu sesión de orientación/}).first()).toHaveAttribute('href','/juancapower-web-v2/agenda/');
 await expect(page.locator('footer')).toHaveCount(1);await page.getByRole('navigation',{name:'Navegación principal',exact:true}).getByRole('link',{name:'Speaker y talleres'}).click();const speaker=await page.getByRole('link',{name:'Consultar por WhatsApp'}).first().getAttribute('href');expect(decodeURIComponent(speaker!)).toContain('Audiencia');
 await page.goto('/juancapower-web-v2/comunidad/');
 const community=await page.getByRole('link',{name:'Unirme por WhatsApp a Comunidad JuanCa Power'}).getAttribute('href');
 const conversations=await page.getByRole('link',{name:'Unirme por WhatsApp a Conversaciones que Despiertan'}).getAttribute('href');
 expect(community).toBe('https://chat.whatsapp.com/CU66rNoc1hEB8hOFiy21Pe');
 expect(conversations).toBe('https://chat.whatsapp.com/JXQS8bpk8oE3xkYKhLVgSP');
 expect(community).not.toBe(speaker);
});

test('no-JavaScript evaluation never transmits responses', async ({browser}) => {
  const context = await browser.newContext({javaScriptEnabled:false});
  const page = await context.newPage();
  await page.goto('/juancapower-web-v2/test-power4/');
  await expect(page.locator('#start-map')).toBeDisabled();
  await expect(page.locator('#power-form')).toBeHidden();
  await expect(page.locator('.skip-map')).toHaveAttribute('href', '/juancapower-web-v2/agenda/');
  await context.close();
});

for(const width of [390,1440])test(`404 branded and accessible ${width}`,async({page},info)=>{await page.setViewportSize({width,height:900});await page.goto('/juancapower-web-v2/404.html');await expect(page.getByRole('link',{name:'Volver al inicio'})).toHaveAttribute('href','/juancapower-web-v2/');await expect(page.locator('footer')).toHaveCount(1);expect((await new AxeBuilder({page}).analyze()).violations).toEqual([]);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.screenshot({path:info.outputPath(`404-${width}.png`),fullPage:true});});

test('publication keeps tracking, capture and complaint intake off even after consent',async({page})=>{const calls:string[]=[];await page.addInitScript(()=>localStorage.setItem('juancapower.consent.v1',JSON.stringify({version:'DRAFT_2026_11_05',at:Date.now(),analytics:true,advertising:true})));page.on('request',r=>{if(/metricool|facebook|brevo|cloudflare/.test(r.url()))calls.push(r.url())});await page.goto('/juancapower-web-v2/');await expect(page.locator('#consent-banner')).toBeHidden();await page.locator('footer [data-cookie-settings]').click();await expect(page.locator('#consent-environment')).toContainText('desactivados en staging');await page.locator('#consent-dialog [data-consent=none]').click();expect(await page.evaluate(()=>JSON.parse(sessionStorage.getItem('juancapower.consent.v1')||'null')?.advertising)).toBe(false);await page.goto('/juancapower-web-v2/test-power4/');await expect(page.locator('#capture-entry')).toHaveCount(0);await page.goto('/juancapower-web-v2/libro-de-reclamaciones/');await expect(page.locator('#complaints-form')).toHaveCount(0);expect(calls).toEqual([])});

test('confirmed provider is limited to legal pages and footer stays minimal',async({page})=>{for(const route of ['','coaching/','speaker/']){await page.goto('/juancapower-web-v2/'+route);await expect(page.locator('body')).not.toContainText('20615315525');await expect(page.locator('body')).not.toContainText('JC ESTRATEGIA');await expect(page.locator('footer nav[aria-label="Información legal"] a')).toHaveCount(5);await expect(page.locator('footer').getByRole('link',{name:'Libro de Reclamaciones'})).toBeVisible()}for(const route of ['privacidad','aviso-legal','terminos','libro-de-reclamaciones']){await page.goto('/juancapower-web-v2/'+route+'/');await expect(page.locator('main')).toContainText('JC ESTRATEGIA Y DISEÑO INTEGRAL E.I.R.L.');await expect(page.locator('main')).toContainText('20615315525')}});

test('fiscal address is confined to Privacy and Complaints',async({page})=>{for(const route of ['','coaching/','speaker/','aviso-legal/','terminos/','cookies/']){await page.goto('/juancapower-web-v2/'+route);await expect(page.locator('body')).not.toContainText('CAL.MARCABALITO')}for(const route of ['privacidad/','libro-de-reclamaciones/']){await page.goto('/juancapower-web-v2/'+route);await expect(page.locator('main')).toContainText('CAL.MARCABALITO MZA. I LOTE. 24');await expect(page.locator('footer')).not.toContainText('CAL.MARCABALITO')}});
