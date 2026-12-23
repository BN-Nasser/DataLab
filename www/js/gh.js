// GitHub tools. REAL calls to api.github.com made by the Android side with YOUR token (stored encrypted, never shown to this page).
// Locked to the BN-Nasser account. Every change needs your tap on a confirm screen that shows exactly what will happen.
import { esc as E, ic, sheet, toast, makeBridge } from './util.js';
const B = makeBridge(); let seq = 0; const waits = {};
B.on('gh', v => { let d; try { d = JSON.parse(v); } catch (e) { return; } const w = waits[d.id]; if (w) { delete waits[d.id]; w(d); } });
function call(method, path, body) {
  return new Promise(ok => { const id = 'g' + (++seq); waits[id] = d => { let j = null; try { j = JSON.parse(d.body); } catch (e) { } ok({ status: d.status, json: j, text: d.body }); }; B.ghCall(id, method, path, body ? JSON.stringify(body) : ''); });
}
const err = r => r.status < 0 ? r.text : `GitHub said ${r.status}: ${(r.json && r.json.message) || r.text.slice(0, 120)}`;
const b64 = s => { const by = new TextEncoder().encode(s); let x = ''; by.forEach(c => x += String.fromCharCode(c)); return btoa(x); };
const confirmSheet = (title, lines, go) => sheet(`<h3>${E(title)}</h3><div class="sm" style="line-height:1.6;margin:8px 0">${lines.map(l => `<div>${l}</div>`).join('')}</div><div class="mu xs">Account: BN-Nasser. Nothing happens until you tap Confirm.</div><div class="row" style="margin-top:12px"><span class="btn" id="gc-ok">Confirm</span><span class="btn ghost" id="gc-no">Cancel</span></div>`, (r, close) => { r.querySelector('#gc-no').onclick = close; r.querySelector('#gc-ok').onclick = () => { close(); go(); }; });
export function openGithub() {
  if (!B.native || !B.ghCall) { toast('GitHub tools work inside the Android app (needs your token in Settings)'); return; }
  sheet(`<h3>GitHub (BN-Nasser)</h3><div class="mu xs" style="margin-bottom:8px">REAL GitHub calls. Token from Settings, handled on the Android side only.</div>
  <div class="row" style="flex-wrap:wrap"><span class="btn sm" id="gh-v">Check account</span><span class="btn sm" id="gh-l">My repos</span><span class="btn sm" id="gh-c">New repo</span><span class="btn sm" id="gh-p">Push a file</span></div>
  <div id="gh-out" class="sm" style="margin-top:10px;max-height:46vh;overflow:auto;line-height:1.6"></div>`, root => {
    const out = root.querySelector('#gh-out'); const say = h => { out.innerHTML = h; };
    root.querySelector('#gh-v').onclick = async () => { say('Checking…'); const r = await call('GET', '/user'); if (r.status !== 200) return say(`<span class="err">${E(err(r))}</span>`); const ok = (r.json.login || '').toLowerCase() === 'bn-nasser'; say(ok ? `<span class="okc">Signed in as ${E(r.json.login)}.</span> Public repos: ${r.json.public_repos}.` : `<span class="err">This token belongs to ${E(r.json.login)}, not BN-Nasser. Mutating actions are blocked.</span>`); };
    root.querySelector('#gh-l').onclick = async () => { say('Loading…'); const r = await call('GET', '/user/repos?per_page=40&sort=updated'); if (r.status !== 200) return say(`<span class="err">${E(err(r))}</span>`); say(r.json.length ? r.json.map(x => `<div class="row"><b class="grow">${E(x.name)}</b><span class="mu xs">${x.private ? 'private' : 'public'}</span></div>`).join('') : 'No repos yet.'); };
    root.querySelector('#gh-c').onclick = () => {
      say(`<input class="inp" id="n-name" placeholder="repo name (letters, digits, - _ .)" autocapitalize="off"><input class="inp" id="n-desc" placeholder="description (optional)" style="margin-top:6px"><label class="row sm" style="margin-top:6px"><input type="checkbox" id="n-pub"> Make it public (default is private)</label><label class="row sm"><input type="checkbox" id="n-rd" checked> Add a README</label><div style="margin-top:8px"><span class="btn sm" id="n-go">Review</span></div>`);
      out.querySelector('#n-go').onclick = () => {
        const name = out.querySelector('#n-name').value.trim(), desc = out.querySelector('#n-desc').value.trim(), pub = out.querySelector('#n-pub').checked, rd = out.querySelector('#n-rd').checked;
        if (!/^[A-Za-z0-9._-]{1,100}$/.test(name)) return toast('Use letters, digits, - _ . only');
        confirmSheet('Create repository', [`Name: <b>${E(name)}</b>`, `Visibility: <b>${pub ? 'PUBLIC (anyone can see it)' : 'private'}</b>`, `README: ${rd ? 'yes' : 'no'}`, desc ? `Description: ${E(desc)}` : ''].filter(Boolean), async () => {
          say('Creating…'); const r = await call('POST', '/user/repos', { name, description: desc, private: !pub, auto_init: rd }); say(r.status === 201 ? `<span class="okc">Created ${E(r.json.full_name)}.</span>` : `<span class="err">${E(err(r))}</span>`);
        });
      };
    };
    root.querySelector('#gh-p').onclick = () => {
      say(`<input class="inp" id="p-repo" placeholder="repo name" autocapitalize="off"><input class="inp" id="p-path" placeholder="file path, e.g. notes/day1.md" style="margin-top:6px" autocapitalize="off"><textarea class="inp mono" id="p-body" rows="6" placeholder="file content" style="margin-top:6px"></textarea><input class="inp" id="p-msg" placeholder="commit message" style="margin-top:6px"><div style="margin-top:8px"><span class="btn sm" id="p-go">Review</span></div>`);
      out.querySelector('#p-go').onclick = () => {
        const repo = out.querySelector('#p-repo').value.trim(), path = out.querySelector('#p-path').value.trim().replace(/^\/+/, ''), body = out.querySelector('#p-body').value, msg = out.querySelector('#p-msg').value.trim() || 'Update from DataLab Mobile';
        if (!/^[A-Za-z0-9._-]{1,100}$/.test(repo) || !path || path.includes('..') || path.includes('//')) return toast('Check the repo name and path');
        confirmSheet('Push a file', [`Repo: <b>BN-Nasser/${E(repo)}</b>`, `Path: <b>${E(path)}</b> (${body.length} characters)`, `Commit message: ${E(msg)}`, 'If the file exists it will be replaced by a new commit.'], async () => {
          say('Pushing…'); const url = `/repos/BN-Nasser/${repo}/contents/${path.split('/').map(encodeURIComponent).join('/')}`;
          const g = await call('GET', url); const payload = { message: msg, content: b64(body) }; if (g.status === 200 && g.json && g.json.sha) payload.sha = g.json.sha; else if (g.status !== 404) return say(`<span class="err">${E(err(g))}</span>`);
          const r = await call('PUT', url, payload); say(r.status === 200 || r.status === 201 ? `<span class="okc">Pushed.</span> ${E((r.json.content && r.json.content.html_url) || '')}` : `<span class="err">${E(err(r))}</span>`);
        });
      };
    };
  });
}
