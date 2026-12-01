// Core data layer: key-value storage, state, template merge, progress, backup format.
// Pure logic (no DOM) so it can be tested in Node.

export const APP_VERSION = '2.9.22';
export const SCHEMA_VERSION = 1;

// ---------- KV storage (IndexedDB in the app, Map in tests) ----------
export function openKV() {
  if (typeof indexedDB === 'undefined') {
    const m = new Map();
    return Promise.resolve({
      get: async k => (m.has(k) ? JSON.parse(m.get(k)) : undefined),
      set: async (k, v) => { m.set(k, JSON.stringify(v)); },
      del: async k => { m.delete(k); },
      keys: async () => [...m.keys()],
      raw: m,
    });
  }
  return new Promise((res, rej) => {
    const rq = indexedDB.open('datalab', 1);
    rq.onupgradeneeded = () => rq.result.createObjectStore('kv');
    rq.onerror = () => rej(rq.error);
    rq.onsuccess = () => {
      const db = rq.result;
      const tx = (mode, fn) => new Promise((ok, no) => {
        const t = db.transaction('kv', mode); const st = t.objectStore('kv'); const r = fn(st);
        t.oncomplete = () => ok(r && r.result); t.onerror = () => no(t.error);
      });
      res({
        get: k => tx('readonly', s => s.get(k)),
        set: (k, v) => tx('readwrite', s => s.put(v, k)),
        del: k => tx('readwrite', s => s.delete(k)),
        keys: () => tx('readonly', s => s.getAllKeys()),
      });
    };
  });
}

// ---------- ids ----------
let _c = 0;
export function uid(p = 'u') { _c++; return p + '_' + Date.now().toString(36) + _c.toString(36) + Math.random().toString(36).slice(2, 6); }

// ---------- state ----------
export function newState() {
  return {
    format: 'datalab-state', schemaVersion: SCHEMA_VERSION, createdAt: new Date().toISOString(),
    settings: { lang: 'en', glow: 'soft', armyFilter: false, mode: 'setup', github: { account: 'BN-Nasser' }, backupFolder: false, autoBackup: true },
    areas: {},            // areaId -> area (see mergeArea)
    rotation: null,       // filled from template
    notes: [],            // quick notes
    queries: [],          // saved SQL queries
    history: [],          // sql history
    recent: [],           // recently touched step refs
    lab: {},              // linux lab progress {challengeId: true}
    sqlProgress: {},      // exercise id -> true
    datasets: [],         // catalog (binary blobs live in kv under 'ds:<id>')
    sandbox: null,        // linux sandbox snapshot
    meta: { lastTemplateVersion: 0, lastBackupAt: null },
  };
}

// Migrations: array index = from version. Each takes a state and returns the next-version state.
export const MIGRATIONS = [
  // 0 -> 1 : state created before versioning (nothing shipped yet, kept for the pattern)
  s => { s.schemaVersion = 1; return s; },
];

export function migrate(state) {
  let s = JSON.parse(JSON.stringify(state));
  let v = s.schemaVersion || 0;
  if (v > SCHEMA_VERSION) throw new Error('State is from a newer app version (' + v + '). Update the app first.');
  while (v < SCHEMA_VERSION) {
    s = MIGRATIONS[v](s); v++; s.schemaVersion = v;
  }
  const base = newState();
  for (const k of Object.keys(base)) if (!(k in s)) s[k] = base[k];
  return s;
}

// ---------- template merge ----------
// Template area: {id,name,icon,color,tver,modules:[{id,title,steps:[{id,title,army?,link?}]}]}
// User area:     {id,name,icon,color,tver,modules:[{id,title,tpl:true,edited?,steps:[{id,title,state,note,army,links,proof,tpl,edited,pending?}]}],
//                 deleted:{modules:[],steps:[]}}
export function areaFromTemplate(t) {
  const a = { id: t.id, name: t.name, icon: t.icon, color: t.color, tver: 0, modules: [], deleted: { modules: [], steps: [] }, custom: !!t.custom };
  return mergeArea(a, t).area;
}

function mkStep(ts) {
  return { id: ts.id, title: ts.title, state: 'todo', note: '', army: !!ts.army, links: ts.links ? ts.links.slice() : [], proof: '', tpl: true, edited: false, t0: ts.title, d: ts.d || '', est: ts.est == null ? null : ts.est, hours: null, mode: ts.mode || '', res: ts.res ? JSON.parse(JSON.stringify(ts.res)) : [] };
}

