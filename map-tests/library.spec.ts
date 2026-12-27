import {test,expect} from '../tests/returning';
import AxeBuilder from '@axe-core/playwright';

test('Si Brevo pierde la confirmación, explica qué revisar sin invitar a duplicar el envío',async({page})=>{
  await page.route('**/v1/resources/abundancia',r=>r.fulfill({status:503,json:{error:'REVIEW'}}));
  await page.goto('/recursos/#abundancia');
  await page.locator('#abundancia button').click();
  const dialog=page.getByRole('dialog');
  await dialog.locator('[name=name]').fill('Prueba');
  await dialog.locator('[name=email]').fill('prueba@example.invalid');
  await dialog.getByRole('checkbox',{name:/Autorizo/}).check();
  await dialog.locator('[type=submit]').click();
  await expect(dialog.getByRole('heading')).toHaveText('Revisa tu correo');
  await expect(dialog.getByRole('status')).toContainText('Promociones y Spam');
  await expect(dialog.locator('form')).toBeHidden();
});

for (const width of [390,1440]) test('Entrega privada de recursos '+width,async({page},info)=>{
  await page.setViewportSize({width,height:844});
  await page.clock.setFixedTime(new Date('2026-12-23T05:00:00Z'));
  await page.goto('/recursos/#biblioteca');
  for (const key of ['crea2027','smart','abundancia','kit','guia']) {
    const card=page.locator(key==='crea2027'?'#crea-tu-2027':'#'+key);
    const trigger=card.locator('[aria-controls="pdf-'+key+'"]');
    await trigger.click();
    const modal=page.getByRole('dialog');
    await expect(modal).toBeVisible();
    await expect(modal).toHaveAttribute('data-endpoint','/v1/resources/'+key);
    await expect(modal.locator('.permission')).not.toContainText(/Brevo|Cloudflare|@/i);
    await expect(modal.locator('.permission')).toContainText('Sin publicidad');
    await expect(modal.getByRole('checkbox',{name:/Autorizo/})).not.toBeChecked();
    const weekly=modal.getByRole('checkbox',{name:/Quiero recibir cada semana/});
    await expect(weekly).not.toBeChecked();
    await expect(weekly).not.toHaveAttribute('required');
    if (key==='smart') {
      await weekly.check();
      await modal.getByRole('button',{name:'Cerrar'}).click();
      await trigger.click();
      await expect(weekly).not.toBeChecked();
    }
    await expect(modal.locator('.art strong')).toHaveText(await card.locator('h1,h2').innerText());
    const cover=card.locator('img');
    const src=await cover.evaluate(async (img:HTMLImageElement)=>{
      await img.decode();
      return img.src;
    });
    expect(await cover.evaluate((img:HTMLImageElement)=>img.naturalWidth/img.naturalHeight)).toBeCloseTo(2/3);
    await expect(modal.locator('.cover')).toHaveCSS('background-image',`url("${src}")`);
    await modal.screenshot({path:info.outputPath(key+'-'+width+'.png')});
    expect(await modal.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
    expect((await new AxeBuilder({page}).include('dialog[open]').withTags(['wcag2a','wcag2aa']).analyze()).violations).toEqual([]);
    await modal.getByRole('textbox',{name:'Nombre'}).fill('Lucía');
    await modal.getByLabel('Correo electrónico').fill('prueba'+width+'@example.invalid');
    const send=modal.getByRole('button',{name:'Enviarme el PDF'});
    if(width===1440)await weekly.check();
    await send.click();
    await expect(modal.getByRole('checkbox',{name:/Autorizo/})).toBeFocused();
    await modal.getByRole('checkbox',{name:/Autorizo/}).check();
    const pending=page.waitForResponse(r=>r.url().endsWith('/v1/resources/'+key));
    await send.click();
    const response=await pending;
    expect(response.status()).toBe(200);
    expect(response.request().postDataJSON().weekly).toBe(width===1440?'semanal-v1':undefined);
    expect((await response.json()).weekly).toBe(width===1440?'requested':undefined);
    await expect(modal.getByRole('heading')).toHaveText('Simulación completada.');
    await expect(modal.getByText(/revisa Promociones y Spam/)).toBeVisible();
    await modal.getByRole('button',{name:'Cerrar'}).click();
    await expect(trigger).toBeFocused();
  }
});
