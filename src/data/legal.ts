// Identidad confirmada por el propietario el 05/11/2026. Domicilio limitado a Privacidad y Libro. Retención pendiente.
export const legal: {version:string;contact:string;identity:string|null;taxId:string|null;address:string|null;retention:string|null}={version:'BORRADOR · 05/11/2026',contact:'hola@juancapower.com',identity:'JC ESTRATEGIA Y DISEÑO INTEGRAL E.I.R.L.',taxId:'20615315525',address:'CAL.MARCABALITO MZA. I LOTE. 24 URB. SANTA TERESA DE AVILA (A ESPALDAS DEL CUARTEL) LA LIBERTAD - TRUJILLO - TRUJILLO',retention:null};
// Only an explicitly approved production build can reach third-party scripts.
const preview = import.meta.env.CONSENT_PREVIEW === '1';
const enabled = import.meta.env.GO_LIVE_LEAN === '1'
  && import.meta.env.LEAN_REHEARSAL !== '1'
  && import.meta.env.TRACKING_LEGAL_APPROVED === '1'
  && import.meta.env.PUBLIC_CONSENT_VERSION === 'cookies-analytics-v2'
  && !!import.meta.env.TRACKING_PRIVACY_DISCLOSURE?.trim();
export const consentConfig = {
  enabled, preview,
  days: enabled || preview ? 90 : 0,
  version: enabled ? 'cookies-analytics-v2' : 'preview-cookies-90-v2'
};
