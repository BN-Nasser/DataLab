// Pure SQL helpers (no DOM): clause splitting, error explanation, result comparison, highlighting, CLI formatting.
export const KEYWORDS = ['SELECT', 'FROM', 'WHERE', 'GROUP BY', 'HAVING', 'ORDER BY', 'LIMIT', 'OFFSET', 'JOIN', 'INNER JOIN', 'LEFT JOIN', 'CROSS JOIN', 'ON', 'AS', 'AND', 'OR', 'NOT', 'IN', 'LIKE', 'BETWEEN', 'IS NULL', 'IS NOT NULL', 'DISTINCT', 'UNION', 'UNION ALL', 'INTERSECT', 'EXCEPT', 'CASE', 'WHEN', 'THEN', 'ELSE', 'END', 'WITH', 'OVER', 'PARTITION BY', 'DESC', 'ASC', 'COUNT(', 'SUM(', 'AVG(', 'MIN(', 'MAX(', 'ROUND(', 'COALESCE(', 'INSERT INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE FROM', 'CREATE TABLE', 'CREATE INDEX', 'DROP TABLE', 'EXISTS', 'ROW_NUMBER()', 'RANK()', 'LAG(', 'LEAD('];
const KW_SET = new Set(['select', 'from', 'where', 'group', 'by', 'having', 'order', 'limit', 'offset', 'join', 'inner', 'left', 'right', 'outer', 'cross', 'on', 'as', 'and', 'or', 'not', 'in', 'like', 'between', 'is', 'null', 'distinct', 'union', 'all', 'intersect', 'except', 'case', 'when', 'then', 'else', 'end', 'with', 'over', 'partition', 'desc', 'asc', 'insert', 'into', 'values', 'update', 'set', 'delete', 'create', 'table', 'index', 'drop', 'alter', 'exists', 'primary', 'key', 'default', 'unique', 'check', 'references', 'foreign', 'begin', 'commit', 'rollback', 'pragma', 'explain', 'query', 'plan', 'recursive', 'glob', 'using', 'natural', 'collate', 'true', 'false']);
const FN_SET = new Set(['count', 'sum', 'avg', 'min', 'max', 'round', 'coalesce', 'ifnull', 'nullif', 'length', 'upper', 'lower', 'substr', 'replace', 'trim', 'abs', 'date', 'datetime', 'strftime', 'cast', 'row_number', 'rank', 'dense_rank', 'lag', 'lead', 'ntile', 'group_concat', 'typeof', 'instr', 'printf', 'random', 'julianday', 'iif']);

export function highlight(src) {
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  let out = '', i = 0; const n = src.length;
  while (i < n) {
    const c = src[i];
    if (c === '-' && src[i + 1] === '-') { let j = src.indexOf('\n', i); if (j < 0) j = n; out += `<span class="cm">${esc(src.slice(i, j))}</span>`; i = j; continue; }
    if (c === '/' && src[i + 1] === '*') { let j = src.indexOf('*/', i + 2); j = j < 0 ? n : j + 2; out += `<span class="cm">${esc(src.slice(i, j))}</span>`; i = j; continue; }
    if (c === "'" || c === '"') { let j = i + 1; while (j < n && src[j] !== c) j++; j = Math.min(n, j + 1); out += `<span class="s">${esc(src.slice(i, j))}</span>`; i = j; continue; }
    if (/\d/.test(c)) { let j = i; while (j < n && /[\d.]/.test(src[j])) j++; out += `<span class="n">${esc(src.slice(i, j))}</span>`; i = j; continue; }
    if (/[A-Za-z_]/.test(c)) { let j = i; while (j < n && /[\w]/.test(src[j])) j++; const w = src.slice(i, j); const lw = w.toLowerCase();
      if (KW_SET.has(lw)) out += `<span class="k">${esc(w)}</span>`; else if (FN_SET.has(lw) && /^\s*\(/.test(src.slice(j))) out += `<span class="f">${esc(w)}</span>`; else out += esc(w); i = j; continue; }
    out += esc(c); i++;
  }
  return out + '\n';
}

// Split a single SELECT into top-level clauses (paren depth 0, outside strings).
export function splitClauses(sql) {
  const s = sql.trim().replace(/;+\s*$/, '');
  const marks = []; let depth = 0, q = null;
  const re = /\b(SELECT|FROM|WHERE|GROUP\s+BY|HAVING|ORDER\s+BY|LIMIT)\b/gi;
  const depthAt = new Array(s.length + 1).fill(0), inStr = new Array(s.length + 1).fill(false);
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { inStr[i] = true; if (c === q) q = null; } else if (c === "'" || c === '"') { q = c; inStr[i] = true; } else if (c === '(') depth++; else if (c === ')') depth--;
    depthAt[i] = depth;
  }
  let m; while ((m = re.exec(s))) { if (depthAt[m.index] === 0 && !inStr[m.index]) marks.push({ k: m[1].toUpperCase().replace(/\s+/, ' '), at: m.index, end: m.index + m[0].length }); }
  if (!marks.length || marks[0].k !== 'SELECT' || marks.filter(x => x.k === 'SELECT').length !== 1) return null;
  const parts = {}; marks.forEach((mk, i) => { parts[mk.k] = s.slice(mk.end, i + 1 < marks.length ? marks[i + 1].at : s.length).trim(); });
  return parts;
}
export function debugStages(sql) {
  const p = splitClauses(sql); if (!p) return null; if (!p.FROM) return null;
  const stages = [];
  const base = `SELECT * FROM ${p.FROM}`;
  stages.push({ name: 'FROM / JOIN', sql: base, note: 'All rows before any filter.' });
  if (p.WHERE) stages.push({ name: 'WHERE', sql: `${base} WHERE ${p.WHERE}`, note: 'Rows kept by the filter.' });
  const filtered = p.WHERE ? `${base} WHERE ${p.WHERE}` : base;
  if (p['GROUP BY']) {
    stages.push({ name: 'GROUP BY', sql: `SELECT ${p.SELECT} FROM ${p.FROM}${p.WHERE ? ' WHERE ' + p.WHERE : ''} GROUP BY ${p['GROUP BY']}`, note: 'One row per group (with your SELECT list).' });
    if (p.HAVING) stages.push({ name: 'HAVING', sql: `SELECT ${p.SELECT} FROM ${p.FROM}${p.WHERE ? ' WHERE ' + p.WHERE : ''} GROUP BY ${p['GROUP BY']} HAVING ${p.HAVING}`, note: 'Groups kept by HAVING.' });
  }
  stages.push({ name: 'SELECT / ORDER / LIMIT', sql: sql.trim().replace(/;+\s*$/, ''), note: 'Final result.' });
  return stages;
}

