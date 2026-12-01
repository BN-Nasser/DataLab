// Git lessons on the SIMULATED git (GitSim).
import { GitSim } from './gitsim.js';
export function mkGitSim() { const g = new GitSim(); return g; }
const L = (step, title, body, ex) => ({ step, engine: 'git', title, body, ex: ex.map((e, i) => ({ id: step + '#' + (i + 1), ...e })) });
const S = (...cmds) => g => { for (const c of cmds) g.run(c); };
const base = S('git init', 'git config user.name me', 'echo "v1" > app.txt', 'git add .', 'git commit -m "first"');
export const LESSONS_GIT = [
  L('git.basics.2', 'init, add, commit, status, log', `A repo has 3 places: **working tree** (your files), **staging area** (what the next commit will contain), **history**.

\`\`\`
git init
echo "hello" > a.txt     # make a file
git status
git add a.txt            # stage it
git commit -m "add a"
git log --oneline
\`\`\`
In this lab, **echo "text" > file** creates files.`, [
    { why: "git init creates the hidden .git folder that turns an ordinary folder into a repository Git can track.", task: 'Start a repository in this folder.', check: g => g.inited, hint: 'git init', sol: 'git init' },
    { why: "add moves the file into the staging area and commit records the staged snapshot with a message; the two steps separate choosing from saving.", task: 'Create **a.txt** with some text, stage it and make your first commit.', setup: S('git init', 'git config user.name me'), check: g => Object.keys(g.commits).length >= 1 && 'a.txt' in g.tree(), hint: 'echo "hi" > a.txt  then  git add a.txt  then  git commit -m "first"', sol: 'echo "hi" > a.txt\ngit add a.txt\ngit commit -m "first"' },
    { why: "A second change plus add and commit creates the next snapshot; log --oneline then shows each commit as one short line, newest first.", task: 'Make a second commit that changes a.txt, then show the history on one line per commit.', setup: S('git init', 'echo "v1" > a.txt', 'git add .', 'git commit -m "first"'), check: (g, l) => Object.keys(g.commits).length >= 2 && /^git log.*--oneline/.test(l), hint: 'change the file with echo >> a.txt (append), add, commit, then git log --oneline', sol: 'echo "v2" >> a.txt\ngit add a.txt\ngit commit -m "second"\ngit log --oneline' },
  ]),
  L('git.basics.3', 'diff', `**git diff** shows changes not yet staged. **git diff --staged** shows what the next commit will contain. Lines with **+** were added, **-** removed.`, [
    { why: "git diff with no flags compares the working tree to the staging area, which is exactly the unstaged change you just made.", task: 'Change app.txt (append a line) and show the unstaged difference.', setup: base, check: (g, l, o) => /^git diff$/.test(l) && /\+/.test(o), hint: 'echo "v2" >> app.txt  then  git diff', sol: 'echo "v2" >> app.txt\ngit diff' },
    { why: "After git add the change is staged, so only git diff --staged (staged vs last commit) still shows it.", task: 'Stage the change and show the **staged** difference.', setup: S('git init', 'echo "v1" > app.txt', 'git add .', 'git commit -m first', 'echo "v2" >> app.txt'), check: (g, l, o) => /^git diff --(staged|cached)/.test(l) && /\+v2/.test(o), hint: 'git add app.txt  then  git diff --staged', sol: 'git add app.txt\ngit diff --staged' },
  ]),
  L('git.basics.4', '.gitignore', `A **.gitignore** file lists files git should not track (secrets, build output, caches). Patterns: **name**, ***.log**, **folder/**.`, [
    { why: "Listing .env in .gitignore tells Git to pretend the file does not exist, so status stays clean and the secret is never committed.", task: 'Create a secret file .env and a .gitignore that ignores it. **git status** must not list .env as untracked.', setup: S('git init'), check: (g, l, o) => /^git status/.test(l) && '.gitignore' in g.wt && '.env' in g.wt && !/\.env/.test(o.replace('.gitignore', '')), hint: 'echo "KEY=1" > .env  then  echo ".env" > .gitignore  then  git status', sol: 'echo "KEY=1" > .env\necho ".env" > .gitignore\ngit status' },
  ]),
  L('git.branch.1', 'Create and switch branches', `A branch is a movable label on a commit. **git branch name** creates, **git switch name** moves, **git switch -b name** does both. **git branch** lists.`, [
    { why: "git switch -b creates the branch and moves you onto it in one command (the older way needed two: branch then checkout).", task: 'Create and switch to a new branch called **feature**.', setup: base, check: g => g.cur() === 'feature', hint: 'git switch -b feature', sol: 'git switch -b feature' },
    { why: "Branches are independent pointers: the commit exists only on feature, so back on main the working tree no longer contains new.txt.", task: 'On feature, add a commit, then go back to main. Check that the new file is gone from the folder (ls).', setup: S('git init', 'echo "v1" > app.txt', 'git add .', 'git commit -m first', 'git switch -b feature'), check: (g, l, o) => /^ls/.test(l) && g.cur() === 'main' && !/new/.test(o) && Object.values(g.commits).some(c => c.tree['new.txt'] !== undefined), hint: 'echo x > new.txt, git add ., git commit -m "new", git switch main, ls', sol: 'echo x > new.txt\ngit add .\ngit commit -m "new"\ngit switch main\nls' },
  ]),
  L('git.branch.2', 'Merge and fast-forward', `**git merge branch** brings that branch into the current one. If main has not moved, git just slides the label forward (**fast-forward**). Otherwise it creates a merge commit.`, [
    { why: "Because main had no new commits of its own, Git can fast-forward: it simply moves main's pointer to feature's commit with no merge commit needed.", task: 'Merge **feature** into main.', setup: S('git init', 'echo "v1" > app.txt', 'git add .', 'git commit -m first', 'git switch -b feature', 'echo "f" > f.txt', 'git add .', 'git commit -m "feat"', 'git switch main'), check: g => !!g.tree()['f.txt'] && g.cur() === 'main', hint: 'git merge feature', sol: 'git merge feature' },
  ]),
  L('git.branch.3', 'Resolve a merge conflict', `A conflict happens when both branches changed the same lines. Git writes both versions between markers:

\`\`\`
<<<<<<< HEAD
your version
=======
their version
>>>>>>> feature
\`\`\`
Fix: edit the file to the final text (remove the markers), **git add** it, **git commit**.`, [
    { why: "Both branches edited the same lines, so Git stops and marks the conflict; overwriting the file with the final text, adding and committing completes the merge by hand.", task: 'Merge **feature** into main. It conflicts. Resolve it (write the final text of app.txt with echo > app.txt), add and commit.', setup: S('git init', 'echo "base" > app.txt', 'git add .', 'git commit -m base', 'git switch -b feature', 'echo "from feature" > app.txt', 'git commit -am feat', 'git switch main', 'echo "from main" > app.txt', 'git commit -am mainchange'), check: g => !g.merging && !g.hasMarkers() && Object.values(g.commits).some(c => c.parents.length === 2), hint: 'git merge feature  then  echo "final" > app.txt  then  git add app.txt  then  git commit -m "merge"', sol: 'git merge feature\necho "final text" > app.txt\ngit add app.txt\ngit commit -m "resolve conflict"' },
  ]),
  L('git.undo.1', 'restore and reset', `**git restore file** throws away unstaged edits. **git restore --staged file** unstages. **git reset --hard HEAD~1** moves the branch back one commit and discards it (dangerous).`, [
    { why: "git restore discards working-tree changes by copying the file back from the last commit, which is why the edit disappears.", task: 'You broke app.txt (it was edited). Undo the edit so it matches the last commit.', setup: S('git init', 'echo "good" > app.txt', 'git add .', 'git commit -m good', 'echo "oops" > app.txt'), check: g => g.wt['app.txt'] === 'good\n', hint: 'git restore app.txt', sol: 'git restore app.txt' },
    { why: "--staged removes the file from the index but not from disk: it is unstaged yet still there, exactly what was asked.", task: 'You staged secret.txt by mistake. Unstage it (keep the file).', setup: S('git init', 'echo a > a.txt', 'git add .', 'git commit -m a', 'echo pw > secret.txt', 'git add secret.txt'), check: g => !('secret.txt' in g.idx) && 'secret.txt' in g.wt, hint: 'git restore --staged secret.txt', sol: 'git restore --staged secret.txt' },
    { why: "reset --hard HEAD~1 moves the branch back one commit and makes the files match it, so the commit vanishes from history and from the folder. It is destructive, which is why it is only for commits you never shared.", task: 'The last commit was a mistake. Remove it completely (history and files).', setup: S('git init', 'echo a > a.txt', 'git add .', 'git commit -m a', 'echo b > b.txt', 'git add .', 'git commit -m bad'), check: g => Object.keys(g.tree()).length === 1 && !('b.txt' in g.wt), hint: 'git reset --hard HEAD~1', sol: 'git reset --hard HEAD~1' },
  ]),
  L('git.undo.2', 'revert', `**git revert** makes a NEW commit that undoes an older one. Safe for shared history (nobody loses commits).`, [
    { why: "revert records a new commit that inverts the last one, so the change is undone but the history stays intact and safe to share.", task: 'Undo the last commit with revert (keep it in history).', setup: S('git init', 'echo a > a.txt', 'git add .', 'git commit -m a', 'echo b > b.txt', 'git add .', 'git commit -m "add b"'), check: g => Object.values(g.commits).length === 3 && !('b.txt' in g.tree()), hint: 'git revert HEAD', sol: 'git revert HEAD' },
  ]),
  L('git.undo.3', 'amend', `**git commit --amend -m "new message"** rewrites the last commit (message or content). Only before you push.`, [
    { why: "--amend replaces the tip commit with a corrected one; since only the message changes, -m supplies the new text directly.", task: 'Fix the typo in the last commit message: make it "Add login page".', setup: S('git init', 'echo a > a.txt', 'git add .', 'git commit -m "Ad login pag"'), check: g => g.tip().msg === 'Add login page' && g.anc(g.headId()).size === 1, hint: 'git commit --amend -m "Add login page"', sol: 'git commit --amend -m "Add login page"' },
  ]),
  L('git.undo.5', 'stash', `**git stash** puts unfinished changes aside so you can switch task; **git stash pop** brings them back.`, [
    { why: "stash shelves the uncommitted edits so status comes back clean, and pop restores them, removing the stash entry at the same time.", task: 'You have uncommitted edits. Stash them, then check the folder is clean, then pop them back.', setup: S('git init', 'echo a > a.txt', 'git add .', 'git commit -m a', 'echo wip >> a.txt'), check: (g, l) => /^git stash pop/.test(l) && g.wt['a.txt'].includes('wip') && g.stash.length === 0, hint: 'git stash   then   git status   then   git stash pop', sol: 'git stash\ngit status\ngit stash pop' },
  ]),
  L('git.remote.2', 'fetch, pull, push', `**git push** sends your commits to the remote (origin). First time on a branch: **git push -u origin main** sets the upstream. **git pull** gets and merges others' commits.`, [
    { why: "clone copies the remote repository, and after a local commit, push uploads it to the same remote it came from.", task: 'Clone the project, make a commit, and push it.', check: (g, l) => /^git push/.test(l) && g.remote && g.remote.br.main === g.br.main && Object.keys(g.commits).length >= 2, hint: 'git clone x  then  echo hi > n.txt, git add ., git commit -m hi, git push', sol: 'git clone https://github.com/BN-Nasser/demo.git\necho hi > n.txt\ngit add .\ngit commit -m "add n"\ngit push' },
  ]),
  L('git.remote.4', 'Tags and releases', `A **tag** names one commit forever (like v1.0.0). **git tag v1.0.0** then **git tag** lists.`, [
    { why: "A tag is a fixed name pointing at one commit, so v1.0.0 will always refer to exactly this snapshot, which is how releases are marked.", task: 'Tag the current commit as v1.0.0.', setup: base, check: g => 'v1.0.0' in g.tags, hint: 'git tag v1.0.0', sol: 'git tag v1.0.0' },
  ]),
  L('git.history.1', 'Conventional Commits', `Write messages as **type: summary**: feat, fix, docs, refactor, test, chore. Example: \`fix: handle empty input\`. Present tense, under 72 chars.`, [
    { why: "Conventional Commits prefix the type (docs:) so the history can be scanned and tooling can generate changelogs; the commit itself is an ordinary one.", task: 'Create docs.md, stage it and commit with a conventional message starting with "docs:".', setup: S('git init'), check: g => Object.values(g.commits).some(c => /^docs: .+/.test(c.msg)), hint: 'git commit -m "docs: add readme"', sol: 'echo "# Docs" > docs.md\ngit add docs.md\ngit commit -m "docs: add docs page"' },
  ]),
  L('git.interview.3', 'Git Lab challenge: full flow', `Put it together: branch, commit, merge, tag.`, [
    { why: "This chains every basic move: branch, commit on the branch, merge back, then tag. main ends up containing dev's commit and v1 marks the merged state.", task: 'On a fresh repo: commit a file on main, create branch **dev**, commit on dev, merge dev into main, and tag the result **v1**.', setup: S('git init', 'git config user.name me', 'echo a > a.txt', 'git add .', 'git commit -m a'), check: g => 'v1' in g.tags && g.cur() === 'main' && Object.keys(g.tree()).length >= 2 && g.tags.v1 === g.br.main, hint: 'git switch -b dev ... git switch main, git merge dev, git tag v1', sol: 'git switch -b dev\necho b > b.txt\ngit add .\ngit commit -m b\ngit switch main\ngit merge dev\ngit tag v1' },
  ]),
];
