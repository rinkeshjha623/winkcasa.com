import test from 'node:test';
import assert from 'node:assert/strict';
import { makeDB } from '../helpers/d1.mjs';
import * as cmd from '../../functions/api/admin/commands.js';

const env = { DB: makeDB(), ADMIN_TOKEN: 'adm' };
const adm = { authorization: 'Bearer adm' };
const get = (h = adm) => cmd.onRequestGet({ request: new Request('https://x.test/api/admin/commands', { headers: h }), env });
const post = (body, h = adm) => cmd.onRequestPost({ request: new Request('https://x.test/api/admin/commands', { method: 'POST', headers: { ...h, 'content-type': 'application/json' }, body: JSON.stringify(body) }), env });

test('the list and every run need the admin token', async () => {
  assert.equal((await get({})).status, 401);
  assert.equal((await get({ authorization: 'Bearer wrong' })).status, 401);
  assert.equal((await post({ command: 'agent:order_watch' }, {})).status, 401);
});

test('GET lists groups and commands without leaking code', async () => {
  const r = await get(); assert.equal(r.status, 200);
  const j = await r.json();
  assert.ok(j.groups.length >= 5 && j.commands.length >= 20);
  assert.ok(j.commands.every((c) => c.run === undefined));
  assert.ok(j.commands.find((c) => c.id === 'agent:order_watch'));
});

test('running a command works, is logged as an admin command, and shows up as last run', async () => {
  const r = await post({ command: 'agent:order_watch' }); assert.equal(r.status, 200);
  const j = await r.json(); assert.equal(j.ok, true); assert.ok(j.message.length > 3);
  const row = env.DB.raw.prepare("SELECT level,title FROM agent_log WHERE skill='command' ORDER BY id DESC LIMIT 1").get();
  assert.equal(row.level, 'action'); assert.match(row.title, /Order watch|Command/i);
  const again = await (await get()).json();
  assert.ok(again.commands.find((c) => c.id === 'agent:order_watch').lastRun, 'last run recorded');
});

test('unknown commands, the locked Ads skill and bad input are refused', async () => {
  assert.equal((await post({ command: 'agent:ads' })).status, 400);
  assert.equal((await post({ command: 'do:anything' })).status, 400);
  assert.equal((await post({})).status, 400);
  assert.equal((await post({ command: { toString: () => 'agent:order_watch' } })).status, 400, 'only plain text ids');
});

test('clearing the log keeps reports and recent action lines', async () => {
  env.DB.raw.prepare("INSERT INTO agent_log (skill,level,title) VALUES ('x','info','noise'),('x','report','keep me')").run();
  const r = await post({ command: 'housekeeping:clear_log' }); assert.equal(r.status, 200);
  assert.equal(env.DB.raw.prepare("SELECT COUNT(*) n FROM agent_log WHERE level='info'").get().n, 0);
  assert.equal(env.DB.raw.prepare("SELECT COUNT(*) n FROM agent_log WHERE title='keep me'").get().n, 1);
});

test('a command that fails reports the reason in plain words and still logs it', async () => {
  const r = await post({ command: 'sourcing:cj_sync_orders' }); // CJ_API_KEY is not set in tests
  const j = await r.json(); assert.equal(r.status, 200); assert.equal(typeof j.message, 'string');
  assert.ok(env.DB.raw.prepare("SELECT 1 FROM agent_log WHERE skill='command' AND title LIKE '%CJ%'").get());
});
