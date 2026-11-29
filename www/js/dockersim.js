// Docker simulator (SIMULATED, no real containers). Models images, containers, volumes, networks, a tiny Dockerfile build.
const BASE_IMAGES = { 'alpine:3.20': 8, 'ubuntu:24.04': 78, 'nginx:latest': 192, 'python:3.12-slim': 130, 'python:3.12': 1020, 'postgres:16': 430, 'redis:7': 117, 'hello-world:latest': 1 };
export class DockerSim {
  constructor() { this.imgs = { 'hello-world:latest': { size: 1, id: 'd2c94e258dcb' } }; this.ct = []; this.vols = []; this.nets = ['bridge', 'host', 'none']; this.n = 0; this.files = {}; }
  prompt() { return 'user@lab:~$ '; }
  id(s) { this.n++; let h = 0x811c9dc5; s += this.n; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0') + (h * 7 >>> 0).toString(16).padStart(4, '0'); }
  norm(i) { return i.includes(':') ? i : i + ':latest'; }
  run(line) {
    line = line.trim(); if (!line) return { out: '' }; let m;
    if ((m = /^echo\s+(?:"([^"]*)"|'([^']*)')\s*(>>|>)\s*(\S+)$/.exec(line))) { const t = m[1] ?? m[2]; this.files[m[4]] = m[3] === '>' ? t + '\n' : (this.files[m[4]] || '') + t + '\n'; return { out: '' }; }
    if ((m = /^cat\s+(\S+)$/.exec(line))) return m[1] in this.files ? { out: this.files[m[1]] } : { err: `cat: ${m[1]}: No such file or directory\n` };
    if (line === 'ls') return { out: Object.keys(this.files).join('\n') + (Object.keys(this.files).length ? '\n' : '') };
    if (line === 'clear') return { clear: true };
    if (line === 'help') return { out: 'File helpers: echo "text" > Dockerfile, echo "text" >> Dockerfile, cat, ls.\nDocker: pull images run ps stop start rm rmi logs exec build volume network inspect version\n' };
    const a = line.match(/"[^"]*"|'[^']*'|\S+/g).map(x => x.replace(/^["']|["']$/g, '')); if (a[0] !== 'docker') return { err: `${a[0]}: command not found (type help)\n` };
    const c = a[1], r = a.slice(2);
    switch (c) {
      case 'version': return { out: 'Docker Engine (simulated) 27.x\n' };
      case 'pull': { const i = this.norm(r[0] || ''); if (!(i in BASE_IMAGES)) return { err: `Error response from daemon: pull access denied for ${r[0]}, repository does not exist (the lab only knows: ${Object.keys(BASE_IMAGES).join(', ')})\n` }; this.imgs[i] = { size: BASE_IMAGES[i], id: this.id(i) }; return { out: `${i.replace(':', ': Pulling from library/')}\nStatus: Downloaded newer image for ${i}\n` }; }
      case 'images': return { out: 'REPOSITORY   TAG      IMAGE ID       SIZE\n' + Object.entries(this.imgs).map(([k, v]) => `${k.split(':')[0].padEnd(12)} ${k.split(':')[1].padEnd(8)} ${v.id.slice(0, 12)}   ${v.size}MB`).join('\n') + '\n' };
      case 'run': {
        let name = null, ports = [], env = {}, detach = false, rm = false, vol = [], net = 'bridge', i = 0, img = null, cmd = [];
        for (; i < r.length; i++) { const x = r[i]; if (x === '-d') detach = true; else if (x === '--rm') rm = true; else if (x === '-it' || x === '-i' || x === '-t') { } else if (x === '--name') name = r[++i]; else if (x === '-p') ports.push(r[++i]); else if (x === '-e') { const [k, ...v] = r[++i].split('='); env[k] = v.join('='); } else if (x === '-v') vol.push(r[++i]); else if (x === '--network') net = r[++i]; else if (x.startsWith('-')) { } else { img = this.norm(x); cmd = r.slice(i + 1); break; } }
        if (!img) return { err: 'docker: "docker run" requires at least 1 argument.\n' };
        if (!(img in this.imgs)) { if (img in BASE_IMAGES) { this.imgs[img] = { size: BASE_IMAGES[img], id: this.id(img) }; } else return { err: `Unable to find image '${img}' locally\ndocker: Error response from daemon: pull access denied\n` }; }
        if (name && this.ct.some(c => c.name === name)) return { err: `docker: Error response from daemon: Conflict. The container name "/${name}" is already in use.\n` };
        for (const p of ports) { const hp = p.split(':')[0]; if (this.ct.some(c => c.up && c.ports.some(q => q.split(':')[0] === hp))) return { err: `docker: Error response from daemon: Bind for 0.0.0.0:${hp} failed: port is already allocated.\n` }; }
        for (const v of vol) { const vn = v.split(':')[0]; if (!vn.startsWith('/') && !vn.startsWith('.') && !this.vols.includes(vn)) this.vols.push(vn); }
        const names = ['happy_turing', 'brave_curie', 'calm_hopper', 'eager_wilson']; const nm = name || names[this.n % names.length] + this.n;
        const isLong = /nginx|postgres|redis/.test(img) && !cmd.length; const out = img.startsWith('hello-world') ? 'Hello from Docker!\nThis message shows that your installation appears to be working correctly.\n' : cmd.length ? (cmd[0] === 'echo' ? cmd.slice(1).join(' ') + '\n' : '') : '';
        const ct = { id: this.id(nm), name: nm, img, up: isLong || (detach && !cmd.length && /alpine|ubuntu|python/.test(img) ? false : isLong), ports, env, vol, net, logs: isLong ? this.bootLog(img) : out, cmd: cmd.join(' '), rm };
        if (!isLong) ct.up = false;
        if (rm && !ct.up) return { out };
        this.ct.push(ct); return { out: detach ? ct.id + '\n' : out };
      }
      case 'ps': { const all = r.includes('-a'); const rows = this.ct.filter(c => all || c.up); return { out: 'CONTAINER ID   IMAGE              STATUS        PORTS                  NAMES\n' + rows.map(c => `${c.id.slice(0, 12)}   ${c.img.padEnd(18)} ${(c.up ? 'Up 1 minute' : 'Exited (0)').padEnd(13)} ${c.ports.map(p => '0.0.0.0:' + p).join(',').padEnd(22)} ${c.name}`).join('\n') + (rows.length ? '\n' : '') }; }
      case 'stop': case 'start': case 'rm': case 'restart': case 'kill': {
        const out = []; for (const t of r.filter(x => !x.startsWith('-'))) { const k = this.ct.find(x => x.name === t || x.id.startsWith(t)); if (!k) return { err: `Error response from daemon: No such container: ${t}\n` }; if (c === 'rm') { if (k.up && !r.includes('-f')) return { err: `Error response from daemon: cannot remove running container ${k.name}: stop it first or use -f\n` }; this.ct = this.ct.filter(x => x !== k); } else k.up = c === 'start' || c === 'restart'; out.push(t); } return { out: out.join('\n') + '\n' };
      }
      case 'rmi': { const i = this.norm(r[0] || ''); if (!(i in this.imgs)) return { err: `Error response from daemon: No such image: ${r[0]}\n` }; if (this.ct.some(c => c.img === i)) return { err: 'Error response from daemon: image is being used by a container\n' }; delete this.imgs[i]; return { out: `Untagged: ${i}\n` }; }
      case 'logs': { const k = this.ct.find(x => x.name === r[r.length - 1] || x.id.startsWith(r[r.length - 1])); return k ? { out: k.logs } : { err: `Error: No such container: ${r[r.length - 1]}\n` }; }
      case 'exec': { const k = this.ct.find(x => x.name === r.find(y => !y.startsWith('-'))); if (!k) return { err: 'Error response from daemon: No such container\n' }; if (!k.up) return { err: `Error response from daemon: container ${k.name} is not running\n` }; const cm = r.slice(r.indexOf(k.name) + 1); if (cm[0] === 'env') return { out: Object.entries(k.env).map(([a, b]) => `${a}=${b}`).join('\n') + '\n' }; if (cm[0] === 'echo') return { out: cm.slice(1).join(' ') + '\n' }; if (cm[0] === 'ls') return { out: 'bin  etc  home  usr  var\n' }; return { out: '(simulated: exec supports env, echo, ls)\n' }; }
      case 'build': {
        const ti = r.indexOf('-t'); const tag = ti >= 0 ? this.norm(r[ti + 1]) : null; const df = this.files['Dockerfile']; if (!df) return { err: 'ERROR: failed to read dockerfile: open Dockerfile: no such file or directory\n' };
        const ls = df.split('\n').map(x => x.trim()).filter(Boolean); if (!/^FROM\s+/i.test(ls[0] || '')) return { err: 'ERROR: dockerfile parse error: first instruction must be FROM\n' };
        const from = this.norm(ls[0].split(/\s+/)[1]); if (!(from in BASE_IMAGES) && !(from in this.imgs)) return { err: `ERROR: failed to resolve source metadata for ${from}\n` };
        const bad = ls.find(x => !/^(FROM|RUN|COPY|ADD|WORKDIR|ENV|EXPOSE|CMD|ENTRYPOINT|USER|ARG|LABEL|HEALTHCHECK|#)/i.test(x)); if (bad) return { err: `ERROR: unknown instruction: ${bad.split(/\s+/)[0]}\n` };
        const out = ls.map((x, i) => `#${i + 1} [${i + 1}/${ls.length}] ${x}`); const img = { size: (BASE_IMAGES[from] || 100) + ls.length * 2, id: this.id('b'), df: ls }; if (tag) this.imgs[tag] = img; return { out: out.join('\n') + `\nSuccessfully built ${img.id.slice(0, 12)}${tag ? '\nSuccessfully tagged ' + tag : ''}\n` };
      }
      case 'volume': { if (r[0] === 'create') { this.vols.push(r[1]); return { out: r[1] + '\n' }; } if (r[0] === 'ls') return { out: 'DRIVER    VOLUME NAME\n' + this.vols.map(v => 'local     ' + v).join('\n') + (this.vols.length ? '\n' : '') }; if (r[0] === 'rm') { this.vols = this.vols.filter(v => v !== r[1]); return { out: r[1] + '\n' }; } break; }
      case 'network': { if (r[0] === 'create') { this.nets.push(r[1]); return { out: this.id(r[1]).slice(0, 12) + '\n' }; } if (r[0] === 'ls') return { out: 'NAME\n' + this.nets.join('\n') + '\n' }; break; }
      case 'inspect': { const k = this.ct.find(x => x.name === r[0]); return k ? { out: JSON.stringify({ Name: k.name, Image: k.img, State: { Running: k.up }, Env: Object.entries(k.env).map(([a, b]) => a + '=' + b), Ports: k.ports, Mounts: k.vol, Network: k.net }, null, 2) + '\n' } : { err: `Error: No such object: ${r[0]}\n` }; }
    }
    return { err: `docker: '${c}' is not supported in this lab. Type help.\n` };
  }
  bootLog(img) { return /nginx/.test(img) ? '/docker-entrypoint.sh: Configuration complete; ready for start up\nnginx: worker process started\n' : /postgres/.test(img) ? 'database system is ready to accept connections\n' : 'Ready to accept connections\n'; }
}
