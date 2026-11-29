// Linux Lab: a SIMULATED shell (not a real Linux). Virtual filesystem, pipes, redirects, permissions.
// Pure logic, testable in Node.

export function initialFS() {
  const d = (m = 0o755) => ({ t: 'd', m, o: 'user', g: 'user', c: {} });
  const f = (txt, m = 0o644, o = 'user') => ({ t: 'f', m, o, g: o, d: txt });
  const root = d();
  root.c.home = d(); root.c.home.c.user = d();
  const h = root.c.home.c.user.c;
  h.docs = d(); h.projects = d(); h.logs = d();
  h['notes.txt'] = f('buy milk\nlearn linux\nlearn sql\npractice grep\n');
  h['.bashrc'] = f('# bashrc\nalias ll="ls -l"\n');
  h.docs.c['readme.md'] = f('# Readme\nThis is the lab.\n');
  h.docs.c['todo.txt'] = f('one\ntwo\nthree\ntwo\n');
  h.projects.c['app.py'] = f('print("hello")\n');
  h.projects.c['run.sh'] = f('#!/bin/bash\necho hi\n', 0o644);
  h.logs.c['access.log'] = f(['10.0.0.1 GET /index 200', '10.0.0.2 GET /login 200', '10.0.0.1 POST /login 401', '10.0.0.3 GET /index 200', '10.0.0.1 GET /admin 403', '10.0.0.2 GET /index 500', ''].join('\n'));
  h.logs.c['error.log'] = f('ERROR disk full\nWARN slow query\nERROR timeout\nINFO started\n');
  root.c.etc = d(); root.c.etc.c.hosts = f('127.0.0.1 localhost\n'); root.c.etc.c.passwd = f('root:x:0:0\nuser:x:1000:1000\n');
  root.c.etc.c.shadow = f('secret\n', 0o600, 'root');
  root.c.tmp = d(0o777); root.c.var = d(); root.c.var.c.log = d(); root.c.usr = d(); root.c.usr.c.bin = d();
  return root;
}
// fix: helper used above
function ensureDocs(root) { return root; }

const OCT = m => (m & 0o777).toString(8).padStart(3, '0');
function modeStr(n) {
  const r = 'rwxrwxrwx'; let s = ''; for (let i = 0; i < 9; i++) s += (n & (1 << (8 - i))) ? r[i] : '-'; return s;
}

export class Shell {
  constructor(fs, opts = {}) {
    this.fs = fs || initialFS(); this.cwd = ['home', 'user']; this.user = 'user';
    this.env = { HOME: '/home/user', USER: 'user', PATH: '/usr/bin:/bin', SHELL: '/bin/bash' };
    this.hist = []; this.lastCode = 0; this.aliases = { ll: 'ls -l' };
    this.sudo = false;
  }
  // ---- paths ----
  resolve(p) {
    if (p === '~' || p.startsWith('~/')) p = this.env.HOME + p.slice(1);
    const parts = p.startsWith('/') ? [] : this.cwd.slice();
    for (const s of p.split('/')) { if (!s || s === '.') continue; if (s === '..') parts.pop(); else parts.push(s); }
    return parts;
  }
  node(parts) { let n = this.fs; for (const s of parts) { if (!n || n.t !== 'd' || !n.c[s]) return null; n = n.c[s]; } return n; }
  canRead(n) { return this.sudo || this.user === 'root' || (n.o === this.user ? n.m & 0o400 : n.m & 0o004); }
  canWrite(n) { return this.sudo || (n.o === this.user ? n.m & 0o200 : n.m & 0o002); }
  canExec(n) { return this.sudo || (n.o === this.user ? n.m & 0o100 : n.m & 0o001); }
  pwd() { return '/' + this.cwd.join('/'); }
  prompt() { const p = this.pwd(); const h = this.env.HOME; return `${this.user}@lab:${p === h ? '~' : p.startsWith(h + '/') ? '~' + p.slice(h.length) : p}$ `; }

