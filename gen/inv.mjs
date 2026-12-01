import fs from 'fs';
const files = fs.readdirSync('www/js').filter(f => f.startsWith('lessons_') && f.endsWith('.js'));
const out = [];
for (const f of files) {
  const m = await import('../www/js/' + f);
  for (const [k, v] of Object.entries(m)) {
    if (!Array.isArray(v)) continue;
    for (const les of v) {
      if (!les || !les.step || !Array.isArray(les.ex)) continue;
      les.ex.forEach((e, i) => out.push({
        file: f, step: les.step, engine: les.engine, title: les.title, idx: i, id: e.id,
        has_why: typeof e.why === 'string' && e.why.length > 0,
        task: e.task, sol: e.solution || e.sol || null, hint: e.hint || null,
        has_test: !!e.test, has_starter: !!e.starter
      }));
    }
  }
}
fs.writeFileSync('/tmp/ex_all.json', JSON.stringify(out, null, 1));
const missing = out.filter(x => !x.has_why);
fs.writeFileSync('/tmp/ex_missing.json', JSON.stringify(missing, null, 1));
const by = {};
for (const x of out) { by[x.file] = by[x.file] || [0,0]; by[x.file][0]++; if (!x.has_why) by[x.file][1]++; }
for (const f of Object.keys(by).sort()) console.log(f, 'total', by[f][0], 'missing', by[f][1]);
console.log('TOTAL', out.length, 'MISSING', missing.length);
