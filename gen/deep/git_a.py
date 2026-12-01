D = {}; G = {}
D['git.basics.1'] = """Git keeps your project in **three places**. Knowing them explains almost every Git command.

| Place | What lives there | Moved by |
|---|---|---|
| **Working tree** | the files you see and edit | you |
| **Staging area** (index) | the changes you picked for the next snapshot | `git add` |
| **Repository** (`.git` folder) | the saved snapshots, called commits | `git commit` |

**What does this mean?** Editing a file changes only the working tree. `git add` copies that change to the staging area, like putting an item in a box. `git commit` seals the box and stores it in the repository with a message.

```
edit file  ->  git add file  ->  git commit -m "message"
```

Why staging exists: you can change five files but commit only the two that belong together. Each commit then tells one clear story."""
G['git.basics.1'] = [dict(type='flow', nodes=['Working tree','git add ->','Staging area','git commit ->','Repository'], hl=[1,3], caption='A change travels left to right. Nothing is saved in history until it reaches the repository.')]
D['git.basics.2'] = """These five commands are the daily loop.

| Command | What it does |
|---|---|
| `git init` | turn the current folder into a repository (creates `.git`) |
| `git status` | show what changed and what is staged |
| `git add file` | stage a file (`git add .` stages everything) |
| `git commit -m "msg"` | save the staged changes as a commit |
| `git log --oneline` | list the commits, newest first |

```
git init
git add notes.txt
git commit -m "Add notes"
git log --oneline      # a1b2c3d Add notes
```

**What does this mean?** `a1b2c3d` is the start of the commit's ID, a fingerprint of its content. A good message says what changed and why, in the present tense: "Add notes", not "stuff".

Run `git status` often. It always tells you the next sensible step."""
D['git.basics.3'] = """`git diff` shows **exactly what changed**, line by line.

| Command | Compares |
|---|---|
| `git diff` | working tree against the staging area (not yet staged) |
| `git diff --staged` | staging area against the last commit (what will be committed) |
| `git diff a1b2c3d` | working tree against that commit |

```
-old line
+new line
```

**What does this mean?** A line starting with `-` was removed and a line starting with `+` was added. A changed line appears as one `-` and one `+`.

Habit: run `git diff --staged` right before every commit to review what you are about to save."""
D['git.basics.4'] = """`.gitignore` is a text file listing files Git must **never track**: secrets, build output, caches.

```
.env
__pycache__/
*.log
node_modules/
```

| Pattern | Meaning |
|---|---|
| `*.log` | every file ending in .log |
| `build/` | the whole folder named build |
| `!keep.log` | an exception: track this one |

**What does this mean?** Put `.env` (passwords, API keys) in `.gitignore` **before** the first commit. If a file was already committed, ignoring it later does not remove it from history; run `git rm --cached file` to stop tracking it.

Each line is a pattern, and the file itself is committed so the whole team ignores the same things."""
D['git.branch.1'] = """A **branch** is a movable label that points at a commit. Creating one costs nothing, so use branches freely: one per feature or fix.

| Command | What it does |
|---|---|
| `git branch` | list branches (the current one has a star) |
| `git switch -c login` | create the branch `login` and move to it |
| `git switch main` | go back to `main` |

**What does this mean?** Your files change when you switch because the working tree is rebuilt from the branch's latest commit. Work on `login` stays on `login` until you merge it.

Rule of thumb: never work directly on `main`. Branch, commit, then merge."""
G['git.branch.1'] = [dict(type='flow', nodes=['main: A - B','git switch -c login','login: A - B - C','commit on login'], hl=[1], caption='The new branch starts at the same commit. Only commits made on it move it forward.')]
D['git.branch.2'] = """**Merging** brings the work of one branch into another. Switch to the branch that should receive the work, then merge:

```
git switch main
git merge login
```

Two outcomes:

| Case | What happens |
|---|---|
| **Fast-forward** | `main` had no new commits, so Git just moves the `main` label forward. No new commit. |
| **Merge commit** | both branches got new commits, so Git creates a merge commit with two parents. |

**What does this mean?** A fast-forward keeps a straight line of history. A merge commit shows that two lines of work came together. If the same lines were edited on both sides, you get a **conflict** (next lesson).

After merging, delete the finished branch: `git branch -d login`."""
G['git.branch.2'] = [dict(type='compare', left=dict(title='Fast-forward', lines=['main is behind login','Git moves main forward','no merge commit','history stays a line']), right=dict(title='Merge commit', lines=['both branches moved','Git adds a commit with 2 parents','history shows the join']), caption='Which one you get depends on whether main moved while you worked.')]
D['git.branch.3'] = """A **merge conflict** happens when both branches changed the same lines. Git cannot guess which is right, so it stops and asks you.

Git marks the file like this:

```
<<<<<<< HEAD
title = "Home"
=======
title = "Welcome"
>>>>>>> login
```

**What does this mean?** Between `<<<<<<<` and `=======` is your current branch. Between `=======` and `>>>>>>>` is the incoming branch.

Steps to fix it:

1. Open the file and keep the right text (or combine both). Delete the three marker lines.
2. `git add file` to say it is resolved.
3. `git commit` to finish the merge.

`git merge --abort` cancels the merge and returns to before it started. Conflicts are normal, not a failure."""
D['git.branch.4'] = """**Rebase** replays your commits on top of another branch, giving a straight history instead of a merge commit.

```
git switch login
git rebase main
```

**What does this mean?** Your commits are copied to start from the tip of `main`. They get new IDs because their parent changed.

| | merge | rebase |
|---|---|---|
| History | shows the join | a straight line |
| Commit IDs | unchanged | rewritten |
| Safe on shared branches | yes | **no** |

Golden rule: never rebase commits that other people already have. Rebase your own local work, merge shared work."""
G['git.branch.4'] = [dict(type='compare', left=dict(title='Merge', lines=['A - B - C (main)','A - B - D (login)','M joins C and D']), right=dict(title='Rebase', lines=['A - B - C (main)','D copied on top of C','one straight line']), caption='Same result in the files, different history.')]
D['git.undo.1'] = """Two different "undo" commands, for two different problems.

| Command | Use it to |
|---|---|
| `git restore file` | throw away edits you have not staged (back to the last commit) |
| `git restore --staged file` | un-stage a file, keeping your edits |
| `git reset --soft HEAD~1` | undo the last commit, keep changes staged |
| `git reset HEAD~1` | undo the last commit, keep changes unstaged |
| `git reset --hard HEAD~1` | undo the last commit and **delete** the changes |

**What does this mean?** `HEAD~1` means "one commit before the current one". `--hard` is the dangerous one: the work is gone from your files (only `git reflog` can still find it).

Use `restore` for files and `reset` for commits. Use `reset` only on commits you have not pushed."""
D['git.undo.2'] = """`git revert` undoes a commit **safely** by adding a new commit that does the opposite.

```
git revert a1b2c3d
```

**What does this mean?** History is not rewritten. The bad commit stays, and a new commit cancels its changes. That is why revert is the right tool for commits already pushed and shared.

| | reset | revert |
|---|---|---|
| Rewrites history | yes | no |
| Safe after push | no | yes |"""
D['git.undo.3'] = """`git commit --amend` fixes the **last** commit: change its message or add a forgotten file.

```
git add forgotten.txt
git commit --amend --no-edit     # keep the message
git commit --amend -m "Better message"
```

**What does this mean?** Amend replaces the last commit with a new one (new ID). Do it only before you push, because it rewrites history."""
D['git.undo.4'] = """`git reflog` is Git's **safety net**: a private diary of every place HEAD has been, even commits that no branch points to any more.

```
git reflog
# a1b2c3d HEAD@{0}: reset: moving to HEAD~1
# e4f5a6b HEAD@{1}: commit: Add search
git reset --hard e4f5a6b      # get the lost commit back
```

**What does this mean?** After a bad `reset --hard`, the commit still exists for a while. Find its ID in the reflog and move back to it.

Remember: lost work is usually recoverable if you act soon and have committed it at least once."""
D['git.undo.5'] = """`git stash` puts your unfinished changes on a **shelf** so you can switch tasks with a clean working tree.

| Command | What it does |
|---|---|
| `git stash` | shelve the changes |
| `git stash list` | see the shelf |
| `git stash pop` | bring back the newest stash and remove it from the shelf |
| `git stash apply` | bring it back but keep it on the shelf |

**What does this mean?** Use it when you must switch branches but are not ready to commit."""
D['git.remote.1'] = """`git clone` copies a whole repository (all history) from a server to your computer.

```
git clone https://github.com/user/project.git
```

**What does this mean?** Git creates a folder `project`, downloads every commit, checks out the default branch, and names the source `origin`. You can start working immediately, and `git pull` / `git push` already know where to go."""
D['git.remote.2'] = """Three commands move commits between your computer and the remote (`origin`).

| Command | Direction | Changes your files? |
|---|---|---|
| `git fetch` | remote to your repo | **no** (only updates remote-tracking branches) |
| `git pull` | remote to your repo and branch | yes (fetch + merge) |
| `git push` | your branch to the remote | no |

**What does this mean?** `fetch` is the safe look: see what others did before touching your work. `pull` = `fetch` then `merge`. If `push` is rejected, someone pushed first: pull, resolve any conflict, push again."""
G['git.remote.2'] = [dict(type='flow', nodes=['Your computer','git push ->','origin','<- git fetch / pull'], hl=[1,3], caption='push sends your commits up. fetch and pull bring other commits down.')]
D['git.remote.3'] = """An **upstream branch** links your local branch to a branch on the remote so Git knows where `pull` and `push` go.

```
git push -u origin login      # first push; -u sets the upstream
git status                    # now says: ahead 1 / behind 0 of origin/login
git pull                      # no arguments needed any more
```

**What does this mean?** `-u` (short for `--set-upstream`) is needed once per branch. After that, plain `git push` and `git pull` work, and `git status` tells you how far ahead or behind you are."""
D['git.remote.4'] = """A **tag** is a permanent name for one commit, used to mark releases such as `v1.0.0`.

```
git tag v1.0.0
git tag -a v1.0.0 -m "First release"   # annotated tag with a message
git push origin v1.0.0                 # tags are not pushed by default
```

**What does this mean?** Unlike a branch, a tag never moves. On GitHub a release is built from a tag and can carry downloadable files."""
