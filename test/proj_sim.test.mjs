// Every SIMULATED/cfg project stage: solution passes its check, the untouched starting state does not.
import { mkShellSim } from '../www/js/lessons_sh.js';
import { mkGitSim } from '../www/js/lessons_git.js';
import { mkDockerSim } from '../www/js/lessons_dk.js';
import { mkKubeSim } from '../www/js/lessons_k8s.js';
import { PROJ_B } from '../www/js/projects_b.js';
let extra = []; try { extra = (await import('../www/js/projects_c.js')).PROJ_C || []; } catch (e) { }
const mk = { sh: mkShellSim, git: mkGitSim, docker: mkDockerSim, k8s: mkKubeSim };
let bad = 0, n = 0;
for (const p of [...PROJ_B, ...extra]) for (const ex of p.ex) {
  n++;
  if (!ex.why || !ex.hint) { bad++; console.log('FAIL missing why/hint', ex.id); }
  if (p.engine === 'cfg') { const e1 = ex.test(ex.solution); if (e1) { bad++; console.log('FAIL cfg solution', ex.id, e1); } if (!ex.test(ex.starter || '')) { bad++; console.log('FAIL cfg starter passes', ex.id); } continue; }
  if (!mk[p.engine]) continue;
  const s = mk[p.engine](); if (ex.setup) ex.setup(s);
  let passed = false;
  for (const line of ex.sol.split('\n')) { const r = s.run(line); let ok = false; try { ok = ex.check(s, line.trim(), r.out || '', r); } catch (e) { console.log('THROW', ex.id, e.message); } if (ok) passed = true; }
  if (!passed) { bad++; console.log('FAIL solution does not pass:', ex.id); }
  const s2 = mk[p.engine](); if (ex.setup) ex.setup(s2); let pre = false; try { pre = ex.check(s2, '', '', {}); } catch (e) { }
  if (pre) { bad++; console.log('FAIL passes without doing anything:', ex.id); }
}
console.log(n, 'stages,', bad, 'problems');
// negative control: a harmless wrong command must not pass any stage
let nc = 0;
for (const p of [...PROJ_B, ...extra]) { if (!mk[p.engine]) continue; for (const ex of p.ex) { const s = mk[p.engine](); if (ex.setup) ex.setup(s); const r = s.run('echo hi'); let ok = false; try { ok = ex.check(s, 'echo hi', r.out || '', r); } catch (e) { } if (ok) { nc++; console.log('FAIL wrong command passes', ex.id); } } }
console.log('negative controls:', nc ? nc + ' problems' : 'all rejected'); if (nc) process.exit(1);
if (bad) process.exit(1);
