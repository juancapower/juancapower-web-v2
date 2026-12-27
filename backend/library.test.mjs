import test from 'node:test';
import assert from 'node:assert/strict';
import {createHandler} from './worker.mjs';
import {testDatabase,testEnv} from './testing.mjs';
import library from '../src/data/library.json' with {type:'json'};
import {readFile} from 'node:fs/promises';

const owner='hola@juancapower.com';
const form=()=>({name:'Lucía Díaz',email:'lucia@example.invalid',permission:true,version:library.version,id:crypto.randomUUID(),token:'synthetic'});
function fixture(){
  const {db,sql}=testDatabase();
  const env={...testEnv(db),CAPTURE_ENABLED:'false',LIVE_SENDS_ENABLED:'true',RESOURCES_PDF_ENABLED:'true',
    RESOURCES_PRIVACY_VERSION:library.version,RESOURCES_LEDGER_DAYS:'1',RESOURCES_CONTROLLED_TEST_ONLY:'false',
    RESOURCE_FILES:Object.fromEntries(Object.keys(library.items).map(key=>[key,btoa('%PDF-1.7 test-'+key)])),TURNSTILE_SECRET:'unit-test'};
  const calls=[], mock={action:'resource_pdf',hostname:'127.0.0.1'};
  const handler=createHandler({fetcher:async(url,opts)=>{
    if(url.endsWith('siteverify'))return Response.json({success:true,action:mock.action,hostname:mock.hostname});
    const body=JSON.parse(opts.body);
    calls.push({url,...body});
    if(url.endsWith('/contacts/doubleOptinConfirmation')) return new Response(null,{status:mock.doiError ? 400 : 204});
    if(mock.reject===body.to[0].email)return new Response(null,{status:403});
    if(mock.timeout===body.to[0].email)throw Error('timeout');
    if(mock.throttle && body.to[0].email===owner){
      mock.throttle--;
      return new Response(null,{status:429,headers:{'Retry-After':'0'}});
    }
    if(mock.delay && body.to[0].email===owner)await mock.delay;
    return Response.json({messageId:'mock'});
  }});
  async function call(key,data,origin=env.ALLOWED_ORIGINS,ctx){
    const body=JSON.stringify(data);
    const res=await handler(new Request('https://worker.invalid/v1/resources/'+key,{
      method:body?'POST':'GET',headers:{Origin:origin,'Content-Type':'application/json','Content-Length':String(Buffer.byteLength(body||''))},body}),env,ctx);
    return {...await res.json(),http:res.status};
  }
  const direct=(method='POST',ip='192.0.2.1',origin=env.ALLOWED_ORIGINS,body=null)=>
    handler(new Request('https://worker.invalid/v1/resources/crea2027/download',{
      method,headers:{Origin:origin,'CF-Connecting-IP':ip},body}),env);
  return {call,sql,env,calls,mock,direct};
}

test('El correo semanal requiere una solicitud explícita y separada por guía',async()=>{
  const {call,sql,env,calls,mock}=fixture();
  Object.assign(env,{BREVO_MARKETING_LIST_ID:'16',DOI_REDIRECT_URL:'https://www.juancapower.com/recursos/'});
  const data={...form(),weekly:'semanal-v1'};
  for(const weekly of [true,'false','',null,'semanal-v0']) assert.equal((await call('smart',{...data,weekly})).http,400);
  assert.equal((await call('smart',{...data,permission:false})).http,400);
  assert.equal(calls.length,0);
  for(let i=0;i<2;i++)assert.equal((await call('smart',data)).weekly,'requested');
  assert.equal(calls.length,3);
  const doi=calls.find(c=>c.url.endsWith('/doubleOptinConfirmation'));
  assert.deepEqual(doi,{url:'https://api.brevo.com/v3/contacts/doubleOptinConfirmation',email:data.email,includeListIds:[16],templateId:7,redirectionUrl:env.DOI_REDIRECT_URL});
  const record=JSON.parse(sql.prepare('SELECT consent FROM requests').get().consent);
  assert.equal(record.weekly.version,data.weekly);
  assert.match(record.weekly.text,/cada semana/);
  assert.equal(record.weekly.state,'requested');
  assert.equal((await call('smart',{...data,weekly:undefined})).http,409);
  mock.doiError=true;
  const rejected=await call('kit',{...form(),weekly:data.weekly});
  assert.equal(rejected.status,'ACCEPTED');
  assert.equal(rejected.weekly,'unavailable');
  delete env.BREVO_DOI_TEMPLATE_ID;
  assert.equal((await call('guia',{...form(),weekly:data.weekly})).status,'ACCEPTED');
  assert.equal(calls.filter(c=>c.url.endsWith('doubleOptinConfirmation')).length,2);
});