function lev(a, b) { const m = a.length, n = b.length; const d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]); for (let j = 0; j <= n; j++) d[0][j] = j; for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[m][n]; }
export function closest(word, list, k = 3) { return list.map(x => ({ x, d: lev(word.toLowerCase(), x.toLowerCase()) })).filter(o => o.d <= Math.max(2, Math.floor(word.length / 2))).sort((a, b) => a.d - b.d).slice(0, k).map(o => o.x); }

// schema: {tables:[{name,cols:[..]}]}
export function explainError(msg, schema, sql = '') {
  const tables = schema.tables.map(t => t.name), cols = [...new Set(schema.tables.flatMap(t => t.cols))];
  let m;
  if ((m = /no such table: (\S+)/i.exec(msg))) { const s = closest(m[1], tables); return `Table "${m[1]}" does not exist in this database.` + (s.length ? ` Did you mean: ${s.join(', ')}?` : '') + ` Tables here: ${tables.slice(0, 12).join(', ')}.`; }
  if ((m = /no such column: (\S+)/i.exec(msg))) { const w = m[1].split('.').pop(); const s = closest(w, cols); return `Column "${m[1]}" was not found.` + (s.length ? ` Did you mean: ${s.join(', ')}?` : '') + ' Check the Schema tab for column names. Text values need single quotes.'; }
  if ((m = /ambiguous column name: (\S+)/i.exec(msg))) return `"${m[1]}" exists in more than one joined table. Write it as table.column (or use an alias like c.${m[1]}).`;
  if ((m = /near "([^"]*)": syntax error/i.exec(msg))) { const w = m[1]; let tip = 'Check the spelling and the order of clauses: SELECT, FROM, WHERE, GROUP BY, HAVING, ORDER BY, LIMIT.'; if (/,\s*$/.test(sql.split(w)[0] || '') && /^from$/i.test(w)) tip = 'There is a comma right before FROM. Remove the last comma in the SELECT list.'; else if (/^(from|where|group|order)$/i.test(w)) tip = `The parser got stuck at ${w.toUpperCase()}. Look just before it for a missing comma, quote or parenthesis.`; else { const s = closest(w, ['SELECT', 'FROM', 'WHERE', 'GROUP', 'ORDER', 'HAVING', 'LIMIT', 'JOIN', 'DISTINCT', 'UPDATE', 'INSERT', 'VALUES']); if (s.length) tip = `"${w}" looks like a typo. Did you mean ${s[0]}?`; } return `Syntax error near "${w}". ${tip}`; }
  if (/unrecognized token/i.test(msg)) return 'An unclosed quote or a strange character. Make sure every \' has a closing \'.';
  if (/incomplete input/i.test(msg)) return 'The statement is not finished. Look for an open parenthesis or a missing value.';
  if (/misuse of aggregate/i.test(msg)) return 'You used an aggregate (COUNT, SUM, ...) where it is not allowed. Filter aggregates with HAVING, not WHERE.';
  if (/UNIQUE constraint failed/i.test(msg)) return 'That row would duplicate a value that must be unique (often the primary key).';
  if (/FOREIGN KEY constraint/i.test(msg)) return 'The referenced row does not exist (or still has rows pointing to it).';
  if (/NOT NULL constraint failed/i.test(msg)) return 'A required column was left empty.';
  if (/no such function: (\S+)/i.test(msg)) return `SQLite has no function ${/no such function: (\S+)/i.exec(msg)[1]}. SQLite uses SUBSTR (not SUBSTRING), || to join text, and strftime for dates.`;
  if (/has \d+ columns but \d+ values/i.test(msg) || /\d+ values for \d+ columns/i.test(msg)) return 'The number of values does not match the number of columns.';
  return 'SQLite said: ' + msg;
}

