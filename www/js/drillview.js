// Python / NumPy / pandas drills: one exercise each, checked in the real Pyodide (REAL). Progress is saved with the lessons.
import { DRILLS as PYD0 } from './drills.js';
import { DRILLS_LANG } from './drills_lang.js';
const PYD = [...PYD0, ...DRILLS_LANG];
import { SQLDRILLS } from './sqldrills.js';
import { pyExercise, sqlExercise, exDone } from './learn.js';
import { esc as E } from './util.js';
let deck = '', open = null;
export function viewDrills(ctx, body, kind = 'py') {
  const DRILLS = kind === 'sql' ? SQLDRILLS.map(x => ({ ...x, deck: x.deck })) : PYD; const sq = kind === 'sql';
  const decks = [...new Set(DRILLS.map(x => x.deck))];
  const list = DRILLS.filter(x => !deck || x.deck === deck); const done = DRILLS.filter(x => exDone(ctx, x.id)).length;
  body.innerHTML = `<div class="card sec"><div class="row"><span class="chip badge-real">${sq ? 'REAL · runs on the real sample databases' : 'REAL · runs in Pyodide'}</span><span class="grow"></span><b>${done}/${DRILLS.length}</b></div><div class="mu xs" style="margin-top:6px">Short practice problems. ${sq ? 'Write the query, Run, then Check: your result must match the expected one. Each has a hint and a full solution. Works offline.' : 'Write the code, Run, then Check. Each one has a hint and a full solution. Python needs its one-time pack on the phone.'}</div>
  <div class="chips" style="margin-top:8px"><span class="chip" data-dk="" style="--c:${!deck ? 'var(--nb)' : 'var(--mu)'}">All ${DRILLS.length}</span>${decks.map(d => `<span class="chip" data-dk="${E(d)}" style="--c:${deck === d ? 'var(--nb)' : 'var(--mu)'}">${E(d)} ${DRILLS.filter(x => x.deck === d && exDone(ctx, x.id)).length}/${DRILLS.filter(x => x.deck === d).length}</span>`).join('')}</div></div>
  <div id="dr-list">${list.map(x => `<div class="card row" data-dr="${x.id}" style="padding:12px;cursor:pointer;margin-top:8px"><div class="cb ${exDone(ctx, x.id) ? 'd' : ''}" style="--c:var(--nb)">${exDone(ctx, x.id) ? ctx.ic('check') : ''}</div><div class="grow sm"><b>${E(x.title)}</b><div class="mu xs">${E(x.deck)}</div></div>${ctx.ic('chev')}</div>`).join('')}</div><div id="dr-ex"></div>`;
  body.querySelectorAll('[data-dk]').forEach(c => c.onclick = () => { deck = c.dataset.dk; open = null; viewDrills(ctx, body); });
  const show = id => {
    const x = DRILLS.find(y => y.id === id); open = id; const box = body.querySelector('#dr-ex'); box.innerHTML = '';
    const head = document.createElement('div'); head.className = 'row'; head.style.marginTop = '14px'; head.innerHTML = `<b class="grow">${E(x.title)}</b><span class="btn sm ghost" id="dr-close">Close</span>`; box.appendChild(head);
    box.appendChild((sq ? sqlExercise : pyExercise)(ctx, { step: x.id, ex: [x] }, x, 0, () => { })); head.querySelector('#dr-close').onclick = () => { open = null; viewDrills(ctx, body, kind); };
    box.scrollIntoView({ block: 'start' });
  };
  body.querySelectorAll('[data-dr]').forEach(c => c.onclick = () => show(c.dataset.dr));
  if (open && list.some(x => x.id === open)) show(open);
}
