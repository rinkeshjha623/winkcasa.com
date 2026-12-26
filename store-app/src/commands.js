// Commands tab: one button for every action the agents and Claude run for the owner.
// Only fixed, named actions live here. None of them can change a price, spend money, refund, or delete customer data, and the locked Ads skill has no button.
import { SKILLS, runAgent } from './agent.js';
import { submitIndexNow } from './indexnow.js';
import { cjTick } from './cj-auto.js';
import { syncOrders } from './cj-orders.js';
import { runDue } from './social.js';

export const GROUPS = [
  { id: 'agent', title: 'Agent team', about: 'Run any agent right now, instead of waiting for its schedule.' },
  { id: 'seo', title: 'Search and indexing', about: 'Tell search engines about your pages.' },
  { id: 'sourcing', title: 'Sourcing and orders (CJ)', about: 'Add supplier products and keep paid orders moving.' },
  { id: 'social', title: 'Social media', about: 'Publish what is already approved and scheduled.' },
  { id: 'housekeeping', title: 'Housekeeping', about: 'Tidy up.' },
];

const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
function describeRun(r) {
  if (r && r.note === 'busy') return 'Another agent run is in progress. Try again in a minute.';
  const ran = (r && r.ran) || [];
  if (!ran.length) return 'Nothing was due or the agent is switched off. Nothing changed.';
  return ran.map((x) => (x.error ? `Failed: ${x.error}` : x.summary || 'Done. Nothing to report.')).join(' | ');
}

const skillCommands = SKILLS.filter((s) => !s.locked).map((s) => ({
  id: 'agent:' + s.id, group: 'agent', title: s.title, about: s.about, needs: s.needs || null, confirm: false,
  run: async (env) => ({ message: describeRun(await runAgent(env, { only: s.id, force: true })) }),
}));

export const COMMANDS = [
  {
    id: 'agent:all', group: 'agent', title: 'Run the whole agent team now', confirm: true,
    about: 'Runs every switched-on agent once, the one that ran longest ago first. It can use your Gemini quota and takes up to a minute.',
    run: async (env) => ({ message: describeRun(await runAgent(env, { force: true })) }),
  },
  ...skillCommands,
  {
    id: 'seo:indexnow', group: 'seo', title: 'Send all pages to Bing and IndexNow now', confirm: true,
    about: 'Sends your page list to Bing and other IndexNow search engines, even if it already went out today.',
    run: async (env) => { const r = await submitIndexNow(env, { force: true }); return { message: typeof r === 'string' ? r : r && r.summary ? r.summary : 'Page list sent.' }; },
  },
  {
    id: 'sourcing:cj_add_today', group: 'sourcing', title: 'Add today\u2019s CJ products now', confirm: true, needs: 'CJ_API_KEY',
    about: 'Runs the CJ auto-publisher once: adds up to the day\u2019s quota of products that pass the price, stock and shipping rules. It never changes existing prices.',
    run: async (env) => {
      if (!env.CJ_API_KEY) return { message: 'CJ is not connected. Add the CJ key in Cloudflare first.' };
      const r = await cjTick(env, { force: true });
      return { message: r && r.added != null ? `Added ${plural(r.added, 'product')}.` : 'The auto-publisher ran.' };
    },
  },
  {
    id: 'sourcing:cj_sync_orders', group: 'sourcing', title: 'Sync paid orders with CJ (send, then pull tracking)', confirm: false, needs: 'CJ_API_KEY',
    about: 'Pulls tracking and delivery status from CJ for orders already sent. You still pay CJ orders inside CJ.',
    run: async (env) => {
      if (!env.CJ_API_KEY) return { message: 'CJ is not connected. Add the CJ key in Cloudflare first.' };
      const r = await syncOrders(env);
      return { message: r && r.changed ? `Updated ${plural(r.changed, 'order')}.` : 'Checked CJ. No order changed.' };
    },
  },
  {
    id: 'social:publish_due', group: 'social', title: 'Publish approved social posts that are due now', confirm: true,
    about: 'Publishes posts the manager already approved and whose time has come, to the connected Instagram, Facebook and Pinterest accounts.',
    run: async (env) => { const r = await runDue(env); const n = r && (r.published ?? r.done ?? 0); return { message: n ? `Published ${plural(n, 'post')}.` : 'No approved post was due.' }; },
  },
  {
    id: 'housekeeping:clear_log', group: 'housekeeping', title: 'Clear old agent log lines', confirm: false,
    about: 'Deletes routine info lines and anything older than 30 days. Reports, warnings and alerts from the last 30 days stay.',
    run: async (env) => { await env.DB.prepare("DELETE FROM agent_log WHERE level IN ('info') OR at < datetime('now','-30 days')").run(); return { message: 'Old log lines cleared.' }; },
  },
];

export const findCommand = (id) => (typeof id === 'string' ? COMMANDS.find((c) => c.id === id) || null : null);
export const listCommands = () => GROUPS.flatMap((g) => COMMANDS.filter((c) => c.group === g.id)).map(({ run, ...c }) => c);

export async function runCommand(env, c) {
  let message, ok = true;
  try { message = String((await c.run(env)).message || 'Done.').slice(0, 800); }
  catch (e) { ok = false; message = 'It could not finish: ' + String(e.message || e).slice(0, 300); }
  await env.DB.prepare('INSERT INTO agent_log (skill,level,title,detail) VALUES (?,?,?,?)')
    .bind('command', ok ? 'action' : 'warn', `Command: ${c.title}`.slice(0, 200), JSON.stringify({ id: c.id, ok, message })).run().catch(() => {});
  return { ok, message };
}

export async function lastRuns(env) {
  const rows = (await env.DB.prepare("SELECT detail, at FROM agent_log WHERE skill='command' ORDER BY id DESC LIMIT 300").all()).results;
  const out = {};
  for (const r of rows) { try { const d = JSON.parse(r.detail); if (d.id && !out[d.id]) out[d.id] = { at: r.at, ok: !!d.ok, message: d.message }; } catch {} }
  return out;
}
