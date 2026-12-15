import test from 'node:test';
import assert from 'node:assert/strict';
import {createHandler} from './worker.mjs';
import {testDatabase,testEnv} from './testing.mjs';
import {mapPdf} from './map-pdf.mjs';

const contact={name:'Lucía',email:'persona@example.invalid',permission:true,version:'mapa-pdf-v1'};
const owner='hola@juancapower.com';
const totals=[3,15,8,12];
function fixture(){
  const {db,sql}=testDatabase();
  const env={...testEnv(db),CAPTURE_ENABLED:'false',LIVE_SENDS_ENABLED:'true',MAP_PDF_ENABLED:'true',
    MAP_PRIVACY_VERSION:contact.version,MAP_LEDGER_DAYS:'1',MAP_CONTROLLED_TEST_ONLY:'false',
    TURNSTILE_SECRET:'unit-test',BREVO_LIST_ID:'15'};
  const calls=[];
  const mock={action:'map_pdf',host:'127.0.0.1'};
  const handler=createHandler({fetcher:async(url,opts)=>{
    const path=new URL(url).pathname;
    if(path.endsWith('siteverify'))return Response.json({success:true,action:mock.action,hostname:mock.host});
    const body=JSON.parse(opts.body);
    calls.push({path,body});
    if(mock.reject&&body.to?.[0].email===mock.reject)return new Response(null,{status:403});
    if(mock.timeout&&body.to?.[0].email===mock.timeout)throw Error('Unclear provider response');
    if(path==='/v3/contacts')return new Response(null,{status:204});
    return Response.json({messageId:'mock'});
  }});
  async function call(route,data,origin=env.ALLOWED_ORIGINS){
    const body=JSON.stringify(data);
    const res=await handler(new Request('https://worker.invalid/v1/map/'+route,{
      method:body?'POST':'GET',headers:{Origin:origin,'Content-Type':'application/json','Content-Length':String(Buffer.byteLength(body||''))},body}),env);
    return {...await res.json(),http:res.status};
  }
  const issue=async()=>{
    const r=await call('code',{...contact,token:'synthetic'});
    assert.equal(r.http,200);
    return {...contact,id:r.id,totals,code:calls.at(-1).body.htmlContent.match(/>(\d{6})</)[1]};
  };
  return {call,issue,sql,env,calls,mock};
}
test('Mapa con captura antigua desactivada y protección independiente por entorno',async()=>{
  const {call,calls,env}=fixture();
  assert.equal((await call('report')).status,'READY');
  assert.equal((await call('code',{...contact,token:'ok'},'https://forbidden.invalid')).http,403);
  for(const patch of [{MAP_PDF_ENABLED:'false'},{CAPTURE_ENABLED:'true'},{PRIVACY_APPROVED:'false'},
    {MAP_PRIVACY_VERSION:'old'},{MAP_CONTROLLED_TEST_ONLY:undefined},{MAP_CONTROLLED_TEST_ONLY:'true'},
    {MAP_LEDGER_DAYS:''},{BREVO_LIST_ID:'16'},{LIVE_SENDS_ENABLED:'false'},{TURNSTILE_SECRET:''}]){
    const prev={...env};Object.assign(env,patch);
    assert.equal((await call('code',{...contact,token:'ok'})).http,503);Object.assign(env,prev);
  }
  assert.equal(calls.length,0);
});
test('Solo se aceptan nombre y correo con permiso explícito y Turnstile del mapa',async()=>{
  const {call,calls,mock}=fixture();
  for(const extra of [{name:'<b>a'},{email:owner},{email:'x@y'},{permission:false},{version:'old'},{phone:'999'},{totals},{marketing:true}]){
    assert.equal((await call('code',{...contact,token:'ok',...extra})).http,400);
  }
  mock.action='speaker';assert.equal((await call('code',{...contact,token:'ok'})).http,403);
  mock.action='map_pdf';mock.host='other.invalid';assert.equal((await call('code',{...contact,token:'ok'})).http,403);
  assert.equal(calls.length,0);
});
test('Verifica correo, acepta 3–15, minimiza CRM y entrega dos adjuntos idénticos una vez',async()=>{
  const {call,issue,calls,sql}=fixture();
  const data=await issue();
  for(const extra of [{totals:[4,20,12,8]},{totals:[0,0,0,0]},{totals:[5.2,7,8,9]},{totals:[5]},{answers:[1]},{permission:false}]){
    assert.equal((await call('report',{...data,...extra})).http,400);
  }
  assert.equal((await call('report',{...data,email:'other@example.invalid'})).http,403);
  assert.equal(calls.length,1);
  assert.equal((await call('report',data)).status,'ACCEPTED');
  assert.equal((await call('report',data)).status,'ACCEPTED');
  assert.equal((await call('report',{...data,totals:[7,8,9,10]})).http,403);
  assert.equal(calls.length,4);
  assert.deepEqual(calls[1],{path:'/v3/contacts',body:{email:contact.email,attributes:{POWER4_NAME:contact.name},listIds:[15],updateEnabled:true,forceMerge:false}});
  assert.deepEqual(calls.slice(2).map(c=>c.body.to),[[{email:contact.email}],[{email:owner}]]);
  assert.deepEqual(calls[2].body.attachment,calls[3].body.attachment);
  const pdf=Buffer.from(calls[2].body.attachment[0].content,'base64').toString('latin1');
  assert.ok(pdf.startsWith('%PDF-1.4')&&pdf.endsWith('%%EOF\n'));
  for(const s of ['0 %','100 %','42 %','75 %','Para Lucía'])assert.ok(pdf.includes('<'+Buffer.from(s,'latin1').toString('hex')+'>'));
  assert.ok(!pdf.includes(contact.email));
  const entry=sql.prepare('SELECT * FROM requests').get();
  assert.equal(entry.state,'done');assert.equal(entry.payload,null);
  assert.doesNotMatch(JSON.stringify(entry),/persona@example|Lucía|\[3,15,8,12\]/);
});
test('Código vencido y máximo de cinco intentos',async()=>{
  const {call,issue,calls,sql}=fixture();const data=await issue();
  sql.exec('UPDATE nonces SET expires=1');
  for(let i=0;i<5;i++)assert.equal((await call('report',data)).http,403);
  assert.equal((await call('report',data)).http,429);
  assert.equal(calls.length,1);
});
test('Si Brevo rechaza la copia, reintentar no duplica el PDF de la persona',async()=>{
  const {call,issue,calls,mock}=fixture();const data=await issue();
  mock.reject=owner;
  assert.equal((await call('report',data)).error,'RETRY');
  mock.reject=null;
  assert.equal((await call('report',data)).status,'ACCEPTED');
  assert.equal(calls.filter(c=>c.body.attachment&&c.body.to[0].email===contact.email).length,1);
});
test('No duplica el envío cuando el proveedor no confirma la entrega',async()=>{
  const {call,issue,calls,mock}=fixture();const data=await issue();
  mock.timeout=contact.email;
  assert.equal((await call('report',data)).error,'REVIEW');
  assert.equal((await call('report',data)).error,'REVIEW');
  assert.equal(calls.length,3);
});
test('La prueba controlada exige ambos destinatarios y expira sin tocar los demás formularios',async()=>{
  const {env,call,calls,issue}=fixture();
  Object.assign(env,{MAP_CONTROLLED_TEST_ONLY:'true',MAP_TEST_FROM:new Date(Date.now()-5000).toISOString(),
    MAP_TEST_UNTIL:new Date(Date.now()+600000).toISOString(),MAP_TEST_EMAILS:contact.email});
  assert.equal((await call('code',{...contact,token:'t'})).http,503);
  env.MAP_TEST_EMAILS=owner+','+contact.email;
  assert.equal((await call('code',{...contact,email:'otro@example.invalid',token:'t'})).http,403);
  assert.equal(calls.length,0);
  const data=await issue();
  env.MAP_TEST_UNTIL=new Date(Date.now()-1).toISOString();
  assert.equal((await call('report',data)).http,503);
  assert.equal(calls.length,1);
});
test('PDF orientativo funciona también con los cuatro índices iguales',()=>{
  assert.ok(mapPdf('Andrés',[15,15,15,15]).length>1000);
  assert.throws(()=>mapPdf('Andrés',[20,20,20,20]));
});
