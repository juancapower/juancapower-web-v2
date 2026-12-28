import {test,expect} from './returning';
import { encounters } from '../src/data/shared-stage';
import AxeBuilder from '@axe-core/playwright';
const root='/juancapower-web-v2/';
for(const width of [360,390,768,1024,1440])test(`Editorial experience and authority ${width}`,async({page,request,baseURL},info)=>{
 await page.setViewportSize({width,height:width<500?844:900});await page.emulateMedia({reducedMotion:'reduce'});
 const failures:string[]=[],external:string[]=[];page.on('response',r=>{if(r.status()>=400)failures.push(`${r.status()} ${r.url()}`)});page.on('request',r=>{if(new URL(r.url()).origin!==new URL(baseURL!).origin)external.push(r.url())});
 expect((await page.goto(root))?.status()).toBe(200);await page.evaluate(()=>document.fonts.ready);await expect(page.locator('.stage-hero')).toBeVisible();await expect(page.locator('.review-strip')).toHaveCount(0);
 await expect(page.locator('[data-reel-slide]')).toHaveCount(10);await expect(page.locator('[data-reel-thumb]')).toHaveCount(10);
 await expect(page.locator('#experience-reel').getByRole('figure')).toHaveCount(10);
 let imageBytes=0;
 for(const slide of await page.locator('[data-reel-slide]').all()){
  const image=slide.locator('img');await image.scrollIntoViewIfNeeded();await image.evaluate((i:HTMLImageElement)=>i.decode());const src=await image.evaluate((i:HTMLImageElement)=>i.currentSrc);imageBytes+=(await(await request.get(src)).body()).byteLength;
  expect(await image.evaluate(i=>Math.abs(i.getBoundingClientRect().height-i.parentElement!.getBoundingClientRect().height))).toBeLessThan(1);expect(await image.getAttribute('loading')).toBe('lazy');expect((await image.getAttribute('srcset'))!.split(',')).toHaveLength(3);expect(await image.getAttribute('alt')).toBeTruthy();await expect(slide.locator('figcaption')).not.toBeEmpty();
 }
 expect(imageBytes).toBeLessThan(width<500?250000:900000);await info.attach('gallery-image-budget',{body:JSON.stringify({width,imageBytes,photoCount:10}),contentType:'application/json'});
 await page.locator('#experience-reel').focus();await page.keyboard.press('Home');await expect(page.locator('[data-reel-index]')).toHaveText('01');await expect(page.locator('[data-reel-prev]')).toBeDisabled();
 const stage=page.locator('.shared-stage');
 await expect(stage.getByRole('heading',{level:2})).toHaveText('Encuentros dentro y fuera del escenario.');
 await expect(stage.locator('.stage-mentions,.shared-stage-names')).toHaveCount(0);
 await expect(stage).not.toContainText(/Ana Pierr|Regina Carrot|Rita Denegri|Gisela Rosales/);
 await expect(stage).toContainText('no implica aval');
 await expect(stage.locator('figcaption strong')).toHaveText(encounters.map(p=>p.name));
 await expect(stage.locator('.stage-role')).toHaveText(encounters.map(p=>p.role));
 await expect(stage.locator('.stage-context')).toHaveText(encounters.map(p=>p.context));
 await expect(stage.locator('.stage-frame')).toHaveCount(10);
 await expect(stage.getByRole('link',{name:'Ver Media Kit',exact:true})).toHaveAttribute('href',root+'media-kit/');
 const authority=stage.getByRole('region',{name:'Galería de encuentros'});
 const clip=authority.getByRole('link',{name:/Ver video de Libera tu Propósito/});
 await expect(clip).toHaveAttribute('href',/speakersLTP2026_raszyb\.mp4$/);
 await expect(clip).toHaveAttribute('aria-haspopup','dialog');
 let authorityBytes=0;
 for(const image of await authority.locator('img').all()){
  await image.scrollIntoViewIfNeeded();
  await image.evaluate((photo:HTMLImageElement)=>photo.decode());
  const src=await image.evaluate((photo:HTMLImageElement)=>photo.currentSrc);
  authorityBytes+=(await(await request.get(src)).body()).byteLength;
  if (await image.evaluate(el => el.closest('.stage-clip') !== null)) expect(await image.getAttribute('alt')).toBe('');
  else expect(await image.getAttribute('alt')).toContain('JuanCa Power');
  expect(await image.getAttribute('loading')).toBe('lazy');
 }
 expect(authorityBytes).toBeLessThan(width<500?240000:690000);
 await info.attach('authority-image-budget',{body:JSON.stringify({width,authorityBytes,photoCount:10,videoPosters:1}),contentType:'application/json'});
 await authority.evaluate(el=>{el.scrollLeft=0});

 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze()).violations).toEqual([]);await expect(page.locator('.home-stories video')).toHaveCount(5);await expect(page.locator('.home-stories video:visible')).toHaveCount(1);await expect(page.locator('video')).toHaveCount(5);await expect(page.locator('iframe')).toHaveCount(0);expect(failures).toEqual([]);expect(external).toEqual([]);
 await page.locator('#experience-title').click();await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:info.outputPath(`home-full-${width}.png`),fullPage:true});await page.locator('#experiencia').screenshot({path:info.outputPath(`experience-${width}.png`)});await page.locator('.shared-stage').screenshot({path:info.outputPath(`authority-${width}.png`)});
});

