import test from 'node:test';
import assert from 'node:assert/strict';
import { createHandler } from './worker.mjs';
import { BrevoAdapter } from './brevo.mjs';
import { testDatabase, testEnv, mockProvider } from './testing.mjs';

test('Contact requires a distinct list and consent, sends the message only to the owner', async t => {
  const {db,sql}=testDatabase();
  t.after(()=>sql.close());
  const env={...testEnv(db),ORIENTATION_ENABLED:'true',PRIVACY_VERSION:'contact-v1',
    CONTROLLED_TEST_ONLY:'false',TURNSTILE_SECRET:'fixture',LIVE_SENDS_ENABLED:'true'};
  const provider=mockProvider();
  let action='orientation';
  const handle=createHandler({fetcher:async(url,options)=>{
    if(url.includes('siteverify'))return Response.json({hostname:'127.0.0.1',action,success:true});
    const response=await provider.fetcher(url,options);
    if(url.endsWith('/contacts') && provider.calls.length>2)return new Response(null,{status:204});
    return response;
  }});
  const email='probe@example.invalid';
  const send=(extra={},origin=env.ALLOWED_ORIGINS)=>{
    const body=JSON.stringify({email,goal:'Una pregunta\nsobre coaching.',token:'synthetic',permission:'on',...extra});
    return handle(new Request('https://example.invalid/v1/contact',{method:'POST',body,headers:{
      Origin:origin,'Content-Type':'application/json','Content-Length':String(Buffer.byteLength(body))}}),env);
  };
  for(const list of [undefined,'0','15','16','18',env.BREVO_LIST_ID,env.BREVO_MARKETING_LIST_ID]){
    env.BREVO_CONTACT_LIST_ID=list;
    assert.equal((await send()).status,503);
  }
  env.BREVO_CONTACT_LIST_ID='19';
  assert.equal((await send({},'https://example.invalid')).status,403);
  for(const item of [{email:'bad'}, {goal:'  '},{goal:'x'.repeat(1501)},{permission:''},{phone:''},
      {marketing:true},{scores:{}},{name:'x\ny'},{listIds:[15]},{to:'other@example.invalid'}]){
    assert.equal((await send(item)).status,400);
  }
  assert.equal((await send()).status,403);
  assert.equal(provider.calls.length,0);
  action='contact';
  assert.deepEqual(await (await send()).json(),{state:'accepted'});
  assert.deepEqual(provider.calls[0],{path:'/v3/contacts',body:{email,listIds:[19],updateEnabled:true,forceMerge:false}});
  const notice=provider.calls[1].body;
  assert.deepEqual(notice.to,[{email:'hola@juancapower.com'}]);
  assert.deepEqual(notice.replyTo,{email});
  assert.match(notice.textContent,/Una pregunta\nsobre coaching/);
  assert.equal((await send({name:'Ana'})).status,200);
  assert.match(provider.calls[3].body.textContent,/Ana/);
  provider.setFailure('notice');
  assert.equal((await send()).status,503);
  provider.setFailure('all');
  assert.equal((await send()).status,503);
  assert.equal(provider.calls.length,7);
  assert.equal((await send()).status,429);
  assert.equal(sql.prepare('SELECT COUNT(*) n FROM requests').get().n,0);
});

test('Worker fetch must not receive BrevoAdapter as its receiver', async () => {
  const adapter = new BrevoAdapter({}, async function (url, options) {
    assert.equal(this, undefined);
    assert.equal(url, 'https://api.brevo.com/v3/smtp/email');
    assert.equal(options.method, 'POST');
    return Response.json({messageId:'fixture'});
  });
  assert.deepEqual(await adapter.post('smtp/email', {}), {messageId:'fixture'});
});

test('Speaker requires consent, release, origin-bound anti-spam and provider acceptance', async () => {
  const {db,sql} = testDatabase();
  const env = {...testEnv(db), PRIVACY_VERSION:'contact-v1', CONTROLLED_TEST_ONLY:'false', TURNSTILE_SECRET:'unit-test'};
  const provider = mockProvider();
  let action = 'power4';
  const handle = createHandler({fetcher: async (url,options) => {
    if (url.includes('siteverify')) return Response.json({hostname:'127.0.0.1',action,success:true});
    return provider.fetcher(url,options);
  }});
  async function send(overrides={}) {
    const body = JSON.stringify({name:'Prueba', organization:'Ejemplo', email:'test@example.invalid',
      goal:'Ejercicio sintético', activity:'Taller', token:'test', permission:'on', ...overrides});
    return handle(new Request('https://example.invalid/v1/speaker',{method:'POST',body,
      headers:{Origin:env.ALLOWED_ORIGINS,'Content-Type':'application/json','Content-Length':String(Buffer.byteLength(body))}}),env);
  }
  assert.equal((await send()).status,503);
  env.SPEAKER_ENABLED='true';
  assert.equal((await send()).status,503);
  env.LIVE_SENDS_ENABLED='true';
  env.CAPTURE_ENABLED='false';
  assert.equal((await send({permission:''})).status,400);
  assert.equal((await send({marketing:true})).status,400);
  assert.equal((await send()).status,403);
  assert.equal(provider.calls.length,0);
  action='speaker';
  assert.deepEqual(await (await send()).json(),{state:'accepted'});
  assert.equal(provider.calls[0].path,'/v3/smtp/email');
  assert.equal(provider.calls[0].body.to[0].email,'hola@juancapower.com');
  provider.setFailure('all');
  assert.equal((await send()).status,503);
  await send();
  await send();
  assert.equal((await send()).status,429);
  sql.close();
});

test('Orientation accepts only consented contact data, never answers, scores or marketing', async () => {
  const {db,sql} = testDatabase();
  const env = {...testEnv(db), CAPTURE_ENABLED:'false', ORIENTATION_ENABLED:'true',
    TURNSTILE_SECRET:'fixture', LIVE_SENDS_ENABLED:'true', CONTROLLED_TEST_ONLY:'false'};
  const provider = mockProvider();
  let action='speaker';
  const handle = createHandler({fetcher: async (url, options) =>
    url.includes('siteverify') ? Response.json({hostname:'127.0.0.1',action,success:true}) : provider.fetcher(url,options)});
  const request = (extra) => {
    const body = extra && JSON.stringify({name:'Prueba',email:'test@example.invalid',permission:'on',token:'test',...extra});
    return handle(new Request('https://example.invalid/v1/orientation', {
      method:body?'POST':'GET',body, headers:{Origin:env.ALLOWED_ORIGINS,'Content-Type':'application/json',
        'Content-Length':String(Buffer.byteLength(body||''))}}),env);
  };
  assert.equal((await request()).status,503);
  env.PRIVACY_VERSION='contact-v1';
  assert.deepEqual(await (await request()).json(),{status:'READY',action:'orientation'});
  for (const extra of [{scores:{}},{answers:[]},{marketing:true},{permission:''},{to:'invalid@example.invalid'}]) {
    assert.equal((await request(extra)).status,400);
  }
  assert.equal((await request({})).status,403);
  action='orientation';
  assert.equal((await request({})).status,200);
  assert.equal(provider.calls.length,1);
  const [mail] = provider.calls;
  assert.equal(mail.path,'/v3/smtp/email');
  assert.deepEqual(mail.body.to,[{email:'hola@juancapower.com'}]);
  assert.equal(mail.body.replyTo.email,'test@example.invalid');
  assert.doesNotMatch(mail.body.textContent,/token|scores|answers|marketing/i);
  sql.close();
});
