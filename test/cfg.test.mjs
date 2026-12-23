
import { LESSONS_CFG as C1 } from '../www/js/lessons_cfg.js'; import { LESSONS_GAI } from '../www/js/lessons_gai.js';
const LESSONS_CFG = [...C1, ...LESSONS_GAI.filter(l => l.engine === 'cfg')];
let cb = 0, cn = 0;
for (const l of LESSONS_CFG) for (const ex of l.ex) { cn++; if (ex.test(ex.solution)) { cb++; console.log('CFG solution fails:', ex.id, ex.test(ex.solution)); } if (!ex.test(ex.starter || '')) { cb++; console.log('CFG passes untouched:', ex.id); } }
console.log(cn, 'cfg exercises,', cb, 'problems');
