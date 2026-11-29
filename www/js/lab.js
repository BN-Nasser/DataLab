import { Shell, initialFS, CHALLENGES } from './shell.js';
import { SIM_KINDS } from './simlabs.js';
import { openTerminalWith } from './term.js';
let sh = null, out = '', hidx = -1, cur = null;
const sims = {}, simOut = {}, simHist = {};

function ensure(ctx) {
  if (sh) return;
  const snap = ctx.state.sandbox;
  sh = new Shell(snap && snap.fs ? snap.fs : initialFS());
  if (snap && snap.cwd) sh.cwd = snap.cwd;
  if (snap && snap.hist) sh.hist = snap.hist;
  out = 'Linux Lab (SIMULATED shell). Type help.\n';
}
function persist(ctx) { ctx.state.sandbox = { fs: sh.fs, cwd: sh.cwd, hist: sh.hist.slice(-100) }; ctx.save(); }

function ensureSim(ctx, kind) {
  if (sims[kind]) return;
  const snap = ctx.state['sandbox_' + kind];
  sims[kind] = SIM_KINDS[kind].mk();
  if (snap) { try { Object.assign(sims[kind], JSON.parse(JSON.stringify(snap))); } catch (e) { sims[kind] = SIM_KINDS[kind].mk(); } }
  simOut[kind] = SIM_KINDS[kind].label + ' Lab (SIMULATED). Type help.\n';
  simHist[kind] = (snap && snap.__hist) || [];
}
function persistSim(ctx, kind) {
  const s = sims[kind]; const snap = JSON.parse(JSON.stringify(s));
  snap.__hist = (simHist[kind] || []).slice(-100);
  ctx.state['sandbox_' + kind] = snap; ctx.save();
}

export function renderLab(ctx, el) {
  const { t, esc, ic } = ctx;
  const kind = ctx.state.labkind && SIM_KINDS[ctx.state.labkind] ? ctx.state.labkind : 'sh';
  el.innerHTML = `<div class="top" style="--c:var(--lx)"><h1>Terminal Lab</h1><span class="chip badge-emu">${esc(t('sim'))}</span></div>
  <div style="padding:0 16px"><div class="seg" id="lx-kind">${[['sh', 'Shell'], ['git', 'Git'], ['dk', 'Docker'], ['k8s', 'Kubernetes']].map(([k, n]) => `<span data-v="${k}" class="${kind === k ? 'on' : ''}" style="--c:var(--lx)">${n}</span>`).join('')}</div></div>
  <div class="content" style="--c:var(--lx)" id="lx-body"></div>`;
  el.querySelectorAll('#lx-kind [data-v]').forEach(b => b.onclick = () => { ctx.state.labkind = b.dataset.v; ctx.save(); renderLab(ctx, el); });
  const body = el.querySelector('#lx-body');
  if (kind === 'sh') renderShellLab(ctx, body);
  else renderGenericLab(ctx, body, kind);
}

