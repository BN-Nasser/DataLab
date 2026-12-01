// Flashcard review (Leitner boxes). Cards: built-in set + cards from imported packs (state.content.flashcards).
import { checksum } from './core.js';
import { BANK1 } from './bank1.js';
import { BANK2 } from './bank2.js';
import { BANK3 } from './bank3.js';
import { BANK4 } from './bank4.js';
import { BANK5 } from './bank5.js';
import { BANK6 } from './bank6.js';
import { BANK7 } from './bank7.js';
const BANK = [...BANK1, ...BANK2, ...BANK3, ...BANK4, ...BANK5, ...BANK6, ...BANK7].map(([deck, q, a, ...w]) => ({ deck, q, a, w, id: 'q' + checksum(q) }));
const BUILTIN = [
  ['Python', 'What does len([3, 5, 7]) return?', '3, the number of items.'], ['Python', 'How do you get the last item of a list `a`?', 'a[-1]'],
  ['Python', 'What is an f-string?', 'Text with values inside braces: f"{name} is {age}".'], ['Python', 'What does `dict.get(k)` do differently from `dict[k]`?', 'It returns None (or a default) instead of raising KeyError.'],
  ['Python', 'How do you read a traceback?', 'From the bottom: the last line says what went wrong, the line number says where.'], ['Python', 'What does `with open(f) as x:` give you?', 'The file is closed automatically when the block ends.'],
  ['pandas', 'How do you filter rows where score > 80?', 'df[df.score > 80]'], ['pandas', 'Which pandas call is the same idea as SQL GROUP BY?', 'df.groupby("col").agg(...)'], ['pandas', 'What does NaN mean and how do you count it per column?', 'Missing value. df.isna().sum()'],
  ['NumPy', 'What is broadcasting?', 'NumPy stretches smaller arrays so shapes fit, e.g. (3,4) minus a (4,) row.'], ['NumPy', 'Why prefer vectorized code to Python loops?', 'Whole-array operations run in compiled code and are much faster.'],
  ['SQL', 'WHERE vs HAVING?', 'WHERE filters rows before grouping, HAVING filters groups after aggregation.'], ['SQL', 'What does LEFT JOIN keep?', 'All rows of the left table, with NULLs where the right has no match.'], ['SQL', 'COUNT(*) vs COUNT(col)?', 'COUNT(*) counts rows, COUNT(col) skips NULLs.'], ['SQL', 'What is a primary key?', 'A column (or set) that uniquely identifies each row and is never NULL.'], ['SQL', 'What does EXPLAIN QUERY PLAN show?', 'Whether SQLite scans the whole table or searches an index.'],
  ['Linux', 'What does `ls -la` show?', 'All files, including hidden ones, in long format.'], ['Linux', 'What does `chmod 600 f` mean?', 'Owner can read and write; nobody else can do anything.'], ['Linux', 'Difference between > and >>?', '> overwrites the file, >> appends to it.'], ['Linux', 'Command to count ERROR lines in a log?', 'grep -c ERROR file'], ['Linux', 'Why sort before uniq -c?', 'uniq only collapses neighbouring duplicates.'], ['Linux', 'What does `mkdir -p a/b/c` do?', 'Creates all missing parent folders.'], ['Linux', 'What does sudo do?', 'Runs one command with root rights.'],
  ['Git', 'The 3 places in git?', 'Working tree, staging area (index), repository history.'], ['Git', 'How do you unstage a file?', 'git restore --staged file'], ['Git', 'revert vs reset --hard?', 'revert adds a new commit that undoes an old one (safe for shared history); reset --hard moves the branch back and discards work.'], ['Git', 'What is a fast-forward merge?', 'The branch label just moves forward because there is no divergent work.'], ['Git', 'What do conflict markers look like?', '<<<<<<< HEAD, =======, >>>>>>> branch. Edit to the final text, git add, git commit.'], ['Git', 'What is a good commit message style?', 'Conventional Commits: type: summary, like fix: handle empty input.'],
  ['Docker', 'Image vs container?', 'An image is a read-only template; a container is a running instance of it.'], ['Docker', 'What does -p 8080:80 mean?', 'Host port 8080 forwards to container port 80.'], ['Docker', 'Why use a named volume?', 'Data survives when the container is removed.'], ['Docker', 'RUN vs CMD in a Dockerfile?', 'RUN executes at build time; CMD is the default command at container start.'], ['Docker', 'How do containers find each other by name?', 'Put them on the same user-defined network.'],
].map(([deck, q, a]) => ({ deck, q, a, id: 'b' + checksum(q) }));
const DAY = 86400000, INTERVALS = [0, 1, 3, 7, 16, 35];
export function allCards(ctx) {
  const extra = ((ctx.state.content || {}).flashcards || []).map(c => ({ deck: c.deck || 'Packs', q: c.q, a: c.a, id: 'p' + checksum(c.q) }));
  return [...BUILTIN, ...extra];
}
function fcs(ctx) { if (!ctx.state.fc) ctx.state.fc = {}; return ctx.state.fc; }
export const bankCards = () => BANK;
export function openReview(ctx, deck) {
  const { esc, ic } = ctx; const st = fcs(ctx); const now = Date.now();
  const pool = [...allCards(ctx), ...BANK]; const cards = (deck ? pool.filter(c => c.deck === deck) : allCards(ctx));
  const decks = [...new Set(pool.map(c => c.deck))];
  const due = cards.filter(c => !st[c.id] || st[c.id].due <= now);
  let q = due.slice().sort(() => Math.random() - .5), cur = null, shown = false, seen = 0;
  ctx.sheet('<div id="fc-root"></div>', (root, close) => {
    const r = root.querySelector('#fc-root');
    const draw = () => {
      if (!cur && !q.length) {
        const learned = cards.filter(c => st[c.id] && st[c.id].box >= 3).length;
        r.innerHTML = `<div class="h2">Flashcards</div><div class="card" style="text-align:center;padding:22px"><b class="okc" style="font-size:17px">${seen ? 'Session done' : 'Nothing due'}</b><div class="mu sm" style="margin-top:6px">${seen} reviewed · ${learned}/${cards.length} well known</div></div>
        <div class="lbl">Deck</div><div class="chips"><span class="chip" data-d="" style="--c:${!deck ? 'var(--nb)' : 'var(--mu)'}">All</span>${decks.map(d => `<span class="chip" data-d="${esc(d)}" style="--c:${deck === d ? 'var(--nb)' : 'var(--mu)'}">${esc(d)}</span>`).join('')}</div><span class="btn sm ghost" id="fc-close">Close</span>`;
        r.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { close(); openReview(ctx, b.dataset.d || null); }); r.querySelector('#fc-close').onclick = close; return;
      }
      if (!cur) cur = q.shift(); shown = false;
      r.innerHTML = `<div class="row"><b class="grow">${esc(cur.deck)}</b><span class="mu xs">${q.length + 1} left</span></div>
      <div class="card fcard" id="fc-card" style="min-height:190px;display:flex;align-items:center;justify-content:center;text-align:center;padding:22px;font-size:17px;line-height:1.5;cursor:pointer;user-select:text">${esc(cur.q)}</div>
      <div id="fc-act"><div class="mu xs" style="text-align:center">Tap the card to show the answer</div></div>`;
      r.querySelector('#fc-card').onclick = () => {
        if (shown) return; shown = true; r.querySelector('#fc-card').innerHTML = `<div><div class="mu sm" style="margin-bottom:10px">${esc(cur.q)}</div><div class="okc">${esc(cur.a)}</div></div>`;
        r.querySelector('#fc-act').innerHTML = `<div class="row"><span class="btn grow danger" id="fc-no" style="justify-content:center">Again</span><span class="btn grow" id="fc-ok" style="justify-content:center;--c:var(--lx)">Got it</span></div>`;
        const grade = good => { const s = st[cur.id] || { box: 0 }; s.box = good ? Math.min(5, s.box + 1) : 0; s.due = good ? Date.now() + INTERVALS[s.box] * DAY : Date.now(); s.n = (s.n || 0) + 1; st[cur.id] = s; seen++; if (!good) q.push(cur); cur = null; ctx.save(); draw(); };
        r.querySelector('#fc-no').onclick = () => grade(false); r.querySelector('#fc-ok').onclick = () => grade(true);
      };
    };
    draw();
  });
}

