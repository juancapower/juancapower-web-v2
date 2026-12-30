import {test,expect} from '@playwright/test';import AxeBuilder from '@axe-core/playwright';
const base='/juancapower-web-v2/';const key='juancapower.consent.v1';
async function providers(page){const calls:string[]=[];await page.route(/\/__test\/providers\/(tracker\.metricool\.com|connect\.facebook\.net|www\.facebook\.com)\//,async route=>{calls.push(route.request().url());if(route.request().url().endsWith('/be.js'))await route.fulfill({contentType:'application/javascript',body:"window.beTracker={t:()=>fetch('/__test/providers/tracker.metricool.com/synthetic-measurement')};"});else if(route.request().url().endsWith('/fbevents.js'))await route.fulfill({contentType:'application/javascript',body:"window.fbq.callMethod=(...a)=>{if(a[0]==='track')fetch('/__test/providers/www.facebook.com/tr/?id=949820287954925&ev=PageView')};window.fbq.queue.forEach(a=>window.fbq.callMethod(...a));window.fbq.queue=[];"});else await route.fulfill({body:'ok'})});return calls}
async function seed(page,extra={}){await page.addInitScript(({key,extra})=>localStorage.setItem(key,JSON.stringify({version:'preview-cookies-90-v2',at:Date.now(),analytics:true,advertising:true,...extra})),{key,extra})}
for(const width of [390,1440])test(`first visit and reject ${width}`,async({page},info)=>{const calls=await providers(page);await page.setViewportSize({width,height:900});await page.goto(base);await expect(page.locator('#consent-banner')).toBeVisible();expect(calls).toEqual([]);await expect(page.locator('#consent-banner button')).toHaveCount(3);expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa']).analyze()).violations).toEqual([]);await page.screenshot({path:info.outputPath(`consent-${width}.png`),fullPage:true});await page.screenshot({path:info.outputPath(`consent-viewport-${width}.png`)});await page.locator('#consent-banner [data-consent=none]').click();await page.reload();expect(calls).toEqual([]);await expect(page.locator('#consent-banner')).toBeHidden();await page.locator('footer [data-cookie-settings]').click();expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa']).analyze()).violations).toEqual([]);await page.screenshot({path:info.outputPath(`preferences-${width}.png`)});await page.getByRole('button',{name:'Cerrar sin cambiar'}).click();await expect(page.locator('footer [data-cookie-settings]')).toBeFocused()});
for(const category of ['analytics','advertising'])test(`only ${category}, no duplicate on save`,async({page})=>{const calls=await providers(page);await page.goto(base);await page.locator('#consent-banner [data-cookie-settings]').click();await page.locator(`[name=${category}]`).check();await page.getByRole('button',{name:'Guardar preferencias'}).click();await expect.poll(()=>calls.length).toBe(2);expect(calls.every(x=>category==='analytics'?x.includes('metricool.com'):!x.includes('metricool.com'))).toBe(true);await page.locator('footer [data-cookie-settings]').click();await page.getByRole('button',{name:'Guardar preferencias'}).click();expect(calls).toHaveLength(2)});
test('accept, revoke, reload and cross-tab revocation',async({page})=>{const calls=await providers(page);await page.goto(base);await page.locator('#consent-banner [data-consent=all]').click();await expect.poll(()=>calls.length).toBe(4);await page.context().addCookies([{name:'_fbp',value:'synthetic',domain:'127.0.0.1',path:'/'}]);await page.locator('footer [data-cookie-settings]').click();await Promise.all([page.waitForEvent('load'),page.locator('#consent-dialog [data-consent=none]').click()]);expect(calls).toHaveLength(4);expect((await page.context().cookies()).some(c=>c.name==='_fbp')).toBe(false);await page.reload();expect(calls).toHaveLength(4);await page.evaluate(key=>dispatchEvent(new StorageEvent('storage',{key})),key);await page.waitForLoadState('load');expect(calls).toHaveLength(4)});
for(const extra of [{version:'OLD'},{at:1}])test(`invalid or expired consent ${JSON.stringify(extra)}`,async({page})=>{const calls=await providers(page);await seed(page,extra);await page.goto(base);await expect(page.locator('#consent-banner')).toBeVisible();expect(calls).toEqual([])});
for (const route of ['test-power4/','contacto/','speaker/','recursos/','agenda/','libro-de-reclamaciones/','privacidad/','cookies/','terminos/','aviso-legal/','?email=synthetic%40example.invalid','#synthetic']) {
  test(`sensitive or parameterized route blocked ${route}`,async({page})=>{
    const calls=await providers(page);
    await page.route('https://calendar.google.com/**', route=>route.abort());
    await seed(page);
    await page.goto(base+route);
    await expect(page.locator('#consent-root')).toHaveCount(1);
    await expect(page.locator('#consent-banner')).toBeHidden();
    await expect(page.locator('script[src*="metricool"],script[src*="facebook"],noscript img')).toHaveCount(0);
    expect(calls).toEqual([]);
  });
}

test('Otra pestaña puede retirar ambas categorías y borrar preferencias sin reactivar proveedores',async({page,context})=>{
  const calls=await providers(page);
  await page.goto(base);
  await page.locator('#consent-banner [data-consent=all]').click();
  await expect.poll(()=>calls.length).toBe(4);
  const other=await context.newPage();
  const sensitiveCalls=await providers(other);
  await other.goto(base+'speaker/');
  await other.locator('footer [data-cookie-settings]').click();
  await Promise.all([
    page.waitForEvent('load'),
    other.locator('#consent-dialog [data-consent=none]').click()
  ]);
  expect(calls).toHaveLength(4);
  expect(sensitiveCalls).toEqual([]);
  await expect(page.locator('#consent-banner')).toBeHidden();
  await other.evaluate(()=>localStorage.clear());
  await expect(page.locator('#consent-banner')).toBeVisible();
  await expect(page.locator('script[src*="metricool"],script[src*="facebook"]')).toHaveCount(0);
  expect(calls).toHaveLength(4);
});
test('storage denied fails closed',async({page})=>{const calls=await providers(page);await page.addInitScript(()=>{Storage.prototype.setItem=()=>{throw Error('blocked')}});await page.goto(base);await page.locator('#consent-banner [data-consent=all]').click();await expect(page.locator('#consent-status')).toContainText('bloqueados');expect(calls).toEqual([])});
test('no JavaScript has no beacon',async({browser})=>{const context=await browser.newContext({javaScriptEnabled:false});const page=await context.newPage();const calls=await providers(page);await page.goto(base);expect(calls).toEqual([]);await expect(page.locator('noscript img')).toHaveCount(0);await context.close()});

test('withdrawal still stops tracking if saving becomes unavailable',async({page})=>{const calls=await providers(page);await page.goto(base);await page.locator('#consent-banner [data-consent=all]').click();await expect.poll(()=>calls.length).toBe(4);await page.evaluate(()=>{Storage.prototype.setItem=()=>{throw Error('blocked')};Storage.prototype.removeItem=()=>{throw Error('blocked')}});await page.locator('footer [data-cookie-settings]').click();await Promise.all([page.waitForURL('**/?privacy=off'),page.locator('#consent-dialog [data-consent=none]').click()]);expect(calls).toHaveLength(4);await page.reload();expect(calls).toHaveLength(4)});

for(const route of ['', 'coaching/', 'comunidad/', 'conversaciones-que-despiertan/', 'sobre-mi/']){
  test('Gated visits only · '+route,async({page})=>{
    const calls=await providers(page);
    const remote:string[]=[];
    await page.route(/^https:\/\/(tracker\.metricool\.com|connect\.facebook\.net|www\.facebook\.com)\//,r=>{
      remote.push(r.request().url());
      return r.abort();
    });
    await page.goto(base+route);
    await expect(page.locator('#consent-root')).toHaveAttribute('data-days','90');
    await expect(page.locator('#consent-banner')).toBeVisible();
    expect(calls).toHaveLength(0);
    await page.locator('#consent-banner [data-cookie-settings]').click();
    await expect(page.locator('#consent-form input:checked')).toHaveCount(0);
    await page.locator('#consent-close').click();
    await page.locator('#consent-banner [data-consent=all]').click();
    await expect.poll(()=>calls.length).toBe(4);
    expect(calls.filter(u=>u.includes('PageView'))).toHaveLength(1);
    expect(remote).toEqual([]);
    const keys=await page.evaluate(k=>Object.keys(JSON.parse(localStorage.getItem(k)!)).sort(),key);
    expect(keys).toEqual(['advertising','analytics','at','version']);
  });
}

for(const days of [89,90]){
  test('Consent expires after 90 days · '+days,async({page})=>{
    const calls=await providers(page);
    await seed(page,{at:Date.now()-days*86400000});
    await page.goto(base);
    await expect(page.locator('#consent-banner')).toBeVisible({visible:days===90});
    if(days===89)await expect.poll(()=>calls.length).toBe(4);
    else expect(calls).toEqual([]);
  });
}

test('Las preferencias explican los dos destinos y separan los plazos de conservación',async({page})=>{
  const calls=await providers(page);
  await page.goto(base+'cookies/');
  const policy=page.locator('main');
  await expect(policy).toContainText('Metricool Software, S.L. (España)');
  await expect(policy).toContainText('36 horas');
  await expect(policy).toContainText('Meta Platforms, Inc. (Estados Unidos)');
  await expect(policy).toContainText('hasta dos años');
  await expect(policy).toContainText('90 días');
  await policy.locator('[data-cookie-settings]').click();
  await expect(page.locator('#cookie-analytics')).toContainText('España');
  await expect(page.locator('#cookie-advertising')).toContainText('Estados Unidos');
  await expect(page.locator('#consent-form input:checked')).toHaveCount(0);
  expect(calls).toEqual([]);
});

test('Una página permitida no comparte rutas de procedencia privadas',async({page,baseURL})=>{
  const calls=await providers(page);
  await seed(page);
  for(const source of ['test-power4/','contacto/','libro-de-reclamaciones/','coaching/?dato=privado']){
    const referer=new URL(base+source,baseURL).href;
    await page.goto(base+'sobre-mi/',{referer});
    expect(await page.evaluate(()=>document.referrer)).toBe(referer);
    await expect(page.locator('script[src*="metricool"],script[src*="facebook"]')).toHaveCount(0);
    expect(calls).toEqual([]);
  }
  await page.goto(base+'sobre-mi/',{referer:new URL(base+'coaching/',baseURL).href});
  await expect.poll(()=>calls.length).toBe(4);
});

test('Compact notice keeps details one click away without granting consent',async({page})=>{
  const calls=await providers(page);
  await page.goto(base);
  const banner=page.locator('#consent-banner');
  await expect(banner).toBeVisible();
  await expect(banner).not.toContainText(/Metricool|Meta|España|Estados Unidos/i);
  for(const width of [320,390,1440]){
    await page.setViewportSize({width,height:800});
    expect(await banner.evaluate(node=>node.offsetHeight)).toBeLessThan(160);
    const buttons=await banner.locator('button').evaluateAll(nodes=>nodes.map(node=>node.offsetWidth));
    expect(Math.abs(buttons[0]-buttons[1])).toBeLessThanOrEqual(1);
  }
  await banner.getByRole('link',{name:'Más información'}).click();
  await expect(page).toHaveURL(/\/cookies\/$/);
  await expect(page.locator('main')).toContainText('Metricool');
  await expect(page.locator('main')).toContainText('Meta Pixel');
  expect(calls).toEqual([]);
});

test('Mapa no carga Meta ni Metricool tras aceptar las dos categorías',async({page})=>{
  const calls=await providers(page);
  await page.goto(base+'test-power4/');
  await expect(page.locator('#consent-banner')).toBeHidden();
  await page.locator('footer [data-cookie-settings]').click();
  await page.locator('[name=analytics]').check();
  await page.locator('[name=advertising]').check();
  await page.getByRole('button',{name:'Guardar preferencias'}).click();
  await page.reload();
  expect(calls).toEqual([]);
});