test('LTP video loads on demand and preserves access to the original on network failure',async({page})=>{
 let loads=0;
 await page.route('**/speakersLTP2026_raszyb.mp4', route=>{ loads++;return route.abort(); });
 await page.goto(root+'#escenarios-compartidos');
 const link=page.locator('.stage-clip');
 await expect(link).toBeVisible();
 expect(loads).toBe(0);
 await link.press('Enter');
 const dialog=page.getByRole('dialog',{name:'Libera tu Propósito 2026'});
 await expect(dialog.getByRole('link')).toHaveAttribute('href',(await link.getAttribute('href'))!);
 expect(loads).toBeGreaterThan(0);
 await page.keyboard.press('Escape');
 await expect(dialog).toBeHidden();
 await expect(link).toBeFocused();
});

test('Photo controls, keyboard, thumbnails, reduced motion and commercial destinations',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.emulateMedia({reducedMotion:'reduce'});await page.goto(root);
 await expect(page.locator('.stage-hero').getByRole('link',{name:'Únete a la Comunidad Power',exact:true})).toHaveAttribute('href',root+'comunidad/');
 await page.locator('[data-reel-next]').click();await expect(page.locator('[data-reel-index]')).toHaveText('02');await expect(page.locator('[data-reel-thumb="1"]')).toHaveAttribute('aria-pressed','true');
 await page.locator('#experience-reel').focus();await page.keyboard.press('ArrowRight');await expect(page.locator('[data-reel-index]')).toHaveText('03');await page.keyboard.press('End');await expect(page.locator('[data-reel-index]')).toHaveText('10');await expect(page.locator('[data-reel-next]')).toBeDisabled();await page.keyboard.press('Home');await expect(page.locator('[data-reel-index]')).toHaveText('01');
 await page.locator('[data-reel-thumb="3"]').click();await expect(page.locator('[data-reel-index]')).toHaveText('04');await page.locator('[data-reel-prev]').click();await expect(page.locator('[data-reel-index]')).toHaveText('03');
 await page.emulateMedia({reducedMotion:'no-preference'});await page.locator('[data-reel-next]').click();await expect(page.locator('[data-reel-index]')).toHaveText('04');await page.emulateMedia({reducedMotion:'reduce'});await page.locator('[data-reel-prev]').click();await expect(page.locator('[data-reel-index]')).toHaveText('03');
 await expect(page.locator('.reel-next a')).toHaveAttribute('href',root+'speaker/');await expect(page.locator('.shared-stage .presence-link')).toHaveAttribute('href',/https:\/\/wa.me\/51963335717/);await expect(page.locator('.stage-hero').getByRole('link',{name:'¿Qué te está impidiendo avanzar?',exact:true})).toHaveAttribute('href',root+'test-power4/');
 await page.locator('summary').focus();await page.keyboard.press('Enter');await page.getByRole('navigation',{name:'Navegación móvil'}).getByRole('link',{name:'Experiencia',exact:true}).click();await expect(page).toHaveURL(/#experiencia$/);
});

test('Mobile touch swipes the real native strip',async({page,context})=>{
 await page.setViewportSize({width:390,height:844});await page.goto(root);await page.locator('#experience-reel').scrollIntoViewIfNeeded();const box=(await page.locator('.reel-image').first().boundingBox())!;const client=await context.newCDPSession(page);await client.send('Emulation.setTouchEmulationEnabled',{enabled:true});const y=Math.max(80,box.y+box.height/2),start=box.x+box.width-20,end=box.x+20;
 await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:start,y}]});for(let i=1;i<=8;i++)await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:start+(end-start)*i/8,y}]});await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await expect(page.locator('[data-reel-index]')).not.toHaveText('01');await client.detach();
});

test('No JavaScript retains native scrolling, photos and conversion',async({browser})=>{
 const context=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:844}});const page=await context.newPage();await page.goto(root);await expect(page.locator('[data-reel-slide]')).toHaveCount(10);await expect(page.locator('[data-reel-next]')).toBeHidden();await expect(page.locator('.reel-next a')).toHaveAttribute('href',root+'speaker/');await page.locator('#experience-reel').focus();await page.keyboard.press('ArrowRight');await expect.poll(()=>page.locator('#experience-reel').evaluate(el=>el.scrollLeft)).toBeGreaterThan(0);await context.close();
});

