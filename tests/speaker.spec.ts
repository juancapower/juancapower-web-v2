import { test, expect } from './returning';
import AxeBuilder from '@axe-core/playwright';

for (const width of [390,1440]) {
  test('Contact keeps the message after an error and resets after acceptance at '+width, async ({page,baseURL}, info) => {
    const url=new URL('/juancapower-web-v2/contacto/',baseURL);
    expect(url.hostname).toBe('127.0.0.1');
    await page.setViewportSize({width,height:844});
    await page.route(url.href,async route=>{
      const response=await route.fetch();
      const body=(await response.text()).replace('data-action="contact"', 'data-action="contact" data-api="/mock-contact" data-key="fixture"');
      await route.fulfill({response,body});
    });
    await page.route('https://challenges.cloudflare.com/turnstile/**',route=>route.fulfill({
      contentType:'application/javascript',
      body:'window.turnstile={render(el,options){if(options.action==="contact") options.callback("fixture");return "test"},remove(){}}'
    }));
    let attempts=0;
    await page.route(url.origin+'/mock-contact',async route=>{
      const data=route.request().postDataJSON();
      expect(data).toEqual({email:'consulta@example.invalid',goal:'Consulta de prueba',permission:'on',name:'',token:'fixture'});
      attempts++;
      await route.fulfill(attempts===1?{status:503,json:{error:'UNAVAILABLE'}}:{json:{state:'accepted'}});
    });
    await page.goto(url.href);
    await page.getByRole('link',{name:'Escríbeme aquí'}).click();
    const form=page.locator('#solicitud form');
    const email=form.getByLabel('Correo de contacto');
    await email.fill('consulta@example.invalid');
    await email.press('Tab');
    const message=form.getByLabel('Mensaje');
    await expect(message).toBeFocused();
    await message.fill('Consulta de prueba');
    await form.getByRole('checkbox').press('Space');
    await expect(form.getByRole('checkbox')).toBeChecked();
    await expect(form.getByRole('button')).toBeEnabled();
    const violations=(await new AxeBuilder({page}).include('#solicitud').withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()).violations;
    expect(violations.map(v=>v.id)).toEqual([]);
    await form.screenshot({path:info.outputPath('contact-'+width+'.png')});
    await form.getByRole('button').press('Enter');
    await expect(form.getByRole('status')).toContainText('No pudimos confirmar');
    await expect(message).toHaveValue('Consulta de prueba');
    await form.getByRole('button').click();
    await expect(form.getByRole('status')).toContainText('Gracias');
    await expect(message).toHaveValue('');
    await expect(form.getByRole('checkbox')).not.toBeChecked();
    expect(attempts).toBe(2);
  });
}

