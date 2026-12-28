import type { APIContext } from 'astro';
import { path } from '../data/site';

const routes = [
  '', 'agenda', 'coaching', 'speaker', 'test-power4', 'comunidad',
  'conversaciones-que-despiertan', 'recursos', 'media-kit', 'sobre-mi', 'contacto',
  'privacidad', 'cookies', 'terminos', 'aviso-legal', 'libro-de-reclamaciones',
];

export function GET({ site }: APIContext) {
  const urls = routes.map(route => `<url><loc>${new URL(path(route), site).href}</loc></url>`);
  return new Response(
    '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
      + urls.join('') + '</urlset>',
    { headers: { 'Content-Type': 'application/xml' } },
  );
}