test('Mosaic previews, full-size images, keyboard and focus return', async ({page},info) => {
 await page.setViewportSize({width:1440,height:900});
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto(root);
 const preview=page.locator('.reel-related button').first();
 await preview.click();
 await expect(page.locator('[data-reel-index]')).toHaveText('02');
 const enlarge=page.getByRole('button',{name:'Ampliar fotografía'});
 await enlarge.click();
 const viewer=page.getByRole('dialog',{name:'Fotografía ampliada'});
 await expect(viewer).toBeVisible();
 await expect(viewer).toContainText('2 / 10');
 await page.keyboard.press('ArrowRight');
 await expect(viewer).toContainText('3 / 10');
 await page.keyboard.press('Escape');
 await expect(enlarge).toBeFocused();
 await expect(page.locator('[data-reel-index]')).toHaveText('03');
 const gallery=page.getByRole('region',{name:'Galería de encuentros'});
 const controls=gallery.locator('.stage-select');
 await expect(controls).toHaveCount(10);
 await controls.first().press('Enter');
 for(const [index,frame] of (await gallery.locator('.stage-frame').all()).entries()){
  const {context:kind,name,role}=encounters[index];
  await expect(viewer).toContainText([kind,name,role].join(' · '));
  await viewer.locator('img').evaluate((image:HTMLImageElement)=>image.decode());
  await expect(viewer.locator('img')).toHaveAttribute('alt',(await frame.locator('img').getAttribute('alt'))!);
  await expect(viewer.locator('img')).toHaveCSS('object-fit','contain');
  if(!index)await viewer.screenshot({path:info.outputPath('portrait-viewer.png')});
  await page.keyboard.press('ArrowRight');
 }
 await expect(viewer).toContainText('1 / 10');
 await page.keyboard.press('End');
 await expect(viewer).toContainText('10 / 10');
 await page.keyboard.press('Home');
 await expect(viewer).toContainText('1 / 10');
 await viewer.getByRole('button',{name:'Cerrar fotografía'}).click();
 await expect(controls.first()).toBeFocused();
});

test('Swipe between portraits and access all names without scripts',async ({page,context,browser})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto(root);
 await page.locator('.stage-select').first().click();
 const viewer=page.getByRole('dialog',{name:'Fotografía ampliada'});
 const client=await context.newCDPSession(page);
 await client.send('Emulation.setTouchEmulationEnabled',{enabled:true});
 await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:340,y:360}]});
 for(let i=1;i<=8;i++)await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:340-i*35,y:360}]});
 await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await expect(viewer).toContainText('2 / 10');
 await client.detach();
 const fallback=await browser.newContext({javaScriptEnabled:false,viewport:{width:1440,height:900}});
 try {
  const staticPage=await fallback.newPage();
  await staticPage.goto(root);
  const grid=staticPage.getByRole('region',{name:'Galería de encuentros'});
  await expect(grid.locator('figcaption:visible')).toHaveCount(10);
  await expect(grid.getByRole('button')).toHaveCount(0);
  await expect(grid.getByRole('link',{name:/Ver video de Libera tu Propósito/})).toHaveAttribute('href',/speakersLTP2026_raszyb\.mp4$/);
  await expect(staticPage.locator('.shared-stage .presence-link')).toHaveAttribute('href',/https:\/\/wa.me\/51963335717/);
 } finally { await fallback.close(); }
});

test('Testimonial captions are available without downloading video on load', async ({page, request}) => {
 const mediaRequests: string[] = [];
 page.on('request', item => { if (item.resourceType() === 'media') mediaRequests.push(item.url()); });
 await page.goto(root, {waitUntil:'networkidle'});
 const carousel = page.locator('.home-stories');
 const tracks = carousel.locator('track[kind="captions"][srclang="es"]');
 await expect(tracks).toHaveCount(5);
 expect(mediaRequests).toEqual([]);
 for (const track of await tracks.all()) {
  await expect(track).toHaveAttribute('label', 'Español');
  const response = await request.get((await track.getAttribute('src'))!);
  expect(response.ok()).toBe(true);
  expect(response.headers()['content-type']).toContain('text/vtt');
  expect(await response.text()).toMatch(/^WEBVTT\s+[\s\S]+-->/);
 }
 const first = carousel.getByLabel('Testimonio de Ybeth', {exact:true});
 await first.evaluate((element: HTMLVideoElement) => { element.textTracks[0].mode = 'showing'; });
 await expect.poll(() => first.evaluate((element: HTMLVideoElement) => element.textTracks[0].cues?.length ?? 0)).toBeGreaterThan(0);
 await carousel.getByRole('button', {name:'Testimonio siguiente'}).press('Enter');
 await expect(carousel.locator('.story video:visible')).toHaveCount(1);
 await expect(carousel.getByLabel('Testimonio de Fiorella', {exact:true})).toBeVisible();
});
