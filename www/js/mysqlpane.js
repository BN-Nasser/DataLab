// MySQL COMPATIBILITY MODE. NOT a MySQL server. SQLite (sql.js) plus a small MySQL-to-SQLite translator and some MySQL functions.
// A real MySQL server cannot run inside an Android app WebView, so this is labelled SIMULATED everywhere it appears.
import { esc as E, sheet } from './util.js';
import { makeEditor } from './py.js';
import * as Q from './sqlcore.js';
import { errBox, arSql, reveal } from './errui.js';
let lib = null, mdb = null;
const pad = n => String(n).padStart(2, '0');
const toD = v => { if (v == null) return null; const d = new Date(String(v).length <= 10 ? String(v) + 'T00:00:00' : String(v).replace(' ', 'T')); return isNaN(d) ? null : d; };
const fmtD = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const FUNCS = {
  CONCAT: (...a) => a.some(x => x == null) ? null : a.join(''),
  CONCAT_WS: (s, ...a) => a.filter(x => x != null).join(s),
  NOW: () => { const d = new Date(); return fmtD(d) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()); },
  CURDATE: () => fmtD(new Date()), CURTIME: () => { const d = new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()); },
  YEAR: v => { const d = toD(v); return d ? d.getFullYear() : null; }, MONTH: v => { const d = toD(v); return d ? d.getMonth() + 1 : null; }, DAY: v => { const d = toD(v); return d ? d.getDate() : null; },
  DATEDIFF: (a, b) => { const x = toD(a), y = toD(b); return x && y ? Math.round((Date.UTC(x.getFullYear(), x.getMonth(), x.getDate()) - Date.UTC(y.getFullYear(), y.getMonth(), y.getDate())) / 864e5) : null; },
  DATE_FORMAT: (v, f) => { const d = toD(v); if (!d) return null; const m = { Y: d.getFullYear(), y: pad(d.getFullYear() % 100), m: pad(d.getMonth() + 1), c: d.getMonth() + 1, d: pad(d.getDate()), e: d.getDate(), H: pad(d.getHours()), i: pad(d.getMinutes()), s: pad(d.getSeconds()), M: MONTHS[d.getMonth()], b: MONTHS[d.getMonth()].slice(0, 3), W: DAYS[d.getDay()], a: DAYS[d.getDay()].slice(0, 3), '%': '%' }; return String(f).replace(/%([A-Za-z%])/g, (x, k) => k in m ? m[k] : x); },
  LEFT: (s, n) => s == null ? null : String(s).slice(0, n), RIGHT: (s, n) => s == null ? null : (n <= 0 ? '' : String(s).slice(-n)),
  IF: (c, a, b) => c && c !== '0' ? a : b, REVERSE: s => s == null ? null : [...String(s)].reverse().join(''),
  LPAD: (s, n, p) => { s = String(s); if (s.length >= n) return s.slice(0, n); let r = ''; while (r.length < n - s.length) r += p; return r.slice(0, n - s.length) + s; },
  RPAD: (s, n, p) => { s = String(s); if (s.length >= n) return s.slice(0, n); let r = s; while (r.length < n) r += p; return r.slice(0, n); },
  FLOOR: v => v == null ? null : Math.floor(v), CEIL: v => v == null ? null : Math.ceil(v), CEILING: v => v == null ? null : Math.ceil(v), POW: (a, b) => Math.pow(a, b), POWER: (a, b) => Math.pow(a, b), MOD: (a, b) => b ? a % b : null, SQRT: v => v == null ? null : Math.sqrt(v),
  VERSION: () => '8.0.0-datalab-compat (SQLite)',
  FIND_IN_SET: (n, l) => { const i = String(l).split(',').indexOf(String(n)); return i < 0 ? 0 : i + 1; },
};
// ---- more MySQL functions ----
const tstr = d => fmtD(d) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
const addUnit = (v, n, unit, sign) => { const d = toD(v); if (!d) return null; n = +n * sign; const u = String(unit).toUpperCase(); const hasTime = String(v).length > 10 || /HOUR|MINUTE|SECOND/.test(u);
  if (u === 'DAY') d.setDate(d.getDate() + n); else if (u === 'WEEK') d.setDate(d.getDate() + 7 * n); else if (u === 'MONTH' || u === 'QUARTER' || u === 'YEAR') { const k = u === 'MONTH' ? n : u === 'QUARTER' ? 3 * n : 12 * n, dd = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + k); d.setDate(Math.min(dd, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); }
  else if (u === 'HOUR') d.setHours(d.getHours() + n); else if (u === 'MINUTE') d.setMinutes(d.getMinutes() + n); else if (u === 'SECOND') d.setSeconds(d.getSeconds() + n); else throw new Error("INTERVAL unit '" + unit + "' is not supported. Use DAY, WEEK, MONTH, QUARTER, YEAR, HOUR, MINUTE or SECOND.");
  return hasTime ? tstr(d) : fmtD(d); };
