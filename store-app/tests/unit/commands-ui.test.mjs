import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const html = fs.readFileSync(new URL('../../public/admin/index.html', import.meta.url), 'utf8');
const js = fs.readFileSync(new URL('../../public/admin/commands.js', import.meta.url), 'utf8');

test('Commands tab is wired into the admin: button, section, script and loader', () => {
  assert.match(html, /<button data-t="commands">Commands<\/button>/);
  assert.match(html, /<section id="t-commands" class="hide"><\/section>/);
  assert.match(html, /<script src="commands.js"><\/script>/);
  assert.match(html, /'commands'\]\.forEach/);
  assert.match(html, /t==='commands'&&window\.loadCommands\)loadCommands\(\)/);
});
test('Commands screen asks before risky commands, escapes text and locks the button while running', () => {
  assert.match(js, /window\.loadCommands\s*=/);
  assert.match(js, /confirm\(/);
  assert.match(js, /esc\(/);
  assert.match(js, /disabled/);
  assert.match(js, /api\('commands'/);
});
test('the screen has no horizontal overflow rules for phones', () => assert.match(js, /@media\(max-width:600px\)/));
