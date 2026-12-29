import {test,expect} from './returning';
import AxeBuilder from '@axe-core/playwright';
import photos from '../src/data/press-photos.json' with {type:'json'};
import { encounters } from '../src/data/shared-stage';
import { mediaKitPdf } from '../src/data/media-kit';

const route='/juancapower-web-v2/media-kit/';
for (const width of [360,390,768,1024,1440]) {
  test('Galería de prensa a '+width+'px',async({page},info)=>{
    await page.setViewportSize({width,height:844});
    await page.goto(route);
    const visible=page.locator('[data-photo]:visible');
    await expect(page.locator('[data-photo]')).toHaveCount(photos.length+encounters.length);
    const personal=page.locator('[data-collection="todas"]');
    const events=page.locator('[data-collection="eventos"]');
    await expect(personal).toHaveAttribute('aria-pressed','true');
    const all=page.getByRole('button',{name:'Todas las fotos',exact:true});
    await expect(all).toHaveAttribute('aria-pressed','true');
    await expect(visible).toHaveCount(photos.length+encounters.length);
    await expect(visible.locator('a[download]')).toHaveCount(photos.length);
    for(const img of await visible.locator('.fullFrame img').all())await expect(img).toHaveCSS('object-fit','contain');
    await page.locator('[data-filter="retratos"]').click();
    await expect(visible).toHaveCount(photos.filter(p=>p.category==='retratos'||p.portrait).length);
    await all.click();
    await expect(page).toHaveURL(/#todas$/);
    await expect(visible).toHaveCount(photos.length+encounters.length);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    if(width===390||width===1440){
      await page.evaluate(()=>document.fonts.ready);
      await page.screenshot({path:info.outputPath('galeria-'+width+'.jpg')});
      expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa']).analyze()).violations).toEqual([]);
    }
    await events.click();
    await expect(page).toHaveURL(/#eventos$/);
    const eventPhotos=photos.filter(p=>!p.category.startsWith('retratos'));
    await expect(visible).toHaveCount(eventPhotos.length);
    await expect(page.locator('[data-filter="encuentros"]')).toBeHidden();
    if(width===390||width===1440){
      await page.locator('#fotos').evaluate(el=>el.scrollIntoView({behavior:'instant'}));
      await page.screenshot({path:info.outputPath('eventos-'+width+'.jpg')});
    }
    for(const group of new Set(eventPhotos.map(p=>p.category))){
      await page.locator('[data-filter="'+group+'"]').click();
      await expect(visible.first()).toBeVisible();
      await expect(page).toHaveURL(new RegExp('#'+group+'$'));
      await expect(visible).toHaveCount(photos.filter(p=>p.category===group).length);
    }
    await personal.click();
    await expect(visible).toHaveCount(photos.length+encounters.length);
    await page.locator('[data-filter="encuentros"]').click();
    await expect(page).toHaveURL(/#encuentros$/);
    await expect(visible).toHaveCount(10);
    await expect(visible.locator('h3')).toHaveText(encounters.map(p=>p.name));
    await expect(visible.locator('.details p')).toHaveText(encounters.map(p=>p.role));
    await expect(visible.locator('.context').filter({hasText:/^Mentor$/})).toHaveCount(3);
    if(width===390||width===1440){
      await visible.locator('img').evaluateAll(items=>Promise.all(items.map(i=>(i as HTMLImageElement).decode())));
      await page.locator('.press .grid').screenshot({path:info.outputPath('speaker-kit-encounters-'+width+'.jpg')});
    }
    await expect(visible.locator('[download]')).toHaveCount(0);
    await visible.first().locator('.view').click();
    await expect(page.getByRole('dialog').locator('.download')).toBeHidden();
    await page.keyboard.press('Escape');
    await page.goto(route+'#retratos-ia');
    await expect(visible).toHaveCount(2);
    await expect(page.locator('.badge:visible')).toHaveCount(2);
    const trigger=visible.first().locator('.view');
    await trigger.press('Enter');
    const dialog=page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('.info')).toContainText('Retratos con IA');
    await page.keyboard.press('ArrowRight');
    await expect(dialog.locator('img')).toHaveAttribute('src',/manos-abiertas.jpg$/);
    const [file]=await Promise.all([page.waitForEvent('download'),dialog.getByRole('link').click()]);
    expect(file.suggestedFilename()).toBe('juanca-power-retrato-ia-manos-abiertas.jpg');
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
    await page.goto(route+'#foto-en-escena');
    await expect(dialog.locator('img')).toHaveAttribute('src',/en-escena.jpg$/);
    await expect(events).toHaveAttribute('aria-pressed','true');
    await dialog.getByRole('button',{name:'Cerrar'}).click();
    await expect(dialog).toBeHidden();
  });
}
test('El cierre pendiente no borra la siguiente foto',async({page})=>{
  await page.goto(route);
  await page.locator('[data-photo="perfil"] .view').click();
  await page.evaluate(async()=>{
    const modal=document.querySelector<HTMLDialogElement>('.press dialog')!;
    const closed=new Promise(resolve=>modal.addEventListener('close',resolve,{once:true}));
    modal.close();
    document.querySelector<HTMLAnchorElement>('[data-photo="en-escena"] .view')!.click();
    await closed;
  });
  await expect(page.getByRole('dialog').locator('img')).toHaveAttribute('src',/en-escena.jpg$/);
});

test('Se pueden compartir el evento y la foto exacta',async({page,context})=>{
  await context.grantPermissions(['clipboard-read','clipboard-write']);
  await page.goto(route+'#caja-arequipa');
  await page.getByRole('button',{name:'Copiar enlace',exact:true}).click();
  const copied=()=>page.evaluate(()=>navigator.clipboard.readText());
  await expect.poll(copied).toBe(page.url());
  await page.locator('[data-photo="taller-caja-arequipa"] .view').click();
  await page.getByRole('button',{name:'Copiar enlace de la foto'}).click();
  await expect.poll(copied).toMatch(/#foto-taller-caja-arequipa$/);
  const tab=await context.newPage();
  await tab.goto(await copied());
  await expect(tab.getByRole('dialog')).toHaveAccessibleName('Taller en Piura');
});

test('Los JPG coinciden con las dimensiones de la galería',async({page})=>{
  await page.goto(route);
  for(const photo of photos){
    const card=page.locator('[data-photo="'+photo.id+'"]');
    const url=await card.locator('a[download]').getAttribute('href');
    expect(await page.evaluate(async url=>{
      const img=new Image();
      img.src=url!;
      await img.decode();
      return [img.naturalWidth,img.naturalHeight];
    },url)).toEqual([photo.width,photo.height]);
  }
});

for(const width of [390,1440]){
  test('Media Kit, video, biografías y archivos a '+width+'px',async({page,context},info)=>{
    await context.grantPermissions(['clipboard-write','clipboard-read']);
    await page.setViewportSize({width,height:844});
    const requests:string[]=[];
    page.on('request',r=>{ if(r.url().endsWith('.mp4'))requests.push(r.url()); });
    await page.goto(route);
    await expect(page.getByRole('heading',{level:1})).toContainText('Media Kit');
    await expect(page.locator('.kit dialog video[controls] track[kind=captions]')).toHaveCount(1);
    expect(requests).toEqual([]);
    await page.route('**/*.mp4',route=>route.abort());
    await page.locator('#video').click();
    await expect(page.getByRole('dialog',{name:'Video de presentación'})).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('.kit dialog')).toBeHidden();
    await expect(page.locator('#video')).toBeFocused();
    await expect(page.locator('.kit video')).toHaveJSProperty('paused',true);
    const files=page.locator('.kit a[download], #logos a[download]');
    await expect(files).toHaveCount(5);
    const pdf = page.locator('a[href$=".pdf"]');
    await expect(pdf).toHaveCount(1);
    await expect(pdf).toHaveAccessibleName('Descargar Media Kit PDF · 18 páginas');
    await expect(pdf).toHaveAttribute('href','/juancapower-web-v2/media/juancapower/'+mediaKitPdf);
    for(const link of await files.all()){
      const [download]=await Promise.all([page.waitForEvent('download'),link.click()]);
      expect(await download.failure()).toBeNull();
      if (download.suggestedFilename().endsWith('.pdf')) {
        expect(download.suggestedFilename()).toBe(mediaKitPdf);
      } else {
        expect(download.suggestedFilename()).toMatch(/\.png$/);
      }
    }
    await page.locator('.kit nav a[href="#biografia"]').click();
    await page.locator('details:has(.copy) summary').last().click();
    for(const block of await page.locator('#biografia details').all()){
      await block.getByRole('button').click();
      const paragraphs=await block.locator('p').allTextContents();
      await expect.poll(()=>page.evaluate(async()=> (await navigator.clipboard.readText()).replace(/\r\n/g,'\n'))).toBe(paragraphs.join('\n\n'));
    }
    await page.locator('.kit nav a[href="#logos"]').click();
    await page.locator('#logos img').evaluateAll(items=>Promise.all(items.map(i=>(i as HTMLImageElement).decode())));
    await page.screenshot({path:info.outputPath('galeria-logos-'+width+'.jpg')});
  });
}

test('Las dos líneas de ponencia tienen enlaces propios y una solicitud existente', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto(route);
  await expect(page.getByRole('heading',{level:1})).toContainText('Speaker & Media Kit');
  for(const [id, title] of [['tecnologia','TI, IA y marketing'],['coaching','Propósito y determinación']]){
    await page.locator('.track-jumps a[href="#'+id+'"]').click();
    await expect(page).toHaveURL(new RegExp('#'+id+'$'));
    const card=page.locator('#'+id);
    await expect(card.locator('h3')).toHaveText(title);
    await expect(card.locator('a.track-cta')).toHaveAttribute('href','/juancapower-web-v2/speaker/#solicitud');
  }
  await expect(page.locator('#tecnologia')).toContainText('ISACA Student Group de la Universidad Nacional de Trujillo');
  await expect(page.locator('#coaching')).toContainText('CIP Lima');
  await expect(page.locator('#coaching')).toContainText('Inmobuild Capital');
  await expect(page.locator('.track-topics li')).toHaveCount(7);
  await expect(page.locator('#coaching')).toContainText('Creador del Mapa POWER 4');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('La antigua galería conserva los enlaces profundos y parámetros', async ({page})=>{
  await page.goto('/juancapower-web-v2/galeria/?ref=prensa#foto-en-escena');
  await expect(page).toHaveURL(/\/media-kit\/\?ref=prensa#foto-en-escena$/);
  await expect(page.getByRole('dialog').locator('img')).toHaveAttribute('src',/en-escena.jpg$/);
});