// results: {columns:[], values:[[]]}
export function sameResult(a, b, ordered) {
  if (!a || !b) return false; if (a.columns.length !== b.columns.length) return false; if (a.values.length !== b.values.length) return false;
  const norm = v => { const x = v === null ? '\u0000null' : typeof v === 'number' ? String(Math.round(v * 1e6) / 1e6) : String(v); return x; };
  const rowKey = r => r.map(norm).join('\u0001');
  const A = a.values.map(rowKey), Bk = b.values.map(rowKey);
  if (!ordered) { A.sort(); Bk.sort(); }
  return A.every((x, i) => x === Bk[i]);
}

// sqlite3-style CLI table rendering
export function formatCli(res, mode = 'column', headers = true) {
  if (!res || !res.columns) return '';
  const cell = v => v === null ? '' : String(v);
  if (mode === 'csv') return [headers ? res.columns.join(',') : null, ...res.values.map(r => r.map(v => { const s = cell(v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(','))].filter(x => x !== null).join('\n') + '\n';
  if (mode === 'list') return [headers ? res.columns.join('|') : null, ...res.values.map(r => r.map(cell).join('|'))].filter(x => x !== null).join('\n') + '\n';
  const w = res.columns.map((c, i) => Math.max(c.length, ...res.values.map(r => cell(r[i]).length), 1));
  const line = r => r.map((v, i) => cell(v).padEnd(w[i])).join('  ');
  let o = ''; if (headers) { o += line(res.columns) + '\n' + w.map(x => '-'.repeat(x)).join('  ') + '\n'; }
  return o + res.values.map(line).join('\n') + (res.values.length ? '\n' : '');
}
// Split a text of SQL into complete statements (semicolon outside quotes)
export function splitStatements(text) {
  const out = []; let cur = '', q = null;
  for (const c of text) { cur += c; if (q) { if (c === q) q = null; } else if (c === "'" || c === '"') q = c; else if (c === ';') { out.push(cur.trim()); cur = ''; } }
  return { statements: out, rest: cur.trim() };
}
// current word at caret for autocomplete
export function wordAt(text, pos) { const m = /[A-Za-z_][\w.]*$/.exec(text.slice(0, pos)); return m ? m[0] : ''; }

// Auto-check an exercise on a FRESH copy of its database. Handles SELECT and CREATE VIEW solutions.
export function checkExercise(SQLlib, dbBytes, ex, userSql) {
  const sol = ex.solution.trim();
  const mkdb = () => new SQLlib.Database(new Uint8Array(new Uint8Array(dbBytes)));
  const vm = /^create\s+view\s+(\w+)/i.exec(sol);
  const dbA = mkdb(), dbU = mkdb();
  try {
    let a, u;
    if (vm) {
      dbA.exec(`DROP VIEW IF EXISTS ${vm[1]}`); dbU.exec(`DROP VIEW IF EXISTS ${vm[1]}`); dbA.exec(sol);
      try { dbU.exec(userSql); } catch (e) { return { ok: false, msg: e.message, error: true }; }
      try { u = dbU.exec(`SELECT * FROM ${vm[1]}`)[0]; } catch (e) { return { ok: false, msg: `The view ${vm[1]} was not created.` }; }
      a = dbA.exec(`SELECT * FROM ${vm[1]}`)[0];
      return { ok: !!u && sameResult(a, u, false), msg: '' };
    }
    a = dbA.exec(sol)[0];
    try { const r = dbU.exec(userSql); u = r[r.length - 1]; } catch (e) { return { ok: false, msg: e.message, error: true }; }
    if (!u) return { ok: false, msg: 'Your query returned no result set.' };
    const ordered = /order\s+by/i.test(sol);
    if (sameResult(a, u, ordered)) return { ok: true, msg: '' };
    let why = '';
    if (a.columns.length !== u.columns.length) why = `Expected ${a.columns.length} columns, you returned ${u.columns.length}.`;
    else if (a.values.length !== u.values.length) why = `Expected ${a.values.length} rows, you returned ${u.values.length}.`;
    else why = ordered ? 'Same size, but values or row order differ (this task needs a specific order).' : 'Same size, but some values differ.';
    return { ok: false, msg: why };
  } finally { dbA.close(); dbU.close(); }
}
