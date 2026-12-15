import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

for(const width of [390,1440])test('Entrega privada con código a '+width+' px',async({page},info)=>{
  const calls:Record<string,unknown>[]=[];
  const errors:string[]=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(r.method()==='POST')calls.push(r.postDataJSON())});
  await page.setViewportSize({width,height:width===390?844:1024});
  await page.goto('/test-power4/');
  await page.locator('#start-map').click();
  for(let i=0;i<12;i++){
    const step=page.locator('.power-step:visible');
    await expect(step).toHaveCount(1);
    await expect(page.locator('#step-label')).toContainText('Pregunta '+(i+1)+' de 12');
    await step.locator('.choice').nth(Math.floor(i/3)+1).click();
  }
  const panel=page.locator('#map-delivery');
  await expect(panel).toBeVisible();
  await expect(page.locator('#power-result, #scores, .result-row, input[type=tel]')).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
  expect(calls).toHaveLength(0);
  await panel.screenshot({path:info.outputPath('mapa-'+width+'.png')});
  const violations=(await new AxeBuilder({page}).include('#map-delivery').analyze()).violations;
  expect(violations.map(v=>[v.id,v.nodes[0].html])).toEqual([]);
  await panel.getByRole('textbox',{name:'Nombre',exact:true}).fill('Valeria');
  await panel.locator('input[type=email]').fill('demo'+width+'@example.invalid');
  const send=panel.locator('button[type=submit]');
  await send.click();
  expect(calls).toHaveLength(0);
  await panel.getByRole('checkbox').check();
  await send.click();
  const code=panel.locator('[name=code]');
  await expect(code).toBeVisible();
  const otp=(await panel.locator('#demo-code').innerText()).slice(-6);
  expect(otp).toMatch(/^\d{6}$/);
  await code.fill(otp==='111111'?'222222':'111111');
  await send.click();
  await expect(panel.getByRole('status')).toContainText('Código incorrecto');
  await code.fill(otp);
  await send.click();
  await expect(panel.locator('h2')).toContainText('Simulación completada');
  expect(calls).toHaveLength(3);
  expect(calls[0]).not.toHaveProperty('totals');
  expect(calls[2].totals).toEqual([6,9,12,15]);
  expect(Object.keys(calls[2]).sort()).toEqual(['code','email','id','name','permission','totals','version']);
  expect(errors).toEqual([]);
  await expect(panel.locator('.agenda')).toHaveAttribute('href',/calendar.google.com/);
});