function renderShellLab(ctx, el) {
  ensure(ctx);
  const { t, esc, ic } = ctx; const done = ctx.state.lab;
  if (!cur || done[cur.id]) cur = CHALLENGES.find(c => !done[c.id]) || null;
  el.innerHTML = `
  <div class="card" id="lx-ch" style="padding:12px"></div>
  <div class="termbox" id="lx-out"></div>
  <div class="row"><span class="mono mu xs" id="lx-pr"></span><input class="inp mono" id="lx-in" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" style="flex:1"><span class="btn sm" id="lx-go">${ic('run')}</span></div>
  <div class="keys">${['|', '>', '~/', '-', '*', '.', '/', 'Tab'].map(k => `<span data-k="${k}">${k}</span>`).join('')}<span data-k="up">${ic('up')}</span></div>
  <div class="row" style="flex-wrap:wrap"><span class="btn sm ghost" id="lx-all">${esc(t('challenges'))}</span><span class="btn sm ghost danger" id="lx-reset">${ic('reset')}${esc(t('reset'))}</span></div>
  <div class="mu xs" style="line-height:1.6">The Shell lab is a simulator written for learning: a virtual disk, pipes, redirects and permissions. It is not a real Linux (no apt, systemd, network, vim). Real Linux is in the Alpine tab and the Terminal app.</div>`;
  const o = el.querySelector('#lx-out'), inp = el.querySelector('#lx-in');
  const paintCh = () => {
    const box = el.querySelector('#lx-ch'); const n = CHALLENGES.filter(c => done[c.id]).length;
    box.innerHTML = cur ? `<div class="row"><b class="grow sm">${n}/${CHALLENGES.length} · ${esc(cur.title)}</b><span class="chip" style="--c:var(--lx)">${esc(t('challenges'))}</span></div><div class="sm" style="margin:6px 0">${esc(cur.task)}</div><div class="row"><span class="btn sm ghost" id="lx-hint">${esc(t('hint'))}</span><span class="btn sm ghost" id="lx-sol">${esc(t('solution'))}</span><span class="btn sm ghost" id="lx-rt">Try in real terminal</span></div><div id="lx-hv" class="mu sm" style="margin-top:6px"></div>` : `<b class="okc">${ic('check')} All ${CHALLENGES.length} challenges done</b>`;
    if (cur) { el.querySelector('#lx-hint').onclick = () => { el.querySelector('#lx-hv').textContent = cur.hint; }; el.querySelector('#lx-sol').onclick = () => { el.querySelector('#lx-hv').innerHTML = '<code>' + esc(cur.sol) + '</code>'; }; el.querySelector('#lx-rt').onclick = () => { openTerminalWith(cur.sol.split('\n').filter(Boolean).join(' && ')); el.querySelector('#lx-hv').textContent = 'Opens DataLab Terminal with the solution typed, not run. Real Linux differs from the simulator (folders, files).'; }; }
  };
  const paint = () => { o.innerHTML = esc(out); el.querySelector('#lx-pr').textContent = sh.prompt(); o.scrollTop = o.scrollHeight; };
  const run = () => {
    const line = inp.value; inp.value = ''; hidx = -1; if (!line.trim()) return;
    out += sh.prompt() + line + '\n';
    const r = sh.run(line);
    if (r.out.includes('\f')) out = ''; else out += r.out;
    if (r.err) out += r.err;
    if (cur && cur.check(sh, line.trim(), r.out)) { done[cur.id] = true; out += `\n[challenge done: ${cur.title}]\n`; ctx.toast(cur.title + ' ✓'); cur = CHALLENGES.find(c => !done[c.id]) || null; paintCh(); }
    persist(ctx); paint();
  };
  paintCh(); paint();
  el.querySelector('#lx-go').onclick = run; inp.addEventListener('keydown', e => { if (e.key === 'Enter') run(); else if (e.key === 'ArrowUp') { hidx = Math.min(sh.hist.length - 1, hidx + 1); inp.value = sh.hist[sh.hist.length - 1 - hidx] || ''; } });
  el.querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
    const k = b.dataset.k;
    if (k === 'up') { hidx = Math.min(sh.hist.length - 1, hidx + 1); inp.value = sh.hist[sh.hist.length - 1 - hidx] || ''; }
    else if (k === 'Tab') { const m = /(\S*)$/.exec(inp.value)[1]; const idx = m.lastIndexOf('/'); const dir = idx >= 0 ? m.slice(0, idx + 1) : ''; const pre = m.slice(idx + 1); const dn = sh.node(sh.resolve(dir || '.')); if (dn && dn.t === 'd') { const c = Object.keys(dn.c).filter(x => x.startsWith(pre)); if (c.length === 1) inp.value = inp.value.slice(0, inp.value.length - pre.length) + c[0] + (dn.c[c[0]].t === 'd' ? '/' : ' '); else if (c.length > 1) { out += sh.prompt() + inp.value + '\n' + c.join('  ') + '\n'; paint(); } } }
    else inp.value += k;
    inp.focus();
  });
  el.querySelector('#lx-reset').onclick = () => { if (confirm(t('reset') + ' Shell lab? (your challenge ticks stay)')) { sh = new Shell(initialFS()); out = 'Reset. Type help.\n'; persist(ctx); paint(); } };
  el.querySelector('#lx-all').onclick = () => ctx.sheet(`<div class="h2">${esc(t('challenges'))}</div>${CHALLENGES.map(c => `<div class="row sm"><div class="cb ${done[c.id] ? 'd' : ''}" style="--c:var(--lx)">${done[c.id] ? ic('check') : ''}</div><div class="grow"><b>${esc(c.title)}</b><div class="mu xs">${esc(c.task)}</div></div></div>`).join('')}`);
}

