// Run manually with Node 24 and Playwright whenever the social artwork changes.
// The static site serves these JPEGs directly. No browser is needed at build time.
import { chromium } from 'playwright';
import { mkdirSync, readFileSync } from 'node:fs';
import { socialCards, cardFile } from '../src/data/socialCards.ts';

const asset = (file, mime) => `data:${mime};base64,${readFileSync(file).toString('base64')}`;
const font = asset('node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2', 'font/woff2');
const icon = asset('public/images/isotipo.png', 'image/png');
mkdirSync('public/images/social', { recursive: true });
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  for (const { route, lines, caption, photo, width, focus } of socialCards) {
    if (process.argv[2] && route !== process.argv[2]) continue;
    const photoUrl = asset(`public/images/${photo}.webp`, 'image/webp');
    await page.setContent(`<!doctype html><html lang="es"><style>
      @font-face { font-family: Jakarta; src: url(${font}); font-weight: 200 800; }
      body { margin: 0; background: #0B0D17; font-family: Jakarta; color: #fafbff; }
      aside { position: absolute; inset: 0 0 0 auto; width: ${width}px;
        background: url(${photoUrl}) center ${focus}% / cover no-repeat;
        mask-image: linear-gradient(90deg, transparent, black 50%); }
      main { position: absolute; inset: 60px 76px 75px; display: flex;
        flex-direction: column; align-items: start; justify-content: space-between; }
      header { display: flex; align-items: center; font-size: 36px; letter-spacing: -.035em; font-weight: 800; }
      img { margin-left: -14px; width: 76px; }
      span { color: #F1E5AC; }
      h1 { margin: 0; font-size: 104px; line-height: 1.12; font-weight: 800; letter-spacing: -.045em; word-spacing: .045em; }
      h1 span { display: block; color: white; white-space: nowrap; }
      h1 span:last-child { color: #F1E5AC; }
      footer { font-size: 27px; font-weight: 600; text-shadow: 0 1px 6px #0b0d17, 0 2px 16px #0b0d17; }
      footer::before { content: ''; display: inline-block; background: #4361EE;
        height: 5px; width: 46px; margin: 0 18px 7px 0; }
    </style><aside></aside><main>
      <header><img src="${icon}" alt="">JuanCa&nbsp;<span>Power</span></header>
      <h1>${lines.map(line => `<span>${line}</span>`).join('')}</h1>
      <footer>${caption}</footer>
    </main></html>`);
    await page.evaluate(async () => {
      await document.fonts.ready;
      const title = document.querySelector('h1');
      title.style.fontSize = Math.min(104, Math.floor(104 * 695 / title.offsetWidth)) + 'px';
    });
    await page.screenshot({ path: 'public/' + cardFile(route), quality: 90 });
  }
} finally {
  await browser.close();
}
