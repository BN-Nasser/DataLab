import { OFFLINE_PACK as P } from './offlinepack.js';
import { makeBridge, esc } from './util.js';
import { PY_FILES } from './pymanifest.js';
import { ALPINE_FILES } from './alpine.js';
const mb = n => (n / 1e6).toFixed(0);
export const packInstalled = () => { try { return localStorage.getItem('dl_offline_pack') === P.sha; } catch (e) { return false; } };
// chip state: real file check against the pinned list when the bridge is there, else the flag.
export const realInstalled = () => {
  try { const B = makeBridge(); if (!B.pyList) return packInstalled();
    const h = {}; B.pyList().forEach(x => { const k = x.lastIndexOf(':'); h[x.slice(0, k)] = +x.slice(k + 1); });
    return PY_FILES.every(f => h[f.name] === f.size) && ALPINE_FILES.every(f => h[f.name] === f.size);
  } catch (e) { return packInstalled(); }
};
export function offlineCardHtml() {
  const last = String(P.parts - 1).padStart(2, '0'); const on = realInstalled();
  return `<div class="card sec" id="op-card"><div class="row"><b class="grow">Offline pack (no internet needed)</b><span class="chip" id="op-chip" style="--c:${on ? 'var(--lx)' : 'var(--nb)'}">${on ? 'installed' : 'not installed'}</span></div>
  <div class="sm mu" style="line-height:1.7">Installs Python with all libraries, the Alpine Linux image and the package list, ${mb(P.size)} MB, from files on your phone. The app checks the SHA-256 so you know it is exactly the right pack.</div>
  <div class="sm" style="line-height:1.9;margin-top:6px"><b>Steps</b><br>1. Download all ${P.parts} files from the Drive folder <b>DataLab</b>: <code>${esc(P.name)}.part00</code> to <code>.part${last}</code> (all ${P.parts}, once each).<br>2. Press <b>Pick the ${P.parts} parts</b> below.<br>3. Open Downloads, select all ${P.parts} files, press Open.<br>4. Wait for <b>Checksum verified</b>.</div>
  <div class="row" style="flex-wrap:wrap;margin-top:8px"><span class="btn" id="op-pick">Pick the ${P.parts} parts</span></div>
  <div id="op-msg" class="sm" style="margin-top:6px;line-height:1.6"></div><div class="mono xs mu" id="op-sha" style="word-break:break-all">Expected SHA-256: ${P.sha}</div></div>`;
}
export function mountOfflineCard(el, ctx) {
  const B = makeBridge(); const q = s => el.querySelector(s); if (!q('#op-pick')) return;
  const msg = (h, cls) => { q('#op-msg').innerHTML = `<span class="${cls || ''}">${h}</span>`; };
  B.on('packimp', v => {
    let d = v; try { if (typeof v === 'string') d = JSON.parse(v); } catch (e) { return; } if (!q('#op-msg')) return;
    if (d.cancel) return msg('Cancelled. Nothing changed.');
    if (d.err) { q('#op-pick').style.opacity = 1; return msg('Failed: ' + esc(d.err), 'err'); }
    if (d.phase === 'join') return msg('Joining the parts: ' + mb(d.bytes) + ' of ' + mb(d.total) + ' MB');
    if (d.phase === 'unpack') return msg('Checksum verified. Installing ' + '…');
    if (d.done) { try { localStorage.setItem('dl_offline_pack', P.sha); } catch (e) { } q('#op-chip').textContent = 'installed'; q('#op-chip').style.setProperty('--c', 'var(--lx)'); msg('Checksum verified (SHA-256 matches). Installed ' + d.files + ' files. Python, all libraries and Alpine now work with no internet.', 'okc'); q('#op-sha').textContent = 'SHA-256 of what you picked: ' + d.sha; ctx.toast && ctx.toast('Offline pack installed'); }
  });
  q('#op-pick').onclick = () => { if (!B.native || !B.packImport) return msg('This works inside the Android app only.'); msg('Choose all ' + P.parts + ' files…'); B.packImport(P.sha, P.size); };
}
