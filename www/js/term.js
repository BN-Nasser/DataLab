// DataLab Terminal companion: a second app (same signing key) with real Alpine Linux: bash, zsh, fish, python3.
import { esc as E, makeBridge, toast } from './util.js';
const B = makeBridge();
export const TERM_URL = 'https://github.com/BN-Nasser/DataLab/releases/download/terminal/terminal.json';
export function terminalCardHtml() {
  if (B.store) return '';
  return `<div class="card sec" id="tm-card"><div class="lbl">Linux terminal (real)</div>
   <div class="mu xs" style="line-height:1.6">A second app, DataLab Terminal: real Alpine Linux with bash, zsh, fish, Python 3, pip, numpy, pandas, git and nano. Works offline after install (pip install and git clone need internet). BETA: not yet proven on a phone.</div>
   <div id="tm-st" class="sm" style="margin:6px 0"></div>
   <div class="row" id="tm-btns" style="flex-wrap:wrap;gap:8px"></div><div id="tm-out" class="sm" style="line-height:1.6;margin-top:6px"></div></div>`;
}
const MAN_URL = 'https://github.com/BN-Nasser/DataLab/releases/latest/download/latest.json';
let manT = null; // terminal entry from the one manifest (latest.json -> terminal), or terminal.json as fallback
export function mountTerminalCard(el, ctx) {
  if (B.store) return;
  const st = el.querySelector('#tm-st'), out = el.querySelector('#tm-out'); if (!st) return;
  const say = h => { out.innerHTML = h; };
  const btns = el.querySelector('#tm-btns');
  const paint = () => {
    const v = B.termVersion(), pend = B.termHavePending();
    let h = v ? `Installed: build ${v}.` : (B.native ? 'Not installed yet.' : 'Works inside the Android app.');
    if (manT) h += ` Latest: ${E(manT.versionName || manT.versionCode)} (build ${+manT.versionCode}).` + (+manT.versionCode > v ? ' <b>Update available.</b>' : ' Up to date.');
    st.innerHTML = h;
    const showInst = pend ? '' : 'style="display:none"';
    const can = manT && +manT.versionCode > v;
    btns.innerHTML = `<span class="btn sm" id="tm-open">Open terminal</span>` +
      (can ? `<span class="btn sm" id="tm-inst">${v ? 'Update terminal' : 'Download and install'}</span>` : `<span class="btn sm ghost" id="tm-chk">Check</span>`) +
      (pend ? `<span class="btn sm" id="tm-reinst">Install (open Android installer)</span>` : '');
    el.querySelector('#tm-open').onclick = () => { if (!B.openTerminal('')) say('Terminal app is not installed. Tap Download and install.'); };
    const c = el.querySelector('#tm-chk'); if (c) c.onclick = check;
    const ii = el.querySelector('#tm-inst'); if (ii) ii.onclick = () => { if (!B.native) return say('Install works inside the Android app, with internet.'); say('Downloading...'); B.termInstall(manT.apkUrl, manT.sha256); };
    const ri = el.querySelector('#tm-reinst'); if (ri) ri.onclick = () => { if (!B.termOpenInstaller()) say('No verified terminal file on the phone. Tap Update terminal.'); else say('Android installer opened: tap Install.'); };
  };
  const check = () => { if (!B.native || !B.fetchText) return say('Checking works inside the Android app, with internet.'); say('Checking...'); B.fetchText('termman', MAN_URL); };
  paint();
  window.addEventListener('dl-check-terminal', check);
  B.on('terminst', v => { let d; try { d = JSON.parse(v); } catch (e) { return; } if (!document.body.contains(st)) return;
    if (d.needperm) return say('Android needs your permission to install from DataLab. A settings page opened: allow it, come back, and tap again.');
    if (d.err) return say(`<span class="err">${E(d.err)}</span>`);
    if (d.done) { paint(); return say(`<span class="okc">Downloaded and verified${d.reused ? ' (used the file already on the phone)' : ''}. ${d.launched ? 'The Android installer should be open: tap Install.' : 'The installer opens when you return to DataLab.'} If you missed it, tap "Install (open Android installer)" here. The first terminal launch then downloads Python and the data packs once.</span>`); }
    say(`Downloading... ${Math.round(d.bytes / 1e6)} of ${d.total > 0 ? Math.round(d.total / 1e6) : '?'} MB`); });
  B.on('fetchtxt', v => { let d; try { d = JSON.parse(v); } catch (e) { return; } if (d.id !== 'termman') return;
    if (!d.ok) return say(`<span class="err">${E(d.err || 'Could not reach GitHub.')}</span>`);
    let j; try { j = JSON.parse(d.body); } catch (e) { return say('<span class="err">The update manifest is not valid.</span>'); }
    const t = j.terminal || (j.apkUrl && !j.versionName ? null : null);
    if (!t) return say('<span class="err">No terminal entry in the manifest.</span>');
    if (!/^https:\/\//.test(t.apkUrl || '') || !/^[0-9a-fA-F]{64}$/.test(t.sha256 || '')) return say('<span class="err">The terminal entry needs an https apkUrl and a sha256.</span>');
    manT = t; paint(); say(B.termVersion() >= +t.versionCode ? '<span class="okc">The terminal app is up to date.</span>' : 'A terminal update is available.'); });
  if (B.native && B.fetchText) setTimeout(check, 600);
}
// Opens the terminal with a command typed (not run). Used by Linux lesson buttons.
export function openTerminalWith(cmd) {
  if (!B.native) return toast('The real terminal works inside the Android app.');
  if (!B.openTerminal(cmd)) toast(B.store ? 'The DataLab Terminal app is not part of this build.' : 'Install DataLab Terminal first: Settings > Linux terminal.');
}

// Opens DataLab Terminal logged in to a chosen system ('ubuntu' or 'alpine'). Needs Terminal 0.5 or newer; older builds just open.
export function openTerminalIn(distro) {
  if (!B.native) return toast('The real terminal works inside the Android app.');
  const ok = (typeof B.openTerminalIn === 'function' && B.openTerminalIn(distro, '')) || B.openTerminal('');
  if (!ok) toast(B.store ? 'The DataLab Terminal app is not part of this build.' : 'Install DataLab Terminal first: Settings > Updates.');
}
