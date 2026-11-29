import { LESSONS_SH } from '../www/js/lessons_sh.js';
import { LESSONS_GIT, mkGitSim } from '../www/js/lessons_git.js';
import { LESSONS_DK, mkDockerSim } from '../www/js/lessons_dk.js';
import { LESSONS_K8S, mkKubeSim } from '../www/js/lessons_k8s.js';
import { mkShellSim } from '../www/js/lessons_sh.js';
const mk = { sh: mkShellSim, git: mkGitSim, docker: mkDockerSim, k8s: mkKubeSim };
let bad = 0, n = 0;
for (const l of [...LESSONS_SH, ...LESSONS_GIT, ...LESSONS_DK, ...LESSONS_K8S]) for (const ex of l.ex) {
  n++; const s = mk[l.engine](); if (ex.setup) ex.setup(s);
  let passed = false; let before = ex.check;
  // starter state must NOT already pass
  for (const line of ex.sol.split('\n')) { const r = s.run(line); let ok = false; try { ok = ex.check(s, line.trim(), r.out || '', r); } catch (e) { console.log('THROW', ex.id, e.message); } if (ok) passed = true; }
  if (!passed) { bad++; console.log('FAIL solution does not pass:', ex.id); }
  const s2 = mk[l.engine](); if (ex.setup) ex.setup(s2); let pre = false; try { pre = ex.check(s2, '', '', {}); } catch (e) { }
  if (pre) { bad++; console.log('FAIL passes without doing anything:', ex.id); }
}
console.log(n, 'exercises,', bad, 'problems'); process.exit(bad ? 1 : 0);
