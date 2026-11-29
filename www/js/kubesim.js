// Kubernetes simulator (SIMULATED, no cluster). Models a one-node cluster: pods, deployments, services, configmaps, secrets, scaling, rollouts, contexts, a tiny helm.
export class KubeSim {
  constructor() { this.n = 0; this.ctx = 'kind-lab'; this.ctxs = ['kind-lab', 'prod-eu']; this.ns = 'default'; this.dep = {}; this.pods = []; this.svc = {}; this.cm = {}; this.sec = {}; this.files = {}; this.rev = {}; this.helm = {}; this.hpa = {}; this.log = []; }
  prompt() { return 'user@lab:~$ '; }
  h() { this.n++; return (Math.imul(this.n * 2654435761, 40503) >>> 0).toString(36).slice(0, 5).padEnd(5, 'x'); }
  mkPods(name, img, n, extra = {}) {
    this.pods = this.pods.filter(p => p.dep !== name || p.bad);
    const rs = (Math.imul(name.length * 7919 + (this.rev[name] || 1) * 104729, 2654435761) >>> 0).toString(36).slice(0, 9);
    const cur = this.pods.filter(p => p.dep === name).length;
    for (let i = cur; i < n; i++) this.pods.push({ name: `${name}-${rs}-${this.h()}`, dep: name, img, st: extra.bad ? 'CrashLoopBackOff' : 'Running', bad: !!extra.bad });
  }
  age() { return '5s'; }
  table(h, rows) { const w = h.map((x, i) => Math.max(x.length, ...rows.map(r => String(r[i]).length)) + 3); const f = r => r.map((c, i) => String(c).padEnd(w[i])).join('').trimEnd(); return [f(h), ...rows.map(f)].join('\n') + '\n'; }
  run(line) {
    line = line.trim(); if (!line) return { out: '' }; let m;
    if ((m = /^echo\s+(?:"([^"]*)"|'([^']*)')\s*(>>|>)\s*(\S+)$/.exec(line))) { const t = m[1] ?? m[2]; this.files[m[4]] = m[3] === '>' ? t + '\n' : (this.files[m[4]] || '') + t + '\n'; return { out: '' }; }
    if ((m = /^cat\s+(\S+)$/.exec(line))) return m[1] in this.files ? { out: this.files[m[1]] } : { err: `cat: ${m[1]}: No such file or directory\n` };
    if (line === 'clear') return { clear: true };
    if (line === 'help') return { out: 'Helpers: echo "text" > file.yaml, cat.\nkubectl: get describe create run expose scale set rollout delete logs apply config top\nhelm: repo add, install, list, uninstall\n' };
    const a = line.match(/"[^"]*"|'[^']*'|\S+/g).map(x => x.replace(/^["']|["']$/g, ''));
    if (a[0] === 'helm') return this.helmCmd(a.slice(1));
    if (a[0] !== 'kubectl' && a[0] !== 'k') return { err: `${a[0]}: command not found (type help)\n` };
    const c = a[1]; const r = a.slice(2); const flag = (f, s) => { const i = r.findIndex(x => x === f || x === s); if (i >= 0 && r[i + 1] !== undefined) return r[i + 1]; const e = r.find(x => x.startsWith(f + '=')); return e ? e.split('=')[1] : null; };
    switch (c) {
      case 'version': return { out: 'Client Version: v1.31.0 (simulated)\nServer Version: v1.31.0\n' };
      case 'cluster-info': return { out: 'Kubernetes control plane is running at https://127.0.0.1:6443 (simulated)\n' };
      case 'config': {
        if (r[0] === 'get-contexts') return { out: this.table(['CURRENT', 'NAME'], this.ctxs.map(x => [x === this.ctx ? '*' : '', x])) };
        if (r[0] === 'current-context') return { out: this.ctx + '\n' };
        if (r[0] === 'use-context') { if (!this.ctxs.includes(r[1])) return { err: `error: no context exists with the name: "${r[1]}"\n` }; this.ctx = r[1]; return { out: `Switched to context "${r[1]}".\n` }; }
        return { err: 'error: unknown config command\n' };
      }
      case 'get': {
        const k = r[0]; const wide = r.includes('-o') ? flag('-o', '-o') : null;
        if (k === 'nodes' || k === 'node') return { out: this.table(['NAME', 'STATUS', 'ROLES', 'VERSION'], [['lab-control-plane', 'Ready', 'control-plane', 'v1.31.0']]) };
        if (k === 'ns' || k === 'namespaces') return { out: this.table(['NAME', 'STATUS'], [['default', 'Active'], ['kube-system', 'Active']]) };
        if (k === 'pods' || k === 'pod' || k === 'po') { if (!this.pods.length) return { err: 'No resources found in default namespace.\n' }; return { out: this.table(['NAME', 'READY', 'STATUS', 'RESTARTS', 'AGE'], this.pods.map(p => [p.name, p.bad ? '0/1' : '1/1', p.st, p.bad ? 4 : 0, this.age()])) }; }
        if (k === 'deployments' || k === 'deployment' || k === 'deploy') { const e = Object.entries(this.dep); if (!e.length) return { err: 'No resources found in default namespace.\n' }; return { out: this.table(['NAME', 'READY', 'UP-TO-DATE', 'AVAILABLE'], e.map(([n, d]) => { const ok = this.pods.filter(p => p.dep === n && !p.bad).length; return [n, `${ok}/${d.rep}`, d.rep, ok]; })) }; }
        if (k === 'services' || k === 'service' || k === 'svc') return { out: this.table(['NAME', 'TYPE', 'CLUSTER-IP', 'PORT(S)'], [['kubernetes', 'ClusterIP', '10.96.0.1', '443/TCP'], ...Object.entries(this.svc).map(([n, s]) => [n, s.type, s.ip, s.type === 'NodePort' ? `${s.port}:${s.np}/TCP` : `${s.port}/TCP`])]) };
        if (k === 'configmap' || k === 'configmaps' || k === 'cm') return { out: this.table(['NAME', 'DATA'], Object.entries(this.cm).map(([n, d]) => [n, Object.keys(d).length])) };
        if (k === 'secret' || k === 'secrets') return { out: this.table(['NAME', 'TYPE', 'DATA'], Object.entries(this.sec).map(([n, d]) => [n, 'Opaque', Object.keys(d).length])) };
        if (k === 'hpa') return { out: this.table(['NAME', 'REFERENCE', 'MINPODS', 'MAXPODS'], Object.entries(this.hpa).map(([n, h]) => [n, 'Deployment/' + n, h.min, h.max])) };
        return { err: `error: the server doesn't have a resource type "${k}"\n` };
      }
      case 'create': {
        const k = r[0];
        if (k === 'deployment') { const n = r[1], img = flag('--image'); if (!n || !img) return { err: 'error: exactly NAME and --image are required\n' }; if (this.dep[n]) return { err: `Error from server (AlreadyExists): deployments.apps "${n}" already exists\n` }; const rep = +(flag('--replicas') || 1); this.dep[n] = { img, rep }; this.rev[n] = 1; this.mkPods(n, img, rep, { bad: /:broken|:bad/.test(img) }); return { out: `deployment.apps/${n} created\n` }; }
        if (k === 'configmap' || k === 'cm') { const n = r[1]; const d = {}; r.forEach((x, i) => { if (x === '--from-literal' && r[i + 1]) { const [kk, ...v] = r[i + 1].split('='); d[kk] = v.join('='); } else if (x.startsWith('--from-literal=')) { const [kk, ...v] = x.slice(15).split('='); d[kk] = v.join('='); } }); this.cm[n] = d; return { out: `configmap/${n} created\n` }; }
        if (k === 'secret') { const n = r[2]; const d = {}; r.forEach((x, i) => { if (x === '--from-literal' && r[i + 1]) { const [kk, ...v] = r[i + 1].split('='); d[kk] = v.join('='); } else if (x.startsWith('--from-literal=')) { const [kk, ...v] = x.slice(15).split('='); d[kk] = v.join('='); } }); this.sec[n] = d; return { out: `secret/${n} created\n` }; }
        if (k === 'namespace' || k === 'ns') return { out: `namespace/${r[1]} created\n` };
        return { err: `error: unsupported create ${k || ''}\n` };
      }
      case 'run': { const n = r[0], img = flag('--image'); if (!n || !img) return { err: 'error: NAME and --image required\n' }; if (this.pods.some(p => p.name === n)) return { err: `Error from server (AlreadyExists): pods "${n}" already exists\n` }; const bad = /:broken|:bad/.test(img); this.pods.push({ name: n, dep: null, img, st: bad ? 'CrashLoopBackOff' : /nonexistent/.test(img) ? 'ImagePullBackOff' : 'Running', bad: bad || /nonexistent/.test(img) }); return { out: `pod/${n} created\n` }; }
      case 'expose': { const k = r[0], n = r[1]; if (k !== 'deployment' || !this.dep[n]) return { err: `Error from server (NotFound): deployments.apps "${n}" not found\n` }; const port = +(flag('--port') || 80); const type = flag('--type') || 'ClusterIP'; this.svc[n] = { type, port, ip: '10.96.' + (10 + Object.keys(this.svc).length) + '.' + (20 + this.n % 200), np: 30000 + (this.n * 37) % 2000 }; return { out: `service/${n} exposed\n` }; }
      case 'scale': { const n = (r[0] || '').replace(/^deployment\/?/, '') || r[1]; const nm = r[0] === 'deployment' ? r[1] : n; const rep = flag('--replicas'); if (!this.dep[nm]) return { err: `Error from server (NotFound): deployments.apps "${nm}" not found\n` }; this.dep[nm].rep = +rep; this.mkPods(nm, this.dep[nm].img, +rep); this.pods = this.pods.filter(p => p.dep !== nm || this.pods.filter(q => q.dep === nm).indexOf(p) < +rep); return { out: `deployment.apps/${nm} scaled\n` }; }
      case 'set': { if (r[0] !== 'image') return { err: 'error: only "set image" is simulated\n' }; const t = r[1].replace(/^deployment\//, ''); const kv = r[2] || ''; const img = kv.split('=')[1]; if (!this.dep[t]) return { err: `Error from server (NotFound): deployments.apps "${t}" not found\n` }; this.dep[t].prev = this.dep[t].img; this.dep[t].img = img; this.rev[t]++; const bad = /:broken|:bad/.test(img); this.pods = this.pods.filter(p => p.dep !== t); this.mkPods(t, img, this.dep[t].rep, { bad }); return { out: `deployment.apps/${t} image updated\n` }; }
      case 'rollout': { const t = (r[1] || '').replace(/^deployment\//, ''); const d = this.dep[t]; if (!d) return { err: `Error from server (NotFound): deployments.apps "${t}" not found\n` };
        if (r[0] === 'status') { const bad = this.pods.some(p => p.dep === t && p.bad); return { out: bad ? `Waiting for deployment "${t}" rollout to finish: 0 of ${d.rep} updated replicas are available...\n` : `deployment "${t}" successfully rolled out\n` }; }
        if (r[0] === 'history') return { out: `deployment.apps/${t}\nREVISION  CHANGE-CAUSE\n` + Array.from({ length: this.rev[t] }, (_, i) => `${i + 1}         <none>`).join('\n') + '\n' };
        if (r[0] === 'undo') { if (!d.prev) return { err: 'error: no rollout history found\n' }; const cur = d.img; d.img = d.prev; d.prev = cur; this.rev[t]++; this.pods = this.pods.filter(p => p.dep !== t); this.mkPods(t, d.img, d.rep, { bad: /:broken|:bad/.test(d.img) }); return { out: `deployment.apps/${t} rolled back\n` }; }
        return { err: 'error: unknown rollout command\n' }; }
      case 'describe': { const k = r[0], n = r[1]; if (k === 'pod' || k === 'pods') { const p = this.pods.find(x => x.name === n || x.name.startsWith(n || '\0')); if (!p) return { err: `Error from server (NotFound): pods "${n}" not found\n` }; const ev = p.st === 'CrashLoopBackOff' ? 'Warning  BackOff  Back-off restarting failed container' : p.st === 'ImagePullBackOff' ? 'Warning  Failed  Failed to pull image: not found' : 'Normal   Started  Started container'; return { out: `Name:    ${p.name}\nStatus:  ${p.st}\nImage:   ${p.img}\nEvents:\n  ${ev}\n` }; } if (k === 'deployment' && this.dep[n]) return { out: `Name:      ${n}\nReplicas:  ${this.dep[n].rep} desired\nImage:     ${this.dep[n].img}\n` }; return { err: `Error from server (NotFound): ${k} "${n}" not found\n` }; }
      case 'logs': { const p = this.pods.find(x => x.name === r[0] || x.name.startsWith(r[0] || '\0')); if (!p) return { err: `Error from server (NotFound): pods "${r[0]}" not found\n` }; return { out: p.bad ? 'Error: cannot start server: config missing (simulated)\n' : '2026/01/01 server listening on :80 (simulated)\n' }; }
      case 'delete': { const k = r[0], n = r[1]; if (k === 'pod' || k === 'pods') { const i = this.pods.findIndex(x => x.name === n); if (i < 0) return { err: `Error from server (NotFound): pods "${n}" not found\n` }; const p = this.pods[i]; this.pods.splice(i, 1); if (p.dep && this.dep[p.dep]) this.mkPods(p.dep, this.dep[p.dep].img, this.dep[p.dep].rep); return { out: `pod "${n}" deleted\n` }; } if (k === 'deployment') { if (!this.dep[n]) return { err: `Error from server (NotFound): deployments.apps "${n}" not found\n` }; delete this.dep[n]; this.pods = this.pods.filter(p => p.dep !== n); return { out: `deployment.apps "${n}" deleted\n` }; } if (k === 'service' || k === 'svc') { if (!this.svc[n]) return { err: `Error from server (NotFound): services "${n}" not found\n` }; delete this.svc[n]; return { out: `service "${n}" deleted\n` }; } return { err: 'error: unsupported delete\n' }; }
      case 'autoscale': { const n = r[1]; if (!this.dep[n]) return { err: `Error from server (NotFound): deployments.apps "${n}" not found\n` }; this.hpa[n] = { min: +(flag('--min') || 1), max: +(flag('--max') || 3) }; return { out: `horizontalpodautoscaler.autoscaling/${n} autoscaled\n` }; }
      case 'apply': { const f = flag('-f', '-f'); const t = this.files[f]; if (!t) return { err: `error: the path "${f}" does not exist\n` }; const nm = /name:\s*(\S+)/.exec(t), kind = /kind:\s*(\S+)/.exec(t), img = /image:\s*(\S+)/.exec(t), rep = /replicas:\s*(\d+)/.exec(t); if (!kind || !nm) return { err: 'error: error validating data: kind and metadata.name required\n' }; if (kind[1] === 'Deployment') { if (!img) return { err: 'error: spec.template.spec.containers[0].image required\n' }; const ex = !!this.dep[nm[1]]; this.dep[nm[1]] = { img: img[1], rep: rep ? +rep[1] : 1 }; this.rev[nm[1]] = (this.rev[nm[1]] || 0) + 1; this.pods = this.pods.filter(p => p.dep !== nm[1]); this.mkPods(nm[1], img[1], this.dep[nm[1]].rep, { bad: /:broken|:bad/.test(img[1]) }); return { out: `deployment.apps/${nm[1]} ${ex ? 'configured' : 'created'}\n` }; } if (kind[1] === 'ConfigMap') { this.cm[nm[1]] = { applied: 'yes' }; return { out: `configmap/${nm[1]} created\n` }; } return { err: `error: kind ${kind[1]} not simulated\n` }; }
      case 'top': return { out: 'metrics-server not installed in this simulated cluster\n' };
      default: return { err: `error: unknown command "${c || ''}" for "kubectl" (type help)\n` };
    }
  }
  helmCmd(r) {
    if (r[0] === 'repo' && r[1] === 'add') return { out: `"${r[2]}" has been added to your repositories\n` };
    if (r[0] === 'repo' && r[1] === 'update') return { out: 'Update Complete.\n' };
    if (r[0] === 'install') { const n = r[1], ch = r[2]; if (!n || !ch) return { err: 'Error: need release name and chart\n' }; if (this.helm[n]) return { err: `Error: cannot re-use a name that is still in use\n` }; this.helm[n] = ch; this.dep[n] = { img: 'nginx:latest', rep: 1 }; this.rev[n] = 1; this.mkPods(n, 'nginx:latest', 1); return { out: `NAME: ${n}\nSTATUS: deployed\nREVISION: 1\n` }; }
    if (r[0] === 'list') return { out: this.table(['NAME', 'REVISION', 'STATUS', 'CHART'], Object.entries(this.helm).map(([n, c]) => [n, 1, 'deployed', c])) };
    if (r[0] === 'uninstall') { if (!this.helm[r[1]]) return { err: `Error: uninstall: Release not loaded: ${r[1]}\n` }; delete this.helm[r[1]]; delete this.dep[r[1]]; this.pods = this.pods.filter(p => p.dep !== r[1]); return { out: `release "${r[1]}" uninstalled\n` }; }
    return { err: 'Error: unknown helm command (try: repo add, install, list, uninstall)\n' };
  }
}