Object.assign(FUNCS, {
  DATE_ADD_I: (v, n, u) => addUnit(v, n, u, 1), DATE_SUB_I: (v, n, u) => addUnit(v, n, u, -1),
  CURRENT_DATE_F: () => fmtD(new Date()),
  UCASE: s => s == null ? null : String(s).toUpperCase(), LCASE: s => s == null ? null : String(s).toLowerCase(), CHAR_LENGTH: s => s == null ? null : [...String(s)].length,
  HOUR: v => { const d = toD(v); return d ? d.getHours() : null; }, MINUTE: v => { const d = toD(v); return d ? d.getMinutes() : null; }, SECOND: v => { const d = toD(v); return d ? d.getSeconds() : null; },
  DAYNAME: v => { const d = toD(v); return d ? DAYS[d.getDay()] : null; }, MONTHNAME: v => { const d = toD(v); return d ? MONTHS[d.getMonth()] : null; },
  DAYOFWEEK: v => { const d = toD(v); return d ? d.getDay() + 1 : null; }, DAYOFMONTH: v => { const d = toD(v); return d ? d.getDate() : null; }, QUARTER: v => { const d = toD(v); return d ? Math.floor(d.getMonth() / 3) + 1 : null; },
  DAYOFYEAR: v => { const d = toD(v); return d ? Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / 864e5) : null; },
  LAST_DAY: v => { const d = toD(v); return d ? fmtD(new Date(d.getFullYear(), d.getMonth() + 1, 0)) : null; },
  TIMESTAMPDIFF: (u, a, b) => { const x = toD(a), y = toD(b); if (!x || !y) return null; u = String(u).toUpperCase(); const ms = y - x; const f = { SECOND: 1e3, MINUTE: 6e4, HOUR: 36e5, DAY: 864e5, WEEK: 6048e5 }[u];
    if (f) return Math.trunc(ms / f); const m = (y.getFullYear() - x.getFullYear()) * 12 + y.getMonth() - x.getMonth() - (y.getDate() < x.getDate() ? 1 : 0) * (y > x ? 1 : 0) + (y.getDate() > x.getDate() && y < x ? 1 : 0);
    if (u === 'MONTH') return m; if (u === 'QUARTER') return Math.trunc(m / 3); if (u === 'YEAR') return Math.trunc(m / 12); throw new Error("TIMESTAMPDIFF unit '" + u + "' is not supported."); },
  UNIX_TIMESTAMP: (...a) => { const v = a[0]; const d = v == null ? new Date() : toD(v); return d ? Math.floor(d.getTime() / 1000) : null; }, FROM_UNIXTIME: v => v == null ? null : tstr(new Date(v * 1000)),
  STR_TO_DATE: (s, f) => { if (s == null) return null; const names = []; const re = new RegExp('^' + String(f).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%([YymcdeHisMb])/g, (_, k) => { names.push(k); return k === 'M' || k === 'b' ? '([A-Za-z]+)' : k === 'Y' ? '(\\d{4})' : '(\\d{1,2})'; }) + '$'); const m = re.exec(String(s).trim()); if (!m) return null;
    let Y = 1970, mo = 1, d = 1, H = 0, mi = 0, se = 0, time = false; names.forEach((k, i) => { const v = m[i + 1]; if (k === 'Y') Y = +v; else if (k === 'y') Y = 2000 + +v; else if (k === 'm' || k === 'c') mo = +v; else if (k === 'd' || k === 'e') d = +v; else if (k === 'H') { H = +v; time = true; } else if (k === 'i') { mi = +v; time = true; } else if (k === 's') { se = +v; time = true; } else if (k === 'M' || k === 'b') mo = MONTHS.findIndex(x => x.toLowerCase().startsWith(v.slice(0, 3).toLowerCase())) + 1; });
    const dt = new Date(Y, mo - 1, d, H, mi, se); return time ? tstr(dt) : fmtD(dt); },
  MY_FORMAT: (n, d) => n == null ? null : (+n).toLocaleString('en-US', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }),
  MY_TRUNC: (n, d) => { const k = Math.pow(10, d); return n == null ? null : Math.trunc(n * k) / k; },
  SIGN: v => v == null ? null : Math.sign(v), EXP: v => v == null ? null : Math.exp(v), LN: v => v == null ? null : Math.log(v), LOG10: v => v == null ? null : Math.log10(v), LOG2: v => v == null ? null : Math.log2(v), PI: () => Math.PI,
  RAND: () => Math.random(), UUID: () => crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => (Math.random() * 16 | 0).toString(16)),
  LOCATE: (...a) => { const i = String(a[1]).indexOf(String(a[0]), (a[2] || 1) - 1); return i + 1; },
  SUBSTRING_INDEX: (s, d, n) => { const p = String(s).split(d); return n >= 0 ? p.slice(0, n).join(d) : p.slice(n).join(d); },
  REPEAT: (s, n) => s == null ? null : String(s).repeat(Math.max(0, n)), SPACE: n => ' '.repeat(Math.max(0, n)), STRCMP: (a, b) => a == null || b == null ? null : (String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0),
  FIELD: (v, ...l) => l.findIndex(x => String(x) === String(v)) + 1, ELT: (n, ...l) => l[n - 1] ?? null, ISNULL: v => v == null ? 1 : 0,
  GREATEST: (...a) => a.some(x => x == null) ? null : a.reduce((x, y) => x > y ? x : y), LEAST: (...a) => a.some(x => x == null) ? null : a.reduce((x, y) => x < y ? x : y),
  REGEXP: (p, s) => { if (s == null || p == null) return null; try { return new RegExp(p, 'i').test(String(s)) ? 1 : 0; } catch (e) { throw new Error('Invalid regular expression: ' + p); } },
  USER: () => 'student@localhost', CURRENT_USER: () => 'student@localhost', CONNECTION_ID: () => 1, DATABASE: () => curDb,
});
export const FUNC_NAMES = Object.keys(FUNCS).filter(k => !/_I$|_F$|^MY_/.test(k)).concat(['IFNULL', 'COALESCE', 'NULLIF', 'UPPER', 'LOWER', 'LENGTH', 'TRIM', 'REPLACE', 'ROUND', 'ABS', 'SUBSTRING', 'SUBSTR', 'COUNT', 'SUM', 'AVG', 'MIN', 'MAX', 'GROUP_CONCAT', 'DATE', 'TIME', 'CAST', 'CASE', 'LAST_INSERT_ID', 'CURRENT_TIMESTAMP', 'INSTR']);
let curDb = 'datalab_scratch'; const dbs = new Set(['datalab_scratch']);
export const SUPPORTED = {
  statements: ['SELECT (JOIN, GROUP BY, HAVING, ORDER BY, LIMIT n and LIMIT offset,count, subqueries, UNION, WITH)', 'INSERT, INSERT IGNORE, REPLACE INTO, INSERT ... ON DUPLICATE KEY UPDATE (with VALUES(col))', 'UPDATE, DELETE, TRUNCATE TABLE', 'CREATE TABLE with AUTO_INCREMENT, ENGINE=, CHARSET, UNSIGNED, COMMENT, ENUM (as TEXT), KEY/UNIQUE KEY', 'ALTER TABLE ADD COLUMN, DROP COLUMN, RENAME TO, RENAME COLUMN', 'CREATE/DROP INDEX, CREATE/DROP VIEW, DROP TABLE [IF EXISTS]', 'SHOW DATABASES, SHOW TABLES [LIKE], SHOW COLUMNS/FIELDS FROM, SHOW INDEX/KEYS FROM, SHOW CREATE TABLE, SHOW WARNINGS', 'DESCRIBE / DESC, USE db, CREATE DATABASE, DROP DATABASE (names only), SELECT DATABASE()', 'EXPLAIN SELECT (shows the SQLite plan), START TRANSACTION, COMMIT, ROLLBACK, SET (ignored)', 'Backticks, CAST(x AS SIGNED/UNSIGNED/CHAR), DIV, <=>, REGEXP/RLIKE, INTERVAL date math'],
  functions: FUNC_NAMES.sort(),
  gaps: ['Not a real MySQL server: it is SQLite with a translator, so results can differ in edge cases (type rules, sorting of text, integer division, string-to-number conversion).', 'Stored procedures, functions, triggers and events (DELIMITER) are not supported.', 'Users, GRANT/REVOKE, privileges, replication, SHOW VARIABLES/STATUS/PROCESSLIST are not supported.', 'Several databases: names are accepted for CREATE/USE/DROP, but all tables live in one shared scratch space.', 'FULLTEXT / MATCH AGAINST, partitions, LOAD DATA, INTO OUTFILE, user variables (@x), WITH ROLLUP, locking (LOCK TABLES, FOR UPDATE) are not supported.', 'ALTER TABLE MODIFY/CHANGE column and AUTO_INCREMENT changes are not supported.', 'Foreign keys are accepted but not enforced unless you run PRAGMA foreign_keys=ON.', '|| means OR in MySQL: it is rejected here. Use CONCAT().'],
};
export const UNSUPPORTED = [
  [/^\s*DELIMITER\b/im, 'DELIMITER and stored code are not supported in compatibility mode.'], [/\bCREATE\s+(?:DEFINER\s*=\s*\S+\s+)?(PROCEDURE|FUNCTION|EVENT|TRIGGER)\b/i, 'Stored procedures, functions, triggers and events are not supported in compatibility mode.'], [/\bCALL\s+\w+\s*\(/i, 'CALL: stored procedures are not supported.'],
  [/\bFULLTEXT\b|\bMATCH\s*\([^)]*\)\s*AGAINST\b/i, 'FULLTEXT indexes and MATCH ... AGAINST are not supported.'], [/\b(GRANT|REVOKE|CREATE\s+USER|DROP\s+USER|FLUSH|ALTER\s+USER)\b/i, 'Users and privileges do not exist here (no server).'],
  [/\bSHOW\s+(GLOBAL\s+|SESSION\s+)?(VARIABLES|STATUS|PROCESSLIST|ENGINES|GRANTS|PRIVILEGES|TABLE\s+STATUS|TRIGGERS|PROCEDURE|FUNCTION|EVENTS|MASTER|SLAVE|BINARY)\b/i, 'This SHOW command needs a real MySQL server and is not supported.'],
  [/\bLOAD\s+DATA\b|\bINTO\s+(OUTFILE|DUMPFILE)\b/i, 'LOAD DATA and INTO OUTFILE (server files) are not supported. Use INSERT.'], [/\bLOCK\s+TABLES\b|\bUNLOCK\s+TABLES\b|\bFOR\s+UPDATE\b|\bLOCK\s+IN\s+SHARE\b/i, 'Table and row locking is not supported.'],
  [/\bWITH\s+ROLLUP\b/i, 'WITH ROLLUP is not supported.'], [/(^|[^@\w])@\w+/i, 'User variables (@x) are not supported.'], [/\bALTER\s+TABLE\s+\S+\s+(MODIFY|CHANGE)\b/i, 'ALTER TABLE MODIFY / CHANGE is not supported. Create a new table and copy the data.'],
  [/\bALTER\s+TABLE\s+\S+\s+AUTO_INCREMENT\b/i, 'ALTER TABLE ... AUTO_INCREMENT is not supported.'], [/(\)|\bALTER\s+TABLE\s+\S+)\s*(ENGINE\s*=\s*\w+\s*)?PARTITION\s+BY\b/i, 'Table partitions are not supported.'], [/\bSTRAIGHT_JOIN\b/i, 'STRAIGHT_JOIN is not supported.'],
];
const protect = (sql, fn) => { const st = []; const m = sql.replace(/'(?:[^'\\]|\\.|'')*'|"(?:[^"\\]|\\.)*"/g, x => { st.push(x); return '\u0001' + (st.length - 1) + '\u0002'; }); return fn(m).replace(/\u0001(\d+)\u0002/g, (_, i) => st[+i]); };
const unq = s => s.replace(/^[`"]|[`"]$/g, '');
export function translate(sql) {
  const notes = []; let s = sql;
  const N = n => { if (n && !notes.includes(n)) notes.push(n); };
  s = protect(s, s => {
    const rep = (re, to, note) => { if (re.test(s)) { s = s.replace(re, to); N(note); } };
    rep(/`([^`]+)`/g, '"$1"', 'backticks became double quotes');
    rep(/\bINSERT\s+IGNORE\b/gi, 'INSERT OR IGNORE', 'INSERT IGNORE became INSERT OR IGNORE');
    rep(/^\s*TRUNCATE(?:\s+TABLE)?\s+("?\w+"?)\s*$/i, 'DELETE FROM $1', 'TRUNCATE became DELETE FROM');
    rep(/\bGROUP_CONCAT\s*\(\s*(?:DISTINCT\s+)?([^()]*?)\s+SEPARATOR\s+(\u0001\d+\u0002)\s*\)/gi, 'group_concat($1, $2)', 'GROUP_CONCAT ... SEPARATOR rewritten');
    rep(/\b(?:BIG|TINY|SMALL|MEDIUM)?INT(?:\(\d+\))?(?:\s+UNSIGNED)?(?:\s+NOT\s+NULL)?(?:\s+PRIMARY\s+KEY)?\s+AUTO_INCREMENT(\s+PRIMARY\s+KEY)?/gi, 'INTEGER PRIMARY KEY AUTOINCREMENT', 'AUTO_INCREMENT became INTEGER PRIMARY KEY AUTOINCREMENT');
    if (/AUTOINCREMENT/.test(s)) rep(/,\s*PRIMARY\s+KEY\s*\(\s*"?\w+"?\s*\)/gi, '', 'removed the duplicate PRIMARY KEY clause');
    rep(/,\s*UNIQUE\s+(?:KEY|INDEX)\s+"?\w+"?\s*(\([^)]*\))/gi, ', UNIQUE $1', 'UNIQUE KEY became UNIQUE');
    rep(/,\s*(?:FULLTEXT\s+)?(?:KEY|INDEX)\s+"?\w+"?\s*\([^)]*\)/gi, '', 'KEY/INDEX lines inside CREATE TABLE removed (use CREATE INDEX)');
    rep(/\)\s*(ENGINE\s*=\s*\w+|DEFAULT\s+CHARSET\s*=\s*\w+|CHARSET\s*=\s*\w+|DEFAULT\s+COLLATE\s*=?\s*\w+|COLLATE\s*=?\s*\w+|AUTO_INCREMENT\s*=\s*\d+|ROW_FORMAT\s*=\s*\w+|COMMENT\s*=?\s*\u0001\d+\u0002|\s)+(?=;|$)/gi, ')', 'table options (ENGINE, CHARSET...) removed');
    rep(/\s+UNSIGNED\b/gi, '', 'UNSIGNED ignored');
    rep(/\s+ZEROFILL\b/gi, '');
    rep(/\s+(?:CHARACTER\s+SET|CHARSET)\s+\w+/gi, '');
    rep(/\s+COLLATE\s+\w+/gi, '');
    rep(/\s+ON\s+UPDATE\s+CURRENT_TIMESTAMP(?:\(\))?/gi, '', 'ON UPDATE CURRENT_TIMESTAMP ignored');
    rep(/\s+COMMENT\s+\u0001\d+\u0002/gi, '', 'column COMMENT removed');
    rep(/\s+(?:AFTER\s+\w+|FIRST)\s*$/gi, '', 'AFTER / FIRST column position ignored');
    rep(/\b(?:ENUM|SET)\s*\([^)]*\)/gi, 'TEXT', 'ENUM became TEXT (values are not enforced)');
    rep(/\bCAST\s*\(([^()]+?)\s+AS\s+(?:SIGNED|UNSIGNED)(?:\s+INTEGER)?\s*\)/gi, 'CAST($1 AS INTEGER)', 'CAST AS SIGNED became INTEGER');
    rep(/\bCAST\s*\(([^()]+?)\s+AS\s+CHAR(?:\(\d+\))?\s*\)/gi, 'CAST($1 AS TEXT)', 'CAST AS CHAR became TEXT');
    rep(/\bCAST\s*\(([^()]+?)\s+AS\s+DECIMAL(?:\(\d+(?:,\s*\d+)?\))?\s*\)/gi, 'CAST($1 AS REAL)', 'CAST AS DECIMAL became REAL');
    rep(/\bSTART\s+TRANSACTION\b/gi, 'BEGIN');
    rep(/<=>/g, ' IS ', '<=> became IS');
    rep(/\b(\w+(?:\.\w+)?|\))\s+DIV\s+(\w+(?:\.\w+)?|\()/gi, 'CAST($1 / $2 AS INTEGER)', 'DIV became integer division');
    rep(/\bRLIKE\b/gi, 'REGEXP');
    rep(/\bREGEXP\b/gi, 'REGEXP');
    rep(/\bEXPLAIN\s+(?=SELECT)/gi, 'EXPLAIN QUERY PLAN ', 'EXPLAIN shows the SQLite plan, not MySQL output');
    // INTERVAL date math
    const ARG = '(NOW\\(\\)|CURDATE\\(\\)|CURRENT_DATE(?:\\(\\))?|CURRENT_TIMESTAMP(?:\\(\\))?|\\u0001\\d+\\u0002|"?\\w+"?(?:\\."?\\w+"?)?)';
    rep(new RegExp('\\b(?:DATE_ADD|ADDDATE)\\s*\\(\\s*' + ARG + '\\s*,\\s*INTERVAL\\s+(-?[\\w.]+|\\u0001\\d+\\u0002)\\s+(\\w+)\\s*\\)', 'gi'), (m, a, n, u) => `DATE_ADD_I(${a}, ${n.replace(/^\u0001(\d+)\u0002$/, '$&')}, '${u}')`, 'DATE_ADD with INTERVAL handled');
    rep(new RegExp('\\b(?:DATE_SUB|SUBDATE)\\s*\\(\\s*' + ARG + '\\s*,\\s*INTERVAL\\s+(-?[\\w.]+|\\u0001\\d+\\u0002)\\s+(\\w+)\\s*\\)', 'gi'), (m, a, n, u) => `DATE_SUB_I(${a}, ${n}, '${u}')`, 'DATE_SUB with INTERVAL handled');
    rep(new RegExp(ARG + '\\s*([+-])\\s*INTERVAL\\s+(-?[\\w.]+|\\u0001\\d+\\u0002)\\s+(\\w+)', 'gi'), (m, a, op, n, u) => `${op === '+' ? 'DATE_ADD_I' : 'DATE_SUB_I'}(${a}, ${n}, '${u}')`, 'date + INTERVAL handled');
    rep(/\bCURRENT_DATE\b(?!\s*\()/gi, 'CURDATE()');
    rep(/\bNOW\s*\(\s*\d*\s*\)/gi, 'NOW()');
    rep(/\bTIMESTAMPDIFF\s*\(\s*(\w+)\s*,/gi, "TIMESTAMPDIFF('$1',");
    rep(/\bSUBSTRING\s*\(/gi, 'substr(');
    rep(/\bLAST_INSERT_ID\s*\(\s*\)/gi, 'last_insert_rowid()');
    rep(/\bFORMAT\s*\(/gi, 'MY_FORMAT(');
    rep(/(?<!^\s*)\bTRUNCATE\s*\(/gi, 'MY_TRUNC(');
    if (/\|\|/.test(s)) throw new Error("In MySQL, || means OR, not string join. Use CONCAT(a, b). (Blocked here to avoid a silently different result.)");
    // ON DUPLICATE KEY UPDATE
    const od = /\bON\s+DUPLICATE\s+KEY\s+UPDATE\b([\s\S]*)$/i.exec(s);
    if (od) { const ins = /^\s*INSERT\s+(?:OR\s+IGNORE\s+)?INTO\s+("?\w+"?)/i.exec(s); if (!ins) throw new Error('ON DUPLICATE KEY UPDATE is only supported on INSERT.');
      const t = unq(ins[1]); let target = ''; try { const ti = mdb.exec(`PRAGMA table_info("${t}")`)[0]; if (ti) { const pk = ti.values.filter(c => c[5]).sort((a, b) => a[5] - b[5]).map(c => '"' + c[1] + '"'); if (pk.length) target = ' (' + pk.join(', ') + ')'; } } catch (e) { }
      if (!target) throw new Error(`ON DUPLICATE KEY UPDATE needs table '${t}' to exist with a PRIMARY KEY (UNIQUE-only keys are not handled).`);
      const set = od[1].replace(/\bVALUES\s*\(\s*"?(\w+)"?\s*\)/gi, 'excluded."$1"'); s = s.slice(0, od.index) + 'ON CONFLICT' + target + ' DO UPDATE SET' + set; N('ON DUPLICATE KEY UPDATE became ON CONFLICT ... DO UPDATE (conflict on the PRIMARY KEY only)'); }
    return s;
  });
  return { sql: s, notes };
}
const tbls = () => (mdb.exec("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name")[0] || { values: [] }).values.map(r => r[0]);
const likeRe = p => new RegExp('^' + p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*').replace(/_/g, '.') + '$', 'i');
const unquote = x => x.replace(/^['"`]|['"`]$/g, '');
const hasTable = n => { if (!tbls().some(t => t.toLowerCase() === n.toLowerCase())) throw new Error(`ERROR 1146 (42S02): Table '${curDb}.${n}' doesn't exist`); };
export function special(sql) {
  const s = sql.trim().replace(/;+\s*$/, ''); let m;
  if (/^SHOW\s+(?:DATABASES|SCHEMAS)$/i.test(s)) return { columns: ['Database'], values: ['information_schema', ...dbs].sort().map(x => [x]) };
  if ((m = /^SHOW\s+(FULL\s+)?TABLES(?:\s+(?:FROM|IN)\s+\w+)?(?:\s+LIKE\s+('[^']*'|"[^"]*"))?$/i.exec(s))) { let l = tbls(); if (m[2]) { const re = likeRe(unquote(m[2])); l = l.filter(x => re.test(x)); } return { columns: ['Tables_in_' + curDb].concat(m[1] ? ['Table_type'] : []), values: l.map(x => m[1] ? [x, 'BASE TABLE'] : [x]) }; }
  if ((m = /^(?:DESCRIBE|DESC|EXPLAIN|SHOW\s+(?:FULL\s+)?(?:COLUMNS|FIELDS)\s+(?:FROM|IN))\s+[`"]?(\w+)[`"]?(?:\s+(?:FROM|IN)\s+\w+)?$/i.exec(s))) { hasTable(m[1]); const r = mdb.exec(`PRAGMA table_info("${m[1]}")`)[0]; const ddl = (mdb.exec('SELECT sql FROM sqlite_master WHERE name=?', [m[1]])[0] || { values: [['']] }).values[0][0] || ''; const ai = /AUTOINCREMENT/i.test(ddl);
    return { columns: ['Field', 'Type', 'Null', 'Key', 'Default', 'Extra'], values: r.values.map(c => [c[1], c[2] || '', c[3] ? 'NO' : 'YES', c[5] ? 'PRI' : '', c[4] == null ? null : String(c[4]).replace(/^'|'$/g, ''), c[5] && ai ? 'auto_increment' : '']) }; }
  if ((m = /^SHOW\s+(?:INDEX|INDEXES|KEYS)\s+(?:FROM|IN)\s+[`"]?(\w+)[`"]?$/i.exec(s))) { hasTable(m[1]); const rows = []; const pk = mdb.exec(`PRAGMA table_info("${m[1]}")`)[0].values.filter(c => c[5]).sort((a, b) => a[5] - b[5]); pk.forEach((c, i) => rows.push([m[1], 0, 'PRIMARY', i + 1, c[1], 'A', 'BTREE']));
    for (const ix of (mdb.exec(`PRAGMA index_list("${m[1]}")`)[0] || { values: [] }).values) { if (ix[3] === 'pk') continue; (mdb.exec(`PRAGMA index_info("${ix[1]}")`)[0] || { values: [] }).values.forEach((c, i) => rows.push([m[1], ix[2] ? 0 : 1, ix[1], i + 1, c[2], 'A', 'BTREE'])); }
    return { columns: ['Table', 'Non_unique', 'Key_name', 'Seq_in_index', 'Column_name', 'Collation', 'Index_type'], values: rows }; }
  if ((m = /^SHOW\s+CREATE\s+TABLE\s+[`"]?(\w+)[`"]?$/i.exec(s))) { hasTable(m[1]); const r = mdb.exec('SELECT sql FROM sqlite_master WHERE name=?', [m[1]])[0]; return { columns: ['Table', 'Create Table (SQLite form, not real MySQL)'], values: [[m[1], r.values[0][0]]] }; }
  if (/^SHOW\s+WARNINGS$/i.test(s) || /^SHOW\s+ERRORS$/i.test(s)) return { columns: ['Level', 'Code', 'Message'], values: [] };
  if ((m = /^USE\s+[`"]?(\w+)[`"]?$/i.exec(s))) { if (![...dbs].some(d => d.toLowerCase() === m[1].toLowerCase()) && !/^information_schema$/i.test(m[1])) throw new Error(`ERROR 1049 (42000): Unknown database '${m[1]}'`); curDb = [...dbs].find(d => d.toLowerCase() === m[1].toLowerCase()) || m[1]; return { columns: ['Result'], values: [['Database changed to ' + curDb + ' (note: all databases share one scratch space of tables)']] }; }
  if ((m = /^CREATE\s+(?:DATABASE|SCHEMA)\s+(IF\s+NOT\s+EXISTS\s+)?[`"]?(\w+)[`"]?(?:\s+.*)?$/i.exec(s))) { if (dbs.has(m[2]) && !m[1]) throw new Error(`ERROR 1007 (HY000): Can't create database '${m[2]}'; database exists`); dbs.add(m[2]); return { columns: ['Result'], values: [['Query OK, 1 row affected (database name only: tables are shared in one scratch space)']] }; }
  if ((m = /^DROP\s+(?:DATABASE|SCHEMA)\s+(IF\s+EXISTS\s+)?[`"]?(\w+)[`"]?$/i.exec(s))) { if (!dbs.has(m[2])) { if (m[1]) return { columns: ['Result'], values: [['Query OK, 0 rows affected']] }; throw new Error(`ERROR 1008 (HY000): Can't drop database '${m[2]}'; database doesn't exist`); } if (m[2] === 'datalab_scratch') throw new Error("The scratch database 'datalab_scratch' cannot be dropped. Use the Reset button to clear everything."); dbs.delete(m[2]); if (curDb === m[2]) curDb = 'datalab_scratch'; return { columns: ['Result'], values: [['Query OK (database name removed; tables were not touched)']] }; }
  if (/^SELECT\s+DATABASE\s*\(\s*\)$/i.test(s)) return { columns: ['DATABASE()'], values: [[curDb]] };
  if (/^SET\s+(NAMES|CHARACTER\s+SET|autocommit|sql_mode|foreign_key_checks|time_zone|SESSION|GLOBAL)\b/i.test(s)) return { columns: ['Result'], values: [['SET accepted and ignored (no server settings here)']] };
  if (/^SET\s+@/i.test(s)) throw new Error('User variables (@x) are not supported.');
  return null;
}
const mapErr = (e, p) => { let m = e.message || String(e), x;
  if ((x = /no such table: (.+)/.exec(m))) return `ERROR 1146 (42S02): Table '${curDb}.${x[1].replace(/"/g, '')}' doesn't exist`;
  if ((x = /no such column: (.+)/.exec(m))) return `ERROR 1054 (42S22): Unknown column '${x[1].replace(/"/g, '')}' in 'field list'`;
  if ((x = /no such function: (\w+)/.exec(m))) return `MySQL function ${x[1].toUpperCase()}() is not supported in compatibility mode. See the list under "What works" for supported functions.`;
  if ((x = /table "?(\w+)"? already exists/.exec(m))) return `ERROR 1050 (42S01): Table '${x[1]}' already exists`;
  if (/UNIQUE constraint failed: (.+)/.test(m)) return `ERROR 1062 (23000): Duplicate entry for key '${/failed: (.+)/.exec(m)[1]}'`;
  if (/NOT NULL constraint failed: (.+)/.test(m)) return `ERROR 1048 (23000): Column '${/failed: \w+\.(\w+)/.exec(m)?.[1] || ''}' cannot be null`;
  if (/syntax error|incomplete input/.test(m)) return `ERROR 1064 (42000): You have an error in your SQL syntax (${m}). The check was done by SQLite behind the scenes, so the wording differs from real MySQL.`;
  return m; };
export function runMy(sql) {
  for (const [re, msg] of UNSUPPORTED) if (protect(sql.replace(/--[^\n]*|\/\*[\s\S]*?\*\//g, ''), x => x).match(re)) throw new Error(msg);
  const clean = sql.replace(/^\s*--[^\n]*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
  const parts = clean.split(/;\s*(?=(?:[^']*'[^']*')*[^']*$)/).map(x => x.trim()).filter(Boolean); const sets = []; const notes = [];
  for (const p of parts) { try { const sp = special(p); if (sp) { sets.push(sp); continue; } const tr = translate(p); tr.notes.forEach(n => notes.includes(n) || notes.push(n)); const r = mdb.exec(tr.sql); if (r.length) sets.push(...r); else if (!/^\s*(SELECT|WITH|PRAGMA|EXPLAIN)\b/i.test(tr.sql)) { const n = mdb.getRowsModified(); sets.push({ columns: ['Result'], values: [[/^\s*(INSERT|UPDATE|DELETE|REPLACE)/i.test(tr.sql) ? `Query OK, ${n} row${n === 1 ? '' : 's'} affected` : 'Query OK']] }); } } catch (e) { const err = new Error(mapErr(e, p)); throw err; } }
  return { sets, notes };
}
export function runMyOn(db, sql) { const old = mdb; mdb = db; try { return runMy(sql); } finally { mdb = old; } }
export function registerFuncs(db) { for (const [n, f] of Object.entries(FUNCS)) { if (f.length && !/\.\.\./.test(String(f).split('=>')[0])) { db.create_function(n, f); continue; } for (let k = 0; k <= 8; k++) { const g = (...a) => f(...a); Object.defineProperty(g, 'length', { value: k }); db.create_function(n, g); } } }
async function open() { if (mdb) return mdb; lib = lib || await window.initSqlJs({ locateFile: f => 'vendor/' + f }); mdb = new lib.Database(); registerFuncs(mdb); return mdb; }
export function __setTestDb(d) { mdb = d; }
const SAMPLE = `CREATE TABLE students (\n  id INT AUTO_INCREMENT PRIMARY KEY,\n  name VARCHAR(50) NOT NULL,\n  city VARCHAR(30),\n  score INT UNSIGNED\n) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;\nINSERT INTO students (name, city, score) VALUES ('Omar','Cairo',88),('Salma','Giza',95),('Youssef','Cairo',72);\nSELECT city, CONCAT(COUNT(*), ' students') AS n, GROUP_CONCAT(name SEPARATOR ', ') AS names FROM students GROUP BY city;`;
export function paneMy(ctx, el) {
  el.innerHTML = `<div class="card"><div class="row" style="flex-wrap:wrap;gap:6px"><span class="chip" style="--c:var(--warn,#f5a524)">SIMULATED · MySQL compatibility mode</span><span class="grow"></span><span class="btn sm ghost" id="my-help">What works</span><span class="btn sm ghost danger" id="my-reset">Reset</span></div>
  <div class="mu xs" style="margin:6px 0"><b>This is not a MySQL server.</b> A real MySQL server cannot run inside an Android app. This mode runs SQLite with a translator for common MySQL syntax (backticks, AUTO_INCREMENT, ENGINE=, UNSIGNED, SHOW TABLES, DESCRIBE, SHOW CREATE TABLE) and MySQL functions (CONCAT, DATE_FORMAT, NOW, IF, LEFT, DATEDIFF...). It is good for practising MySQL-style queries. Differences stay: text comparison is case-sensitive, ON DUPLICATE KEY, stored procedures, triggers and users are unavailable, and error messages are SQLite's. Use the PostgreSQL tab for a real server-grade engine.</div><div id="my-ed"></div>
  <div class="row" style="margin-top:8px"><span class="btn sm" id="my-run">Run</span><span class="btn sm ghost" id="my-ex">Load example</span><span class="mu xs" id="my-st"></span></div><div id="my-msg" class="sm"></div><div id="my-notes" class="mu xs"></div><div id="my-out"></div></div>`;
  const msg = el.querySelector('#my-msg'), out = el.querySelector('#my-out'), nt = el.querySelector('#my-notes');
  const ed = makeEditor(ctx.state.mysql || 'SHOW TABLES;', v => { ctx.state.mysql = v; ctx.save(); }, { minh: 110, hl: Q.highlight, onRun: () => run() }); el.querySelector('#my-ed').appendChild(ed);
  const tab = r => `<div class="tblw"><table><thead><tr>${r.columns.map(c => `<th>${E(c)}</th>`).join('')}</tr></thead><tbody>${r.values.slice(0, 200).map(x => `<tr>${x.map(v => `<td>${v === null ? '<span class="mu">NULL</span>' : E(String(v).slice(0, 120))}</td>`).join('')}</tr>`).join('')}</tbody></table></div><div class="mu xs">${r.values.length} rows</div>`;
  const run = async () => { msg.innerHTML = out.innerHTML = nt.textContent = ''; try { await open(); const r = runMy(ed.ta.value); out.innerHTML = r.sets.length ? r.sets.map(tab).join('') : '<div class="mu sm">OK (no rows returned)</div>'; if (r.notes.length) nt.textContent = 'Translated for SQLite: ' + r.notes.join('; ') + '.'; } catch (e) { msg.innerHTML = errBox({ title: e.message || String(e), raw: e.message || String(e), ar: arSql(e.message || String(e)) }); reveal(msg); } };
  el.querySelector('#my-help').onclick = () => sheet(`<div class="h2">MySQL mode: what works</div><div class="mu xs" style="margin-bottom:8px">SIMULATED. You type MySQL. It is translated to SQLite and run offline on this phone. Unsupported things show a clear message instead of a wrong result.</div><div class="lbl">Commands</div><ul class="sm">${SUPPORTED.statements.map(x => '<li>' + E(x) + '</li>').join('')}</ul><div class="lbl">Functions</div><div class="sm mu">${SUPPORTED.functions.join(', ')}</div><div class="lbl" style="margin-top:8px">Known gaps</div><ul class="sm">${SUPPORTED.gaps.map(x => '<li>' + E(x) + '</li>').join('')}</ul>`);
  el.querySelector('#my-run').onclick = run;
  el.querySelector('#my-ex').onclick = () => { ed.ta.value = SAMPLE; ed.ta.dispatchEvent(new Event('input')); };
  el.querySelector('#my-reset').onclick = () => { if (!confirm('Delete everything in the MySQL-mode scratch database?')) return; if (mdb) { try { mdb.close(); } catch (e) { } } mdb = null; out.innerHTML = ''; ctx.toast('Reset'); };
}
