import { AR } from '../www/js/ar_lessons.js';
import { AR_GAI } from '../www/js/ar_gai.js'; // registered into AR at runtime after first paint (learn.js gaiReady); merged here to validate the full map
const ARF = { ...AR, ...AR_GAI };
import { LESSONS_PY } from '../www/js/lessons_py.js'; import { LESSONS_SH } from '../www/js/lessons_sh.js'; import { LESSONS_GIT } from '../www/js/lessons_git.js'; import { LESSONS_DK } from '../www/js/lessons_dk.js'; import { LESSONS_K8S } from '../www/js/lessons_k8s.js'; import { LESSONS_SQL } from '../www/js/lessons_sql.js'; import { LESSONS_CFG } from '../www/js/lessons_cfg.js'; import { LESSONS_GAI } from '../www/js/lessons_gai.js';
const all = [...LESSONS_PY, ...LESSONS_SH, ...LESSONS_GIT, ...LESSONS_DK, ...LESSONS_K8S, ...LESSONS_SQL, ...LESSONS_CFG, ...LESSONS_GAI];
let bad = 0, missing = [];
for (const l of all) { const a = ARF[l.step]; if (!a) { missing.push(l.step); continue; } if (!a.b || !a.t) { bad++; console.log('no text', l.step); } if (!a.x || a.x.length !== l.ex.length) { bad++; console.log('task count mismatch', l.step, a.x && a.x.length, l.ex.length); } }
for (const k in ARF) if (!all.some(l => l.step === k)) { bad++; console.log('unknown step', k); }
console.log('translated', all.length - missing.length, 'of', all.length, 'lessons; problems', bad); if (missing.length) console.log('missing:', missing.join(' '));
process.exit(bad ? 1 : 0);