function renderGenericLab(ctx, el, kind) {
  ensureSim(ctx, kind);
  const K = SIM_KINDS[kind];
  const { t, esc, ic } = ctx;
  const doneKey = 'lab_' + kind;
  ctx.state[doneKey] = ctx.state[doneKey] || {};
  const done = ctx.state[doneKey];
  let curG = K.CH.find(c => !done[c.id]) || null;
  el.innerHTML = `
  <div class="card" id="lx-ch" style="padding:12px"></div>
  <div class="termbox" id="lx-out"></div>
  <div class="row"><span class="mono mu xs" id="lx-pr"></span><input class="inp mono" id="lx-in" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" style="flex:1"><span class="btn sm" id="lx-go">${ic('run')}</span></div>
  <div class="keys">${['-', '/', '.', ':', '"', '=', 'Tab'].map(k => `<span data-k="${k}">${k}</span>`).join('')}<span data-k="up">${ic('up')}</span></div>
  <div class="row" style="flex-wrap:wrap"><span class="btn sm ghost" id="lx-all">${esc(t('challenges'))}</span><span class="btn sm ghost danger" id="lx-reset">${ic('reset')}${esc(t('reset'))}</span></div>
  <div class="mu xs" style="line-height:1.6">${esc(K.note)} Challenges run in order; later ones build on earlier state. Progress and the lab state are kept on this device.</div>`;
  const o = el.querySelector('#lx-out'), inp = el.querySelector('#lx-in');
  const sim = () => sims[kind];
  const paintCh = () => {
    const box = el.querySelector('#lx-ch'); const n = K.CH.filter(c => done[c.id]).length;
    box.innerHTML = curG ? `<div class="row"><b class="grow sm">${n}/${K.CH.length} · ${esc(curG.title)}</b><span class="chip" style="--c:var(--lx)">${esc(K.label)}</span></div><div class="sm" style="margin:6px 0">${esc(curG.task)}</div><div class="row"><span class="btn sm ghost" id="lx-hint">${esc(t('hint'))}</span><span class="btn sm ghost" id="lx-sol">${esc(t('solution'))}</span>${kind === 'git' ? '<span class="btn sm ghost" id="lx-rt">Try in real terminal</span>' : ''}</div><div id="lx-hv" class="mu sm" style="margin-top:6px"></div>` : `<b class="okc">${ic('check')} All ${K.CH.length} challenges done</b>`;
    if (curG) { el.querySelector('#lx-hint').onclick = () => { el.querySelector('#lx-hv').textContent = curG.hint; }; el.querySelector('#lx-sol').onclick = () => { el.querySelector('#lx-hv').innerHTML = '<code>' + esc(curG.sol).replace(/\n/g, '<br>') + '</code>'; }; const rt = el.querySelector('#lx-rt'); if (rt) rt.onclick = () => { openTerminalWith(curG.sol.split('\n').filter(Boolean).join(' && ')); el.querySelector('#lx-hv').textContent = 'Opens DataLab Terminal with the commands typed, not run. Real git differs from the simulator.'; }; }
  };
  const paint = () => { o.innerHTML = esc(simOut[kind]); el.querySelector('#lx-pr').textContent = sim().prompt(); o.scrollTop = o.scrollHeight; };
  const run = () => {
    const line = inp.value; inp.value = ''; hidx = -1; if (!line.trim()) return;
    simHist[kind].push(line);
    simOut[kind] += sim().prompt() + line + '\n';
    let r; try { r = sim().run(line); } catch (e) { r = { err: String(e && e.message || e) + '\n' }; }
    if (r.clear) simOut[kind] = ''; else if (r.out) simOut[kind] += r.out;
    if (r.err) simOut[kind] += r.err;
    if (curG) { let ok = false; try { ok = curG.check(sim(), line.trim(), r.out || '', r); } catch (e) { ok = false; }
      if (ok) { done[curG.id] = true; simOut[kind] += `\n[challenge done: ${curG.title}]\n`; ctx.toast(curG.title + ' ✓'); curG = K.CH.find(c => !done[c.id]) || null; paintCh(); } }
    persistSim(ctx, kind); paint();
  };
  paintCh(); paint();
  el.querySelector('#lx-go').onclick = run; inp.addEventListener('keydown', e => { if (e.key === 'Enter') run(); else if (e.key === 'ArrowUp') { const h = simHist[kind]; hidx = Math.min(h.length - 1, hidx + 1); inp.value = h[h.length - 1 - hidx] || ''; } });
  el.querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
    const k = b.dataset.k;
    if (k === 'up') { const h = simHist[kind]; hidx = Math.min(h.length - 1, hidx + 1); inp.value = h[h.length - 1 - hidx] || ''; }
    else inp.value += k;
    inp.focus();
  });
  el.querySelector('#lx-reset').onclick = () => { if (confirm(t('reset') + ' ' + K.label + ' lab? (your challenge ticks stay)')) { sims[kind] = K.mk(); simOut[kind] = 'Reset. Type help.\n'; simHist[kind] = []; persistSim(ctx, kind); paint(); } };
  el.querySelector('#lx-all').onclick = () => ctx.sheet(`<div class="h2">${esc(K.label)} ${esc(t('challenges'))}</div>${K.CH.map(c => `<div class="row sm"><div class="cb ${done[c.id] ? 'd' : ''}" style="--c:var(--lx)">${done[c.id] ? ic('check') : ''}</div><div class="grow"><b>${esc(c.title)}</b><div class="mu xs">${esc(c.task)}</div></div></div>`).join('')}`);
}
