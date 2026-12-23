// Linux lessons on the SIMULATED shell (virtual disk, pipes, redirects, permissions). Not a real Linux.
import { Shell, initialFS } from './shell.js';
export function mkShellSim() { const sh = new Shell(initialFS()); return { sh, prompt: () => sh.prompt(), run: line => { const r = sh.run(line); return { out: r.out && r.out.includes('\f') ? '' : r.out, err: r.err, clear: !!(r.out && r.out.includes('\f')) }; } }; }
const H = ['home', 'user'];
const nd = (s, ...p) => s.sh.node([...H, ...p]);
const L = (step, title, body, ex) => ({ step, engine: 'sh', title, body, ex: ex.map((e, i) => ({ id: step + '#' + (i + 1), ...e })) });
export const LESSONS_SH = [
  L('linux.fs.2', 'pwd, cd, ls', `**pwd** prints where you are. **cd dir** moves. **ls** lists; useful flags: **-l** (details), **-a** (hidden files too), **-h**.

\`\`\`
pwd
cd docs
ls -la
cd ..        # up one level
cd ~         # home
\`\`\`
Your home is ~ (here /home/user).`, [
    { task: 'Go into the **docs** folder, then print the current directory.', check: (s, last, out) => /^pwd/.test(last) && /\/docs\s*$/.test(out), hint: 'cd docs  then  pwd', sol: 'cd docs\npwd' },
    { task: 'List **all** files in your home (including hidden) in long format.', check: (s, l) => /^ls\s+(-[a-z]*l[a-z]*a|-[a-z]*a[a-z]*l|-l\s+-a|-a\s+-l)\b/.test(l), hint: 'ls with -l and -a together', sol: 'ls -la' },
  ]),
  L('linux.fs.4', 'Hidden files and dotfiles', `Names starting with **.** are hidden. \`ls\` skips them, \`ls -a\` shows them. Config files (.bashrc) live in your home.`, [
    { task: 'Show the contents of the hidden file **.bashrc** in your home.', check: (s, l, o) => /^cat\s+.*\.bashrc/.test(l) && /alias/.test(o), hint: 'cat ~/.bashrc', sol: 'cat ~/.bashrc' },
  ]),
  L('linux.files.1', 'touch and mkdir -p', `**touch f** creates an empty file. **mkdir d** makes a folder; **mkdir -p a/b/c** makes all missing parents.

\`\`\`
mkdir -p ~/work/api/src
touch ~/work/api/main.py
\`\`\``, [
    { task: 'Create the nested folders **~/work/api/src** with one command.', check: s => !!nd(s, 'work', 'api', 'src'), hint: 'mkdir -p ...', sol: 'mkdir -p ~/work/api/src' },
    { task: 'Create an empty file **~/work/api/main.py**.', setup: s => s.run('mkdir -p ~/work/api/src'), check: s => { const n = nd(s, 'work', 'api', 'main.py'); return n && n.t === 'f'; }, hint: 'touch path', sol: 'touch ~/work/api/main.py' },
  ]),
  L('linux.files.2', 'cp, mv, rm -r (and rm safety)', `**cp a b** copies, **mv a b** moves or renames, **rm f** deletes (no recycle bin!), **rm -r dir** deletes a folder. Check with **ls** first.

\`\`\`
cp notes.txt backup.txt
mv backup.txt docs/
rm -r old/
\`\`\``, [
    { task: 'Copy **~/notes.txt** to **~/docs/notes-copy.txt**.', check: s => !!nd(s, 'docs', 'notes-copy.txt') && !!nd(s, 'notes.txt'), hint: 'cp source dest', sol: 'cp ~/notes.txt ~/docs/notes-copy.txt' },
    { task: 'Move **~/notes.txt** into ~/docs and rename it **todo-notes.txt**.', check: s => !!nd(s, 'docs', 'todo-notes.txt') && !nd(s, 'notes.txt'), hint: 'mv src dst  (dst can include a new name)', sol: 'mv ~/notes.txt ~/docs/todo-notes.txt' },
    { task: 'Delete the whole folder **~/projects** with everything in it.', check: s => !nd(s, 'projects'), hint: 'rm -r', sol: 'rm -r ~/projects' },
  ]),
  L('linux.view.1', 'cat, head, tail', `**cat f** prints a file. **head -n 3 f** first 3 lines, **tail -n 3 f** last 3. **wc -l f** counts lines.

\`\`\`
head -n 2 ~/logs/error.log
wc -l ~/logs/access.log
\`\`\``, [
    { task: 'Print only the **first 2 lines** of ~/logs/error.log.', check: (s, l, o) => /^head/.test(l) && o.trim().split('\n').length === 2 && /disk full/.test(o), hint: 'head -n 2 file', sol: 'head -n 2 ~/logs/error.log' },
    { task: 'Count the lines in ~/logs/access.log (print just the number with the file name is fine).', check: (s, l, o) => /^wc/.test(l) && /\b6\b/.test(o), hint: 'wc -l', sol: 'wc -l ~/logs/access.log' },
  ]),
  L('linux.search.2', 'grep and common flags', `**grep pattern file** prints matching lines. Flags: **-i** ignore case, **-n** line numbers, **-v** invert, **-c** count, **-r** recursive.

\`\`\`
grep ERROR ~/logs/error.log
grep -c ERROR ~/logs/error.log
grep -rn "hello" ~/projects
\`\`\``, [
    { task: 'Print only the lines of ~/logs/error.log that contain **ERROR**.', check: (s, l, o) => /^grep/.test(l) && o.trim().split('\n').length === 2 && !/INFO/.test(o), hint: 'grep ERROR file', sol: 'grep ERROR ~/logs/error.log' },
    { task: 'Print just the **number** of ERROR lines in ~/logs/error.log.', check: (s, l, o) => /grep.*-c/.test(l) && o.trim() === '2', hint: 'grep -c', sol: 'grep -c ERROR ~/logs/error.log' },
    { task: 'Show the lines of ~/logs/access.log with status **401 or 403** (regex like 40[13]).', check: (s, l, o) => /^grep/.test(l) && o.trim().split('\n').length === 2 && /401/.test(o) && /403/.test(o), hint: 'grep "40[13]" file', sol: 'grep "40[13]" ~/logs/access.log' },
  ]),
  L('linux.search.1', 'find by name', `**find where -name pattern** searches folders. Quote the pattern so the shell does not expand it.

\`\`\`
find ~ -name "*.txt"
find ~/logs -name "*.log"
\`\`\``, [
    { task: 'Find all **.txt** files under your home.', check: (s, l, o) => /^find/.test(l) && /-name/.test(l) && /txt/.test(o), hint: "find ~ -name '*.txt'", sol: "find ~ -name '*.txt'" },
  ]),
  L('linux.text.1', 'cut, sort, uniq, wc, tr', `Small tools you chain with pipes: **cut -d' ' -f1** takes a column, **sort**, **uniq -c** counts neighbours (so sort first!), **wc -l**.

\`\`\`
cut -d' ' -f1 ~/logs/access.log | sort | uniq -c
\`\`\``, [
    { task: 'Which IP appears most in ~/logs/access.log? Print IPs with counts, **highest count first**.', check: (s, l, o) => /uniq\s+-c/.test(l) && /sort\s+-(rn|nr)/.test(l) && /^\s*3\s+10\.0\.0\.1/.test(o), hint: "cut -d' ' -f1 file | sort | uniq -c | sort -rn", sol: "cut -d' ' -f1 ~/logs/access.log | sort | uniq -c | sort -rn" },
  ]),
  L('linux.pipes.2', 'Redirection: > >> <', `**>** writes output to a file (overwrites!). **>>** appends. **<** feeds a file in.

\`\`\`
echo hello > a.txt
echo world >> a.txt
cat a.txt
\`\`\``, [
    { task: 'Create **~/hello.txt** containing the word hello using echo and >.', check: s => { const n = nd(s, 'hello.txt'); return n && /hello/.test(n.d); }, hint: 'echo hello > ~/hello.txt', sol: 'echo hello > ~/hello.txt' },
    { task: 'Then **append** a second line "world" to the same file.', setup: s => s.run('echo hello > ~/hello.txt'), check: s => { const n = nd(s, 'hello.txt'); return n && /hello\nworld/.test(n.d); }, hint: '>> appends', sol: 'echo world >> ~/hello.txt' },
  ]),
  L('linux.pipes.3', 'Pipes and tee', `**a | b** sends a's output into b. **tee file** also saves a copy.

\`\`\`
cat ~/docs/todo.txt | sort | uniq
\`\`\``, [
    { task: 'Print the **unique** lines of ~/docs/todo.txt, sorted (use a pipeline).', check: (s, l, o) => /\|/.test(l) && /sort/.test(l) && /uniq/.test(l) && o.trim() === 'one\nthree\ntwo', hint: 'cat file | sort | uniq', sol: 'cat ~/docs/todo.txt | sort | uniq' },
  ]),
  L('linux.perm.2', 'rwx and octal modes, chmod', `Each file has rwx for **owner, group, others**. r=4, w=2, x=1. **chmod 600 f** = owner read+write only. **chmod u+x f** adds execute for the owner. See it with **ls -l**.`, [
    { task: 'Make ~/projects/run.sh **executable for the owner**.', check: s => { const n = nd(s, 'projects', 'run.sh'); return n && (n.m & 0o100) > 0; }, hint: 'chmod u+x', sol: 'chmod u+x ~/projects/run.sh' },
    { task: 'Make ~/notes.txt readable and writable **only by you** (600).', check: s => { const n = nd(s, 'notes.txt'); return n && n.m === 0o600; }, hint: 'chmod 600', sol: 'chmod 600 ~/notes.txt' },
  ]),
  L('linux.perm.5', 'sudo and su', `**sudo cmd** runs one command as root. Use it rarely. Try reading a protected file as a normal user first, and read the error.`, [
    { task: 'Read **/etc/shadow** with sudo (it fails without).', check: (s, l, o) => /^sudo\s+cat\s+\/etc\/shadow/.test(l) && /secret/.test(o), hint: 'sudo cat path', sol: 'sudo cat /etc/shadow' },
  ]),
  L('linux.pipes.4', 'xargs', `**xargs** turns lines of input into arguments: \`find ~ -name "*.txt" | xargs wc -l\`.`, [
    { task: 'Find all .txt files under ~ and count their lines with xargs wc -l.', check: (s, l, o) => /xargs/.test(l) && /find/.test(l) && /wc/.test(l) && o.length > 0, hint: "find ~ -name '*.txt' | xargs wc -l", sol: "find ~ -name '*.txt' | xargs wc -l" },
  ]),
];
