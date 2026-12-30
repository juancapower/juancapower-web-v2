import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { mediaKitPdf } from '../src/data/media-kit.ts';
const base = (process.env.BASE_PATH ?? '/juancapower-web-v2').replace(/\/$/, '');
const lean = process.env.GO_LIVE_LEAN === '1';
const site = process.env.SITE_URL || 'https://juancapower.github.io';
const pages = ['index.html','404.html', ...['agenda','coaching','speaker','contacto','test-power4','comunidad','conversaciones-que-despiertan','recursos','media-kit','sobre-mi','privacidad','cookies','terminos','aviso-legal','libro-de-reclamaciones'].map(x=>`${x}/index.html`)];
assert(!existsSync('dist/CNAME'), 'Production CNAME is forbidden');
assert(!existsSync('.env'), 'No .env in staging project');
const walk = dir => readdirSync(dir).flatMap(x => statSync(join(dir,x)).isDirectory() ? walk(join(dir,x)) : [join(dir,x)]);
assert.deepEqual(walk('dist/recursos').filter(file => /\.pdf$/i.test(file)), []);
assert(readFileSync('dist/recursos/crea-tu-2027.pdf/index.html','utf8').includes(base+'/recursos/#crea-tu-2027'));
const inlineScripts = new Set();
const indexedUrls = [];
const titles = new Set();
const descriptions = new Set();
const socialImages = new Set();
const policy = readFileSync('dist/privacidad/index.html','utf8');
const measurement = readFileSync('dist/medicion/index.html','utf8');
// CI also runs without live tracking. Detect a stale release guard before merging.
const version = readFileSync('.github/workflows/production.yml','utf8').match(/PUBLIC_CONSENT_VERSION:\s*([\w-]+)/)?.[1];
assert.ok(version && ['astro.config.mjs','src/data/legal.ts','src/pages/medicion.astro'].every(file =>
  readFileSync(file,'utf8').includes("'"+version+"'")), 'Consent version mismatch in production');
