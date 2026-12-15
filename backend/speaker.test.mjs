import test from 'node:test';
import assert from 'node:assert/strict';
import { createHandler } from './worker.mjs';
import { testDatabase, testEnv, mockProvider } from './testing.mjs';

test('Speaker requires consent, release, origin-bound anti-spam and provider acceptance', async () => {
  const {db,sql} = testDatabase();
  const env = {...testEnv(db), CONTROLLED_TEST_ONLY:'false', TURNSTILE_SECRET:'unit-test'};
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
