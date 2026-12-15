import { BrevoAdapter } from './brevo.mjs';
import { mapPdf } from './map-pdf.mjs';
import { releaseAvailable, recipientAllowed } from './release-gate.mjs';
import notice from '../src/data/map-delivery.json' with {type:'json'};

const owner = 'hola@juancapower.com';
const sender = {name:'JuanCa Power', email:owner};
const minute = 60_000;
const day = 1440 * minute;

function valid(data) {
  const keys = ['name','email','permission','version','token','id','totals'];
  if (!data || typeof data!=='object' || Object.keys(data).some(k=>!keys.includes(k)) ||
      data.permission!==true || data.version!==notice.version ||
      typeof data.name!=='string' || data.name.length>70 || !/^[\p{L}][\p{L}\p{M} .’'\-]{1,69}$/u.test(data.name.trim()) ||
      typeof data.email!=='string' || data.email.length>254 ||
      !/^[a-z0-9_+.'-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,63}$/i.test(data.email) ||
      data.email.includes('..') || data.email.toLowerCase()===owner) return false;
  return typeof data.token==='string' && data.token.length>0 && data.token.length<=2048 &&
    typeof data.id==='string' && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(data.id) &&
    Array.isArray(data.totals) && data.totals.length===4 && data.totals.every(n=>Number.isInteger(n)&&n>=3&&n<=15);
}

function letter(title, body) {
  return `<div lang="es" style="background:#0B0D17;color:white;padding:36px 26px;font:16px/1.6 Arial,sans-serif;max-width:540px">
  <strong style="color:#F1E5AC;letter-spacing:2px">JUANCA POWER</strong>
  <h1 style="font-size:30px;line-height:1.2">${title}</h1><p>${body}</p>
  <p style="color:#C6CDE0;font-size:13px">Mapa POWER 4 · Informe personal de autopercepción</p></div>`;
}

export async function mapRequest(request, env, fetcher, reply, hmac) {
  const days = Number(env.MAP_LEDGER_DAYS);
  // Independent approval and release window. Never activate the legacy 16-item capture.
  const gate = {...env, CONTROLLED_TEST_ONLY:env.MAP_CONTROLLED_TEST_ONLY,
    CONTROLLED_TEST_FROM:env.MAP_TEST_FROM, CONTROLLED_TEST_UNTIL:env.MAP_TEST_UNTIL,
    CONTROLLED_TEST_EMAILS:env.MAP_TEST_EMAILS};
  if (env.MAP_PDF_ENABLED!=='true' || env.CAPTURE_ENABLED==='true' ||
      env.PRIVACY_APPROVED!=='true' || env.MAP_PRIVACY_VERSION!==notice.version ||
      env.LIVE_SENDS_ENABLED!=='true' || !releaseAvailable(gate) || !recipientAllowed(gate,owner))
    return reply(503,{error:'DISABLED'});
  if (!env.DB || !env.BREVO_API_KEY || !env.TURNSTILE_SECRET || !(env.HMAC_SECRET?.length>=32) ||
      env.BREVO_LIST_ID!=='15' || !Number.isInteger(days) || days<1 || days>3650)
    return reply(503,{error:'NOT_CONFIGURED'});
  if (request.method==='GET' && gate.CONTROLLED_TEST_ONLY==='false')
    return reply(200,{status:'READY',version:notice.version});
  if (request.method!=='POST') return reply(405,{error:'METHOD'});
  if (!/^application\/json(?:;|$)/i.test(request.headers.get('Content-Type')||'')) return reply(415,{error:'JSON_REQUIRED'});
  const length=Number(request.headers.get('Content-Length'));
  if (!(length>0 && length<=4096)) return reply(413,{error:'SIZE'});
  const data=await request.json().catch(()=>null);
  if (!valid(data)) return reply(400,{error:'INVALID'});
  const name=data.name.trim().normalize('NFC'), email=data.email.toLowerCase();
  if (!recipientAllowed(gate,email)) return reply(403,{error:'CONTROLLED_ONLY'});
  const now=Date.now(), db=env.DB, provider=new BrevoAdapter(env,fetcher);
  const hash=value=>hmac('map:'+JSON.stringify(value),env.HMAC_SECRET);
  const send=async (to,subject,htmlContent,attachment)=>{
    const receipt=await provider.post('smtp/email',{sender,to:[{email:to}],subject,htmlContent,attachment});
    if (!receipt?.messageId) throw Error('Unconfirmed');
  };
  async function limited(key,window,max) {
    const bucket=await hash([key,Math.floor(now/window)]);
    const row=await db.prepare('INSERT INTO limits(key,count,expires) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count')
      .bind(bucket,now+window).first();
    return row.count>max;
  }
  try {
    if (await limited(['ip',request.headers.get('CF-Connecting-IP')],10*minute,10)) return reply(429,{error:'RATE'});
    const verification=await fetcher('https://challenges.cloudflare.com/turnstile/v0/siteverify',{
      method:'POST',body:new URLSearchParams({secret:env.TURNSTILE_SECRET,response:data.token}),signal:AbortSignal.timeout(5000)});
    const check=await verification.json();
    if (!verification.ok || !check.success || check.action!=='map_pdf' ||
        check.hostname!==new URL(request.headers.get('Origin')).hostname) return reply(403,{error:'ANTISPAM'});
    // Also expire old receipts on normal traffic if the scheduled job is delayed.
    await db.prepare("DELETE FROM requests WHERE ledger_expires<? AND id LIKE 'map:%'").bind(now).run();
    const id='map:'+data.id;
    const fingerprint=await hash([id,name,email,data.totals,notice]);
    const existing=await db.prepare('SELECT fingerprint,state,created FROM requests WHERE id=?').bind(id).first();
    if (!existing) {
      if (await limited(['email',email],day,3)) return reply(429,{error:'RATE'});
      const inserted=await db.prepare('INSERT OR IGNORE INTO requests(id,fingerprint,email_hash,consent,payload,state,created,payload_expires,ledger_expires) VALUES(?,?,?,?,NULL,?,?,?,?)')
        .bind(id,fingerprint,await hash(email),JSON.stringify({...notice,at:new Date(now).toISOString()}),'lead',now,now,now+days*day).run();
      if (!inserted.meta.changes) return reply(409,{error:'PROCESSING'});
    } else {
      if (existing.fingerprint!==fingerprint || now-existing.created>10*minute) return reply(409,{error:'CONFLICT'});
      if (existing.state==='done') return reply(200,{status:'ACCEPTED'});
    }
    const since=existing?.created??now;
    const pdf=[{name:'Mapa-POWER-4.pdf',content:mapPdf(name,data.totals,since)}];
    const tasks=[
      ['lead','reader',()=>provider.post('contacts',{email,attributes:{POWER4_NAME:name},listIds:[15],updateEnabled:true,forceMerge:false})],
      ['reader','owner',()=>send(email,'Tu Mapa POWER 4 en PDF',letter('Tu mapa está listo.',
        'Abre el PDF adjunto para explorar tus cuatro pilares. En la última página tienes una práctica para los próximos siete días.'),pdf)],
      ['owner','done',()=>send(owner,'Copia privada · Mapa POWER 4',letter('Nuevo mapa solicitado.',
        name+' · '+email+'<br>Esta dirección se introdujo sin verificación. La solicitud incluye autorización para esta copia. Esta solicitud no incluye una suscripción comercial.'),pdf)]
    ];
    let state=existing?.state??'lead';
    for (const [step,next,run] of tasks) {
      if (state!==step) continue;
      const lease=await db.prepare('UPDATE requests SET state=? WHERE id=? AND state=?').bind('sending_'+step,id,step).run();
      if (!lease.meta.changes) return reply(409,{error:'PROCESSING'});
      try { await run(); }
      catch (err) {
        // Never repeat a mail after an ambiguous provider timeout.
        const safeToRetry=step==='lead'||err.message==='PROVIDER_REJECTED';
        await db.prepare('UPDATE requests SET state=? WHERE id=?').bind(safeToRetry?step:'review_'+step,id).run();
        return reply(503,{error:safeToRetry?'RETRY':'REVIEW'});
      }
      await db.prepare('UPDATE requests SET state=? WHERE id=?').bind(next,id).run();
      state=next;
    }
    return state==='done'?reply(200,{status:'ACCEPTED'}):reply(409,{error:'REVIEW'});
  } catch { return reply(503,{error:'UNAVAILABLE'}); }
}
