// Content packs: signed JSON files that add/extend areas, lessons, exercises, cheat sheets, flashcards.
// Merge reuses the template-merge logic: progress and user edits are never overwritten.
import { mergeArea, checksum } from './core.js';
import { PACK_PUBLIC_KEY } from './packkey.js';

export const PACK_SPEC_VERSION = 1;
export const MAX_PACK_BYTES = 2 * 1024 * 1024;
const ICONS = new Set(['today', 'plan', 'sql', 'notebook', 'linux', 'data', 'debug', 'chart', 'file', 'army', 'cards', 'bolt', 'explain', 'search']);
const COLORS = new Set(['plan', 'sql', 'nb', 'lx', 'data', 'bad']);
const ID = /^[a-z0-9][a-z0-9._:-]{0,63}$/;
const b64d = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const b64e = u8 => { let s = ''; u8.forEach(b => { s += String.fromCharCode(b); }); return btoa(s); };

export async function verifySignature(packText, sigB64, jwk = PACK_PUBLIC_KEY) {
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  return crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, b64d(sigB64), new TextEncoder().encode(packText));
}
export async function signPack(packText, privateJwk) {
  const key = await crypto.subtle.importKey('jwk', privateJwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  return b64e(new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(packText))));
}
const str = (v, max, what) => { if (typeof v !== 'string' || !v.length || v.length > max) throw new Error(`${what} must be text up to ${max} characters`); return v; };
// Data-only appearance options a pack can carry for an area. Anything else needs a new app version.
export const VIEW_KEYS = { curve: 'bool', desc: 'bool', hours: 'bool', dates: 'bool', compact: 'bool', accent: COLORS, startOpen: ['first', 'all', 'none'], banner: 'text', hideDone: 'bool' };
export function validateView(v) { if (typeof v !== 'object' || Array.isArray(v)) throw new Error('view must be an object'); for (const [k, x] of Object.entries(v)) { const r = VIEW_KEYS[k]; if (!r) throw new Error(`view option "${k}" is not supported by this app version`); if (r === 'bool' ? typeof x !== 'boolean' : r === 'text' ? (typeof x !== 'string' || x.length > 300) : !(r.has ? r.has(x) : r.includes(x))) throw new Error(`view option "${k}" has an invalid value`); } }
export function validatePack(p, appVersion) {
  if (!p || p.format !== 'datalab-pack') throw new Error('Not a DataLab content pack.');
  if (p.specVersion !== PACK_SPEC_VERSION) throw new Error('Pack format version ' + p.specVersion + ' is not supported by this app version.');
  if (!ID.test(p.id || '')) throw new Error('Pack id is invalid.');
  if (!Number.isInteger(p.version) || p.version < 1) throw new Error('Pack version must be a whole number from 1.');
  str(p.title, 120, 'Pack title');
  if (p.minApp && cmpVer(p.minApp, appVersion) > 0) throw new Error(`This pack needs app version ${p.minApp} or newer (you have ${appVersion}). Update the app first.`);
  const seen = new Set(); const uniq = (id, what) => { if (!ID.test(id || '')) throw new Error(`${what} id "${id}" is invalid`); if (seen.has(what + id)) throw new Error(`Duplicate ${what} id ${id}`); seen.add(what + id); };
  for (const a of p.areas || []) {
    uniq(a.id, 'area'); str(a.name, 80, 'Area name'); if (!ICONS.has(a.icon)) throw new Error(`Area ${a.id}: icon "${a.icon}" is not allowed`); if (!COLORS.has(a.color)) throw new Error(`Area ${a.id}: color "${a.color}" is not allowed`);
    if (!Number.isInteger(a.tver) || a.tver < 1) throw new Error(`Area ${a.id}: tver must be a whole number`);
    if (a.view != null) validateView(a.view);
    const ids = new Set();
    for (const m of a.modules || []) { if (!ID.test(m.id || '') || !m.id.startsWith(a.id + '.')) throw new Error(`Module id "${m.id}" must start with "${a.id}."`); str(m.title, 120, 'Module title'); for (const k of ['goal', 'dates', 'deliverable']) if (m[k] != null && (typeof m[k] !== 'string' || m[k].length > 400)) throw new Error(`Module ${k} is too long`); if (ids.has(m.id)) throw new Error('Duplicate module id ' + m.id); ids.add(m.id);
      for (const s of m.steps || []) { if (!ID.test(s.id || '') || !s.id.startsWith(m.id + '.')) throw new Error(`Step id "${s.id}" must start with "${m.id}."`); str(s.title, 300, 'Step title'); if (s.d != null && (typeof s.d !== 'string' || s.d.length > 1500)) throw new Error('Step text is too long'); if (s.est != null && !(typeof s.est === 'number' && s.est >= 0 && s.est < 1000)) throw new Error('Step hours must be a number'); if (s.res != null && (!Array.isArray(s.res) || s.res.length > 8 || s.res.some(r => !r || typeof r.t !== 'string' || r.t.length > 120 || !/^https:\/\/[^\s]{4,300}$/.test(r.u || '')))) throw new Error('Step links must be https links with a title'); if (s.mode != null && !/^[a-z]{0,12}$/.test(s.mode)) throw new Error('Step mode is invalid'); if (ids.has(s.id)) throw new Error('Duplicate step id ' + s.id); ids.add(s.id); } }
  }
  for (const l of p.lessons || []) { uniq(l.id, 'lesson'); str(l.title, 120, 'Lesson title'); }
  for (const e of p.exercises || []) { uniq(String(e.id), 'exercise'); str(e.title, 120, 'Exercise title'); str(e.solution, 4000, 'Exercise solution'); str(e.database, 80, 'Exercise database'); if (!/^[\w.-]+\.db$/.test(e.database)) throw new Error('Exercise database is invalid'); }
  for (const c of p.cheatsheets || []) { uniq(c.id, 'cheatsheet'); str(c.title, 120, 'Cheat sheet title'); str(c.body, 20000, 'Cheat sheet body'); }
  for (const f of p.flashcards || []) { uniq(f.id, 'flashcard'); str(f.q, 500, 'Flashcard question'); str(f.a, 1500, 'Flashcard answer'); }
  return p;
}
export function cmpVer(a, b) { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; } return 0; }

