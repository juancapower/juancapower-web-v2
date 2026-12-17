import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './worker.mjs';
import { testDatabase } from './testing.mjs';

test('La limpieza periódica respeta vencimientos independientes y se puede repetir', async () => {
  const { db, sql } = testDatabase();
  const past = Date.now() - 60000;
  const future = Date.now() + 60000;
  const add = sql.prepare("INSERT INTO requests VALUES (?, 'a', 'b', '{}', 'test', 'done', ?, ?, ?)");
  add.run('map:expired', past, past, past);
  add.run('resource:kit:active', past, past, future);
  add.run('active', past, future, future);
  for (const expires of [past, future]) {
    sql.prepare('INSERT INTO nonces(token,expires) VALUES (?,?)').run(String(expires), expires);
    sql.prepare('INSERT INTO limits VALUES (?,1,?)').run(String(expires), expires);
  }
  for (let i = 0; i < 2; i++) {
    await worker.scheduled({}, { DB: db });
    assert.deepEqual(sql.prepare('SELECT id,payload FROM requests ORDER BY id').all()
      .map(r => [r.id, r.payload]), [['active', 'test'], ['resource:kit:active', null]]);
    for (const table of ['limits', 'nonces']) {
      assert.deepEqual(sql.prepare(`SELECT expires FROM ${table}`).all().map(r => r.expires), [future]);
    }
  }
  sql.close();
});
