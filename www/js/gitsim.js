// Git simulator (SIMULATED, not real git). Models a repo in memory: working tree, index, commits, branches, merge (with conflicts), stash, tags.
export class GitSim {
  constructor() { this.reset(); }
  reset() { this.inited = false; this.wt = {}; this.idx = {}; this.commits = {}; this.br = {}; this.head = 'main'; this.n = 0; this.stash = []; this.tags = {}; this.merging = null; this.remote = null; this.upstream = {}; this.cfg = {}; this.reflog = []; }
  prompt() { return this.inited ? `user@lab:~/proj (${this.cur() || 'HEAD'})$ ` : 'user@lab:~/proj$ '; }
  cur() { return this.head in this.br || !this.commits[this.head] ? this.head : null; }
  tip() { return this.commits[this.headId()] || null; }
  headId() { return this.head in this.br ? this.br[this.head] : (this.commits[this.head] ? this.head : null); }
  tree() { const t = this.tip(); return t ? t.tree : {}; }
  sha(s) { let h = 0x811c9dc5; s += this.n; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0').slice(0, 7); }
  ignored(f) { const gi = this.wt['.gitignore']; if (!gi) return false; return gi.split('\n').map(x => x.trim()).filter(x => x && !x.startsWith('#')).some(p => { if (p.endsWith('/')) return f.startsWith(p); if (p.startsWith('*')) return f.endsWith(p.slice(1)); return f === p; }); }
  run(line) {
    line = line.trim(); if (!line) return { out: '' };
    // tiny shell helpers
    let m;
    if ((m = /^echo\s+(?:"([^"]*)"|'([^']*)'|(\S+))\s*(>>|>)\s*(\S+)$/.exec(line))) { const txt = m[1] ?? m[2] ?? m[3]; const f = m[5]; this.wt[f] = m[4] === '>' ? txt + '\n' : (this.wt[f] || '') + txt + '\n'; return { out: '' }; }
    if ((m = /^touch\s+(.+)$/.exec(line))) { for (const f of m[1].split(/\s+/)) if (!(f in this.wt)) this.wt[f] = ''; return { out: '' }; }
    if ((m = /^cat\s+(\S+)$/.exec(line))) return f_(this.wt, m[1], 'cat');
    if (/^ls(\s+-a)?$/.test(line)) return { out: Object.keys(this.wt).filter(f => !f.startsWith('.') || /-a/.test(line)).sort().join('\n') + (Object.keys(this.wt).length ? '\n' : '') };
    if ((m = /^rm\s+(?:-f\s+)?(\S+)$/.exec(line))) { if (!(m[1] in this.wt)) return { err: `rm: cannot remove '${m[1]}': No such file or directory\n` }; delete this.wt[m[1]]; return { out: '' }; }
    if (line === 'clear') return { clear: true };
    if (line === 'help') return { out: 'Shell helpers: echo "text" > file, echo "text" >> file, cat f, ls, touch f, rm f.\nGit: init add commit status log diff branch switch checkout merge restore reset revert stash tag show remote push pull clone config.\n' };
    const a = line.split(/\s+/); if (a[0] !== 'git') return { err: `${a[0]}: command not found (this lab knows git and a few file helpers; type help)\n` };
    const c = a[1], rest = a.slice(2);
    const need = () => this.inited ? null : { err: 'fatal: not a git repository (or any of the parent directories): .git\n' };
    if (c === 'init') { this.inited = true; return { out: 'Initialized empty Git repository in ~/proj/.git/\n' }; }
    if (c === 'config') { if (rest.length >= 2) this.cfg[rest[rest.length - 2]] = rest[rest.length - 1]; return { out: '' }; }
    if (c === 'clone') { this.inited = true; const r = this.fakeRemote(); this.remote = r; Object.assign(this.commits, JSON.parse(JSON.stringify(r.commits))); this.br = { main: r.br.main }; this.head = 'main'; this.wt = { ...this.commits[this.br.main].tree }; this.idx = { ...this.wt }; this.upstream.main = 'origin/main'; return { out: `Cloning into 'proj'...\ndone.\n` }; }
    const e = need(); if (e) return e;
    switch (c) {
      case 'status': return { out: this.status() };
      case 'add': {
        if (!rest.length) return { err: 'Nothing specified, nothing added.\n' };
        for (const f of rest) {
          if (f === '.' || f === '-A') { for (const k of Object.keys(this.wt)) if (!this.ignored(k)) this.idx[k] = this.wt[k]; for (const k of Object.keys(this.idx)) if (!(k in this.wt)) delete this.idx[k]; }
          else if (f in this.wt) { this.idx[f] = this.wt[f]; this.conflicts && delete this.conflicts[f]; } else if (f in this.idx || f in this.tree()) delete this.idx[f]; else return { err: `fatal: pathspec '${f}' did not match any files\n` };
        } if (this.merging) this.merging.resolved = true; return { out: '' };
      }
      case 'commit': {
        let mm = null; const i = rest.indexOf('-m'); if (i >= 0) mm = rest.slice(i + 1).join(' ').replace(/^["']|["']$/g, '');
        const all = rest.includes('-a') || rest.includes('-am'); const amend = rest.includes('--amend');
        const ami = rest.findIndex(x => /^-\w*m$/.test(x)); if (ami >= 0 && mm === null) mm = rest.slice(ami + 1).join(' ').replace(/^["']|["']$/g, '');
        if (all) for (const k of Object.keys(this.tree())) { if (k in this.wt) this.idx[k] = this.wt[k]; else delete this.idx[k]; }
        if (this.merging && this.hasMarkers()) return { err: 'error: Committing is not possible because you have unmerged files.\n' };
        if (!mm && !amend && !this.merging) return { err: 'Aborting commit due to empty commit message. Use: git commit -m "message"\n' };
        const same = JSON.stringify(this.idx) === JSON.stringify(this.tree());
        if (same && !amend && !this.merging) return { out: 'nothing to commit, working tree clean\n' };
        let parents = this.headId() ? [this.headId()] : []; let msg = mm;
        if (amend) { const t = this.tip(); parents = t.parents.slice(); msg = mm || t.msg; }
        if (this.merging) { parents = [this.headId(), this.merging.other]; msg = mm || `Merge branch '${this.merging.name}'`; }
        this.n++; const id = this.sha(msg + JSON.stringify(this.idx)); this.commits[id] = { id, msg, parents, tree: { ...this.idx }, author: this.cfg['user.name'] || 'you' };
        if (this.cur()) this.br[this.cur()] = id; else this.head = id; this.merging = null; this.reflog.unshift(`${id} commit: ${msg}`);
        return { out: `[${this.cur() || 'detached HEAD'} ${id}] ${msg}\n ${Object.keys(this.idx).length} file(s) in the commit\n` };
      }
      case 'log': {
        let id = this.headId(); if (!id) return { err: `fatal: your current branch '${this.head}' does not have any commits yet\n` };
        const one = rest.includes('--oneline'); const out = []; const seen = new Set(); const q = [id];
        while (q.length) { const x = q.shift(); if (seen.has(x)) continue; seen.add(x); const k = this.commits[x]; const refs = Object.entries(this.br).filter(([, v]) => v === x).map(([b]) => b === this.cur() ? 'HEAD -> ' + b : b).concat(Object.entries(this.tags).filter(([, v]) => v === x).map(([t]) => 'tag: ' + t)); out.push(one ? `${x}${refs.length ? ' (' + refs.join(', ') + ')' : ''} ${k.msg}` : `commit ${x}${refs.length ? ' (' + refs.join(', ') + ')' : ''}\nAuthor: ${k.author}\n\n    ${k.msg}\n`); q.push(...k.parents); }
        return { out: out.join('\n') + '\n' };
      }
      case 'diff': {
        const staged = rest.includes('--staged') || rest.includes('--cached'); const A = staged ? this.tree() : this.idx, B = staged ? this.idx : this.wt; let o = '';
        for (const f of new Set([...Object.keys(A), ...Object.keys(B)])) { if (this.ignored(f) && !(f in A)) continue; if (A[f] === B[f]) continue; if (!staged && !(f in A)) continue; o += `diff --git a/${f} b/${f}\n--- a/${f}\n+++ b/${f}\n` + diffLines(A[f] || '', B[f] || ''); }
        return { out: o || '' };
      }
      case 'branch': {
        if (rest[0] === '-d' || rest[0] === '-D') { const b = rest[1]; if (!(b in this.br)) return { err: `error: branch '${b}' not found.\n` }; if (b === this.cur()) return { err: `error: cannot delete branch '${b}' used by worktree\n` }; delete this.br[b]; return { out: `Deleted branch ${b}.\n` }; }
        if (rest[0] === '-m') { const [o, n] = rest.length === 3 ? [rest[1], rest[2]] : [this.cur(), rest[1]]; this.br[n] = this.br[o]; delete this.br[o]; if (this.head === o) this.head = n; return { out: '' }; }
        if (rest.length) { if (!this.headId()) return { err: 'fatal: not a valid object name: ' + this.head + '\n' }; if (rest[0] in this.br) return { err: `fatal: a branch named '${rest[0]}' already exists\n` }; this.br[rest[0]] = this.headId(); return { out: '' }; }
        return { out: Object.keys(this.br).sort().map(b => (b === this.cur() ? '* ' : '  ') + b).join('\n') + '\n' };
      }
      case 'switch': case 'checkout': {
        let create = false, name = rest[0]; if (rest[0] === '-b' || rest[0] === '-c') { create = true; name = rest[1]; }
        if (c === 'checkout' && rest[0] === '--') { for (const f of rest.slice(1)) { const t = this.tree(); if (f in t) this.wt[f] = t[f]; } return { out: '' }; }
        if (create) { if (name in this.br) return { err: `fatal: a branch named '${name}' already exists\n` }; if (!this.headId()) { this.head = name; return { out: `Switched to a new branch '${name}'\n` }; } this.br[name] = this.headId(); }
        else if (!(name in this.br)) { if (this.commits[name]) { return this.goto(name, name); } return { err: `fatal: invalid reference: ${name}\n` }; }
        return this.goto(name, this.br[name], create);
      }
      case 'merge': {
        const o = rest.find(x => !x.startsWith('-')); if (!(o in this.br)) return { err: `merge: ${o} - not something we can merge\n` };
        if (this.dirty()) return { err: 'error: Your local changes would be overwritten by merge. Commit or stash them first.\n' };
        const ours = this.headId(), theirs = this.br[o]; if (ours === theirs || this.anc(ours).has(theirs)) return { out: 'Already up to date.\n' };
        if (this.anc(theirs).has(ours) && !rest.includes('--no-ff')) { this.br[this.cur()] = theirs; this.wt = { ...this.commits[theirs].tree }; this.idx = { ...this.wt }; return { out: `Updating ${ours}..${theirs}\nFast-forward\n` }; }
        const base = this.mergeBase(ours, theirs); const B = base ? this.commits[base].tree : {}, A = this.commits[ours].tree, T = this.commits[theirs].tree; const res = {}, conf = [];
        for (const f of new Set([...Object.keys(A), ...Object.keys(B), ...Object.keys(T)])) { const a = A[f], b = B[f], t = T[f]; if (a === t) { if (a !== undefined) res[f] = a; } else if (a === b) { if (t !== undefined) res[f] = t; } else if (t === b) { if (a !== undefined) res[f] = a; } else { conf.push(f); res[f] = `<<<<<<< HEAD\n${a || ''}=======\n${t || ''}>>>>>>> ${o}\n`; } }
        this.wt = { ...res }; this.idx = { ...A, ...Object.fromEntries(Object.entries(res).filter(([f]) => !conf.includes(f))) };
        this.merging = { other: theirs, name: o, files: conf };
        if (conf.length) return { out: conf.map(f => `Auto-merging ${f}\nCONFLICT (content): Merge conflict in ${f}\n`).join('') + 'Automatic merge failed; fix conflicts and then commit the result.\n' };
        this.idx = { ...res }; return this.run('git commit -m "Merge branch \'' + o + '\'"');
      }
      case 'restore': {
        const st = rest.includes('--staged'); const fs = rest.filter(x => !x.startsWith('-')); for (const f of fs) { if (st) { const t = this.tree(); if (f in t) this.idx[f] = t[f]; else delete this.idx[f]; } else { if (f in this.idx) this.wt[f] = this.idx[f]; else return { err: `error: pathspec '${f}' did not match any file(s) known to git\n` }; } } return { out: '' };
      }
      case 'reset': {
        const hard = rest.includes('--hard'), soft = rest.includes('--soft'); const tgt = rest.find(x => !x.startsWith('-')) || 'HEAD';
        if (!rest.some(x => !x.startsWith('-')) || tgt.includes('.') || (tgt !== 'HEAD' && !/^HEAD[~^]/.test(tgt) && !this.commits[tgt] && !(tgt in this.br))) { for (const f of rest.filter(x => !x.startsWith('-'))) { const t = this.tree(); if (f in t) this.idx[f] = t[f]; else delete this.idx[f]; } if (rest.some(x => !x.startsWith('-'))) return { out: '' }; }
        let id = this.headId(); const mm = /^HEAD~(\d*)$/.exec(tgt); if (mm) { let k = +(mm[1] || 1); while (k-- > 0 && id) id = this.commits[id].parents[0]; } else if (/^HEAD\^$/.test(tgt)) id = this.commits[id].parents[0]; else if (this.commits[tgt]) id = tgt; else if (tgt in this.br) id = this.br[tgt];
        if (!id) return { err: 'fatal: ambiguous argument: unknown revision\n' }; if (this.cur()) this.br[this.cur()] = id; else this.head = id;
        if (!soft) this.idx = { ...this.commits[id].tree }; if (hard) this.wt = { ...this.commits[id].tree }; this.reflog.unshift(`${id} reset: moving to ${tgt}`);
        return { out: hard ? `HEAD is now at ${id} ${this.commits[id].msg}\n` : '' };
      }
      case 'revert': {
        let id = this.headId(); const t = rest.find(x => !x.startsWith('-')); if (t && t !== 'HEAD') id = this.commits[t] ? t : id; const k = this.commits[id]; const parent = k.parents[0] ? this.commits[k.parents[0]].tree : {};
        this.wt = { ...parent }; this.idx = { ...parent }; this.n++; const nid = this.sha('revert' + id); this.commits[nid] = { id: nid, msg: `Revert "${k.msg}"`, parents: [this.headId()], tree: { ...parent }, author: 'you' }; this.br[this.cur()] = nid; return { out: `[${this.cur()} ${nid}] Revert "${k.msg}"\n` };
      }
      case 'stash': {
        const sub = rest[0] || 'push';
        if (sub === 'list') return { out: this.stash.map((s, i) => `stash@{${i}}: WIP on ${s.br}`).join('\n') + (this.stash.length ? '\n' : '') };
        if (sub === 'pop' || sub === 'apply') { const s = sub === 'pop' ? this.stash.shift() : this.stash[0]; if (!s) return { err: 'No stash entries found.\n' }; Object.assign(this.wt, s.wt); return { out: 'Applied the stashed changes.\n' }; }
        if (!this.dirty()) return { out: 'No local changes to save\n' };
        const t = this.tree(); const ch = {}; for (const f of Object.keys(this.wt)) if (this.wt[f] !== t[f] && !this.ignored(f)) ch[f] = this.wt[f]; this.stash.unshift({ wt: ch, br: this.cur() }); this.wt = { ...t, ...Object.fromEntries(Object.entries(this.wt).filter(([f]) => this.ignored(f))) }; this.idx = { ...t }; return { out: `Saved working directory and index state WIP on ${this.cur()}\n` };
      }
      case 'tag': { if (!rest.length) return { out: Object.keys(this.tags).sort().join('\n') + (Object.keys(this.tags).length ? '\n' : '') }; const mi = rest.indexOf('-m'); const nm = rest.find((x, i) => !x.startsWith('-') && (mi < 0 || i !== mi + 1)); this.tags[nm] = this.headId(); return { out: '' }; }
      case 'show': { const k = this.tip(); if (!k) return { err: 'fatal: no commits\n' }; return { out: `commit ${k.id}\nAuthor: ${k.author}\n\n    ${k.msg}\n` }; }
      case 'reflog': return { out: this.reflog.map((r, i) => `HEAD@{${i}}: ${r}`).join('\n') + '\n' };
      case 'remote': { if (rest[0] === 'add') { this.remote = this.remote || this.fakeRemote(true); this.remoteUrl = rest[2]; return { out: '' }; } return { out: this.remote ? 'origin\n' : '' }; }
      case 'push': {
        if (!this.remote) return { err: "fatal: 'origin' does not appear to be a git repository\n" };
        const set = rest.includes('-u') || rest.includes('--set-upstream'); const b = this.cur(); if (!this.upstream[b] && !set) return { err: `fatal: The current branch ${b} has no upstream branch.\nTo push the current branch and set the remote as upstream, use\n\n    git push --set-upstream origin ${b}\n` };
        const rt = this.remote.br[b]; if (rt && rt !== this.br[b] && !this.anc(this.br[b]).has(rt)) return { err: '! [rejected] ' + b + ' -> ' + b + ' (non-fast-forward)\nhint: pull first (git pull), then push again.\n' };
        Object.assign(this.remote.commits, this.commits); this.remote.br[b] = this.br[b]; this.upstream[b] = 'origin/' + b; return { out: `To origin\n   ${b} -> ${b}\n` };
      }
      case 'pull': case 'fetch': {
        if (!this.remote) return { err: "fatal: 'origin' does not appear to be a git repository\n" };
        const b = this.cur(); const rt = this.remote.br[b]; if (!rt) return { out: 'Already up to date.\n' }; Object.assign(this.commits, this.remote.commits);
        if (c === 'fetch') return { out: 'fetched\n' };
        if (rt === this.br[b] || this.anc(this.br[b]).has(rt)) return { out: 'Already up to date.\n' };
        this.br['origin/' + b] = rt; const r = this.run('git merge origin/' + b); return r;
      }
      default: return { err: `git: '${c}' is not supported in this lab (or is not a git command). Try: git help-lab via the help command.\n` };
    }
  }
  fakeRemote(empty) { const r = { commits: {}, br: {} }; if (empty) return r; const id = 'a1b2c3d'; r.commits[id] = { id, msg: 'Initial commit', parents: [], tree: { 'README.md': '# Project\n' }, author: 'team' }; r.br.main = id; return r; }
  goto(name, id, created) {
    if (this.dirty() && this.differs(this.tree(), this.commits[id].tree)) return { err: 'error: Your local changes would be overwritten by checkout. Commit or stash them first.\n' };
    this.head = name; this.wt = { ...this.commits[id].tree, ...Object.fromEntries(Object.entries(this.wt).filter(([f]) => this.ignored(f))) }; this.idx = { ...this.commits[id].tree };
    return { out: created ? `Switched to a new branch '${name}'\n` : (name in this.br ? `Switched to branch '${name}'\n` : `HEAD is now at ${id}\n`) };
  }
  differs(a, b) { return JSON.stringify(a) !== JSON.stringify(b); }
  dirty() { const t = this.tree(); for (const f of Object.keys(this.wt)) if (!this.ignored(f) && this.wt[f] !== t[f] && (f in t)) return true; for (const f of Object.keys(this.idx)) if (this.idx[f] !== t[f]) return true; return false; }
  hasMarkers() { return Object.values(this.wt).some(v => /^<<<<<<< /m.test(v)); }
  anc(id) { const s = new Set(); const q = [id]; while (q.length) { const x = q.pop(); if (!x || s.has(x)) continue; s.add(x); q.push(...(this.commits[x] ? this.commits[x].parents : [])); } return s; }
  mergeBase(a, b) { const A = this.anc(a); const q = [b], seen = new Set(); while (q.length) { const x = q.shift(); if (seen.has(x)) continue; seen.add(x); if (A.has(x)) return x; q.push(...this.commits[x].parents); } return null; }
  status() {
    const t = this.tree(); let o = this.cur() ? `On branch ${this.cur()}\n` : `HEAD detached at ${this.headId()}\n`; if (!this.headId()) o += '\nNo commits yet\n';
    if (this.merging) o += this.hasMarkers() ? '\nYou have unmerged paths.\n  (fix conflicts and run "git commit")\n' + this.merging.files.filter(f => /^<<<<<<< /m.test(this.wt[f] || '')).map(f => `\tboth modified:   ${f}\n`).join('') : '\nAll conflicts fixed but you are still merging.\n  (use "git commit" to conclude merge)\n';
    const st = [], un = [], nw = [];
    for (const f of new Set([...Object.keys(this.idx), ...Object.keys(t)])) { if (this.idx[f] !== t[f]) st.push(`\t${!(f in t) ? 'new file:  ' : !(f in this.idx) ? 'deleted:   ' : 'modified:  '} ${f}`); }
    for (const f of Object.keys(this.wt)) { if (this.ignored(f)) continue; if (!(f in this.idx) && !(f in t)) nw.push(`\t${f}`); else if (f in this.idx && this.wt[f] !== this.idx[f]) un.push(`\tmodified:   ${f}`); }
    for (const f of Object.keys(this.idx)) if (!(f in this.wt)) un.push(`\tdeleted:    ${f}`);
    if (st.length) o += '\nChanges to be committed:\n  (use "git restore --staged <file>" to unstage)\n' + st.join('\n') + '\n';
    if (un.length) o += '\nChanges not staged for commit:\n  (use "git add <file>" to update what will be committed)\n' + un.join('\n') + '\n';
    if (nw.length) o += '\nUntracked files:\n  (use "git add <file>" to include in what will be committed)\n' + nw.join('\n') + '\n';
    if (!st.length && !un.length && !nw.length && !this.merging) o += 'nothing to commit, working tree clean\n';
    return o;
  }
}
function f_(wt, f) { return f in wt ? { out: wt[f] } : { err: `cat: ${f}: No such file or directory\n` }; }
function diffLines(a, b) { const A = a.split('\n'), B = b.split('\n'); let o = ''; const sa = new Set(A), sb = new Set(B); for (const l of A) if (!sb.has(l) && l !== '') o += '-' + l + '\n'; for (const l of B) if (!sa.has(l) && l !== '') o += '+' + l + '\n'; return o; }
