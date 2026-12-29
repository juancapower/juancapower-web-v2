import { readFile } from 'node:fs/promises';
import { mediaKitPdf } from '../../../data/media-kit';

// GitHub Pages serves static files. Both historical links must return the
// approved PDF directly, including when opened in a PDF viewer without JS.
export function getStaticPaths() {
  return ['juanca-power-dossier', 'ficha-conferencias-juanca-power']
    .map(legacy => ({ params: { legacy } }));
}

export async function GET() {
  const file = await readFile('public/media/juancapower/' + mediaKitPdf);
  return new Response(file, { headers: { 'Content-Type': 'application/pdf' } });
}
