// Project terminal: a shell over the REAL files of the current project (folders, text files). Shell commands are a SIMULATED subset (same engine as the Linux Lab); `python`, `pip` and the file changes are REAL (Pyodide + your project files).
import { Shell } from './shell.js';
import { pyRun } from './pyrun.js';
import { checkJson, checkYaml, parseYaml, toYaml } from './yamlmini.js';
const KEEP = '.keep';
export function treeFromFiles(files) {
  const d = () => ({ t: 'd', m: 0o755, o: 'user', g: 'user', c: {} }), f = txt => ({ t: 'f', m: 0o644, o: 'user', g: 'user', d: txt });
  const root = d(); root.c.home = d(); root.c.home.c.user = d(); const proj = d(); root.c.home.c.user.c.project = proj;
  for (const [p, txt] of Object.entries(files)) {
    const parts = p.split('/').filter(Boolean); let n = proj;
    parts.forEach((s, i) => { if (i === parts.length - 1) { if (s !== KEEP) n.c[s] = f(txt); } else { n.c[s] = n.c[s] && n.c[s].t === 'd' ? n.c[s] : d(); n = n.c[s]; } });
  }
  root.c.tmp = d(); return root;
}
export function filesFromTree(proj, extraKeep = true) {
  const out = {}; const walk = (n, pre) => { const ks = Object.keys(n.c); if (!ks.length && pre && extraKeep) out[pre + KEEP] = ''; for (const k of ks) { const c = n.c[k]; if (c.t === 'd') walk(c, pre + k + '/'); else out[pre + k] = c.d; } }; walk(proj, ''); return out;
}
const T = {}; // per project terminal state
const HELP = `Project terminal. Your project files are here (folders and text files).
Shell: ls cd pwd cat head tail wc grep find sort uniq cut sed awk tr mkdir touch rm cp mv echo (>, >>, |), tree
python file.py [args] | python -c "code"   REAL Python 3.12 (Pyodide)
pip install NAME | pip list                 REAL pip (needs internet to install)
json check|fmt FILE     yaml check FILE     yaml json FILE     json yaml FILE
edit FILE    open FILE in the editor (Files tab)
Not here: apt, systemd, network tools, vim/nano. Real Alpine Linux is in the Linux tab.`;
function treeStr(n, pre = '') { const ks = Object.keys(n.c).filter(k => k !== KEEP).sort(); return ks.map((k, i) => { const last = i === ks.length - 1; const c = n.c[k]; return pre + (last ? '└── ' : '├── ') + k + (c.t === 'd' ? '/' : '') + (c.t === 'd' ? '\n' + treeStr(c, pre + (last ? '    ' : '│   ')) : '') ; }).join('\n').replace(/\n+$/, ''); }
export function viewTerm(ctx, body, H) {
  const { esc, ic } = ctx; const pr = H.pr();
  const loadHist = () => { try { const h = JSON.parse(localStorage.getItem('dl_thist:' + pr.id) || '[]'); return Array.isArray(h) ? h.slice(-100) : []; } catch (e) { return []; } };
  const S = T[pr.id] = T[pr.id] || { sh: null, out: 'Project terminal. Type help.\n', hist: loadHist(), hi: -1 };
  const mk = () => { const sh = new Shell(treeFromFiles(pr.files)); sh.cwd = ['home', 'user', 'project']; sh.env.HOME = '/home/user'; sh.cwd = S.cwd || ['home', 'user', 'project']; S.sh = sh; };
  if (!S.sh) mk();
  body.innerHTML = `<div class="card sec" style="padding:12px"><div class="row"><b class="grow sm">Terminal · project "${esc(pr.name)}"</b><span class="chip badge-real">REAL files + Python</span></div>
  <div class="termbox" id="tm-out" style="height:300px;font-size:11.5px"></div>
  <div class="row" style="margin-top:6px"><span class="mono mu xs" id="tm-pr"></span><input class="inp mono" id="tm-in" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" style="flex:1"><span class="btn sm" id="tm-go">${ic('run')}</span></div>
  <div class="keys">${['|', '>', '~/', '-', '*', '.', '/', 'Tab'].map(k => `<span data-k="${k}">${k}</span>`).join('')}<span data-k="up">${ic('up')}</span></div>
  <div class="mu xs" style="line-height:1.6;margin-top:6px">Shell commands are a simulated subset. Files, <code>python</code> and <code>pip</code> are real. Type <code>help</code>.</div></div>`;
  const $ = s => body.querySelector(s), o = $('#tm-out'), inp = $('#tm-in');
  const proj = () => S.sh.node(['home', 'user', 'project']);
  // output streams in many small chunks during a Python run; rebuild the DOM at most
  // once per frame instead of one 30k-char textContent write per chunk (A23 freeze risk)
  let paintRaf = 0;
  const paintNow = () => { o.textContent = S.out; $('#tm-pr').textContent = S.sh.prompt().replace('user@lab', 'project'); o.scrollTop = o.scrollHeight; };
  const paint = () => { if (paintRaf) return; paintRaf = requestAnimationFrame(() => { paintRaf = 0; paintNow(); }); };
  const sync = () => { const nf = filesFromTree(proj()); const old = pr.files; const same = Object.keys(nf).length === Object.keys(old).length && Object.keys(nf).every(k => old[k] === nf[k]); if (!same) { for (const k of Object.keys(old)) if (k.endsWith('/' + KEEP) && !(k in nf) ) { } pr.files = nf; if (!(pr.main in pr.files)) pr.main = Object.keys(nf).find(n => n.endsWith('.py')) || pr.main; ctx.save(); } S.cwd = S.sh.cwd.slice(); };
  const reload = () => { const c = S.sh.cwd.slice(); mk(); S.sh.cwd = c; if (!S.sh.node(c)) S.sh.cwd = ['home', 'user', 'project']; };
  const out = s => { S.out += s; if (S.out.length > 30000) S.out = S.out.slice(-22000); paint(); };
  const fileText = p => { const n = S.sh.node(S.sh.resolve(p)); return n && n.t === 'f' ? n.d : null; };
  const rel = p => { const parts = S.sh.resolve(p); const base = ['home', 'user', 'project']; return parts.slice(0, 3).join('/') === base.join('/') ? parts.slice(3).join('/') : null; };
  let busy = false;
  const runPy = async (args, code) => {
    if (busy) return out('Python is still running.\n'); busy = true;
    try {
      const bins = await H.loadBins(); const o2 = []; const stdout = (s, e) => out(s);
      const opts = code != null ? { mode: 'cell', code, files: pr.files, bins } : { mode: 'file', path: args[0], files: pr.files, bins, code: '', argv: args };
      out('(starting Python…)\n'); const r = await pyRun(H.execOpts(opts), { onOut: stdout });
      if (r.err) out(r.err.replace(/\n?$/, '\n')); if (r.res && r.res[0] !== 'html') out(String(r.res[1]).replace(/\n?$/, '\n'));
      if (r.figs && r.figs.length) out('[figure created: run it in a Notebook cell to see it]\n');
      await H.applySync(r.out); reload();
    } catch (e) { out((e && e.stopped ? 'Stopped.' : String(e && e.message || e)) + '\n'); }
    busy = false; paint();
  };
  const runPip = async (a) => {
    if (a[0] === 'list' || a[0] === 'freeze') { try { const r = await pyRun({ mode: 'pip', action: 'list', code: '', files: {} }, {}); const j = JSON.parse(r.res); out((Array.isArray(j) ? j : Object.entries(j)).map(x => Array.isArray(x) ? x.join(' ') : x).join('\n') + '\n'); } catch (e) { out('pip list failed: ' + (e.message || e) + '\n'); } return; }
    if (a[0] !== 'install' || a.length < 2) return out('usage: pip install NAME [NAME...] | pip list\n');
    const names = a.slice(1).filter(x => !x.startsWith('-')); out('Installing ' + names.join(', ') + ' (needs internet unless bundled)…\n');
    try { const r = await pyRun({ mode: 'pip', action: 'install', names, code: '', files: {} }, { onOut: s => out(s) }); if (r.err) throw new Error(r.err); const j = JSON.parse(r.res); j.done.forEach(([n, w]) => out('Successfully installed ' + n + ' (' + w + ')\n')); j.failed.forEach(([n, e]) => out('ERROR ' + n + ': ' + e + '\n')); const st = ctx.state.pipSaved = ctx.state.pipSaved || []; j.done.forEach(([n]) => { if (!st.includes(n)) st.push(n); }); ctx.save(); } catch (e) { out('pip failed: ' + (e.message || e) + '\n'); }
  };
  const special = async line => {
    const m = /^(\S+)\s*(.*)$/.exec(line.trim()); if (!m) return false; const cmd = m[1]; const rest = m[2];
    const args = rest.match(/"[^"]*"|'[^']*'|\S+/g) || []; const unq = s => s.replace(/^["']|["']$/g, '');
    if (cmd === 'help') { out(HELP + '\n'); return true; }
    if (cmd === 'tree') { out('.\n' + treeStr(S.sh.node(S.sh.cwd)) + '\n'); return true; }
    if (cmd === 'clear') { S.out = ''; paint(); return true; }
    if (cmd === 'python' || cmd === 'python3') { if (args[0] === '-c') await runPy(null, unq(args.slice(1).join(' '))); else if (!args.length) out('Interactive python is in the Console tab. Use: python file.py\n'); else { const r = rel(unq(args[0])); if (r === null || fileText(unq(args[0])) === null) out('python: can\'t open file \'' + unq(args[0]) + '\' (is it in the project?)\n'); else await runPy([r, ...args.slice(1).map(unq)]); } return true; }
    if (cmd === 'pip' || cmd === 'pip3') { await runPip(args.map(unq)); return true; }
    if (cmd === 'edit' || cmd === 'nano' || cmd === 'vim' || cmd === 'code') { const r = args[0] ? rel(unq(args[0])) : null; if (r === null) return out('usage: edit FILE (a file inside the project)\n'), true; if (fileText(unq(args[0])) === null) { const w = S.sh.run('touch ' + args[0]); sync(); } H.open(r); return true; }
    if (cmd === 'json' || cmd === 'yaml') {
      const sub = args[0], f = args[1] ? unq(args[1]) : null; const txt = f ? fileText(f) : null;
      if (!sub || !f) { out('usage: json check|fmt|yaml FILE   yaml check|json FILE\n'); return true; }
      if (txt === null) { out(f + ': no such file\n'); return true; }
      if (cmd === 'json') {
        const c = checkJson(txt); if (sub === 'check') out(c.ok ? f + ': valid JSON\n' : f + ': INVALID JSON, ' + c.msg + '\n');
        else if (!c.ok) out(f + ': INVALID JSON, ' + c.msg + '\n');
        else if (sub === 'fmt') { S.sh.run('echo -n > ' + f); const n = S.sh.node(S.sh.resolve(f)); n.d = JSON.stringify(JSON.parse(txt), null, 2) + '\n'; sync(); out(f + ': formatted\n'); }
        else if (sub === 'yaml') { out(toYaml(JSON.parse(txt)) + '\n'); } else out('json: unknown action ' + sub + '\n');
      } else {
        const c = checkYaml(txt); if (sub === 'check') out(c.ok ? f + ': valid YAML (common subset checked)\n' : f + ': INVALID YAML, ' + c.msg + '\n');
        else if (!c.ok) out(f + ': INVALID YAML, ' + c.msg + '\n'); else if (sub === 'json') out(JSON.stringify(parseYaml(txt), null, 2) + '\n'); else out('yaml: unknown action ' + sub + '\n');
      }
      return true;
    }
    return false;
  };
  const go = async () => {
    const line = inp.value; inp.value = ''; S.hi = -1; if (!line.trim()) return;
    S.hist.push(line); if (S.hist.length > 100) S.hist.splice(0, S.hist.length - 100); try { localStorage.setItem('dl_thist:' + pr.id, JSON.stringify(S.hist)); } catch (e) { } out(S.sh.prompt().replace('user@lab', 'project') + line + '\n');
    if (await special(line)) { sync(); paint(); return; }
    const r = S.sh.run(line); if (r.out && r.out.includes('\f')) S.out = ''; else out((r.out || '') + (r.err || '')); sync(); paint();
  };
  paint();
  $('#tm-go').onclick = go; inp.addEventListener('keydown', e => { if (e.key === 'Enter') go(); else if (e.key === 'ArrowUp' && S.hist.length) { S.hi = Math.min(S.hist.length - 1, S.hi + 1); inp.value = S.hist[S.hist.length - 1 - S.hi]; } else if (e.key === 'ArrowDown' && S.hist.length) { S.hi = Math.max(-1, S.hi - 1); inp.value = S.hi < 0 ? '' : S.hist[S.hist.length - 1 - S.hi]; } });
  body.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const k = b.dataset.k; if (k === 'up') { if (S.hist.length) { S.hi = Math.min(S.hist.length - 1, S.hi + 1); inp.value = S.hist[S.hist.length - 1 - S.hi]; } } else if (k === 'Tab') { const mm = /(\S*)$/.exec(inp.value)[1]; const ix = mm.lastIndexOf('/'); const dir = ix >= 0 ? mm.slice(0, ix + 1) : ''; const pre = mm.slice(ix + 1); const dn = S.sh.node(S.sh.resolve(dir || '.')); if (dn && dn.t === 'd') { const c = Object.keys(dn.c).filter(x => x.startsWith(pre)); if (c.length === 1) inp.value = inp.value.slice(0, inp.value.length - mm.length) + dir + c[0] + (dn.c[c[0]].t === 'd' ? '/' : ''); } } else inp.value += k; inp.focus(); });
}
