import { defineConfig } from 'astro/config';
import { readFileSync } from 'node:fs';

const site = process.env.SITE_URL || 'https://juancapower.github.io';
const base = process.env.BASE_PATH ?? '/juancapower-web-v2';
if (process.env.MAP_PDF_PREVIEW === '1' && (process.env.GO_LIVE_LEAN === '1' || process.env.POWER4_CAPTURE_PREVIEW === '1')) {
  throw new Error('Map preview must be isolated from production and legacy capture.');
}

if (process.env.GO_LIVE_LEAN === '1') {
  if (site !== 'https://www.juancapower.com' || base !== '/') {
    throw new Error('GO_LIVE_LEAN requires the exact production origin and BASE_PATH=/.');
  }
  const { complaints } = JSON.parse(readFileSync(new URL('./src/data/services.json', import.meta.url), 'utf8'));
  for (const [key, expected] of [['PUBLIC_COMPLAINTS_API', complaints.api], ['PUBLIC_TURNSTILE_COMPLAINTS_KEY', complaints.sitekey]]) {
    if (process.env[key] !== expected) throw new Error(`GO_LIVE_LEAN requires the configured Libro value in ${key}.`);
  }
  for (const key of ['LEAN_CONTACT_RETENTION', 'LEAN_PRIVACY_DISCLOSURE']) {
    const value = process.env[key]?.trim();
    const draft = value && /^(borrador|pendiente|ensayo|test|configuración sintética)\b/i.test(value);
    if (!value || (draft && process.env.LEAN_REHEARSAL !== '1')) throw new Error(`GO_LIVE_LEAN requires approved text in ${key}.`);
  }
  if (process.env.MAP_PDF_ENABLED === '1' && process.env.LEAN_REHEARSAL !== '1') {
    const retention = process.env.MAP_RETENTION_NOTICE?.trim();
    if (!retention || /pendiente|borrador|sintétic|por confirmar/i.test(retention)) {
      throw new Error('Approve the map retention notice before publishing.');
    }
  }
  if (process.env.TRACKING_LEGAL_APPROVED === '1') {
    const disclosure = process.env.TRACKING_PRIVACY_DISCLOSURE?.trim();
    if (process.env.LEAN_REHEARSAL === '1' || process.env.PUBLIC_CONSENT_VERSION !== 'cookies-analytics-v2'
      || !disclosure?.includes('Google Analytics 4') || /pendiente|borrador|por confirmar|prueba/i.test(disclosure)) {
      throw new Error('Tracking requires the reviewed version and approved provider disclosure.');
    }
  }
  for (const key of ['CONSENT_PREVIEW', 'POWER4_CAPTURE_PREVIEW', 'POWER4_CAPTURE_ENABLED', 'COMPLAINTS_ENABLED']) {
    if (process.env[key] === '1') throw new Error(`GO_LIVE_LEAN cannot use ${key}.`);
  }
}

export default defineConfig({
  site,
  base,
  output: 'static',
  ...(process.env.MAP_PDF_PREVIEW === '1' ? {outDir: './.private/map-preview'} : {}),
  trailingSlash: 'always',
  build: { format: 'directory' },
});
