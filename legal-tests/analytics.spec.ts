import {expect, test, type Page} from '@playwright/test';
const base = '/juancapower-web-v2/';
const key = 'juancapower.consent.v1';
const frame = 'iframe[title="Analítica de visitas"]';
async function observe(page:Page) {
  const loads:string[] = [];
  await page.route(/https:\/\/.*(googletagmanager|google-analytics|analytics\.google)\./, request => {
    loads.push('UNEXPECTED REMOTE');
    return request.abort();
  });
  await page.route('**/__test/providers/www.googletagmanager.com/**', request => {
    loads.push(request.request().url());
    expect(request.request().headers().referer).toBeUndefined();
    return request.fulfill({contentType:'text/javascript',body:'/* Sólo cola local */'});
  });
  return loads;
}
async function consent(page:Page) {
  const onBanner = await page.locator('#consent-banner').isVisible();
  await page.locator((onBanner ? '#consent-banner' : 'footer')+' [data-cookie-settings]').click();
  await page.locator('#consent-form [name=analytics]').check();
  await page.locator('#consent-form [type=submit]').click();
}
async function events(page:Page) {
  return page.frameLocator(frame).locator('body').evaluate(() =>
    (window as any).dataLayer?.filter((x:any)=>x[0]==='event').map((x:any)=>[x[1],x[2]]) || []);
}
test('GA4 solo con consentimiento actualizado, una carga y retirada',async({page})=>{
  const loads = await observe(page);
  await page.goto(base);
  await page.evaluate(k=>localStorage.setItem(k,JSON.stringify({version:'preview-cookies-90-v1',analytics:true,advertising:true,at:Date.now()})),key);
  await page.reload();
  await expect(page.locator('#consent-banner')).toBeVisible();
  await expect(page.locator(frame)).toHaveCount(0);
  await page.locator('#consent-banner [data-consent=none]').click();
  await expect(page.locator(frame)).toHaveCount(0);
  expect(loads).toEqual([]);
  await consent(page);
  await expect.poll(()=>loads.length).toBe(1);
  await consent(page);
  await expect(page.locator(frame)).toHaveCount(1);
  expect(loads[0]).toContain('id=G-MD90SVMK2K');
  expect(await events(page)).toHaveLength(1);
  await page.context().addCookies([{name:'jcp_ga',value:'synthetic',domain:'127.0.0.1',path:base+'medicion/'}]);
  await page.locator('footer [data-cookie-settings]').click();
  await page.locator('#consent-dialog [data-consent=none]').click();
  await expect(page.locator(frame)).toHaveCount(0);
  expect((await page.context().cookies()).some(c=>c.name==='jcp_ga')).toBe(false);
  expect(loads).toHaveLength(1);
});
test('Mapa aislado sin campos, valores, resultados, fragmentos ni mensajes arbitrarios',async({page})=>{
  const loads = await observe(page);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto(base+'test-power4/#privado');
  await consent(page);
  await expect.poll(()=>loads.length).toBe(1);
  const isolated = page.frameLocator(frame).locator('body');
  expect(await isolated.evaluate(()=>[document.referrer,document.querySelectorAll('input,form,textarea,select').length])).toEqual(['',0]);
  await expect(page.locator('script[src*="googletagmanager"]')).toHaveCount(0);
  await page.evaluate(()=>document.dispatchEvent(new CustomEvent('jc:action',{detail:{name:'power4_complete',email:'privado'}})));
  await page.locator('#start-map').click();
  for (let i=0;i<12;i++) await page.locator('.power-step').nth(i).locator('.choice').nth(i%5).click();
  await expect.poll(()=>events(page)).toEqual(['page_view','power4_start','power4_complete'].map((name,i)=>
    [name,{send_to:'G-MD90SVMK2K',business_line:'desarrollo_humano',funnel_stage:['view','interest','complete'][i]}]));
  expect(await isolated.evaluate(()=>JSON.stringify((window as any).dataLayer))).not.toMatch(/privado|answer|score|correo|q12|email/);
  expect(loads).toHaveLength(1);
});
test('Las intenciones no son reservas, envíos ni descargas',async({page})=>{
  await observe(page);
  await page.goto(base+'speaker/');
  await consent(page);
  await page.evaluate(()=>document.addEventListener('click',e=>e.preventDefault(),true));
  await page.locator('#tecnologia [data-topic]').first().click();
  await page.locator('a[href*="wa.me"]').first().dispatchEvent('click');
  await page.locator('a[href$="/agenda/"]').first().dispatchEvent('click');
  await expect.poll(async()=> (await events(page)).map((e:any)=>e[0])).toEqual(['page_view','conference_view','conference_start','whatsapp_click','booking_start']);
  expect((await events(page))[2][1].business_line).toBe('tecnologia');
  await page.goto(base+'recursos/');
  await page.locator('button[aria-controls="pdf-kit"]').click();
  await expect.poll(async()=> (await events(page)).at(-1)).toEqual(['resource_start',{send_to:'G-MD90SVMK2K',resource_id:'kit',funnel_stage:'interest',business_line:'tecnologia'}]);
  await page.goto(base+'libro-de-reclamaciones/');
  await expect(page.locator(frame)).toHaveCount(0);
  await page.goto(base+'?email=privado');
  await expect(page.locator(frame)).toHaveCount(0);
});