assert.match(measurement,/name="robots" content="noindex,nofollow"/);
assert(!/<script[^>]+src=/i.test(measurement));
if (lean && process.env.TRACKING_LEGAL_APPROVED === '1') {
  assert.match(measurement,/data-live="true" data-test="false"/);
  assert.match(readFileSync('dist/index.html','utf8'),/name="google-site-verification"/);
  assert.match(policy,/Google Analytics 4/);
}
assert.ok(policy.includes('PJ-2026-7093'));
for (const email of ['juan.cabrera@powerdigital.pe', 'hola@juancapower.com']) {
  assert.ok(policy.split('Derechos y retiro</h2>').pop().includes(`href="mailto:${email}"`));
}
if (lean && process.env.MAP_PDF_ENABLED === '1' && process.env.LEAN_REHEARSAL !== '1') {
  const map = readFileSync('dist/test-power4/index.html','utf8');
  assert.match(map,/id="map-delivery"/);
  assert.match(map,/data-endpoint="https:\/\/[^"]+\.workers\.dev\/v1\/map"/);
  assert.doesNotMatch(map,/id="power-result"|id="scores"|data-preview="true"|SIN REGISTRO|name="phone"/);
  const privacy = readFileSync('dist/privacidad/index.html','utf8');
  assert.match(privacy,/Tu Mapa POWER 4 por correo/);
  assert.doesNotMatch(privacy,/Test anónimo/);
}
for (const file of pages) {
  const html = readFileSync(`dist/${file}`, 'utf8');
  for (const match of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) if (!match[1].includes('application/ld+json') && !match[1].includes('src=')) inlineScripts.add(match[2]);
  if (lean && file !== '404.html') {
    assert.doesNotMatch(html, /name="robots" content="noindex,nofollow"/, file);
    const route = '/' + file.replace(/index\.html$/, '');
    assert(html.includes(`rel="canonical" href="${site}${route}"`), `Canonical ${file}`);
    assert.doesNotMatch(html, /data-capture-panel|class="footer-note"/, file);
    if (process.env.TRACKING_LEGAL_APPROVED === '1') {
      assert.match(html,/id="consent-root"[^>]*data-enabled="true"[^>]*data-version="cookies-analytics-v2"[^>]*data-days="90"/,file);
      assert.match(html,/<footer[^>]*>[\s\S]*?data-cookie-settings[\s\S]*?<\/footer>/,file);
    } else {
      assert.doesNotMatch(html,/id="consent-root"|data-cookie-settings/,file);
    }
  } else {
    assert.match(html, /name="robots" content="noindex,nofollow"/, file);
  }
  assert(!/[ÃÂ�]/.test(html), `Text encoding corruption in ${file}`);
  assert.match(html, /<html lang="es-PE"/);
  assert.equal((html.match(/<h1[ >]/g)||[]).length,1, file);
  assert.equal((html.match(/<footer[ >]/g)||[]).length,1, `One shared footer: ${file}`);
  const meta = key => {
    const matches = [...html.matchAll(new RegExp(`<meta (?:property|name)="${key}" content="([^"]+)"`, 'g'))];
    assert.equal(matches.length, 1, `${file}: missing or duplicate ${key}`);
    return matches[0][1];
  };
  const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
  const description = meta('description');
  assert.equal(title?.match(/JuanCa Power/g)?.length, 1, `Brand in title: ${file}`);
  assert(!titles.has(title) && !descriptions.has(description), `Duplicate page metadata: ${file}`);
  titles.add(title);
  descriptions.add(description);
  const canonical = html.match(/rel="canonical" href="([^"]+)"/)?.[1];
  if (file !== '404.html') {
    assert.equal(canonical, site + base + '/' + file.replace(/index\.html$/, ''), file);
    indexedUrls.push(canonical);
  }
  assert.equal(meta('og:url'), canonical, file);
  assert.equal(meta('og:locale'), 'es_PE');
  assert.equal(meta('og:site_name'), 'JuanCa Power');
  assert.equal(meta('twitter:card'), 'summary_large_image');
  for (const prefix of ['og', 'twitter']) {
    assert.equal(meta(prefix + ':title'), title, file);
    assert.equal(meta(prefix + ':description'), description, file);
  }
  const image = meta('og:image');
  assert.equal(image, meta('twitter:image'), file);
  assert.equal(meta('og:image:alt'), meta('twitter:image:alt'), file);
  assert.equal(meta('og:image:type'), 'image/jpeg');
  assert.equal(meta('og:image:width'), '1200');
  assert.equal(meta('og:image:height'), '630');
  assert(image.startsWith(site + base + '/images/social/'), image);
  const jpeg = readFileSync('dist' + image.slice((site + base).length));
  assert(jpeg.readUInt16BE(0) === 0xffd8 && jpeg.length < 250000, image);
  socialImages.add(image);
  const schema=html.match(/type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/);
  assert(schema, `WebPage schema: ${file}`);
  const page = JSON.parse(schema[1]);
  assert.equal(page['@type'], 'WebPage');
  assert.equal(page.url, canonical);
  assert.equal(page.isPartOf.url, site + base + '/');
  assert.equal(page.isPartOf.publisher['@type'], 'Person');
  assert(!/<script[^>]+src=["\']https?:|<noscript[^>]*>(?:(?!<\/noscript\s*>)[\s\S])*?<img|GEMINI_API_KEY/i.test(html));
  const isAgenda = file === 'agenda/index.html';
  const frames = html.match(/<iframe\b[^>]*>/gi) ?? [];
  assert.equal(frames.length, isAgenda ? 1 : 0, `Unexpected iframe count in ${file}`);
  if (isAgenda) assert.match(frames[0], /src="https:\/\/calendar\.google\.com\/calendar\/appointments\/schedules\//);
  const externalBookings = html.match(/href="https?:\/\/(?:calendar\.google\.com|calendar\.app\.google)\//gi) ?? [];
  assert.equal(externalBookings.length, isAgenda ? 1 : 0, `Unexpected Google Calendar link in ${file}`);
  for (const match of html.matchAll(/(?:href|src)="([^"#]+)"/g)) {
    const url = match[1].split('#')[0].split('?')[0];
    if (/^https?:|^mailto:|^data:/.test(url)) continue;
    assert(url.startsWith(`${base}/`), `Bad base: ${url}`);
    const relative = url.slice(base.length + 1);
    const target = relative.endsWith('/') || !relative ? `${relative}index.html` : relative;
    assert(existsSync(`dist/${target}`), `Broken local link ${url} in ${file}`);
  }
}
const oldKit = readFileSync('dist/galeria/index.html','utf8');
assert(oldKit.includes('name="robots" content="noindex,follow"'));
assert(oldKit.includes('rel="canonical" href="'+site+base+'/media-kit/"'));
assert(oldKit.includes(base+'/media-kit/') && /http-equiv="refresh"/i.test(oldKit));
assert.match(oldKit, /location\.search\s*\+\s*location\.hash/);
const kitDir = 'media/juancapower';
const approvedKit = readFileSync(join('public', kitDir, mediaKitPdf));
assert.equal(approvedKit.subarray(0,5).toString(), '%PDF-');
for (const file of [mediaKitPdf, 'juanca-power-dossier.pdf', 'ficha-conferencias-juanca-power.pdf']) {
  assert(readFileSync(join('dist', kitDir, file)).equals(approvedKit), 'Unexpected Media Kit: ' + file);
}
const robots = readFileSync('dist/robots.txt', 'utf8');
const sitemap = readFileSync('dist/sitemap.xml', 'utf8');
assert.deepEqual([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]).sort(), indexedUrls.sort(), 'Canonical sitemap URLs');
assert.equal(socialImages.size, 11, 'Distinct social cards');
if (lean) {
  assert.equal(base, '');
  assert.match(robots, /^User-agent: \*\nAllow: \/\nSitemap: https:\/\/www\.juancapower\.com\/sitemap\.xml\n$/);
  assert(!sitemap.includes('github.io') && !sitemap.includes('/conceptos'));
  const book = readFileSync('dist/libro-de-reclamaciones/index.html', 'utf8');
  assert.match(book, /id="complaints-form"/);
  assert(book.includes(`data-api="${process.env.LEAN_REHEARSAL === '1' ? '/v1/complaints' : process.env.PUBLIC_COMPLAINTS_API}"`));
  assert(book.includes(`data-sitekey="${process.env.PUBLIC_TURNSTILE_COMPLAINTS_KEY}"`));
  const home = readFileSync('dist/index.html', 'utf8');
  assert(home.includes('href="/libro-de-reclamaciones/"'), 'Direct Book access from Home');
} else {
  assert.match(robots, /Disallow: \//);
  assert.doesNotMatch(readFileSync('dist/libro-de-reclamaciones/index.html', 'utf8'), /id="complaints-form"/);
}
for (const file of ['libera-tu-proposito/index.html', 'libera-tu-proposito.html', 'ltp-2026.html', 'powerprompts/index.html']) {
  const html = readFileSync(`dist/${file}`, 'utf8');
  const target = file.startsWith('powerprompts') ? 'https://app.notion.com/p/POWER-PROMPTS-01-Rompepatrones-con-ChatGPT-3cef574ee8138135b65ffb558ed09fe5' : `${base}/`;
  assert(html.includes(target) && /http-equiv="refresh"/i.test(html), `Legacy redirect ${file}`);
}
const assets=walk('dist');
const clientBytes=assets.filter(x=>x.endsWith('.js')).reduce((n,x)=>n+statSync(x).size,0)+[...inlineScripts].reduce((n,x)=>n+Buffer.byteLength(x),0);
assert(clientBytes<50000, 'Client JS budget 50KB including inline modules');
console.log(`Client script budget: ${clientBytes} bytes including inline modules.`);
assert(statSync('dist/images/juanca-escenario.webp').size < 250000);
assert(statSync('dist/images/juanca-taller.webp').size < 180000);
console.log(`PASS: ${pages.length} static pages, base ${base || '/'}, internal links, indexing policy, legacy redirects, client JS budget, image budgets, no CNAME/direct vendor scripts or beacons; gated consent module tested separately.`);
