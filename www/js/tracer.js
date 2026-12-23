// Step-by-step tracer UI (shared by lessons, project editor and notebook). Runs sys.settrace in the real Pyodide: REAL. Limit: 300 steps.
import { esc as E, ic } from './util.js';
import { pyRun } from './pyrun.js';
import { explainPy } from './explain.js';
import { errBox, arPy, reveal } from './errui.js';
export function traceUI(ctx, box, code, j, showExplain) {
  const lines = code.split('\n'); let k = 0; const n = j.steps.length;
  box.innerHTML = `<div class="card" style="margin-top:10px;padding:10px;background:var(--s1)"><div class="row"><b class="sm grow">Step-by-step <span class="mu xs" id="tr-n"></span></b><span class="btn sm ghost" id="tr-p">${ic('back')}</span><span class="btn sm" id="tr-nx">${ic('chev')}</span></div><div class="code mono xs" id="tr-code" style="margin-top:8px;white-space:pre;overflow-x:auto;max-height:230px;overflow-y:auto"></div><div class="lbl" style="margin-top:8px">Variables now</div><div id="tr-vars" class="mono xs" style="white-space:pre-wrap;line-height:1.6"></div><div class="lbl" style="margin-top:8px">Output so far</div><div id="tr-out" class="mono xs" style="white-space:pre-wrap"></div><div id="tr-err"></div></div>`;
  const paint = () => {
    const s = j.steps[k]; box.querySelector('#tr-n').textContent = `${k + 1}/${n}`;
    box.querySelector('#tr-code').innerHTML = lines.map((l, i) => `<div style="${i + 1 === s.line ? 'background:color-mix(in srgb,var(--nb) 25%,transparent);border-left:3px solid var(--nb);' : 'border-left:3px solid transparent;'}padding-left:6px"><span class="mu">${String(i + 1).padStart(2)} </span>${E(l) || ' '}</div>`).join('');
    const ent = Object.entries(s.vars); box.querySelector('#tr-vars').innerHTML = ent.length ? ent.map(([a, b]) => `<span class="f">${E(a)}</span> = ${E(b)}`).join('\n') : '<span class="mu">(none yet)</span>';
    box.querySelector('#tr-out').textContent = s.out || '(nothing printed yet)';
    const cur = box.querySelector('#tr-code div:nth-child(' + s.line + ')'); if (cur) cur.scrollIntoView({ block: 'nearest' });
    box.querySelector('#tr-err').innerHTML = (k === n - 1 && j.err) ? '<div class="err sm" style="margin-top:8px">The program stopped here with an error.</div>' : '';
    if (k === n - 1 && j.err) showExplain(j.err);
  };
  box.querySelector('#tr-p').onclick = () => { if (k > 0) { k--; paint(); } }; box.querySelector('#tr-nx').onclick = () => { if (k < n - 1) { k++; paint(); } };
  paint();
}
// Trace `code` (with optional project files) into `box`; errors shown as error cards in `msg`.
export async function traceInto(ctx, code, box, msg, extra = {}) {
  const showExplain = (err) => { const x = explainPy(err); msg.innerHTML = errBox({ title: x.title, why: x.why, fix: x.fix, line: x.line, raw: String(err || '').trim().split('\n').slice(-6).join('\n'), ar: arPy(x.type) }); reveal(msg.firstChild); };
  msg.textContent = 'Tracing…'; box.innerHTML = '';
  try {
    const r = await pyRun({ mode: 'trace', code, files: {}, bins: {}, reset: true, sync: false, stdin: '', ...extra }, {});
    if (r.err) { showExplain(r.err); return; }
    const j = JSON.parse(r.res[1]); msg.textContent = '';
    if (!j.steps.length && j.err) return showExplain(j.err);
    traceUI(ctx, box, code, j, showExplain); reveal(box.firstChild);
  } catch (e) { msg.textContent = e && e.stopped ? 'Stopped.' : String(e && e.message || e); }
}
