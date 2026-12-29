// Internal one-page drafts only. The published Media Kit comes from Entregas.
import { mkdirSync, readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { formats } from '../src/data/conferences.ts';
import { shortBio, speakerTracks } from '../src/data/media-kit.ts';

const asset = (file, mime) => `data:${mime};base64,${readFileSync(file).toString('base64')}`;
const font = asset('node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2', 'font/woff2');
const logo = asset('public/media/juancapower/juanca-power-horizontal-claro.png', 'image/png');
const stage = asset('public/images/prensa/juanca-power-en-escena.jpg', 'image/jpeg');
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.setContent(`<!doctype html><html lang="es"><title>JuanCa Power | Conferencias y talleres</title>
  <style>
    @page{size:A4;margin:0}
    @font-face{font-family:Jakarta;src:url(${font});font-weight:200 800}
    *{box-sizing:border-box;margin:0}
    body{font:15px/1.55 Jakarta,sans-serif;letter-spacing:-.012em;color:#101528;background:#f8f7f3;display:flex;flex-direction:column;min-height:296.5mm}
    header{padding:42px 50px;color:white;background:linear-gradient(90deg,#0b0d17 27%,transparent 76%),url(${stage}) right 32% / 64% auto no-repeat,#0b0d17}
    header img{width:169px;margin-bottom:34px}
    h1{font-size:47px;line-height:1.07;letter-spacing:-.065em}
    span,footer b{color:#f1e5ac}
    main{padding:28px 50px;flex:1}
    h2{font-size:12px;letter-spacing:.15em;color:#314abc;text-transform:uppercase;margin:24px 0 10px}
    h3{font-size:16px;line-height:1.32;letter-spacing:-.03em}
    section{padding:17px 0;display:grid;grid-template-columns:29% 1fr;gap:22px;border-top:1px solid #c5c9d1}
    .formats{font-weight:700;margin-bottom:5px}
    footer{background:#0b0d17;color:white;padding:25px 50px 29px;font-size:14px}
    footer p{margin:4px 0 13px}
    a{color:inherit;text-underline-offset:4px}
    nav{display:flex;justify-content:space-between;font-weight:650}
  </style>
  <header><img alt="JuanCa Power" src="${logo}"/><h1>Conferencias<br/><span>y talleres.</span></h1></header>
  <main>
    <p>${shortBio}</p>
    <h2>Temas para tu audiencia</h2>
    ${speakerTracks.map(track=>`<section><h3>${track.title}</h3><p>${track.topics.map(([name])=>name).join('<br>')}</p></section>`).join('')}
    <h2>Formatos</h2>
    <p class="formats">${formats.map(f=>f.title).join(' · ')}</p>
    <p>Presencial o virtual, previa coordinación. La duración y los requisitos técnicos se definen según el formato, el espacio y la audiencia.</p>
  </main>
  <footer><b>Invita a JuanCa Power</b>
    <p>Cuéntanos la fecha, la ciudad o plataforma, el público y el objetivo del encuentro.</p>
    <nav><a href="mailto:hola@juancapower.com">hola@juancapower.com</a><a href="https://wa.me/51963335717">+51 963 335 717</a><a href="https://www.juancapower.com/speaker/">www.juancapower.com/speaker/</a></nav>
  </footer></html>`);
  await page.evaluate(()=>document.fonts.ready);
  mkdirSync('.private', {recursive:true});
  const pdf = await page.pdf({path: '.private/ficha-conferencias-borrador.pdf', preferCSSPageSize:true, printBackground:true, tagged:true});
  if (pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length !== 1) throw new Error('Revisar la extensión de la ficha');
} finally {
  await browser.close();
}
