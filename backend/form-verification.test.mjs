import test from 'node:test';
import assert from 'node:assert/strict';
import {testDatabase, testEnv} from './testing.mjs';
import {verifyForm} from './form-verification.mjs';

test('Diagnostic counters expire, remain off by default and never record raw verification data',async()=>{
  const {db,sql}=testDatabase();
  const env={...testEnv(db),TURNSTILE_SECRET:'test-secret'};
  const verify=reply=>verifyForm(env,async()=>Response.json(reply),'test-token','map_pdf','https://www.juancapower.com');
  const rows=()=>sql.prepare("SELECT * FROM limits WHERE key LIKE 'forms:%'").all();
  const rejected={success:false,'error-codes':['invalid-input-secret','private-marker']};
  assert.equal(await verify(rejected),false);
  for(const ms of [-10000,7200000]) {
    env.FORM_DIAGNOSTICS_UNTIL=new Date(Date.now()+ms).toISOString();
    assert.equal(await verify(rejected),false);
  }
  assert.equal(rows().length,0);
  const until=Date.now()+60000;
  env.FORM_DIAGNOSTICS_UNTIL=new Date(until).toISOString();
  for(let i=0;i<2;i++)assert.equal(await verify(rejected),false);
  assert.deepEqual({...rows()[0]},{key:'forms:map_pdf:invalid-input-secret',count:2,expires:until});
  assert.equal(await verify({success:true,hostname:'www.juancapower.com',action:'map_pdf'}),true);
  assert.equal(await verify({success:true,hostname:'private-marker',action:'map_pdf'}),false);
  assert.equal(await verify({success:true,hostname:'www.juancapower.com',action:'private-marker'}),false);
  assert.doesNotMatch(JSON.stringify(rows()),/private-marker|test-token|test-secret/);
  sql.close();
  assert.equal(await verify(rejected),false);
});
