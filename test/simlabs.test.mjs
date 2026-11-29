// Verifies the simulator lab challenges: sequential solutions pass in order,
// and no challenge passes before its solution runs.
import { SIM_KINDS } from '../www/js/simlabs.js';
let bad = 0, n = 0;
for (const [kind, K] of Object.entries(SIM_KINDS)) {
  const s = K.mk();
  for (const c of K.CH) {
    n++;
    let pre = false;
    try { pre = c.check(s, '', '', {}); } catch (e) { }
    if (pre) { bad++; console.log('FAIL passes before solution:', kind, c.id); }
    let passed = false;
    for (const line of c.sol.split('\n')) {
      const r = s.run(line);
      if (r.err) { bad++; console.log('FAIL solution error:', kind, c.id, JSON.stringify(r.err)); break; }
      let ok = false; try { ok = c.check(s, line.trim(), r.out || '', r); } catch (e) { console.log('THROW', kind, c.id, e.message); }
      if (ok) { passed = true; break; }
    }
    if (!passed) { bad++; console.log('FAIL solution does not pass:', kind, c.id); }
  }
  // all challenges must be done in order, sim left consistent
  const left = K.CH.filter(c => { try { return !c.check(s, '', '', {}); } catch (e) { return true; } });
  console.log(kind + ':', K.CH.length - left.length + '/' + K.CH.length, 'passing at end');
}
console.log(n, 'challenges,', bad, 'problems'); process.exit(bad ? 1 : 0);
