import test from 'node:test';
import assert from 'node:assert/strict';
import worker, {createHandler} from './worker.mjs';
import {testDatabase,testEnv} from './testing.mjs';
import {mapPdf} from './map-pdf.mjs';

const contact={name:'Lucía',email:'persona@example.invalid',permission:true,version:'mapa-pdf-v2'};
const owner='hola@juancapower.com';
const totals=[3,15,8,12];
const fixtureData=()=>({...contact,id:crypto.randomUUID(),totals,token:'synthetic'});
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
  const issue=fixtureData;
  return {call,issue,sql,env,calls,mock};
}
test('El Mapa no comparte puntajes ni nombre con la lista semanal y no duplica la confirmación',async()=>{
  const {call,env,calls}=fixture();
  Object.assign(env,{BREVO_MARKETING_LIST_ID:'16',DOI_REDIRECT_URL:'https://www.juancapower.com/'});
  const data={...fixtureData(),weekly:'semanal-v1'};
  assert.equal((await call('report',{...data,permission:false})).http,400);
  assert.equal((await call('report',data)).weekly,'requested');
  assert.equal((await call('report',data)).weekly,'requested');
  assert.deepEqual(calls.filter(c=>c.path.endsWith('doubleOptinConfirmation')).map(c=>c.body),[
    {email:data.email,includeListIds:[16],templateId:7,redirectionUrl:env.DOI_REDIRECT_URL}
  ]);
  env.BREVO_MARKETING_LIST_ID='15';
  const fallback=await call('report',{...fixtureData(),weekly:data.weekly});
  assert.equal(fallback.status,'ACCEPTED');
  assert.equal(fallback.weekly,'unavailable');
  assert.equal(calls.filter(c=>c.path.endsWith('doubleOptinConfirmation')).length,1);
});
test('Mapa con captura antigua desactivada y protección independiente por entorno',async()=>{
  const {call,calls,env}=fixture();
  assert.equal((await call('report')).status,'READY');
  assert.equal((await call('report',{...fixtureData(),token:'ok'},'https://forbidden.invalid')).http,403);
  for(const patch of [{MAP_PDF_ENABLED:'false'},{CAPTURE_ENABLED:'true'},{PRIVACY_APPROVED:'false'},
    {MAP_PRIVACY_VERSION:'old'},{MAP_CONTROLLED_TEST_ONLY:undefined},{MAP_CONTROLLED_TEST_ONLY:'true'},
    {MAP_LEDGER_DAYS:''},{BREVO_LIST_ID:'16'},{LIVE_SENDS_ENABLED:'false'},{TURNSTILE_SECRET:''}]){
    const prev={...env};Object.assign(env,patch);
    assert.equal((await call('report',{...fixtureData(),token:'ok'})).http,503);Object.assign(env,prev);
  }
  assert.equal(calls.length,0);
});
test('Solo se aceptan nombre y correo con permiso explícito y Turnstile del mapa',async()=>{
  const {call,calls,mock}=fixture();
  for(const extra of [{name:'<b>a'},{email:owner},{email:'x@y'},{permission:false},{version:'old'},{phone:'999'},{code:'123456'},{marketing:true}]){
    assert.equal((await call('report',{...fixtureData(),token:'ok',...extra})).http,400);
  }
  mock.action='speaker';assert.equal((await call('report',{...fixtureData(),token:'ok'})).http,403);
  mock.action='map_pdf';mock.host='other.invalid';assert.equal((await call('report',{...fixtureData(),token:'ok'})).http,403);
  assert.equal(calls.length,0);
});
test('Sin código, acepta 3–15, minimiza CRM y entrega dos adjuntos idénticos una vez',async()=>{
  const {call,issue,calls,sql}=fixture();
  const data=await issue();
  for(const extra of [{totals:[4,20,12,8]},{totals:[0,0,0,0]},{totals:[5.2,7,8,9]},{totals:[5]},{answers:[1]},{permission:false}]){
    assert.equal((await call('report',{...data,...extra})).http,400);
  }
  assert.equal(calls.length,0);
  assert.equal((await call('report',data)).status,'ACCEPTED');
  assert.equal((await call('report',data)).status,'ACCEPTED');
  assert.equal((await call('report',{...data,totals:[7,8,9,10]})).http,409);
  assert.equal(calls.length,3);
  assert.deepEqual(calls[0],{path:'/v3/contacts',body:{email:contact.email,attributes:{POWER4_NAME:contact.name},listIds:[15],updateEnabled:true,forceMerge:false}});
  assert.deepEqual(calls.slice(1).map(c=>c.body.to),[[{email:contact.email}],[{email:owner}]]);
  assert.deepEqual(calls[1].body.attachment,calls[2].body.attachment);
  const [reader,privateCopy]=calls.slice(1).map(c=>c.body);
  for (const mail of [reader,privateCopy]) {
    assert.match(mail.htmlContent,/https:\/\/res\.cloudinary\.com\/ddn6qh7ve\/image\/upload\/[^"]+\.png/);
    assert.match(mail.htmlContent,/alt="JuanCa Power"/);
    assert.ok(mail.htmlContent.includes(mail.attachment[0].name));
    assert.ok(mail.textContent.includes(mail.attachment[0].name));
  }
  for (const content of [reader.htmlContent,reader.textContent]) {
    assert.ok(content.includes('Hola, Lucía.'));
    assert.ok(content.includes('https://www.juancapower.com/agenda/'));
    assert.ok(!content.includes(contact.email));
  }
  for (const content of [privateCopy.htmlContent,privateCopy.textContent]) {
    assert.ok(content.includes(contact.email));
    assert.match(content,/sin verificación/);
    assert.doesNotMatch(content,/\/agenda\//);
  }
  const pdf=Buffer.from(calls[1].body.attachment[0].content,'base64').toString('latin1');
  assert.ok(pdf.startsWith('%PDF-1.4')&&pdf.endsWith('%%EOF\n'));
  for(const s of ['0 %','100 %','42 %','75 %','Para Lucía'])assert.ok(pdf.includes('<'+Buffer.from(s,'latin1').toString('hex')+'>'));
  assert.ok(!pdf.includes(contact.email));
  const entry=sql.prepare('SELECT * FROM requests').get();
  assert.equal(entry.state,'reader_sent|owner_sent');assert.equal(entry.payload,null);
  assert.doesNotMatch(JSON.stringify(entry),/persona@example|Lucía|\[3,15,8,12\]/);
});
test('Limita por destino y no admite la ruta de código anterior',async()=>{
  const {call,calls,issue}=fixture();
  assert.equal((await call('code',issue())).http,503);
  for(let i=0;i<3;i++)assert.equal((await call('report',issue())).http,200);
  assert.equal((await call('report',issue())).http,429);
  assert.equal(calls.length,9);
});
test('Privacidad del Mapa: no hay reenvío sin permiso y la limpieza solo purga constancias vencidas',async()=>{
  const {call,sql,calls,env}=fixture();
  const data=fixtureData();
  const other={...fixtureData(),email:'otra@example.invalid'};
  for(const request of [data,other])assert.equal((await call('report',request)).http,200);
  const delivered=calls.length;
  const receipt=sql.prepare('SELECT * FROM requests WHERE id=?');
  const original=receipt.get('map:'+data.id);
  const untouched=receipt.get('map:'+other.id);
  assert.equal(original.ledger_expires-original.created,Number(env.MAP_LEDGER_DAYS)*86400000);
  assert.notEqual(original.email_hash,untouched.email_hash);
  assert.equal(original.payload,null);
  assert.equal((await call('report',{...data,permission:false})).http,400);
  assert.equal((await call('report',{...data,id:crypto.randomUUID(),permission:false})).http,400);
  assert.deepEqual(receipt.get(original.id),original);
  // Simulate expiry in the isolated in-memory database, never in a remote D1.
  sql.prepare('UPDATE requests SET ledger_expires=? WHERE id=?').run(Date.now()-1000,original.id);
  await worker.scheduled({},env);
  await worker.scheduled({},env);
  assert.equal(receipt.get(original.id),undefined);
  assert.deepEqual(receipt.get(untouched.id),untouched);
  assert.equal((await call('report',{...data,permission:false})).http,400);
  assert.equal(receipt.get(original.id),undefined);
  assert.equal(calls.length,delivered);
});
test('El rechazo de la copia no cambia el éxito del mapa ni duplica sus envíos',async()=>{
  const {call,issue,calls,mock,sql}=fixture();const data=await issue();
  mock.reject=owner;
  assert.equal((await call('report',data)).status,'ACCEPTED');
  assert.equal(sql.prepare('SELECT state FROM requests').get().state,'reader_sent|rejected_owner');
  mock.reject=null;
  assert.equal((await call('report',data)).status,'ACCEPTED');
  assert.equal(calls.filter(c=>c.body.attachment&&c.body.to[0].email===contact.email).length,1);
  assert.equal(calls.length,3);
});
test('No duplica el envío cuando el proveedor no confirma la entrega',async()=>{
  const {call,issue,calls,mock}=fixture();const data=await issue();
  mock.timeout=contact.email;
  assert.equal((await call('report',data)).error,'REVIEW');
  assert.equal((await call('report',data)).error,'REVIEW');
  assert.equal(calls.length,3);
  assert.deepEqual(calls[2].body.to,[{email:owner}]);
});
test('La prueba controlada exige ambos destinatarios y expira sin tocar los demás formularios',async()=>{
  const {env,call,calls,issue}=fixture();
  Object.assign(env,{MAP_CONTROLLED_TEST_ONLY:'true',MAP_TEST_FROM:new Date(Date.now()-5000).toISOString(),
    MAP_TEST_UNTIL:new Date(Date.now()+600000).toISOString(),MAP_TEST_EMAILS:contact.email});
  assert.equal((await call('report',{...fixtureData(),token:'t'})).http,503);
  env.MAP_TEST_EMAILS=owner+','+contact.email;
  assert.equal((await call('report',{...fixtureData(),email:'otro@example.invalid',token:'t'})).http,403);
  assert.equal(calls.length,0);
  const data=await issue();
  env.MAP_TEST_UNTIL=new Date(Date.now()-1).toISOString();
  assert.equal((await call('report',data)).http,503);
  assert.equal(calls.length,0);
});
test('PDF orientativo funciona también con los cuatro índices iguales',()=>{
  assert.ok(mapPdf('Andrés',[15,15,15,15]).length>1000);
  assert.throws(()=>mapPdf('Andrés',[20,20,20,20]));
});

test('El Mapa editorial personaliza las tres páginas, la práctica y la agenda',()=>{
  for(const [i,label] of ['Quiero cuidar','Mi primer paso será','Después de','Me siento'].entries()){
    const totals=[15,15,15,15];
    totals[i]=7;
    const raw=Buffer.from(mapPdf('María Pérez',totals,Date.UTC(2026,11,18,2)),'base64');
    const pdf=raw.toString('latin1');
    const words=Array.from(pdf.matchAll(/<([0-9a-f]+)> Tj/g),m=>Buffer.from(m[1],'hex').toString('latin1'));
    assert.ok(raw.length<600_000);
    assert.equal(pdf.match(/\/Type \/Page\b/g).length,3);
    assert.ok(pdf.includes('/URI (https://www.juancapower.com/agenda/)'));
    for(const item of ['Para María','17 DE DICIEMBRE DE 2026',label,'Día 7','No miden tu bienestar ni son un diagnóstico.'])
      assert.ok(words.includes(item),item);
    assert.ok(words.some(s=>s.startsWith(['ESPÍRITU','MENTE','CUERPO','EMOCIÓN'][i])&&s.includes('NIVEL 2 DE 4')&&s.endsWith('EN CONSTRUCCIÓN')));
    assert.ok(!words.join(' ').includes('Pérez'));
  }
});

test('Cada parte de la casa presenta su índice y su nivel con los mismos límites que la leyenda',()=>{
  const expected=[1,1,1,1,2,2,2,3,3,3,4,4,4];
  for(let n=3;n<=15;n++){
    const totals=[n,15,3,9];
    const pdf=Buffer.from(mapPdf('Lucía',totals),'base64').toString('latin1');
    const words=Array.from(pdf.matchAll(/<([0-9a-f]+)> Tj/g),m=>Buffer.from(m[1],'hex').toString('latin1'));
    for(const word of ['Inicio','En construcción','En práctica','Sólido','0 a 25 %','26 a 50 %','51 a 75 %','76 a 100 %'])assert.ok(words.includes(word));
    for(const [i,area] of ['Espíritu','Mente','Cuerpo','Emoción'].entries()){
      const index=words.indexOf(area);
      assert.equal(words[index-1],i<2?'BASE':'COLUMNA');
      assert.equal(words[index+1],Math.round((totals[i]-3)*100/12)+' %');
      assert.equal(words[index+2],'Nivel '+expected[totals[i]-3]+' de 4');
    }
    assert.doesNotMatch(pdf,/NaN|Infinity/);
  }
});
