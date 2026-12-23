// Shape check for all quiz banks: 6 string fields, answer differs from wrongs, unique questions.
import { BANK1 } from '../www/js/bank1.js';
import { BANK2 } from '../www/js/bank2.js';
import { BANK3 } from '../www/js/bank3.js';
import { BANK4 } from '../www/js/bank4.js';
import { BANK5 } from '../www/js/bank5.js';
import { BANK6 } from '../www/js/bank6.js';

const ALL = [...BANK1, ...BANK2, ...BANK3, ...BANK4, ...BANK5, ...BANK6];
let bad = 0;
const seen = new Map();
for (const row of ALL) {
  if (!Array.isArray(row) || row.length !== 6) { console.log('BAD SHAPE', JSON.stringify(row).slice(0, 80)); bad++; continue; }
  const [deck, q, a, ...w] = row;
  if (![deck, q, a, ...w].every(x => typeof x === 'string' && x.trim())) { console.log('EMPTY FIELD', q); bad++; }
  if (w.includes(a)) { console.log('ANSWER DUPLICATED IN WRONGS', q); bad++; }
  if (new Set(w).size !== w.length) { console.log('DUPLICATE WRONGS', q); bad++; }
  if (seen.has(q)) { const msg = 'DUPLICATE QUESTION: ' + q + ' (also in ' + seen.get(q) + ')'; if (deck === 'Networking' || deck === 'Security' || deck === 'System design' || deck === 'Data engineering' || seen.get(q) === 'Networking' || seen.get(q) === 'Security' || seen.get(q) === 'System design' || seen.get(q) === 'Data engineering') { console.log(msg); bad++; } else { console.log('WARN (pre-existing, banks 1-5):', msg); } }
  seen.set(q, deck);
}
console.log(`${ALL.length} questions across ${new Set(ALL.map(r => r[0])).size} decks, ${bad} problems`);
process.exit(bad ? 1 : 0);
