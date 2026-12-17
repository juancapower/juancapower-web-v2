// Optional short diagnostic window. Fixed categories only, never log requests,
// provider payloads, tokens, recipients, answers, addresses or identifiers.
export async function countFailure(env, action, code) {
  const until = Date.parse(env.FORM_DIAGNOSTICS_UNTIL || '');
  if (!(until > Date.now() && until - Date.now() <= 3600000)) return;
  try {
    await env.DB.prepare('INSERT INTO limits(key,count,expires) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1,expires=excluded.expires')
      .bind('forms:'+action+':'+code,until).run();
  } catch { /* Diagnostics must never affect the delivery decision. */ }
}

export async function verifyForm(env, fetcher, token, action, origin) {
  let check;
  try {
    const response = await fetcher('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method:'POST', body:new URLSearchParams({secret:env.TURNSTILE_SECRET,response:token}),
      signal:AbortSignal.timeout(5000)
    });
    check = await response.json();
    if (!response.ok && !check?.['error-codes']) throw Error('SITEVERIFY');
    if (!response.ok || check.success !== true) {
      const codes = Array.isArray(check?.['error-codes']) ? check['error-codes'] : [];
      const reason = ['invalid-input-secret','missing-input-secret','timeout-or-duplicate',
        'invalid-input-response','missing-input-response','bad-request','internal-error']
        .find(code=>codes.includes(code)) || 'rejected';
      await countFailure(env,action,reason);
      return false;
    }
  } catch {
    await countFailure(env,action,'verification-unavailable');
    throw Error('SITEVERIFY');
  }
  if (check.action !== action || check.hostname !== new URL(origin).hostname) {
    await countFailure(env,action,check.action !== action ? 'action' : 'hostname');
    return false;
  }
  return true;
}
