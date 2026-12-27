import {test, expect} from './returning';

for (const width of [360,390,768,1024,1440]) {
  test('Acceso a la biblioteca en el hero '+width,async({page},info)=>{
    await page.setViewportSize({width,height:width<700?844:960});
    await page.emulateMedia({reducedMotion:'reduce'});
    const base='/juancapower-web-v2/';
    await page.goto(base);
    const card=page.getByRole('complementary',{name:'Biblioteca gratuita'});
    await expect(card).toBeVisible();
    const link=card.getByRole('link',{name:/Ver recursos gratis/});
    await expect(link).toHaveAttribute('href',base+'recursos/');
    await page.evaluate(()=>document.fonts.ready);
    await page.locator('.stage-hero').screenshot({path:info.outputPath('hero-'+width+'.png')});
    const overlaps=await card.evaluate(el=>{
      const r=el.getBoundingClientRect();
      return [...document.querySelectorAll('.stage-content h1 span,.stage-intro,.stage-content a,jc-film .play,.stage-explore')].some(node=>{
        const range=document.createRange();
        range.selectNodeContents(node);
        const b=node.matches('h1 span')?range.getBoundingClientRect():node.getBoundingClientRect();
        return b.top<r.bottom && b.bottom>r.top && b.left<r.right && b.right>r.left;
      });
    });
    expect(overlaps).toBe(false);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    await card.getByRole('button').click();
    await expect(card).toBeHidden();
    await page.reload();
    await expect(card).toBeHidden();
  });
}