// Multiple-choice quiz over the interview bank (hand-written wrong answers). Wrong answers are remembered and shown first next time.
export function openQuiz(ctx, deck, n = 10) {
  const { esc } = ctx; const qs = ctx.state.quiz = ctx.state.quiz || { miss: {}, best: {}, runs: 0 };
  const pool = BANK.filter(c => !deck || c.deck === deck);
  const shuffle = a => a.map(x => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
  const first = shuffle(pool.filter(c => qs.miss[c.id])), rest = shuffle(pool.filter(c => !qs.miss[c.id]));
  const items = [...first, ...rest].slice(0, n); let i = 0, score = 0; const wrong = [];
  const decks = [...new Set(BANK.map(c => c.deck))];
  ctx.sheet('<div id="qz-root"></div>', (root, close) => {
    const r = root.querySelector('#qz-root');
    const end = () => {
      qs.runs++; const key = deck || 'all'; qs.best[key] = Math.max(qs.best[key] || 0, Math.round(100 * score / items.length)); ctx.save();
      r.innerHTML = `<div class="h2">Quiz result</div><div class="card" style="text-align:center;padding:20px"><b class="okc" style="font-size:22px">${score}/${items.length}</b><div class="mu sm">Best for this deck: ${qs.best[key]}%</div></div>
      ${wrong.length ? `<div class="lbl">Review</div>` + wrong.map(c => `<div class="card sm" style="margin-top:8px"><b>${esc(c.q)}</b><div class="okc" style="margin-top:4px">${esc(c.a)}</div></div>`).join('') : '<div class="mu sm" style="margin-top:8px">Perfect round.</div>'}
      <div class="row" style="margin-top:12px;flex-wrap:wrap"><span class="btn sm" id="qz-again">Again</span><span class="btn sm ghost" id="qz-x">Close</span></div>`;
      r.querySelector('#qz-again').onclick = () => { close(); openQuiz(ctx, deck, n); }; r.querySelector('#qz-x').onclick = close;
    };
    const draw = () => {
      if (i >= items.length) return end();
      const c = items[i]; const opts = shuffle([c.a, ...c.w]);
      r.innerHTML = `<div class="row"><b class="grow">${esc(c.deck)}</b><span class="mu xs">${i + 1}/${items.length}</span></div><div class="card" style="padding:16px;font-size:15px;line-height:1.5;white-space:pre-wrap;overflow-x:auto">${esc(c.q)}</div><div id="qz-o">${opts.map((o, k) => `<div class="card sm qzo" data-k="${k}" style="margin-top:8px;padding:12px;cursor:pointer;white-space:pre-wrap">${esc(o)}</div>`).join('')}</div><div id="qz-f"></div>`;
      r.querySelectorAll('.qzo').forEach(el => el.onclick = () => {
        if (r.querySelector('#qz-f').innerHTML) return; const pick = opts[+el.dataset.k]; const good = pick === c.a;
        r.querySelectorAll('.qzo').forEach(x => { const t = opts[+x.dataset.k]; if (t === c.a) x.style.borderColor = 'var(--lx, #3ddc84)'; else if (x === el) x.style.borderColor = '#ff5d5d'; });
        if (good) { score++; delete qs.miss[c.id]; } else { qs.miss[c.id] = 1; wrong.push(c); } ctx.save();
        r.querySelector('#qz-f').innerHTML = `<div class="${good ? 'okc' : 'err'} sm" style="margin-top:10px">${good ? 'Correct' : 'Not quite. The right answer is highlighted.'}</div><span class="btn sm" id="qz-n" style="margin-top:8px">${i + 1 >= items.length ? 'Finish' : 'Next'}</span>`;
        r.querySelector('#qz-n').onclick = () => { i++; draw(); };
      });
    };
    if (!items.length) { r.innerHTML = '<div class="mu">No questions.</div>'; return; }
    draw();
  });
  return decks;
}
export const quizDecks = () => [...new Set(BANK.map(c => c.deck))];
