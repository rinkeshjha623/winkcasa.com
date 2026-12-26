import test from 'node:test';
import assert from 'node:assert/strict';
import { COMMANDS, GROUPS, findCommand, listCommands } from '../../src/commands.js';
import { SKILLS } from '../../src/agent.js';

test('every command has an id, group, title and a plain explanation', () => {
  assert.ok(COMMANDS.length >= 20);
  const ids = new Set();
  for (const c of COMMANDS) {
    assert.match(c.id, /^[a-z]+:[a-z_]+$/, c.id);
    assert.ok(!ids.has(c.id), 'duplicate ' + c.id); ids.add(c.id);
    assert.ok(GROUPS.some((g) => g.id === c.group), c.id + ' group');
    assert.ok(c.title.length > 3 && c.about.length > 20, c.id + ' text');
    assert.equal(typeof c.run, 'function', c.id);
  }
});

test('every agent skill that can run has a Run now command, and the locked Ads skill has none', () => {
  for (const s of SKILLS.filter((x) => !x.locked)) assert.ok(findCommand('agent:' + s.id), 'missing agent:' + s.id);
  assert.equal(findCommand('agent:ads'), null);
});

test('no command can change prices, spend money or delete customer data', () => {
  for (const c of COMMANDS) assert.doesNotMatch(c.id + ' ' + c.title, /reprice|price change|spend|delete|refund|payment|wipe|selfie/i, c.id);
});

test('commands that touch outside services or the whole team ask for confirmation', () => {
  for (const id of ['agent:all', 'sourcing:cj_add_today', 'social:publish_due', 'seo:indexnow']) assert.equal(findCommand(id).confirm, true, id);
});

test('listCommands hides the run function and groups follow the fixed order', () => {
  const l = listCommands();
  assert.ok(l.every((c) => c.run === undefined && c.id && c.group));
  const order = GROUPS.map((g) => g.id); const seen = l.map((c) => order.indexOf(c.group));
  assert.deepEqual(seen, [...seen].sort((a, b) => a - b));
});

test('unknown ids are not found', () => { assert.equal(findCommand('nope'), null); assert.equal(findCommand(undefined), null); });
