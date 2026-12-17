import { BrevoAdapter } from './brevo.mjs';
import { recipientAllowed, releaseAvailable } from './release-gate.mjs';
import {countFailure, verifyForm} from './form-verification.mjs';

const fields = {
  name: 120, organization: 140, email: 254, activity: 20, goal: 1500,
  phone: 25, date: 10, mode: 20, city: 100, audience: 7, budget: 60,
};

function valid(data, action) {
  if (!data || typeof data !== 'object' || data.permission !== 'on' ||
      typeof data.token !== 'string' || !data.token || data.token.length > 2048) return false;
  for (const [key, value] of Object.entries(data)) {
    if (key === 'permission' || key === 'token') continue;
    if (action === 'contact' && !['name','email','goal'].includes(key)) return false;
    if (action === 'orientation' && !['name','email','phone'].includes(key)) return false;
    if (!Object.hasOwn(fields, key) || typeof value !== 'string' || value.length > fields[key]) return false;
    if (key !== 'goal' && /[\r\n]/.test(value)) return false;
  }
  if (typeof data.email !== 'string' ||
      !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(data.email)) return false;
  if (action === 'contact') return !!data.goal?.trim() &&
    !/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(data.goal + (data.name || '') + data.email);
  if (!data.name?.trim()) return false;
  if (action === 'orientation') return true;
  return data.organization?.trim() && data.goal?.trim() &&
    ['Conferencia', 'Taller', 'Otro'].includes(data.activity) &&
    (!data.mode || ['Virtual', 'Presencial'].includes(data.mode)) &&
    (!data.date || /^\d{4}-\d{2}-\d{2}$/.test(data.date)) &&
    (!data.audience || /^[1-9]\d{0,6}$/.test(data.audience));
}

export async function speakerRequest(request, env, fetcher, reply, hmac) {
  const action = new URL(request.url).pathname.slice('/v1/'.length);
  const orientation = action === 'orientation';
  const contact = action === 'contact';
  const enabled = action === 'speaker' ? env.SPEAKER_ENABLED : env.ORIENTATION_ENABLED;
  if (enabled !== 'true' || env.PRIVACY_APPROVED !== 'true' ||
      env.LIVE_SENDS_ENABLED !== 'true' || !releaseAvailable(env)) return reply(503, {error:'DISABLED'});
  if (!env.DB || !env.BREVO_API_KEY || !env.TURNSTILE_SECRET || !env.PRIVACY_VERSION ||
      !env.HMAC_SECRET || env.HMAC_SECRET.length < 32) return reply(503, {error:'NOT_CONFIGURED'});
  if (/^(PENDING|DRAFT|TEST)/i.test(env.PRIVACY_VERSION)) return reply(503, {error:'PRIVACY_PENDING'});
  const list = Number(env.BREVO_CONTACT_LIST_ID);
  if (contact && (!Number.isSafeInteger(list) || list < 1 ||
      [Number(env.BREVO_LIST_ID),Number(env.BREVO_MARKETING_LIST_ID),15,16,18].includes(list))) {
    return reply(503,{error:'NOT_CONFIGURED'});
  }
  if (request.method === 'GET' && env.CONTROLLED_TEST_ONLY === 'false') {
    return reply(200, {status:'READY', action});
  }
  if (request.method !== 'POST') return reply(405, {error:'METHOD'});
  if (!/^application\/json(?:;|$)/i.test(request.headers.get('Content-Type') || '')) return reply(415, {error:'JSON_REQUIRED'});
  const size = Number(request.headers.get('Content-Length'));
  if (!size || size > 12288) return reply(413, {error:'SIZE'});
  let phase='rate';
  try {
    const data = await request.json().catch(() => null);
    if (!valid(data, action)) return reply(400, {error:'INVALID'});
    if (!recipientAllowed(env, data.email)) return reply(403, {error:'CONTROLLED_ONLY'});
    const now = Date.now();
    const key = await hmac(action + ':' + request.headers.get('CF-Connecting-IP') + ':' + Math.floor(now/600000), env.HMAC_SECRET);
    const rate = await env.DB.prepare('INSERT INTO limits(key,count,expires) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count')
      .bind(key,now+600000).first();
    if (rate.count > 5) return reply(429, {error:'RATE_LIMIT'});
    phase='verify';
    if (!await verifyForm(env,fetcher,data.token,action,request.headers.get('Origin'))) return reply(403,{error:'ANTISPAM'});
    const brevo = new BrevoAdapter(env,fetcher);
    if (contact) {
      // A list membership is enough for follow-up. Never overwrite a shared profile.
      phase='contact';
      const result = await brevo.post('contacts', {
        email:data.email, listIds:[list], updateEnabled:true, forceMerge:false,
      });
      if (result !== null && !result?.id) return reply(502,{error:'UNCONFIRMED'});
    }
    phase='notification';
    const lines = contact ? [
      'Consulta desde juancapower.com/contacto/', data.name?.trim(), data.email,
      'Mensaje', data.goal.trim(), '—',
    ] : orientation ? [
      'Solicitud de orientación POWER 4', data.name, data.email, data.phone,
    ] : [
      'Solicitud de ' + data.activity, data.organization, data.name, data.email, data.phone,
      data.date && 'Fecha estimada: ' + data.date, data.mode, data.city,
      data.audience && 'Asistentes: ' + data.audience, data.budget && 'Presupuesto: ' + data.budget,
      'Objetivo del encuentro', data.goal,
    ];
    lines.push('Contacto autorizado el ' + new Date(now).toISOString() + ' · ' + env.PRIVACY_VERSION);
    const email = 'hola@juancapower.com';
    const response = await brevo.post('smtp/email', {
      sender: {name:'JuanCa Power', email}, to:[{email}], replyTo:{email:data.email},
      subject:contact ? 'Nueva consulta web · JuanCa Power' : orientation ? 'Solicitud de orientación POWER 4' : 'Solicitud de conferencia o taller',
      textContent:lines.filter(Boolean).join('\n'),
    });
    if (!response?.messageId) return reply(502, {error:'UNCONFIRMED'});
    return reply(200, {state:'accepted'});
  } catch (err) {
    if (phase!=='verify') await countFailure(env,action,phase+'-'+(err.providerStatus || 'unknown'));
    return reply(503, {error:'UNAVAILABLE'});
  }
}
