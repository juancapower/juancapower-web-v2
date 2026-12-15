import services from './services.json';
import {leanRelease, leanRehearsal} from './release';
export const mapPreview=!leanRelease && import.meta.env.MAP_PDF_PREVIEW==='1';
export const mapDelivery=mapPreview || (leanRelease && !leanRehearsal && import.meta.env.MAP_PDF_ENABLED==='1');
const preview=import.meta.env.POWER4_CAPTURE_PREVIEW==='1';
const sitekey=import.meta.env.PUBLIC_TURNSTILE_SITE_KEY||services.power4.sitekey;
export const captureConfig={enabled:preview,preview,endpoint:preview?'/v1/power4':'',sitekey,version:'TEST_ONLY_2026_11'};
