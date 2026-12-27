import { BrevoAdapter } from './brevo.mjs';
import { mapPdf } from './map-pdf.mjs';
import { readerEmail, ownerEmail } from './map-email.mjs';
import { releaseAvailable, recipientAllowed } from './release-gate.mjs';
import mapNotice from '../src/data/map-delivery.json' with {type:'json'};
import library from '../src/data/library.json' with {type:'json'};
import weekly from '../src/data/weekly.json' with {type:'json'};
import {libraryReader, libraryOwner} from './library-email.mjs';
import {readAttachment, readDocument} from './library-assets.mjs';
import {countFailure, verifyForm} from './form-verification.mjs';

const owner = 'hola@juancapower.com';
const sender = {name:'JuanCa Power', email:owner};
const minute = 60_000;
const day = 1440 * minute;

function valid(data, notice, book) {
  const keys = ['name','email','permission','version','token','id','weekly'];
  if (!book) keys.push('totals');
  if (!data || typeof data!=='object' || Object.keys(data).some(k=>!keys.includes(k)) ||
      data.permission!==true || data.version!==notice.version ||
      (data.weekly!==undefined && data.weekly!==weekly.version) ||
      typeof data.name!=='string' || data.name.length>70 || !/^[\p{L}][\p{L}\p{M} .’'\-]{1,69}$/u.test(data.name.trim()) ||
      typeof data.email!=='string' || data.email.length>254 ||
      !/^[a-z0-9_+.'-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,63}$/i.test(data.email) ||
      data.email.includes('..') || data.email.toLowerCase()===owner) return false;
  return typeof data.token==='string' && data.token.length>0 && data.token.length<=2048 &&
    typeof data.id==='string' && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(data.id) &&
    (book || (Array.isArray(data.totals) && data.totals.length===4 && data.totals.every(n=>Number.isInteger(n)&&n>=3&&n<=15)));
}

export async function pdfRequest(request, env, fetcher, reply, hmac, resource, {direct,ctx,now=Date.now()}={}) {
  const book = resource && library.items[resource];
  const notice = book ? {version:library.version,consent:library.consent,resource} : mapNotice;
  const prefix = book ? 'RESOURCES_' : 'MAP_';
  const days = Number(env[prefix+'LEDGER_DAYS']);
  // Independent approval and release window. Never activate the legacy 16-item capture.
  const gate = {CONTROLLED_TEST_ONLY:env[prefix+'CONTROLLED_TEST_ONLY'],
    CONTROLLED_TEST_FROM:env[prefix+'TEST_FROM'], CONTROLLED_TEST_UNTIL:env[prefix+'TEST_UNTIL'],
    CONTROLLED_TEST_EMAILS:env[prefix+'TEST_EMAILS']};
  if (env[prefix+'PDF_ENABLED']!=='true' || env.CAPTURE_ENABLED==='true' ||
      env.PRIVACY_APPROVED!=='true' || env[prefix+'PRIVACY_VERSION']!==notice.version ||
      env.LIVE_SENDS_ENABLED!=='true' || !releaseAvailable(gate) || !recipientAllowed(gate,owner))
    return reply(503,{error:'DISABLED'});
  if (!env.DB || !env.BREVO_API_KEY || !env.TURNSTILE_SECRET || !(env.HMAC_SECRET?.length>=32) ||
      (!book && env.BREVO_LIST_ID!=='15') ||
      !Number.isInteger(days) || days<1 || days>3650)
    return reply(503,{error:'NOT_CONFIGURED'});
  const directOnly=book?.emailFrom && now<Date.parse(book.emailFrom);
  if (direct) {
    if (request.method!=='POST') return reply(405,{error:'METHOD'});
    if ((request.body && request.headers.get('Content-Length')!=='0') || new URL(request.url).search) return reply(400,{error:'INVALID'});
    if (gate.CONTROLLED_TEST_ONLY!=='false') return reply(403,{error:'CONTROLLED_ONLY'});
    if (!directOnly) return reply(410,{error:'EMAIL_ONLY'});
    const pdf=await readDocument(env,resource).catch(()=>null);
    if (!pdf) return reply(503,{error:'NOT_CONFIGURED'});
    const notice=notifyDownload(request,env,fetcher,hmac,book).catch(()=>countFailure(env,'resource_pdf','direct-notice'));
    if (direct.ctx) direct.ctx.waitUntil(notice);
    else await notice;
    return new Response(pdf,{headers:{...direct.headers,'Content-Type':'application/pdf',
      'Content-Disposition':'attachment; filename="'+book.file+'"'}});
  }
  if (request.method==='GET' && gate.CONTROLLED_TEST_ONLY==='false') {
    if (book && !await readDocument(env,resource).catch(()=>null)) return reply(503,{error:'NOT_CONFIGURED'});
    return reply(200,{status:'READY',version:notice.version,resource});
  }
  if (request.method!=='POST') return reply(405,{error:'METHOD'});
  if (directOnly) return reply(409,{error:'DIRECT_ONLY'});
  if (!/^application\/json(?:;|$)/i.test(request.headers.get('Content-Type')||'')) return reply(415,{error:'JSON_REQUIRED'});
  const length=Number(request.headers.get('Content-Length'));
  if (!(length>0 && length<=4096)) return reply(413,{error:'SIZE'});
  const data=await request.json().catch(()=>null);
  if (!valid(data,notice,!!book)) return reply(400,{error:'INVALID'});
  const name=data.name.trim().normalize('NFC'), email=data.email.toLowerCase();
  if (!recipientAllowed(gate,email)) return reply(403,{error:'CONTROLLED_ONLY'});
  const db=env.DB, provider=new BrevoAdapter(env,fetcher);
  const namespace=book?'resource:'+resource+':':'map:';
  const hash=value=>hmac(namespace+JSON.stringify(value),env.HMAC_SECRET);
  const send=async (to,message,attachment)=>{
    const receipt=await provider.post('smtp/email',{sender,to:[{email:to}],...message,attachment},to===owner?10000:16000);
    if (!receipt?.messageId) throw Error('Unconfirmed');
  };
  async function limited(key,window,max) {
    const bucket=await hash([key,Math.floor(now/window)]);
    const row=await db.prepare('INSERT INTO limits(key,count,expires) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count')
      .bind(bucket,now+window).first();
    return row.count>max;
  }
  const action=book?'resource_pdf':'map_pdf';
  let phase='rate';
  try {
    if (await limited(['ip',request.headers.get('CF-Connecting-IP')],10*minute,10)) return reply(429,{error:'RATE'});
    phase='verify';
    if (!await verifyForm(env,fetcher,data.token,action,request.headers.get('Origin'))) return reply(403,{error:'ANTISPAM'});
    const content=book ? await readAttachment(env,resource) : null;
    if(book && !content) return reply(503,{error:'NOT_CONFIGURED'});
    phase='ledger';
    // Also expire old receipts on normal traffic if the scheduled job is delayed.
    await db.prepare("DELETE FROM requests WHERE ledger_expires<? AND id LIKE ?").bind(now,namespace+'%').run();
    const id=namespace+data.id;
    const firstStep=book?'reader':'lead';
    // Preserve the previous fingerprint when no weekly opt-in was supplied.
    const consent=data.weekly ? {...notice,weekly:{...weekly,state:'pending'}} : notice;
    const fingerprint=await hash([id,name,email,data.totals,consent]);
    const existing=await db.prepare('SELECT fingerprint,state,created,consent FROM requests WHERE id=?').bind(id).first();
    if (!existing) {
      if (await limited(['email',email],day,3)) return reply(429,{error:'RATE'});
      const inserted=await db.prepare('INSERT OR IGNORE INTO requests(id,fingerprint,email_hash,consent,payload,state,created,payload_expires,ledger_expires) VALUES(?,?,?,?,NULL,?,?,?,?)')
        .bind(id,fingerprint,await hash(email),JSON.stringify({...consent,at:new Date(now).toISOString()}),firstStep,now,now,now+days*day).run();
      if (!inserted.meta.changes) return reply(409,{error:'PROCESSING'});
    } else {
      if (existing.fingerprint!==fingerprint || now-existing.created>10*minute) return reply(409,{error:'CONFLICT'});
      const reader=existing.state.split('|')[0];
      // Includes pre-upgrade receipts where only the owner step was outstanding.
      if (['done','reader_sent','sending_owner','review_owner'].includes(reader))
        return reply(200,{status:'ACCEPTED',weekly:data.weekly ? JSON.parse(existing.consent).weekly?.state : undefined});
      if (reader==='review_reader') return reply(503,{error:'REVIEW'});
      if (reader.startsWith('sending_')) return reply(409,{error:'PROCESSING'});
    }
    const since=existing?.created??now;
    phase='pdf';
    const pdf=book ? [{name:book.file,content}] :
      [{name:'Mapa-POWER-4.pdf',content:mapPdf(name,data.totals,since)}];
    let state=existing?.state??firstStep;
    phase='delivery-state';
    const claim=async (from,to)=>(await db.prepare('UPDATE requests SET state=? WHERE id=? AND state=?')
      .bind(to,id,from).run()).meta.changes;
    if (state==='lead' && !book) {
      if (!await claim('lead','sending_lead')) return reply(409,{error:'PROCESSING'});
      try {
        await provider.post('contacts',{email,attributes:{POWER4_NAME:name},listIds:[15],updateEnabled:true,forceMerge:false});
      } catch (err) {
        await claim('sending_lead','lead');
        await countFailure(env,action,'lead-'+(err.providerStatus || 'unknown'));
        return reply(503,{error:'RETRY'});
      }
      state='sending_lead';
    }

    // Claim both sends once. Each completion changes only its own marker, even
    // when a retry of a rejected reader mail races the background notification.
    const retry=state.startsWith('retry_reader|');
    const legacyOwner=state==='owner';
    if (!retry && !legacyOwner && state!=='reader' && state!=='sending_lead') return reply(409,{error:'REVIEW'});
    const pending=retry?state.replace('retry_reader','sending_reader'):
      (legacyOwner?'reader_sent':'sending_reader')+'|sending_owner';
    if (!await claim(state,pending)) return reply(409,{error:'PROCESSING'});
    async function record(step,result) {
      try {
        await db.prepare('UPDATE requests SET state=replace(state,?,?) WHERE id=?')
          .bind('sending_'+step,result,id).run();
      } catch { await countFailure(env,action,step+'-ledger'); }
    }
    async function deliver(step) {
      const internal=step==='owner';
      for (let attempt=0;;attempt++) {
        try {
          if (internal) {
            if (book) await send(owner,libraryOwner(name,email,book,id));
            else await send(owner,{subject:'Copia privada · Mapa POWER 4',...ownerEmail(name,email)},pdf);
          } else {
            await send(email,book?libraryReader(name,book):{subject:'Tu Mapa POWER 4 en PDF',...readerEmail(name)},pdf);
          }
          await record(step,step+'_sent');
          return 'ACCEPTED';
        } catch (err) {
          const code=err.providerStatus;
          // Only a definite rate-limit rejection is automatically retried.
          // Never replay an ambiguous timeout, 5xx or missing messageId.
          if (internal && !attempt && code===429) {
            const seconds=Number(err.retryAfter??1);
            if (seconds>=0 && seconds<=5) {
              await new Promise(resolve=>setTimeout(resolve,seconds*1000));
              continue;
            }
          }
          const rejected=code>=400 && code<500 && code!==408;
          await record(step,rejected?(internal?'rejected_owner':'retry_reader'):'review_'+step);
          await countFailure(env,action,step+'-'+(code || 'unknown'));
          return rejected?'RETRY':'REVIEW';
        }
      }
    }
    const reader=legacyOwner?Promise.resolve('ACCEPTED'):deliver('reader');
    if (!retry) {
      const notification=deliver('owner');
      if (ctx) ctx.waitUntil(notification);
      else await notification;
    }
    const outcome=await reader;
    if (outcome!=='ACCEPTED') return reply(503,{error:outcome});
    if (!data.weekly) return reply(200,{status:outcome});

    // Only the request that won the reader claim can initiate double opt-in.
    // Never send the report, scores, resource or name to the marketing endpoint.
    let result='unavailable';
    try {
      if (String(env.BREVO_MARKETING_LIST_ID)!=='16' || !/^[1-9]\d*$/.test(env.BREVO_DOI_TEMPLATE_ID) ||
          !/^https:\/\/www\.juancapower\.com\//.test(env.DOI_REDIRECT_URL)) throw Error('Weekly not configured');
      await provider.marketing({contact:{email},consent:{marketing:true}});
      result='requested';
    } catch {
      await countFailure(env,action,'weekly');
    }
    try {
      await db.prepare("UPDATE requests SET consent=json_set(consent,'$.weekly.state',?) WHERE id=?")
        .bind(result,id).run();
    } catch { await countFailure(env,action,'weekly-ledger'); }
    return reply(200,{status:outcome,weekly:result});
  } catch {
    if (phase!=='verify') await countFailure(env,action,phase);
    return reply(503,{error:'UNAVAILABLE'});
  }
}

// A duplicate click or a mail outage must never prevent a direct download.
async function notifyDownload(request,env,fetcher,hmac,book) {
  const now=Date.now();
  const ip=request.headers.get('CF-Connecting-IP');
  if (!ip) return;
  async function count(scope,window) {
    const key=await hmac(JSON.stringify(['direct',book.file,scope,Math.floor(now/window)]),env.HMAC_SECRET);
    const row=await env.DB.prepare('INSERT INTO limits(key,count,expires) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count')
      .bind(key,now+window).first();
    return row.count;
  }
  if (await count(ip,minute)>1 || await count('global',minute)>10 || await count('global',60*minute)>60) return;
  const receipt=await new BrevoAdapter(env,fetcher).post('smtp/email',{
    sender,to:[{email:owner}],subject:'Descarga solicitada · '+book.title,
    textContent:'Alguien solicitó la descarga directa de «'+book.title+'» en Recursos. El sitio respondió con el PDF. No se pidió nombre ni correo y no se puede confirmar si se guardó el archivo.'
  });
  if (!receipt?.messageId) throw Error('Unconfirmed');
}