  // ---- parsing ----
  tokenize(line) {
    const out = []; let cur = '', q = null, has = false, qd = false;
    const push = () => { out.push(qd ? '\u0001' + cur : cur); cur = ''; has = false; qd = false; };
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (q) { if (ch === q) q = null; else if (q === '"' && ch === '$') { const m = /^\$(\w+)/.exec(line.slice(i)); if (m) { cur += this.env[m[1]] ?? ''; i += m[0].length - 1; } else cur += ch; } else cur += ch; continue; }
      if (ch === '"' || ch === "'") { q = ch; has = true; qd = true; continue; }
      if (ch === ' ' || ch === '\t') { if (cur || has) push(); continue; }
      if (ch === '|' || ch === '<' || ch === ';') { if (cur || has) push(); out.push({ op: ch }); continue; }
      if (ch === '>' ) { if (cur === '2' && !qd) { cur = ''; if (line[i + 1] === '>') { i++; out.push({ op: '2>>' }); } else out.push({ op: '2>' }); } else { if (cur || has) push(); if (line[i + 1] === '>') { i++; out.push({ op: '>>' }); } else out.push({ op: '>' }); } continue; }
      if (ch === '&' && line[i + 1] === '&') { if (cur || has) push(); i++; out.push({ op: '&&' }); continue; }
      if (ch === '$') { const m = /^\$(\w+|\?)/.exec(line.slice(i)); if (m) { cur += m[1] === '?' ? String(this.lastCode) : (this.env[m[1]] ?? ''); i += m[0].length - 1; has = true; continue; } }
      cur += ch;
    }
    if (q) throw new Error('unexpected EOF while looking for matching quote');
    if (cur || has) push();
    return out;
  }
  glob(arg) {
    if (!/[*?]/.test(arg)) return [arg];
    const idx = arg.lastIndexOf('/'); const dir = idx >= 0 ? arg.slice(0, idx + 1) : ''; const pat = arg.slice(idx + 1);
    const dn = this.node(this.resolve(dir || '.')); if (!dn || dn.t !== 'd') return [arg];
    const rx = new RegExp('^' + pat.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$');
    const m = Object.keys(dn.c).filter(k => !k.startsWith('.') && rx.test(k)).sort().map(k => dir + k);
    return m.length ? m : [arg];
  }

  run(line) {
    line = line.trim(); if (!line) return { out: '', err: '' };
    this.hist.push(line);
    let toks;
    try { toks = this.tokenize(line); } catch (e) { return { out: '', err: 'bash: ' + e.message + '\n', code: 2 }; }
    // split on ; and &&
    const seq = []; let cur = [], sepBefore = ';';
    for (const t of toks) { if (t.op === ';' || t.op === '&&') { seq.push({ toks: cur, sep: sepBefore }); cur = []; sepBefore = t.op; } else cur.push(t); }
    seq.push({ toks: cur, sep: sepBefore });
    let out = '', err = '';
    for (const s of seq) {
      if (s.sep === '&&' && this.lastCode !== 0) continue;
      if (!s.toks.length) continue;
      const r = this.pipeline(s.toks); out += r.out; err += r.err; this.lastCode = r.code;
    }
    return { out, err, code: this.lastCode };
  }
  pipeline(toks) {
    const cmds = []; let cur = [];
    for (const t of toks) { if (t.op === '|') { cmds.push(cur); cur = []; } else cur.push(t); }
    cmds.push(cur);
    let input = null, last = { out: '', err: '', code: 0 }, errAll = '';
    for (let i = 0; i < cmds.length; i++) {
      last = this.simple(cmds[i], input); errAll += last.err; input = last.out;
    }
    return { out: last.out, err: errAll, code: last.code };
  }
  simple(toks, input) {
    let args = [], redir = [];
    for (let i = 0; i < toks.length; i++) {
      const t = toks[i];
      if (t.op) { let target = toks[i + 1]; if (typeof target !== 'string') return { out: '', err: 'bash: syntax error near unexpected token\n', code: 2 }; if (target.startsWith('\u0001')) target = target.slice(1); redir.push([t.op, target]); i++; }
      else args.push(t);
    }
    if (!args.length) return { out: '', err: '', code: 0 };
    const unq0 = a => typeof a === 'string' && a.startsWith('\u0001') ? a.slice(1) : a;
    args[0] = unq0(args[0]);
    if (this.aliases[args[0]]) args = [...this.aliases[args[0]].split(' '), ...args.slice(1)];
    let sudo = false;
    if (args[0] === 'sudo') { args.shift(); sudo = true; if (!args.length) return { out: '', err: 'usage: sudo command\n', code: 1 }; }
    args = [args[0], ...args.slice(1).flatMap(a => typeof a === 'string' && a.startsWith('\u0001') ? [a.slice(1)] : this.glob(a))];
    for (const [op, tg] of redir) if (op === '<') { const n = this.node(this.resolve(tg)); if (!n) return { out: '', err: `bash: ${tg}: No such file or directory\n`, code: 1 }; if (n.t === 'f') input = n.d; }
    const prev = this.sudo; this.sudo = sudo || this.sudo;
    let r;
    try { r = this.exec(args, input); } catch (e) { r = { out: '', err: args[0] + ': ' + e.message + '\n', code: 1 }; }
    this.sudo = prev;
    let out = r.out, err = r.err || '';
    for (const [op, tg] of redir) {
      if (op === '>' || op === '>>') { const w = this.writeFile(tg, out, op === '>>'); if (w) { err += w; r.code = 1; } else out = ''; }
      if (op === '2>' || op === '2>>') { const w = this.writeFile(tg, err, op === '2>>'); if (w) { err += w; } else err = ''; }
    }
    return { out, err, code: r.code ?? 0 };
  }
  writeFile(p, text, append) {
    const parts = this.resolve(p); const name = parts.pop(); const dir = this.node(parts);
    if (!dir || dir.t !== 'd') return `bash: ${p}: No such file or directory\n`;
    const ex = dir.c[name];
    if (ex) { if (ex.t === 'd') return `bash: ${p}: Is a directory\n`; if (!this.canWrite(ex)) return `bash: ${p}: Permission denied\n`; ex.d = append ? ex.d + text : text; return ''; }
    if (!this.canWrite(dir)) return `bash: ${p}: Permission denied\n`;
    dir.c[name] = { t: 'f', m: 0o644, o: this.sudo ? 'root' : this.user, g: this.user, d: text }; return '';
  }
  readFile(p) {
    const n = this.node(this.resolve(p));
    if (!n) throw new Error(`${p}: No such file or directory`);
    if (n.t === 'd') throw new Error(`${p}: Is a directory`);
    if (!this.canRead(n)) throw new Error(`${p}: Permission denied`);
    return n.d;
  }
  // ---- commands ----
  exec(a, input) {
    const [cmd, ...rest] = a; const flags = rest.filter(x => /^-[a-zA-Z0-9]+$/.test(x)).join('').replace(/-/g, ''); const pos = rest.filter(x => !/^-[a-zA-Z0-9]+$/.test(x) || x === '-');
    const ok = out => ({ out, code: 0 });
    const bad = (msg, code = 1) => ({ out: '', err: msg + '\n', code });
    const text = () => pos.length ? pos.map(p => this.readFile(p)).join('') : (input ?? '');
    const lines = s => { const l = s.split('\n'); if (l[l.length - 1] === '') l.pop(); return l; };
    switch (cmd) {
      case 'pwd': return ok(this.pwd() + '\n');
      case 'whoami': return ok((this.sudo ? 'root' : this.user) + '\n');
      case 'id': return ok(`uid=1000(user) gid=1000(user) groups=1000(user)\n`);
      case 'hostname': return ok('lab\n');
      case 'date': return ok('Fri Dec  4 10:00:00 UTC 2026\n');
      case 'uname': return ok(flags.includes('a') ? 'Linux lab 6.5.0 x86_64 GNU/Linux (simulated)\n' : 'Linux\n');
      case 'clear': return { out: '\f', code: 0 };
      case 'echo': { const n = rest[0] === '-n'; return ok((n ? rest.slice(1) : rest).join(' ') + (n ? '' : '\n')); }
      case 'cd': { const t = pos[0] ?? '~'; const parts = this.resolve(t); const n = this.node(parts); if (!n) return bad(`bash: cd: ${t}: No such file or directory`); if (n.t !== 'd') return bad(`bash: cd: ${t}: Not a directory`); if (!this.canExec(n)) return bad(`bash: cd: ${t}: Permission denied`); this.cwd = parts; return ok(''); }
      case 'ls': {
        const targets = pos.length ? pos : ['.']; let out = '';
        const showAll = flags.includes('a'), long = flags.includes('l');
        for (const t of targets) {
          const n = this.node(this.resolve(t)); if (!n) return bad(`ls: cannot access '${t}': No such file or directory`, 2);
          if (targets.length > 1) out += t + ':\n';
          if (n.t === 'f') { out += (long ? this.longLine(t, n) : t) + '\n'; continue; }
          if (!this.canRead(n)) return bad(`ls: cannot open directory '${t}': Permission denied`, 2);
          let names = Object.keys(n.c).sort(); if (!showAll) names = names.filter(k => !k.startsWith('.'));
          if (showAll) names = ['.', '..', ...names];
          if (long) { out += `total ${names.length * 4}\n`; for (const k of names) { const c = n.c[k] || n; out += this.longLine(k, c) + '\n'; } }
          else out += names.join('  ') + (names.length ? '\n' : '');
        }
        return ok(out);
      }
      case 'cat': { if (!pos.length && input == null) return ok(''); let o = text(); if (flags.includes('n')) o = lines(o).map((l, i) => String(i + 1).padStart(6) + '\t' + l).join('\n') + '\n'; return ok(o); }
      case 'head': case 'tail': {
        let n = 10; const ni = rest.indexOf('-n'); let files = pos.slice(); if (ni >= 0) { n = parseInt(rest[ni + 1], 10); files = files.filter(x => x !== rest[ni + 1]); } else { const m = rest.find(x => /^-\d+$/.test(x)); if (m) n = -parseInt(m, 10); }
        const s = files.length ? files.map(p => this.readFile(p)).join('') : (input ?? ''); const l = lines(s);
        return ok((cmd === 'head' ? l.slice(0, n) : l.slice(-n)).join('\n') + (l.length ? '\n' : ''));
      }
      case 'wc': { const s = text(); const l = lines(s).length, w = s.split(/\s+/).filter(Boolean).length, c = s.length; if (flags.includes('l')) return ok(l + '\n'); if (flags.includes('w')) return ok(w + '\n'); if (flags.includes('c')) return ok(c + '\n'); return ok(`${l} ${w} ${c}\n`); }
      case 'sort': { let l = lines(text()); const num = flags.includes('n'); l.sort(num ? (x, y) => parseFloat(x) - parseFloat(y) : (x, y) => x < y ? -1 : x > y ? 1 : 0); if (flags.includes('r')) l.reverse(); if (flags.includes('u')) l = [...new Set(l)]; return ok(l.join('\n') + (l.length ? '\n' : '')); }
      case 'uniq': { const l = lines(text()); const o = []; for (const x of l) { const p = o[o.length - 1]; if (p && p.x === x) p.n++; else o.push({ x, n: 1 }); } return ok(o.map(r => flags.includes('c') ? String(r.n).padStart(7) + ' ' + r.x : r.x).join('\n') + (o.length ? '\n' : '')); }
      case 'tr': { const [f, t] = pos; const s = input ?? ''; if (flags.includes('d')) return ok(s.split('').filter(ch => !f.includes(ch)).join('')); const exp = x => x === 'a-z' ? 'abcdefghijklmnopqrstuvwxyz' : x === 'A-Z' ? 'ABCDEFGHIJKLMNOPQRSTUVWXYZ' : x; const F = exp(f), Tt = exp(t); return ok(s.split('').map(ch => { const i = F.indexOf(ch); return i < 0 ? ch : Tt[Math.min(i, Tt.length - 1)]; }).join('')); }
      case 'cut': { let d = '\t', fspec = '1'; const files = []; for (let i = 0; i < rest.length; i++) { const x = rest[i]; if (x === '-d') d = rest[++i]; else if (x.startsWith('-d')) d = x.slice(2); else if (x === '-f') fspec = rest[++i]; else if (x.startsWith('-f')) fspec = x.slice(2); else if (!x.startsWith('-')) files.push(x); } const fs = fspec.split(',').map(Number); const s = files.length ? files.map(p => this.readFile(p)).join('') : (input ?? ''); return ok(lines(s).map(l => { const p = l.split(d); return fs.map(i => p[i - 1] ?? '').join(d); }).join('\n') + '\n'); }
      case 'grep': {
        const pats = pos.filter(x => !x.startsWith('-')); const pat = pats[0]; const files = pats.slice(1);
        if (pat == null) return bad('usage: grep [OPTION]... PATTERN [FILE]...', 2);
        let rx; try { rx = new RegExp(flags.includes('F') ? pat.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : pat, flags.includes('i') ? 'i' : ''); } catch (e) { return bad('grep: Invalid regular expression', 2); }
        const inv = flags.includes('v'), cnt = flags.includes('c'), num = flags.includes('n'); let out = '', any = false;
        const srcs = files.length ? files.map(f => [f, this.readFile(f)]) : [[null, input ?? '']];
        for (const [f, s] of srcs) { let c = 0; lines(s).forEach((l, i) => { if (rx.test(l) !== inv) { c++; any = true; if (!cnt) out += (srcs.length > 1 ? f + ':' : '') + (num ? (i + 1) + ':' : '') + l + '\n'; } }); if (cnt) out += (srcs.length > 1 ? f + ':' : '') + c + '\n'; }
        return { out, code: any || cnt ? 0 : 1 };
      }
      case 'touch': for (const p of pos) { if (!this.node(this.resolve(p))) { const w = this.writeFile(p, '', false); if (w) return bad('touch: cannot touch ' + w.trim()); } } return ok('');
      case 'mkdir': for (const p of pos) { const parts = this.resolve(p); const name = parts.pop(); let dir = this.node(parts); if (!dir && flags.includes('p')) { dir = this.fs; for (const s of parts) { dir.c[s] = dir.c[s] || { t: 'd', m: 0o755, o: this.user, g: this.user, c: {} }; dir = dir.c[s]; } } if (!dir || dir.t !== 'd') return bad(`mkdir: cannot create directory '${p}': No such file or directory`); if (dir.c[name]) { if (flags.includes('p')) continue; return bad(`mkdir: cannot create directory '${p}': File exists`); } if (!this.canWrite(dir)) return bad(`mkdir: cannot create directory '${p}': Permission denied`); dir.c[name] = { t: 'd', m: 0o755, o: this.user, g: this.user, c: {} }; } return ok('');
      case 'rm': for (const p of pos) { const parts = this.resolve(p); const name = parts.pop(); const dir = this.node(parts); const n = dir && dir.c[name]; if (!n) { if (flags.includes('f')) continue; return bad(`rm: cannot remove '${p}': No such file or directory`); } if (n.t === 'd' && !flags.includes('r') && !flags.includes('R')) return bad(`rm: cannot remove '${p}': Is a directory`); if (!this.canWrite(dir)) return bad(`rm: cannot remove '${p}': Permission denied`); if (parts.length === 0 && name === '' ) return bad('rm: refusing'); delete dir.c[name]; } return ok('');
      case 'rmdir': for (const p of pos) { const parts = this.resolve(p); const name = parts.pop(); const dir = this.node(parts); const n = dir && dir.c[name]; if (!n) return bad(`rmdir: failed to remove '${p}': No such file or directory`); if (n.t !== 'd') return bad(`rmdir: failed to remove '${p}': Not a directory`); if (Object.keys(n.c).length) return bad(`rmdir: failed to remove '${p}': Directory not empty`); delete dir.c[name]; } return ok('');
      case 'cp': case 'mv': {
        const [src, dst] = pos; if (!src || !dst) return bad(`${cmd}: missing file operand`);
        const sp = this.resolve(src); const sname = sp.pop(); const sdir = this.node(sp); const sn = sdir && sdir.c[sname]; if (!sn) return bad(`${cmd}: cannot stat '${src}': No such file or directory`);
        if (sn.t === 'd' && cmd === 'cp' && !flags.includes('r')) return bad(`cp: -r not specified; omitting directory '${src}'`);
        let dp = this.resolve(dst); let dn = this.node(dp); let dname;
        if (dn && dn.t === 'd') dname = sname; else { dname = dp.pop(); dn = this.node(dp); }
        if (!dn || dn.t !== 'd') return bad(`${cmd}: cannot move to '${dst}': No such file or directory`);
        if (!this.canWrite(dn)) return bad(`${cmd}: cannot create '${dst}': Permission denied`);
        const clone = JSON.parse(JSON.stringify(sn)); clone.o = this.user; dn.c[dname] = cmd === 'cp' ? clone : sn;
        if (cmd === 'mv') { if (!(sdir === dn && sname === dname)) delete sdir.c[sname]; }
        return ok('');
      }
      case 'ln': { const [t, l] = pos.filter(x => !x.startsWith('-')); const w = this.writeFile(l, `-> ${t}\n`, false); return w ? bad(w.trim()) : ok(''); }
      case 'chmod': {
        const [mode, ...ps] = pos; if (!mode || !ps.length) return bad('chmod: missing operand');
        for (const p of ps) {
          const n = this.node(this.resolve(p)); if (!n) return bad(`chmod: cannot access '${p}': No such file or directory`);
          if (n.o !== this.user && !this.sudo) return bad(`chmod: changing permissions of '${p}': Operation not permitted`);
          if (/^[0-7]{3}$/.test(mode)) n.m = parseInt(mode, 8);
          else { const m = /^([ugoa]*)([+-=])([rwx]+)$/.exec(mode); if (!m) return bad(`chmod: invalid mode: '${mode}'`); const who = m[1] || 'a'; let bits = 0; for (const c of m[3]) bits |= c === 'r' ? 4 : c === 'w' ? 2 : 1; let mask = 0; for (const w of (who === 'a' ? 'ugo' : who)) mask |= bits << (w === 'u' ? 6 : w === 'g' ? 3 : 0); n.m = m[2] === '+' ? n.m | mask : m[2] === '-' ? n.m & ~mask : (n.m & ~((who === 'a' ? 0o777 : mask))) | mask; }
        } return ok('');
      }
      case 'chown': { const [own, ...ps] = pos; for (const p of ps) { const n = this.node(this.resolve(p)); if (!n) return bad(`chown: cannot access '${p}': No such file or directory`); if (!this.sudo) return bad(`chown: changing ownership of '${p}': Operation not permitted`); n.o = own.split(':')[0]; } return ok(''); }
      case 'find': {
        const start = pos[0] && !pos[0].startsWith('-') ? pos[0] : '.'; const ni = rest.indexOf('-name'); const ti = rest.indexOf('-type');
        const namePat = ni >= 0 ? rest[ni + 1] : null; const type = ti >= 0 ? rest[ti + 1] : null;
        const rx = namePat ? new RegExp('^' + namePat.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$') : null;
        const sn = this.node(this.resolve(start)); if (!sn) return bad(`find: '${start}': No such file or directory`); const out = [];
        const walk = (n, p) => { const base = p.split('/').pop(); if ((!rx || rx.test(base)) && (!type || (type === 'f' && n.t === 'f') || (type === 'd' && n.t === 'd'))) out.push(p); if (n.t === 'd') for (const k of Object.keys(n.c).sort()) walk(n.c[k], (p === '/' ? '' : p) + '/' + k); };
        walk(sn, start.replace(/(.)\/$/, '$1')); return ok(out.join('\n') + '\n');
      }
      case 'sed': { const e = pos[0]; const m = /^s(.)(.*?)\1(.*?)\1(g?)$/.exec(e || ''); if (!m) return bad('sed: only s/old/new/[g] is supported in the lab'); const rx = new RegExp(m[2], m[4]); const files = pos.slice(1); const s = files.length ? files.map(p => this.readFile(p)).join('') : (input ?? ''); return ok(lines(s).map(l => l.replace(rx, m[3])).join('\n') + '\n'); }
      case 'awk': { const prog = pos[0]; const fsi = rest.indexOf('-F'); const sep = fsi >= 0 ? rest[fsi + 1] : null; const files = pos.slice(1).filter(x => x !== sep); const s = files.length ? files.map(p => this.readFile(p)).join('') : (input ?? ''); const m = /^(?:\/(.*?)\/\s*)?\{\s*print\s*(.*?)\s*\}$/.exec(prog || ''); if (!m) return bad("awk: lab supports patterns like '/re/ {print $1, $3}'"); const rx = m[1] ? new RegExp(m[1]) : null; return ok(lines(s).filter(l => !rx || rx.test(l)).map(l => { const f = sep ? l.split(sep) : l.trim().split(/\s+/); if (!m[2]) return l; return m[2].split(/\s*,\s*/).map(x => x === '$0' ? l : x === 'NF' ? f.length : /^\$\d+$/.test(x) ? (f[+x.slice(1) - 1] ?? '') : x.replace(/^"|"$/g, '')).join(' '); }).join('\n') + '\n'); }
      case 'xargs': { const sub = pos.length ? pos : ['echo']; const items = (input ?? '').split(/\s+/).filter(Boolean); return this.exec([...sub, ...items], null); }
      case 'tee': { let o = input ?? ''; for (const p of pos) this.writeFile(p, o, flags.includes('a')); return ok(o); }
      case 'which': return pos[0] && ['ls', 'cat', 'grep', 'sed', 'awk', 'find', 'sort', 'echo'].includes(pos[0]) ? ok('/usr/bin/' + pos[0] + '\n') : { out: '', code: 1 };
      case 'env': return ok(Object.entries(this.env).map(([k, v]) => `${k}=${v}`).join('\n') + '\n');
      case 'export': for (const p of rest) { const m = /^(\w+)=(.*)$/.exec(p); if (m) this.env[m[1]] = m[2]; } return ok('');
      case 'alias': for (const p of rest) { const m = /^(\w+)=(.*)$/.exec(p); if (m) this.aliases[m[1]] = m[2]; } return ok('');
      case 'history': return ok(this.hist.map((h, i) => String(i + 1).padStart(5) + '  ' + h).join('\n') + '\n');
      case 'du': return ok('4\t.\n');
      case 'df': return ok('Filesystem  Size  Used Avail Use%\n/dev/sda1    20G  8G   12G  40%\n');
      case 'ps': return ok('  PID TTY          TIME CMD\n    1 pts/0    00:00:00 bash\n   42 pts/0    00:00:00 ps\n');
      case 'help': return ok('Lab commands: pwd cd ls cat head tail wc sort uniq tr cut grep find sed awk xargs tee touch mkdir rm rmdir cp mv ln chmod chown echo env export alias history id whoami date clear which ps df du\nRemember: this is a SIMULATED Linux (no apt, systemd, network, vim). Real commands run in Termux.\n');
      case 'man': return ok(`man ${pos[0] || ''}: not available in the simulator. Try '${pos[0] || 'cmd'} --help' in real Termux.\n`);
      case 'apt': case 'systemctl': case 'ssh': case 'curl': case 'vim': case 'nano': case 'top': return bad(`${cmd}: not available in the simulator. Use real Termux for this one.`);
      default:
        if (cmd.startsWith('./') || cmd.includes('/')) { const n = this.node(this.resolve(cmd)); if (!n) return bad(`bash: ${cmd}: No such file or directory`, 127); if (n.t === 'd') return bad(`bash: ${cmd}: Is a directory`, 126); if (!this.canExec(n)) return bad(`bash: ${cmd}: Permission denied`, 126); return ok('(simulated: script would run here)\n'); }
        return bad(`${cmd}: command not found`, 127);
    }
  }
  longLine(name, n) {
    const size = n.t === 'f' ? n.d.length : 4096;
    return `${n.t === 'd' ? 'd' : '-'}${modeStr(n.m)} 1 ${n.o} ${n.g} ${String(size).padStart(5)} Dec  4 10:00 ${name}`;
  }
}

// ---------- challenges ----------
// check(sh) -> true when solved. Each has a hint and a solution (shown on request).
export const CHALLENGES = [
  { id: 'c1', title: 'Where am I?', task: 'Print your current directory.', hint: 'pwd', sol: 'pwd', check: (sh, last) => /^pwd\b/.test(last) },
  { id: 'c2', title: 'List everything', task: 'List all files in your home including hidden ones, in long format.', hint: 'ls with -l and -a', sol: 'ls -la', check: (sh, last) => /^ls\s+(-la|-al|-l\s+-a|-a\s+-l)\b/.test(last) },
  { id: 'c3', title: 'Make a project', task: 'Create the nested folders ~/work/api/src in one command.', hint: 'mkdir -p', sol: 'mkdir -p ~/work/api/src', check: sh => !!sh.node(['home', 'user', 'work', 'api', 'src']) },
  { id: 'c4', title: 'Create and fill', task: 'Create ~/work/hello.txt containing the word hello.', hint: 'echo ... > file', sol: 'echo hello > ~/work/hello.txt', check: sh => { const n = sh.node(['home', 'user', 'work', 'hello.txt']); return n && /hello/.test(n.d); } },
  { id: 'c5', title: 'Find the errors', task: 'Count the ERROR lines in ~/logs/error.log. Run the command that prints just the number.', hint: 'grep -c', sol: 'grep -c ERROR ~/logs/error.log', check: (sh, last, out) => /grep/.test(last) && out.trim() === '2' },
  { id: 'c6', title: 'Failed logins', task: 'Show only the lines of ~/logs/access.log with status 401 or 403.', hint: 'grep -E is not in the lab; use grep with a regex like "40[13]"', sol: 'grep "40[13]" ~/logs/access.log', check: (sh, last, out) => /grep/.test(last) && out.trim().split('\n').length === 2 && /401/.test(out) && /403/.test(out) },
  { id: 'c7', title: 'Top visitor', task: 'Which IP appears most in access.log? Print IPs with counts, sorted by count, highest first.', hint: 'awk/cut | sort | uniq -c | sort -rn', sol: "cut -d' ' -f1 ~/logs/access.log | sort | uniq -c | sort -rn", check: (sh, last, out) => /uniq\s+-c/.test(last) && /sort\s+-(rn|nr)/.test(last) && /^\s*3 10\.0\.0\.1/.test(out) },
  { id: 'c8', title: 'Make it executable', task: 'Make ~/projects/run.sh executable for the owner.', hint: 'chmod u+x', sol: 'chmod u+x ~/projects/run.sh', check: sh => { const n = sh.node(['home', 'user', 'projects', 'run.sh']); return n && (n.m & 0o100) > 0; } },
  { id: 'c9', title: 'Lock it down', task: 'Make ~/notes.txt readable and writable only by you (600).', hint: 'chmod 600', sol: 'chmod 600 ~/notes.txt', check: sh => { const n = sh.node(['home', 'user', 'notes.txt']); return n && n.m === 0o600; } },
  { id: 'c10', title: 'Permission denied', task: 'Try to read /etc/shadow as a normal user, then read it with sudo.', hint: 'sudo cat', sol: 'sudo cat /etc/shadow', check: (sh, last, out) => /^sudo\s+cat\s+\/etc\/shadow/.test(last) && /secret/.test(out) },
  { id: 'c11', title: 'Move and rename', task: 'Move ~/notes.txt into ~/docs and rename it to todo-notes.txt.', hint: 'mv src dst', sol: 'mv ~/notes.txt ~/docs/todo-notes.txt', check: sh => !!sh.node(['home', 'user', 'docs', 'todo-notes.txt']) && !sh.node(['home', 'user', 'notes.txt']) },
  { id: 'c12', title: 'Find by name', task: 'Find all .txt files under your home.', hint: 'find ~ -name', sol: "find ~ -name '*.txt'", check: (sh, last, out) => /^find\b/.test(last) && /-name/.test(last) && /txt/.test(out) },
  { id: 'c13', title: 'Pipeline', task: 'Print the first 2 lines of ~/docs/todo.txt sorted alphabetically.', hint: 'head -n 2 file | sort', sol: 'head -n 2 ~/docs/todo.txt | sort', check: (sh, last, out) => /head/.test(last) && /\|\s*sort/.test(last) && out.trim() === 'one\ntwo' },
  { id: 'c14', title: 'Clean up safely', task: 'Delete the whole ~/work folder you created.', hint: 'rm -r', sol: 'rm -r ~/work', check: (sh, last) => /^rm\s/.test(last) && !sh.node(['home', 'user', 'work']) },
  { id: 'c15', title: 'Count requests', task: 'Print how many lines ~/logs/access.log has (use wc).', hint: 'wc -l file', sol: 'wc -l ~/logs/access.log', check: (sh, last, out) => /^wc\b/.test(last) && /\b6\b/.test(out) },
  { id: 'c16', title: 'Only POST', task: 'Show only the lines of ~/logs/access.log that contain POST.', hint: 'grep POST file', sol: 'grep POST ~/logs/access.log', check: (sh, last, out) => /grep/.test(last) && out.trim().split('\n').length === 1 && /POST/.test(out) },
  { id: 'c17', title: 'Unique pages', task: 'List each distinct page (3rd column) of access.log once, sorted.', hint: "awk '{print $3}' file | sort | uniq", sol: "awk '{print $3}' ~/logs/access.log | sort | uniq", check: (sh, last, out) => /sort/.test(last) && /uniq/.test(last) && out.trim().split('\n').join(',') === '/admin,/index,/login' },
  { id: 'c18', title: 'Backup a folder', task: 'Copy the whole ~/logs folder to ~/logs_backup.', hint: 'cp -r src dst', sol: 'cp -r ~/logs ~/logs_backup', check: sh => !!sh.node(['home', 'user', 'logs_backup', 'access.log']) },
  { id: 'c19', title: 'Append a line', task: 'Add the line done to the END of ~/docs/todo.txt without erasing it.', hint: 'echo ... >> file', sol: 'echo done >> ~/docs/todo.txt', check: sh => { const n = sh.node(['home', 'user', 'docs', 'todo.txt']); return n && /one/.test(n.d) && /done\s*$/.test(n.d); } },
  { id: 'c20', title: 'Last lines', task: 'Show only the last 2 lines of ~/logs/error.log.', hint: 'tail -n 2 file', sol: 'tail -n 2 ~/logs/error.log', check: (sh, last, out) => /^tail\b/.test(last) && out.trim().split('\n').length === 2 && /INFO started/.test(out) },
  { id: 'c21', title: 'Replace text', task: 'Print ~/docs/todo.txt with every two replaced by 2 (do not edit the file).', hint: "sed 's/old/new/g' file", sol: "sed 's/two/2/g' ~/docs/todo.txt", check: (sh, last, out) => /^sed\b/.test(last) && /\n2\n/.test(out) && !/two/.test(out) },
  { id: 'c22', title: 'Save the errors', task: 'Write only the ERROR lines of ~/logs/error.log into the new file ~/errors.txt.', hint: 'grep ... > file', sol: 'grep ERROR ~/logs/error.log > ~/errors.txt', check: sh => { const n = sh.node(['home', 'user', 'errors.txt']); return n && n.d.trim().split('\n').length === 2 && !/WARN/.test(n.d); } },
  { id: 'c23', title: 'Set a variable', task: 'Set the environment variable APP_ENV to prod for this shell.', hint: 'export NAME=value', sol: 'export APP_ENV=prod', check: sh => sh.env && sh.env.APP_ENV === 'prod' },
  { id: 'c24', title: 'Count words', task: 'Print the number of words in ~/docs/todo.txt.', hint: 'wc -w file', sol: 'wc -w ~/docs/todo.txt', check: (sh, last, out) => /^wc\b/.test(last) && /\b5\b/.test(out) },
  { id: 'c25', title: 'Top status code', task: 'Show each status code (last column) of access.log with how often it appears, most frequent first.', hint: "awk '{print $4}' file | sort | uniq -c | sort -rn", sol: "awk '{print $4}' ~/logs/access.log | sort | uniq -c | sort -rn", check: (sh, last, out) => /uniq\s+-c/.test(last) && /sort\s+-(rn|nr)/.test(last) && /^\s*3\s+200/.test(out) },
  { id: 'c26', title: 'Delete the backup', task: 'Delete ~/logs_backup and everything in it.', hint: 'rm -r', sol: 'rm -r ~/logs_backup', check: (sh, last) => /^rm\s/.test(last) && !sh.node(['home', 'user', 'logs_backup']) },
  { id: 'c27', title: 'Make it executable', task: 'Give the owner execute permission on ~/projects/run.sh.', hint: 'chmod u+x file', sol: 'chmod u+x ~/projects/run.sh', check: sh => { const n = sh.node(['home', 'user', 'projects', 'run.sh']); return n && (n.m & 0o100) !== 0; } },
  { id: 'c28', title: 'Find by name', task: 'List every .txt file anywhere under your home.', hint: "find ~ -name '*.txt'", sol: "find ~ -name '*.txt'", check: (sh, last, out) => /find/.test(last) && /notes\.txt/.test(out) && /todo\.txt/.test(out) },
  { id: 'c29', title: 'Just the addresses', task: 'Print each distinct IP address (first column) of ~/logs/access.log once.', hint: "cut -d' ' -f1 file | sort -u", sol: "cut -d' ' -f1 ~/logs/access.log | sort -u", check: (sh, last, out) => /cut/.test(last) && out.trim().split('\n').length === 3 && /10\.0\.0\.3/.test(out) },
  { id: 'c30', title: 'Shout it', task: 'Print ~/docs/todo.txt in ALL CAPITAL letters (do not edit the file).', hint: 'cat file | tr a-z A-Z', sol: 'cat ~/docs/todo.txt | tr a-z A-Z', check: (sh, last, out) => /tr/.test(last) && /\bONE\b/.test(out) && /\bDONE\b/.test(out) },
  { id: 'c31', title: 'Count the twos', task: 'Print how many lines of ~/docs/todo.txt contain the word two (just the number).', hint: 'grep -c pattern file', sol: 'grep -c two ~/docs/todo.txt', check: (sh, last, out) => /grep\s+-c/.test(last) && out.trim() === '2' },
  { id: 'c32', title: 'Show and save at once', task: 'Print the word ready AND write it to the new file ~/status.txt with one command.', hint: 'echo ready | tee file', sol: 'echo ready | tee ~/status.txt', check: (sh, last, out) => { const n = sh.node(['home', 'user', 'status.txt']); return n && /ready/.test(n.d) && /ready/.test(out); } },
];
