// Usage: node tools/mkplan.mjs <rafiq-plan.json> <version> <out-dir> [view.json]
// Converts the plan JSON (phases > modules > tasks) into a DataLab content pack (area "myplan") and signs it.
// Stable ids: myplan.<phase.id>.<task.id>. NEVER change an id between versions: ticks and edits are matched by id.
import fs from 'node:fs';
import { signPack, validatePack } from '../www/js/packs.js';
const [inp, ver, outDir, viewFile] = process.argv.slice(2);
const src = JSON.parse(fs.readFileSync(inp, 'utf8'));
const version = parseInt(ver, 10);
const view = viewFile ? JSON.parse(fs.readFileSync(viewFile, 'utf8')) : { curve: true, desc: true, hours: true, dates: true, startOpen: 'first', accent: 'plan' };
const slug = s => String(s).toLowerCase().replace(/[^a-z0-9._:-]+/g, '-');
const modules = [];
for (const ph of src.phases) {
  const mid = 'myplan.' + slug(ph.id); const steps = [];
  for (const m of ph.modules) for (const t of m.tasks) {
    const st = { id: mid + '.' + slug(t.id), title: t.title };
    if (t.how_to) st.d = t.how_to; if (typeof t.estimated_hours === 'number') st.est = t.estimated_hours; if (t.mode) st.mode = t.mode;
    const res = (t.resources || []).filter(r => /^https:\/\//.test(r.url || '')).slice(0, 8).map(r => ({ t: String(r.title || r.url).slice(0, 120), u: r.url })); if (res.length) st.res = res;
    steps.push(st);
  }
  const mod = { id: mid, title: ph.title, steps }; if (ph.goal) mod.goal = ph.goal; if (ph.dates) mod.dates = ph.dates; if (ph.deliverable) mod.deliverable = ph.deliverable; modules.push(mod);
}
const pack = { format: 'datalab-pack', specVersion: 1, id: 'myplan', version, title: src.plan_title || 'My Plan', areas: [{ id: 'myplan', name: 'My Plan', icon: 'plan', color: view.accent || 'plan', tver: version, view, modules }] };
const text = JSON.stringify(pack); validatePack(JSON.parse(text), '99.0.0');
const priv = JSON.parse(fs.readFileSync(process.env.PACK_KEY || '/downloads/app/keys/pack-signing-private.jwk', 'utf8'));
const sig = await signPack(text, priv);
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(outDir + '/plan.datalabpack', JSON.stringify({ format: 'datalab-pack-file', pack: text, sig }));
fs.writeFileSync(outDir + '/plan.manifest.json', JSON.stringify({ version, tasks: modules.reduce((a, m) => a + m.steps.length, 0), phases: modules.length }));
console.log('plan v' + version, modules.length, 'phases', modules.reduce((a, m) => a + m.steps.length, 0), 'tasks');