// Reads a pack file's text. Returns {pack, signed}.
export async function readPackFile(text, { allowUnsigned = false, appVersion }) {
  if (text.length > MAX_PACK_BYTES) throw new Error('Pack file is too large (limit 2 MB).');
  let f; try { f = JSON.parse(text); } catch (e) { throw new Error('Pack file is not valid JSON.'); }
  let packText, signed = false;
  if (f.format === 'datalab-pack-file') {
    packText = f.pack; if (typeof packText !== 'string' || typeof f.sig !== 'string') throw new Error('Pack file is incomplete.');
    let ok = false; try { ok = await verifySignature(packText, f.sig); } catch (e) { ok = false; }
    if (!ok) throw new Error('Signature check failed. This pack was changed or was not made for your app. It was NOT imported.');
    signed = true;
  } else if (f.format === 'datalab-pack') {
    if (!allowUnsigned) throw new Error('This pack is not signed. Unsigned packs are blocked (you can allow them in Settings > Content packs).');
    packText = text;
  } else throw new Error('Not a DataLab content pack.');
  const pack = validatePack(JSON.parse(packText), appVersion);
  return { pack, signed, hash: checksum(packText) };
}

// Pure apply: returns {state, report}. Does not mutate input.
export function applyPack(state, pack, { force = false } = {}) {
  const s = JSON.parse(JSON.stringify(state));
  s.packs = s.packs || {}; s.content = s.content || {};
  for (const k of ['lessons', 'exercises', 'cheatsheets', 'flashcards']) s.content[k] = s.content[k] || [];
  const have = s.packs[pack.id];
  if (have && pack.version <= have.version && !force) throw new Error(`Pack "${pack.title}" version ${have.version} is already installed. This file is version ${pack.version}.`);
  const rep = { areas: [], newSteps: 0, newModules: 0, pending: 0, content: {} };
  for (const t of pack.areas || []) {
    const cur = s.areas[t.id] || { id: t.id, name: t.name, icon: t.icon, color: t.color, tver: 0, modules: [], deleted: { modules: [], steps: [] } };
    const r = mergeArea(cur, t); s.areas[t.id] = r.area;
    const ttl = id => { for (const m of r.area.modules) { if (m.id === id) return m.title; const f = m.steps.find(x => x.id === id); if (f) return f.title; } return id; };
    rep.diff = rep.diff || { added: [], changed: [], kept: [] }; rep.diff.added.push(...r.report.newModules.map(ttl), ...r.report.newSteps.map(ttl)); rep.diff.changed.push(...r.report.updated.map(ttl)); rep.diff.kept.push(...r.report.pending.map(ttl));
    rep.areas.push(t.id); rep.newSteps += r.report.newSteps.length; rep.newModules += r.report.newModules.length; rep.pending += r.report.pending.length;
  }
  for (const k of ['lessons', 'exercises', 'cheatsheets', 'flashcards']) {
    let n = 0; for (const item of pack[k] || []) { const i = s.content[k].findIndex(x => String(x.id) === String(item.id)); if (i >= 0) s.content[k][i] = { ...item, pack: pack.id }; else { s.content[k].push({ ...item, pack: pack.id }); n++; } }
    rep.content[k] = n;
  }
  s.packs[pack.id] = { version: pack.version, title: pack.title, at: Date.now() };
  return { state: s, report: rep };
}
