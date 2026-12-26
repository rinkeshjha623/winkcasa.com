/* Commands tab: one button for every action the agents and Claude run for the owner. */
(function () {
  let D = { groups: [], commands: [] };
  const ago = (s) => { if (!s) return 'never run'; const m = Math.round((Date.now() - new Date(String(s).replace(' ', 'T') + 'Z').getTime()) / 60000); return m < 2 ? 'just now' : m < 120 ? m + ' min ago' : m < 2880 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' days ago'; };
  const CSS = `.cm{max-width:980px;margin:0 auto}.cm h2{font-size:26px}.cm-sub{color:var(--mut);margin:6px 0 22px;max-width:700px;line-height:1.55}
  .cm-g{margin-bottom:30px}.cm-g>h3{font-size:19px;margin-bottom:2px}.cm-g>p{color:var(--mut);margin:0 0 12px}
  .cm-row{display:flex;gap:14px;align-items:flex-start;justify-content:space-between;padding:14px 0;border-top:1px solid var(--line)}
  .cm-row .t{font-weight:600}.cm-row .a{color:var(--mut);font-size:13px;line-height:1.55;margin-top:3px;max-width:640px}
  .cm-row .m{color:var(--mut);font-size:12px;margin-top:6px}.cm-row .m.bad{color:var(--bad)}.cm-row .m.ok{color:var(--ok)}
  .cm-row .b{flex:none}.cm-row .btn{min-width:96px}.cm-row .btn[disabled]{opacity:.55;cursor:wait}
  @media(max-width:600px){.cm-row{flex-direction:column;gap:10px}.cm-row .b{width:100%}.cm-row .btn{width:100%;min-height:44px}.cm h2{font-size:22px}}`;
  async function run(c, btn) {
    if (c.confirm && !confirm(c.title + '\n\n' + c.about + '\n\nRun it now?')) return;
    const old = btn.textContent; btn.disabled = true; btn.textContent = 'Running…';
    try { const r = await api('commands', { method: 'POST', body: JSON.stringify({ command: c.id }) }); toast((r.ok ? 'Done: ' : 'Problem: ') + r.message); }
    catch (e) { toast(e.message || 'Could not run it.'); }
    btn.disabled = false; btn.textContent = old; load();
  }
  function paint() {
    const el = document.getElementById('t-commands');
    el.innerHTML = `<style>${CSS}</style><div class="cm"><h2>Commands</h2><p class="cm-sub">One button for each thing Claude and the agents do for you. None of these can change a price, spend money, refund or delete customer data. Every run is written to the Agent activity log.</p>` +
      D.groups.map((g) => { const list = D.commands.filter((c) => c.group === g.id); if (!list.length) return '';
        return `<div class="cm-g"><h3>${esc(g.title)}</h3><p>${esc(g.about)}</p>` + list.map((c) => {
          const lr = c.lastRun; const meta = !c.ready ? `<div class="m bad">Needs ${esc(c.needs)} in Cloudflare first.</div>` : lr ? `<div class="m ${lr.ok ? 'ok' : 'bad'}">Last run ${esc(ago(lr.at))}: ${esc(lr.message)}</div>` : '<div class="m">Never run from here.</div>';
          return `<div class="cm-row"><div><div class="t">${esc(c.title)}</div><div class="a">${esc(c.about)}</div>${meta}</div><div class="b"><button class="btn${c.confirm ? '' : ' ghost'}" data-c="${esc(c.id)}"${c.ready ? '' : ' disabled'}>Run now</button></div></div>`; }).join('') + '</div>'; }).join('') + '</div>';
    el.querySelectorAll('button[data-c]').forEach((b) => { b.onclick = () => run(D.commands.find((c) => c.id === b.dataset.c), b); });
  }
  async function load() { try { D = await api('commands'); paint(); } catch (e) { document.getElementById('t-commands').innerHTML = '<p class="muted">' + esc(e.message || 'Could not load.') + '</p>'; } }
  window.loadCommands = load;
})();