export function mergeArea(user, tpl) {
  const area = JSON.parse(JSON.stringify(user));
  const rep = { newModules: [], newSteps: [], updated: [], pending: [] };
  area.name = area.name || tpl.name; area.icon = area.icon || tpl.icon; area.color = area.color || tpl.color;
  area.deleted = area.deleted || { modules: [], steps: [] };
  const delM = new Set(area.deleted.modules), delS = new Set(area.deleted.steps);
  let lastIdx = -1;
  for (const tm of tpl.modules) {
    if (delM.has(tm.id)) continue;
    let um = area.modules.find(m => m.id === tm.id);
    if (!um) {
      um = { id: tm.id, title: tm.title, tpl: true, edited: false, steps: [] };
      area.modules.splice(lastIdx + 1, 0, um);
      rep.newModules.push(tm.id);
    } else if (!um.edited && um.title !== tm.title) { um.title = tm.title; rep.updated.push(tm.id); }
    for (const k of ['goal', 'dates', 'deliverable']) { if ((um[k] || '') !== (tm[k] || '')) { um[k] = tm[k] || ''; if (um.id === tm.id && !rep.newModules.includes(tm.id) && !rep.updated.includes(tm.id)) rep.updated.push(tm.id); } }
    lastIdx = area.modules.indexOf(um);
    let lastS = -1;
    for (const ts of tm.steps) {
      if (delS.has(ts.id)) continue;
      // a step may have been moved to another module by the user: find it anywhere in the area
      let us = null, owner = null;
      for (const m of area.modules) { const f = m.steps.find(x => x.id === ts.id); if (f) { us = f; owner = m; break; } }
      if (!us) {
        us = mkStep(ts);
        um.steps.splice(lastS + 1, 0, us);
        rep.newSteps.push(ts.id);
      } else {
        us.res = ts.res ? JSON.parse(JSON.stringify(ts.res)) : [];
        if ((us.d || '') !== (ts.d || '') || (us.est ?? null) !== (ts.est ?? null) || (us.mode || '') !== (ts.mode || '')) { us.d = ts.d || ''; us.est = ts.est ?? null; us.mode = ts.mode || ''; if (!rep.updated.includes(ts.id)) rep.updated.push(ts.id); }
        if (!us.edited) {
          if (us.title !== ts.title || us.army !== !!ts.army) { us.title = ts.title; us.army = !!ts.army; us.t0 = ts.title; rep.updated.push(ts.id); }
        } else if (us.t0 !== ts.title) {
          us.pending = { title: ts.title, army: !!ts.army };   // user decides
          rep.pending.push(ts.id);
        }
      }
      if (owner === um || !owner) lastS = um.steps.indexOf(us);
    }
  }
  if (tpl.view) area.view = JSON.parse(JSON.stringify(tpl.view));
  area.tver = tpl.tver;
  return { area, report: rep };
}

export function mergeAll(state, templates) {
  const s = JSON.parse(JSON.stringify(state));
  const report = {};
  for (const t of templates) {
    const cur = s.areas[t.id] || { id: t.id, name: t.name, icon: t.icon, color: t.color, tver: 0, modules: [], deleted: { modules: [], steps: [] } };
    const r = mergeArea(cur, t);
    s.areas[t.id] = r.area; report[t.id] = r.report;
  }
  return { state: s, report };
}

export function acceptPending(step) { if (step.pending) { step.title = step.pending.title; step.army = step.pending.army; step.t0 = step.pending.title; step.edited = false; delete step.pending; } }
export function dismissPending(step) { if (step.pending) { step.t0 = step.pending.title; delete step.pending; } }

// ---------- progress ----------
export function moduleProgress(m) {
  let done = 0, counted = 0, skipped = 0, doing = 0;
  for (const s of m.steps) { if (s.state === 'skipped') { skipped++; continue; } counted++; if (s.state === 'done') done++; if (s.state === 'doing') doing++; }
  return { done, counted, left: counted - done, skipped, doing, pct: counted ? Math.round(done * 100 / counted) : 0 };
}
export function areaProgress(a, armyOnly = false) {
  let done = 0, counted = 0, skipped = 0;
  for (const m of a.modules) for (const s of m.steps) {
    if (armyOnly && !s.army) continue;
    if (s.state === 'skipped') { skipped++; continue; }
    counted++; if (s.state === 'done') done++;
  }
  return { done, counted, left: counted - done, skipped, modules: a.modules.length, pct: counted ? Math.round(done * 100 / counted) : 0 };
}

