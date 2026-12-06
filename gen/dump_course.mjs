// Dumps every course (template modules = chapters) with its lessons to JSON for the PDF generator.
const J = '/downloads/app/www/js/';
const T = await import(J + 'templates.js');
const mods = await Promise.all(['lessons_py', 'lessons_sh', 'lessons_git', 'lessons_dk', 'lessons_k8s', 'lessons_sql', 'lessons_cfg', 'lessons_gai', 'lessons_lang_a', 'lessons_lang_b', 'lessons_lang_c', 'lessons_my', 'lessons_pgx', 'lessons_mm'].map(m => import(J + m + '.js')));
const all = mods.flatMap(m => Object.values(m).filter(Array.isArray).flat()).filter(l => l && l.step && l.ex);
const by = Object.fromEntries(all.map(l => [l.step, l]));
const LBL = { py: 'REAL', sql: 'REAL', sh: 'SIMULATED', git: 'SIMULATED', docker: 'SIMULATED', k8s: 'SIMULATED', cfg: 'CHECKED BY PATTERN', my: 'SIMULATED', pg: 'REAL' };
const out = T.TEMPLATES.map(a => ({
  id: a.id, name: a.name, chapters: a.modules.map((m, mi) => ({
    id: m.id, n: mi + 1, title: m.title,
    lessons: m.steps.map(s => by[s.id]).filter(Boolean).map(l => ({
      step: l.step, title: l.title, engine: l.engine, label: LBL[l.engine] || '', body: l.body || '',
      ex: l.ex.map(e => ({ id: e.id, task: e.task || '', starter: e.starter || '', hint: e.hint || '', solution: e.sol || e.solution || '', why: e.why || '', lang: e.lang || '' })),
    })),
  })),
}));
process.stdout.write(JSON.stringify(out));
