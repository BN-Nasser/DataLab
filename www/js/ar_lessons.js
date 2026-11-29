// Arabic explanations for lessons. Keyed by roadmap step id: { t: title, b: explanation, x: [exercise task translations] }.
// English lesson text stays the source of truth and is always shown; this adds Arabic above it when the app language is Arabic.
import { AR_PY } from './ar_py.js';
import { AR_SH } from './ar_sh.js';
import { AR_GIT } from './ar_git.js';
import { AR_DK } from './ar_dk.js';
import { AR_CFG } from './ar_cfg.js';
import { AR_K8S } from './ar_k8s.js';
import { AR_SQL } from './ar_sql.js';
// AR_GAI (~320KB) is registered late by learn.js (see gaiReady there).
export const AR = { ...AR_PY, ...AR_SH, ...AR_GIT, ...AR_DK, ...AR_CFG, ...AR_K8S, ...AR_SQL };