// ---------- editing helpers (all return nothing, mutate area) ----------
export function findStep(area, id) {
  for (const m of area.modules) { const i = m.steps.findIndex(s => s.id === id); if (i >= 0) return { m, i, s: m.steps[i] }; }
  return null;
}
export function addStep(area, modId, title, afterId) {
  const m = area.modules.find(x => x.id === modId); if (!m) return null;
  const s = { id: uid('s'), title, state: 'todo', note: '', army: false, links: [], proof: '', tpl: false, edited: false };
  const i = afterId ? m.steps.findIndex(x => x.id === afterId) : -1;
  m.steps.splice(i + 1, 0, s); return s;
}
export function addModule(area, title) { const m = { id: uid('m'), title, tpl: false, edited: false, steps: [] }; area.modules.push(m); return m; }
export function deleteStep(area, id) { const f = findStep(area, id); if (!f) return; f.m.steps.splice(f.i, 1); if (f.s.tpl) area.deleted.steps.push(id); }
export function deleteModule(area, id) {
  const i = area.modules.findIndex(m => m.id === id); if (i < 0) return; const m = area.modules[i];
  if (m.tpl) { area.deleted.modules.push(id); for (const s of m.steps) if (s.tpl) area.deleted.steps.push(s.id); }
  area.modules.splice(i, 1);
}
export function editStep(area, id, patch) { const f = findStep(area, id); if (!f) return; Object.assign(f.s, patch); if ('state' in patch) { if (patch.state === 'done') f.s.at = f.s.at || Date.now(); else delete f.s.at; } if ('title' in patch || 'army' in patch) f.s.edited = true; }
export function moveStep(area, id, toModId, toIndex) {
  const f = findStep(area, id); const tm = area.modules.find(m => m.id === toModId); if (!f || !tm) return;
  f.m.steps.splice(f.i, 1); const idx = Math.max(0, Math.min(toIndex ?? tm.steps.length, tm.steps.length)); tm.steps.splice(idx, 0, f.s);
}
export function moveModule(area, id, delta) {
  const i = area.modules.findIndex(m => m.id === id); const j = i + delta; if (i < 0 || j < 0 || j >= area.modules.length) return;
  const [m] = area.modules.splice(i, 1); area.modules.splice(j, 0, m);
}
export function splitStep(area, id, titles) {
  const f = findStep(area, id); if (!f) return; const out = titles.map(t => ({ ...f.s, id: uid('s'), title: t, tpl: false, edited: false, state: 'todo', links: [], pending: undefined }));
  const orig = f.s;
  if (orig.tpl) area.deleted.steps.push(orig.id);
  f.m.steps.splice(f.i, 1, ...out); return out;
}
export function duplicateStep(area, id) { const f = findStep(area, id); if (!f) return; const c = { ...f.s, id: uid('s'), tpl: false, edited: false, state: 'todo', t0: undefined }; f.m.steps.splice(f.i + 1, 0, c); return c; }
export function restoreModuleTemplate(area, tpl, modId) {
  area.deleted.modules = area.deleted.modules.filter(x => x !== modId);
  const tm = tpl.modules.find(m => m.id === modId); if (!tm) return;
  area.deleted.steps = area.deleted.steps.filter(x => !tm.steps.some(s => s.id === x));
  const u = area.modules.find(m => m.id === modId);
  if (u) { u.title = tm.title; u.edited = false; }
  return mergeArea(area, tpl);   // caller assigns .area
}

// ---------- checksum + backup format ----------
export function checksum(str) { // FNV-1a 32
  let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
}
export function makeBackup(state, extra = {}) {
  const payload = JSON.stringify({ state, extra });
  const prog = Object.values(state.areas).reduce((a, ar) => { const p = areaProgress(ar); a.done += p.done; a.counted += p.counted; return a; }, { done: 0, counted: 0 });
  return JSON.stringify({
    format: 'datalab-backup', schemaVersion: state.schemaVersion, appVersion: APP_VERSION, createdAt: new Date().toISOString(),
    summary: { areas: Object.keys(state.areas).length, stepsDone: prog.done, stepsTotal: prog.counted, notes: state.notes.length, queries: state.queries.length, datasets: state.datasets.length },
    checksum: checksum(payload), payload,
  });
}
export function parseBackup(text) {
  let b; try { b = JSON.parse(text); } catch (e) { throw new Error('Not a valid backup file (cannot read JSON).'); }
  if (b.format !== 'datalab-backup') throw new Error('This file is not a DataLab backup.');
  if (checksum(b.payload) !== b.checksum) throw new Error('Backup file is damaged (checksum mismatch).');
  if (b.schemaVersion > SCHEMA_VERSION) throw new Error('Backup is from a newer app version. Update the app first.');
  const p = JSON.parse(b.payload);
  return { meta: { schemaVersion: b.schemaVersion, appVersion: b.appVersion, createdAt: b.createdAt, summary: b.summary }, state: migrate(p.state), extra: p.extra || {} };
}
export function backupName(date = new Date(), kind = 'auto') {
  const p = n => String(n).padStart(2, '0');
  return `datalab-${kind}-${date.getFullYear()}${p(date.getMonth() + 1)}${p(date.getDate())}-${p(date.getHours())}${p(date.getMinutes())}${p(date.getSeconds())}.json`;
}
// Rolling retention: keep the newest `keep` files plus the newest file of each of the last `days` days.
export function pruneList(names, keep = 10, days = 14) {
  const rx = /^datalab-(auto|manual|pre-migration)-(\d{8})-(\d{6})\.json$/;
  const items = names.map(n => { const m = rx.exec(n); return m ? { n, k: m[2] + m[3], day: m[2] } : null; }).filter(Boolean).sort((a, b) => b.k.localeCompare(a.k));
  const keepSet = new Set(items.slice(0, keep).map(x => x.n));
  const seen = new Set(); let d = 0;
  for (const it of items) { if (!seen.has(it.day)) { seen.add(it.day); if (d < days) { keepSet.add(it.n); } d++; } }
  return items.filter(x => !keepSet.has(x.n)).map(x => x.n);
}