test('Crea tu 2027: avisos anónimos, sin duplicar ni impedir la descarga, hasta las 00:00 de Lima',async t=>{
  t.mock.timers.enable({apis:['Date'],now:Date.parse('2026-12-23T04:59:59Z')});
  const {direct,sql,calls,mock,env,call}=fixture();
  assert.equal((await call('crea2027',form())).error,'DIRECT_ONLY');
  assert.equal((await direct('GET')).status,405);
  assert.equal((await direct('POST',undefined,'https://other.invalid')).status,403);
  assert.equal((await direct('POST',undefined,undefined,'nombre')).status,400);
  env.LIVE_SENDS_ENABLED='false';
  assert.equal((await direct()).status,503);
  env.LIVE_SENDS_ENABLED='true';
  assert.equal(calls.length,0);
  for(let i=0;i<2;i++){
    const response=await direct();
    assert.equal(response.status,200);
    assert.equal(response.headers.get('Content-Type'),'application/pdf');
    assert.equal(response.headers.get('Cache-Control'),'no-store');
    assert.equal(response.headers.get('Access-Control-Allow-Origin'),env.ALLOWED_ORIGINS);
    assert.equal(await response.text(),atob(env.RESOURCE_FILES.crea2027));
  }
  assert.equal(calls.length,1);
  assert.deepEqual(calls[0].to,[{email:owner}]);
  assert.equal(calls[0].url,'https://api.brevo.com/v3/smtp/email');
  assert.equal(calls[0].attachment,undefined);
  assert.match(calls[0].subject,/Crea tu 2027/);
  assert.doesNotMatch(JSON.stringify([calls,sql.prepare('SELECT * FROM limits').all()]),/192\.0\.2/);
  assert.equal(sql.prepare('SELECT count(*) AS n FROM requests').get().n,0);
  mock.timeout=true;
  assert.equal((await direct('POST','192.0.2.2')).status,200);
  assert.equal(calls.length,2);
  t.mock.timers.tick(1000);
  assert.equal((await direct()).status,410);
  assert.equal(calls.length,2);
});

for (const [key, book] of Object.entries(library.items)) test(key+' delivers once, separately, without CRM writes',async t=>{
  if(book.emailFrom)t.mock.timers.enable({apis:['Date'],now:Date.parse('2026-12-23T05:00:00Z')});
  const {call,sql,env,calls}=fixture();
  const input=form();
  assert.deepEqual(await call(key),{status:'READY',version:library.version,resource:key,http:200});
  assert.equal((await call(key,input)).status,'ACCEPTED');
  assert.equal((await call(key,input)).status,'ACCEPTED');
  assert.equal(calls.length,2);
  assert.ok(calls.every(c=>c.url==='https://api.brevo.com/v3/smtp/email'));
  const [reader,notice]=calls;
  assert.deepEqual(reader.to,[{email:input.email}]);
  assert.deepEqual(reader.attachment,[{name:book.file,content:env.RESOURCE_FILES[key]}]);
  assert.ok(reader.htmlContent.includes(book.cover)&&reader.htmlContent.includes('Hola, Lucía.'));
  assert.ok(reader.textContent.includes(book.exercise));
  assert.deepEqual(notice.to,[{email:owner}]);
  assert.deepEqual(notice.replyTo,reader.to[0]);
  assert.ok(notice.textContent.includes(input.name)&&notice.subject.includes(book.title));
  assert.equal(notice.attachment,undefined);
  const row=sql.prepare('SELECT * FROM requests').get();
  assert.equal(row.state,'reader_sent|owner_sent');
  assert.equal(JSON.parse(row.consent).resource,key);
  assert.doesNotMatch(JSON.stringify(row),/Lucía|lucia@example|JVBER/);
});

test('asset binding fails closed and never exposes documents on direct paths',async()=>{
  const config=JSON.parse(await readFile(new URL('wrangler.jsonc',import.meta.url),'utf8'));
  assert.equal(config.assets.run_worker_first,true);
  const {call,env,calls}=fixture();
  const reads=[];
  env.LIBRARY={fetch:async url=>{reads.push(url);return new Response('%PDF-1.7 wrong file')}};
  for (const key of Object.keys(library.items)) {
    const direct=await createHandler()(new Request('https://worker.invalid/'+key+'.pdf',{headers:{Origin:env.ALLOWED_ORIGINS}}),env);
    assert.equal(direct.status,404);
  }
  assert.equal((await call('smart',{...form(),permission:false})).http,400);
  assert.deepEqual(reads,[]);
  assert.equal((await call('smart')).http,503);
  assert.equal((await call('abundancia',form())).http,503);
  assert.deepEqual(reads,['https://library.invalid/smart.pdf','https://library.invalid/abundancia.pdf']);
  assert.deepEqual(calls,[]);
});

