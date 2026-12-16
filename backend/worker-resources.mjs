// Binary imports are Worker modules only. Never expose these files as Pages assets.
import kit from '../.private/resources/kit.pdf';
import guia from '../.private/resources/guia.pdf';
import worker from './worker.mjs';

function attachment(buffer) {
  const bytes = new Uint8Array(buffer);
  let content = '';
  // Each non-final chunk must be divisible by three to avoid intermediate padding.
  for (let i = 0; i < bytes.length; i += 12288) {
    content += btoa(String.fromCharCode(...bytes.subarray(i, i + 12288)));
  }
  return content;
}

let kitContent, guideContent;
const files = {
  get kit() { return kitContent ??= attachment(kit); },
  get guia() { return guideContent ??= attachment(guia); }
};

export default {
  ...worker,
  fetch(request, env, ctx) {
    return worker.fetch(request, {...env, RESOURCE_FILES: files}, ctx);
  }
};
