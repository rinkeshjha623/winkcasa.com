import { json } from '../../../src/lib.js';
import { requireAdmin } from '../../../src/admin.js';
import { GROUPS, listCommands, findCommand, runCommand, lastRuns } from '../../../src/commands.js';

export async function onRequestGet({ request, env }) {
  const denied = await requireAdmin(request, env); if (denied) return denied;
  const last = await lastRuns(env).catch(() => ({}));
  return json({ groups: GROUPS, commands: listCommands().map((c) => ({ ...c, lastRun: last[c.id] || null, ready: !c.needs || !!env[c.needs] })) });
}

export async function onRequestPost({ request, env }) {
  const denied = await requireAdmin(request, env); if (denied) return denied;
  let b; try { b = await request.json(); } catch { return json({ error: 'Invalid request.' }, 400); }
  const c = findCommand(b && b.command);
  if (!c) return json({ error: 'Unknown command.' }, 400);
  return json(await runCommand(env, c));
}