test('library rejects invalid input, unintended recipients, wrong scope and missing files',async()=>{
  const {call,env,calls,mock}=fixture();
  assert.equal((await call('otro',form())).http,404);
  assert.equal((await call('kit',form(),'https://other.invalid')).http,403);
  for(const extra of [{totals:[3,6,9,12]},{url:'https://other.invalid'},{permission:false},{email:owner},{version:'mapa-pdf-v2'},{name:'<script>'}])
    assert.equal((await call('kit',{...form(),...extra})).http,400);
  mock.action='map_pdf';
  assert.equal((await call('kit',form())).error,'ANTISPAM');
  mock.action='resource_pdf'; mock.hostname='other.invalid';
  assert.equal((await call('kit',form())).error,'ANTISPAM');
  env.RESOURCE_FILES.kit=undefined;
  assert.equal((await call('kit')).error,'NOT_CONFIGURED');
  env.RESOURCES_PDF_ENABLED='false';
  assert.equal((await call('guia',form())).error,'DISABLED');
  assert.equal(calls.length,0);
});

test('controlled scope, recipient limit, retries and uncertain results',async()=>{
  const {call,env,mock,calls}=fixture();
  env.RESOURCES_CONTROLLED_TEST_ONLY='true';
  const data=form();
  assert.equal((await call('kit',data)).error,'DISABLED');
  env.RESOURCES_TEST_EMAILS=[owner,data.email].join(',');
  env.RESOURCES_TEST_FROM=new Date(Date.now()-1000).toISOString();
  env.RESOURCES_TEST_UNTIL=new Date(Date.now()+60000).toISOString();
  assert.equal((await call('kit',{...form(),email:'otra@example.invalid'})).http,403);
  mock.reject=owner;
  assert.equal((await call('kit',data)).status,'ACCEPTED');
  mock.reject=null;
  assert.equal((await call('kit',data)).status,'ACCEPTED');
  assert.deepEqual(calls.map(c=>c.to[0].email),[data.email,owner]);
  mock.timeout=data.email;
  const second=form();
  assert.equal((await call('kit',second)).error,'REVIEW');
  assert.equal((await call('kit',second)).error,'REVIEW');
  assert.equal(calls.length,4);
  mock.timeout=false;
  assert.equal((await call('kit',form())).status,'ACCEPTED');
  assert.equal((await call('kit',form())).http,429);
});

test('Una respuesta perdida del lector no cancela el aviso ni reenvía el PDF',async()=>{
  const {call,calls,mock,sql}=fixture();
  const data=form();
  mock.timeout=data.email;
  for(let i=0;i<2;i++)assert.equal((await call('abundancia',data)).error,'REVIEW');
  assert.equal(sql.prepare('SELECT state FROM requests').get().state,'review_reader|owner_sent');
  assert.deepEqual(calls.map(c=>c.to[0].email),[data.email,owner]);
  mock.timeout=owner;
  const other=form();
  for(let i=0;i<2;i++)assert.equal((await call('abundancia',other)).status,'ACCEPTED');
  assert.deepEqual(calls.map(c=>c.to[0].email),[data.email,owner,data.email,owner]);
  assert.equal(sql.prepare('SELECT state FROM requests WHERE id=?').get('resource:abundancia:'+other.id).state,'reader_sent|review_owner');
});

test('Un límite temporal del aviso se reintenta una vez sin duplicar el PDF',async()=>{
  const {call,calls,mock,sql}=fixture();
  mock.throttle=1;
  const data=form();
  assert.equal((await call('abundancia',data)).status,'ACCEPTED');
  assert.deepEqual(calls.map(c=>c.to[0].email),[data.email,owner,owner]);
  assert.equal(sql.prepare('SELECT state FROM requests').get().state,'reader_sent|owner_sent');
});

test('Reintentar solo el PDF rechazado mientras el aviso sigue en segundo plano',async()=>{
  const {call,calls,mock,sql}=fixture();
  const data=form();
  const pending=[];
  const ctx={waitUntil(p){pending.push(p)}};
  let finish;
  mock.delay=new Promise(r=>{finish=r});
  mock.reject=data.email;
  assert.equal((await call('abundancia',data,undefined,ctx)).error,'RETRY');
  mock.reject=null;
  assert.equal((await call('abundancia',data,undefined,ctx)).status,'ACCEPTED');
  assert.equal(sql.prepare('SELECT state FROM requests').get().state,'reader_sent|sending_owner');
  finish();await Promise.all(pending);
  assert.equal(sql.prepare('SELECT state FROM requests').get().state,'reader_sent|owner_sent');
  assert.deepEqual(calls.map(c=>c.to[0].email),[data.email,owner,data.email]);
});