for (const width of [320, 390, 768, 1440]) {
  test(`Contacto dirige a Agenda, orientación y eventos a ${width}px`, async ({page}) => {
    const base = '/juancapower-web-v2/';
    await page.setViewportSize({ width, height: 844 });
    await page.goto(base + 'contacto/');
    await page.evaluate(() => document.fonts.ready);
    const main = page.getByRole('main');
    const book = main.getByRole('link', {name:'Agendar una cita'});
    await expect(book).toBeInViewport();
    await expect(book).toHaveAttribute('href', base + 'agenda/');
    const tech = main.getByRole('article', { name: 'TI, IA y marketing' });
    const human = main.getByRole('article', { name: 'Desarrollo humano' });
    await expect(tech).toContainText('CEO de Power Digital');
    await expect(human).toContainText('Creador del Mapa POWER 4');
    await expect(tech.getByRole('link', { name: /Ponencias/ })).toHaveAttribute('href', base + 'speaker/#tecnologia');
    await expect(human.getByRole('link', { name: /Ponencias/ })).toHaveAttribute('href', base + 'speaker/#coaching');
    await expect(human.getByRole('link', { name: 'Coaching POWER 4' })).toHaveAttribute('href', base + 'coaching/');
    await expect(main.getByRole('link', { name: 'Ver Media Kit' })).toHaveAttribute('href', base + 'media-kit/');
    await expect(main.getByRole('link', { name: 'Conferencias y talleres' })).toHaveAttribute('href', base + 'speaker/');
    await expect(main.getByRole('link', {name:'Agendar orientación'})).toHaveAttribute('href', base + 'agenda/');
    await expect(main.getByRole('link', {name:'WhatsApp', exact:true})).toHaveAttribute('href', /^https:\/\/wa\.me\/51963335717\?/);
    await expect(main.getByRole('link', {name:'Proponer un evento'})).toHaveAttribute('href', base + 'speaker/#solicitud');
    await expect(main.getByRole('link', {name:'Consultar por WhatsApp'})).toHaveAttribute('href', /conferencia/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await main.getByRole('link', {name:'Solicitar contacto'}).click();
    await expect(page).toHaveURL(/contacto\/#solicitud$/);
    await expect(main.locator('#solicitud form')).toBeInViewport();
  });
}

for (const width of [390, 1440]) {
  test('Media Kit desde la portada de Speaker a ' + width, async ({page}, info) => {
    await page.setViewportSize({width, height:900});
    await page.goto('/juancapower-web-v2/speaker/');
    await page.evaluate(() => document.fonts.ready);
    const kit = page.getByRole('main').getByRole('link', {name:'Ver Media Kit'});
    await expect(kit).toBeInViewport();
    await page.screenshot({path:info.outputPath('speaker-kit-'+width+'.jpg')});
    await kit.click();
    await expect(page).toHaveURL(/\/juancapower-web-v2\/media-kit\/$/);
    await expect(page.getByRole('link', {name:/Descargar Media Kit/})).toBeVisible();
  });

  test('Speaker request from the gallery at ' + width, async ({page}, info) => {
    await page.setViewportSize({width, height:900});
    const submissions: string[] = [];
    page.on('request', request => {
      if (request.method() === 'POST') submissions.push(request.url());
    });
    await page.goto('/juancapower-web-v2/');
    await page.locator('.reel-next a').click();
    await expect(page).toHaveURL(/\/speaker\/$/);
    const request = page.getByRole('link', { name:'Solicita una conferencia o taller' });
    await expect(request).toBeInViewport();
    await expect(page.locator('.formats h2')).toHaveText(['Conferencia','Taller','Panel o conversatorio','Mentoría']);
    const chat = page.locator('.stage .chat');
    await expect(chat).toHaveAttribute('href', /^https:\/\/wa\.me\/51963335717\?/);
    await expect(page.locator('#solicitud > div a')).toHaveAttribute('href', (await chat.getAttribute('href'))!);
    const topics = page.locator('.themes details');
    await expect(topics).toHaveCount(7);
    await expect(page.locator('#tecnologia summary')).toHaveCount(4);
    await expect(page.locator('#coaching summary')).toHaveCount(3);
    await expect(topics.first().locator('p')).toBeVisible();
    const toggle = topics.last().locator('summary');
    await toggle.press('Enter');
    await expect(topics.last().locator('p')).toBeVisible();
    await toggle.press('Space');
    await expect(topics.last().locator('p')).toBeHidden();
    await request.click();
    await expect(page).toHaveURL(/speaker\/#solicitud$/);
    const form = page.locator('#solicitud form');
    await expect(form).toBeVisible();
    await form.getByLabel('Nombre y apellido').fill('Prueba Ejemplo');
    await form.getByLabel('Organización').fill('Empresa de prueba');
    await form.getByLabel('Correo de contacto').fill('prueba@example.invalid');
    await form.getByLabel('Tipo de actividad').selectOption('Taller');
    await form.getByLabel('Tema y objetivo').fill('Definir las prioridades del equipo.');
    await form.getByRole('button').click();
    await expect(form.getByRole('checkbox')).toBeFocused();
    await form.getByRole('checkbox').check();
    await form.getByRole('button').click();
    await expect(form.getByRole('status')).toContainText('no envió');
    expect(submissions).toEqual([]);
    await page.locator('#solicitud').screenshot({path:info.outputPath('speaker-'+width+'.png')});
  });
}
test('Programa v06: el tema elegido se puede cambiar sin perder un objetivo escrito', async ({page}) => {
  await page.goto('/juancapower-web-v2/speaker/');
  await expect(page.locator('.themes summary')).toContainText([
    '¿La IA me reemplazará?', 'Incidentes críticos, decisiones inteligentes',
    'De la IA al resultado', 'Marketing con IA para iniciar conversaciones',
    'La ingeniería del éxito', 'Construir una vida POWER depende de ti', 'Comunicación bajo presión',
  ]);
  await expect(page.locator('a.download')).toHaveAttribute('href','/juancapower-web-v2/media/juancapower/Media-Kit-JuanCa-Power-2027-v06.pdf');
  const goal = page.getByLabel('Tema y objetivo del encuentro');
  for (const [id, topic] of [['tecnologia','¿La IA me reemplazará?'],['coaching','La ingeniería del éxito']]) {
    await page.locator('.program a[href="#'+id+'"]').click();
    await expect(page).toHaveURL(new RegExp('#'+id+'$'));
    await page.locator('#'+id+' [data-topic]').first().click();
    await expect(page).toHaveURL(/#solicitud$/);
    await expect(goal).toHaveValue(topic);
  }
  await goal.fill('Quiero trabajar un caso de mi equipo.');
  await page.locator('#tecnologia [data-topic]').first().click();
  await expect(goal).toHaveValue('Quiero trabajar un caso de mi equipo.');
  await expect(page.locator('#solicitud select[name=activity] option[value=Otro]')).toContainText('mentoría');
});
test('Contact needs only email, message and consent, independently of the Map', async ({page}) => {
  const sent: string[] = [];
  page.on('request', req => { if (req.method() === 'POST') sent.push(req.url()); });
  await page.goto('/juancapower-web-v2/contacto/#solicitud');
  const form = page.locator('#solicitud form');
  await expect(form.locator('[name="scores"],[name="answers"],[name="marketing"]')).toHaveCount(0);
  await expect(form.locator('[name="phone"],[name="name"]:required')).toHaveCount(0);
  await expect(form.getByRole('checkbox')).not.toBeChecked();
  await form.getByLabel('Correo de contacto').fill('prueba@example.invalid');
  await form.getByRole('button').click();
  await expect(form.getByLabel('Mensaje')).toBeFocused();
  await form.getByLabel('Mensaje').fill('Me interesa una sesión.');
  await form.getByRole('button').click();
  await expect(form.getByRole('checkbox')).toBeFocused();
  await form.getByRole('checkbox').check();
  await form.getByRole('button').click();
  await expect(form.getByRole('status')).toContainText('no envió');
  expect(sent).toEqual([]);
});
