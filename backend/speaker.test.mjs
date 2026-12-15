import test from 'node:test';
import assert from 'node:assert/strict';
import { createHandler } from './worker.mjs';
import { BrevoAdapter } from './brevo.mjs';
import { testDatabase, testEnv, mockProvider } from './testing.mjs';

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
