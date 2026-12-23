// Small YAML checker/parser for the common config subset: maps, lists, scalars, quotes, comments, flow [..] {..}, block scalars (| >). Not full YAML (no anchors, tags, multi-document). Pure logic.
export function parseYaml(text) {
  const raw = text.replace(/\r\n?/g, '\n').split('\n'); const L = [];
  raw.forEach((s, i) => {
    if (/\t/.test(s.match(/^\s*/)[0])) throw err(i + 1, 'tab characters cannot be used for indentation; use spaces');
    const t = stripComment(s); if (!t.trim() || /^---\s*$/.test(t.trim())) return;
    L.push({ n: i + 1, ind: t.match(/^ */)[0].length, t: t.trim(), raw: s });
  });
  let i = 0;
  function block(ind) {
    if (i >= L.length) return null; const first = L[i];
    if (first.ind < ind) return null;
    const cur = first.ind;
    if (first.t.startsWith('- ') || first.t === '-') {
      const arr = [];
      while (i < L.length && L[i].ind === cur && (L[i].t.startsWith('- ') || L[i].t === '-')) {
        const l = L[i]; const rest = l.t === '-' ? '' : l.t.slice(2).trim();
        if (!rest) { i++; arr.push(i < L.length && L[i].ind > cur ? block(L[i].ind) : null); }
        else if (/^[^'"\[{][^:]*:(\s|$)/.test(rest) || /^["'][^"']*["']:(\s|$)/.test(rest)) { L[i] = { n: l.n, ind: cur + 2, t: rest, raw: l.raw }; arr.push(block(cur + 2)); }
        else { i++; arr.push(scalar(rest, l.n)); }
      }
      if (i < L.length && L[i].ind > cur) throw err(L[i].n, 'unexpected indentation');
      return arr;
    }
    const obj = {};
    while (i < L.length && L[i].ind === cur) {
      const l = L[i]; if (l.t.startsWith('- ')) throw err(l.n, 'list item where a "key: value" was expected');
      const m = /^("[^"]*"|'[^']*'|[^:#][^:]*?)\s*:(?:\s+(.*))?$/.exec(l.t);
      if (!m) throw err(l.n, 'expected "key: value" (missing colon or space after it?)');
      const key = unq(m[1].trim()); let v = m[2] === undefined ? '' : m[2].trim();
      if (key in obj) throw err(l.n, 'duplicate key "' + key + '"');
      i++;
      if (/^[|>][+-]?$/.test(v)) { const lines = []; const base = i < L.length ? null : null; let bi = null; while (i < raw.length && (raw[i] === undefined)) break;
        // collect raw lines after l.n that are more indented
        let r = l.n; const buf = []; while (r < raw.length) { const s = raw[r]; if (!s.trim()) { buf.push(''); r++; continue; } const ind = s.match(/^ */)[0].length; if (ind <= cur) break; if (bi === null) bi = ind; buf.push(s.slice(bi)); r++; }
        while (buf.length && buf[buf.length - 1] === '') buf.pop();
        while (i < L.length && L[i].n <= r) i++;
        obj[key] = v[0] === '|' ? buf.join('\n') + '\n' : buf.join(' ') + '\n'; continue; }
      if (v === '') { obj[key] = i < L.length && (L[i].ind > cur || (L[i].ind === cur && L[i].t.startsWith('- '))) ? block(L[i].ind) : null; }
      else obj[key] = scalar(v, l.n);
    }
    if (i < L.length && L[i].ind > cur) throw err(L[i].n, 'unexpected indentation');
    return obj;
  }
  const out = block(L.length ? L[0].ind : 0);
  if (i < L.length) throw err(L[i].n, 'could not read this line (indentation does not match the lines above)');
  return out;
}
const err = (n, m) => Object.assign(new Error(`line ${n}: ${m}`), { line: n });
function stripComment(s) { let q = null; for (let i = 0; i < s.length; i++) { const c = s[i]; if (q) { if (c === q) q = null; } else if (c === '"' || c === "'") q = c; else if (c === '#' && (i === 0 || /\s/.test(s[i - 1]))) return s.slice(0, i); } return s; }
const unq = s => (/^".*"$/.test(s) || /^'.*'$/.test(s)) ? s.slice(1, -1) : s;
function scalar(v, n) {
  v = v.trim();
  if (v.startsWith('[') || v.startsWith('{')) { try { return JSON.parse(v); } catch (e) { return flow(v, n); } }
  if (/^".*"$/s.test(v)) { try { return JSON.parse(v); } catch (e) { return v.slice(1, -1); } }
  if (/^'.*'$/s.test(v)) return v.slice(1, -1).replace(/''/g, "'");
  if (/^["']/.test(v)) throw err(n, 'quote is not closed');
  if (/^(true|True|TRUE)$/.test(v)) return true; if (/^(false|False|FALSE)$/.test(v)) return false; if (/^(null|~|Null|NULL)$/.test(v)) return null;
  if (/^[-+]?\d+$/.test(v)) return parseInt(v, 10); if (/^[-+]?(\d*\.\d+|\d+\.\d*)([eE][-+]?\d+)?$/.test(v)) return parseFloat(v);
  return v;
}
function flow(v, n) { // loose flow collections with unquoted words
  let p = 0; const ws = () => { while (/\s/.test(v[p] || '')) p++; };
  const val = () => { ws(); if (v[p] === '[') { p++; const a = []; ws(); while (v[p] !== ']') { if (p >= v.length) throw err(n, 'flow list is not closed'); a.push(val()); ws(); if (v[p] === ',') p++; ws(); } p++; return a; }
    if (v[p] === '{') { p++; const o = {}; ws(); while (v[p] !== '}') { if (p >= v.length) throw err(n, 'flow map is not closed'); const k = word(':'); ws(); if (v[p] !== ':') throw err(n, 'flow map needs "key: value"'); p++; o[k] = val(); ws(); if (v[p] === ',') p++; ws(); } p++; return o; }
    return scalar(word(',]}'), n); };
  const word = stop => { ws(); const s = p; if (v[p] === '"' || v[p] === "'") { const q = v[p++]; while (p < v.length && v[p] !== q) p++; p++; return unq(v.slice(s, p)); } while (p < v.length && !stop.includes(v[p])) p++; return v.slice(s, p).trim(); };
  const r = val(); ws(); if (p < v.length) throw err(n, 'extra text after the flow value'); return r;
}
export function checkYaml(text) { try { parseYaml(text); return { ok: true }; } catch (e) { return { ok: false, msg: e.message, line: e.line }; } }
export function checkJson(text) {
  try { JSON.parse(text); return { ok: true }; } catch (e) {
    const m = /position (\d+)/.exec(e.message); let line = null; if (m) line = text.slice(0, +m[1]).split('\n').length;
    return { ok: false, msg: (line ? 'line ' + line + ': ' : '') + e.message, line };
  }
}
export function toYaml(v, ind = 0) {
  const pad = ' '.repeat(ind); const sc = x => typeof x === 'string' ? (/^[\w./-][\w ./:-]*$/.test(x) && !/^(true|false|null|~|\d)/i.test(x) && !/:\s|\s#/.test(x) ? x : JSON.stringify(x)) : x === null ? 'null' : String(x);
  if (Array.isArray(v)) return v.length ? v.map(x => (x && typeof x === 'object') ? pad + '-\n' + toYaml(x, ind + 2) : pad + '- ' + sc(x)).join('\n') : pad + '[]';
  if (v && typeof v === 'object') { const k = Object.keys(v); return k.length ? k.map(key => { const x = v[key]; return (x && typeof x === 'object' && (Array.isArray(x) ? x.length : Object.keys(x).length)) ? pad + key + ':\n' + toYaml(x, ind + 2) : pad + key + ': ' + (x && typeof x === 'object' ? (Array.isArray(x) ? '[]' : '{}') : sc(x)); }).join('\n') : pad + '{}'; }
  return pad + sc(v);
}
