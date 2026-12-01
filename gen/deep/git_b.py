D = {}; G = {}
D['git.account.1'] = """Your **GitHub profile** is your public face. A **profile README** is a special repository whose name equals your username (for BN-Nasser: the repo `BN-Nasser`). Its `README.md` appears at the top of your profile.

What to put in it: one line about who you are, what you build, your best two or three projects with links, and how to reach you.

**What does this mean?** Recruiters and clients open your profile before anything else, so a short clear README is the cheapest way to look professional. Keep it current and free of secrets."""
D['git.account.2'] = """A good new repository starts with three files:

| File | Why |
|---|---|
| `README.md` | explains what the project is and how to run it |
| `.gitignore` | keeps secrets and junk out (pick the template for your language) |
| `LICENSE` | says what others may do with your code (MIT is a common permissive choice) |

**What does this mean?** Without a licence, nobody may legally reuse your code. Create the repo on GitHub with these ticked, then `git clone` it."""
D['git.account.3'] = """Repository settings you should know:

| Setting | Meaning |
|---|---|
| **Public / Private** | who can see the code |
| **Default branch** | the branch GitHub shows and PRs target (usually `main`) |
| **Collaborators** | people who may push |
| **Danger zone** | rename, transfer, delete |

**What does this mean?** Start private if unsure, and make it public when it contains no secrets. Changing visibility affects everyone at once, so check the history for keys first."""
D['git.account.4'] = """To push over HTTPS or SSH, GitHub needs proof it is you.

| Method | How it works |
|---|---|
| **SSH key** | a key pair: the private key stays on your device, the public key goes to GitHub |
| **Fine-grained token** | a limited password for one repo and specific permissions, with an expiry |

```
ssh-keygen -t ed25519 -C "you@example.com"
# add the .pub file in GitHub settings, then:
ssh -T git@github.com
```

**What does this mean?** Never share the private key or a token in chat or code. Prefer the smallest permission and the shortest expiry that gets the job done."""
D['git.account.5'] = """**Two-factor authentication (2FA)** adds a second proof when you sign in: a code from an authenticator app, a security key, or GitHub Mobile.

**What does this mean?** A stolen password alone is not enough to take over your account. Save the recovery codes somewhere offline. Do not replace or reset the authenticator unless you really must, or you can lock yourself out."""
D['git.collab.1'] = """The standard way to contribute to someone else's project:

1. **Fork**: your own copy of the repository on GitHub.
2. **Clone** your fork and create a branch.
3. Commit your change and **push** the branch to your fork.
4. Open a **pull request (PR)**: a request to merge your branch into the original.

**What does this mean?** A PR is a conversation page: it shows your commits, the file changes, review comments and automatic checks. Inside one team you skip the fork and branch directly in the shared repository."""
G['git.collab.1'] = [dict(type='flow', nodes=['Fork','Branch + commits','Push','Pull request','Review + merge'], hl=[3], caption='The pull request flow, from your copy to the original repository.')]
D['git.collab.2'] = """**Code review** means teammates read your PR before it merges.

As a reviewer: read the change, comment on specific lines, ask questions, then choose *Comment*, *Approve* or *Request changes*.

As an author: keep PRs small, explain why in the description, answer every comment, and push fixes to the same branch (the PR updates itself).

**What does this mean?** Review catches bugs and spreads knowledge. Be kind and specific: "this fails when the list is empty" beats "this is wrong"."""
D['git.collab.3'] = """**Issues** track work: bugs, ideas, tasks. Organise them with:

| Tool | Use |
|---|---|
| **Labels** | tags such as `bug`, `good first issue` |
| **Milestones** | group issues toward a goal or release |
| **Assignees** | who does it |

Closing keywords: writing `Closes #12` in a PR description closes issue 12 automatically when the PR merges.

**What does this mean?** A clear issue says what is wrong, how to reproduce it, and what you expected."""
D['git.collab.4'] = """**Discussions** are a forum inside a repository for questions, ideas and announcements that are not tasks.

**What does this mean?** Use Issues for work to do and Discussions for talk. Answered questions can be marked, which helps the next person with the same question."""
D['git.history.1'] = """**Conventional Commits** is a simple format for messages: `type: short description`.

| Type | Use |
|---|---|
| `feat:` | a new feature |
| `fix:` | a bug fix |
| `docs:` | documentation only |
| `refactor:` | restructure without changing behaviour |
| `test:` | tests |

```
feat: add password reset
fix: handle empty cart
```

**What does this mean?** The type makes the history scannable and lets tools build changelogs and choose version numbers."""
D['git.history.2'] = """A **small focused commit** does one thing and passes the tests.

**What does this mean?** Small commits are easy to review, easy to revert and easy to find with `git log`. If your message needs the word "and", it is probably two commits. Use `git add -p` to stage only some changes of a file."""
D['git.history.3'] = """**Squashing** combines many small commits into one clean commit before merging.

```
git rebase -i HEAD~3     # mark the 2nd and 3rd commit as "squash"
```

On GitHub the *Squash and merge* button does it for a whole PR.

**What does this mean?** Your messy "fix typo", "try again" commits become one meaningful commit on `main`. Squash only your own, unshared work."""
D['git.history.4'] = """**Semantic versioning** numbers releases as `MAJOR.MINOR.PATCH`, for example `2.4.1`.

| Part | Increase when |
|---|---|
| MAJOR | you break compatibility |
| MINOR | you add a feature that still works with old code |
| PATCH | you fix a bug |

**What does this mean?** From 2.4.1: a bug fix gives 2.4.2, a new feature gives 2.5.0, a breaking change gives 3.0.0. Users read the number to judge how risky an update is."""
D['git.projects.1'] = """**GitHub Projects** is a board (columns such as *To do*, *In progress*, *Done*) where issues and PRs become cards.

**Issue templates** are files in `.github/ISSUE_TEMPLATE/` that pre-fill the form (steps to reproduce, expected result).

**What does this mean?** The board shows the state of the work at a glance, and templates make every report complete."""
D['git.projects.2'] = """Plan a small project in four steps:

1. Write the goal in one sentence.
2. Break it into issues small enough to finish in a day.
3. Put them on a board and order them.
4. Move cards as you work; each PR closes its issue.

**What does this mean?** Small visible steps keep motivation high and make progress easy to show in your portfolio."""
D['git.actions.1'] = """**GitHub Actions** runs automatic jobs when something happens in your repository. A workflow is a YAML file in `.github/workflows/`.

```
name: CI
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: echo "hello"
```

| Key | Meaning |
|---|---|
| `on` | what triggers it |
| `jobs` | groups of steps, each on a fresh machine (`runs-on`) |
| `steps` | `uses` an existing action or `run` a command |

**What does this mean?** Every push starts the job on a clean Linux machine, runs your steps, and shows a green tick or red cross."""
D['git.actions.2'] = """A typical Python CI job installs dependencies, runs the linter and runs the tests.

```
steps:
  - uses: actions/checkout@v4
  - uses: actions/setup-python@v5
    with: { python-version: "3.12" }
  - run: pip install -r requirements.txt
  - run: ruff check .
  - run: pytest
```

**What does this mean?** If any step fails, the whole job fails and the PR shows a red cross, so broken code is caught before merging."""
D['git.actions.3'] = """**Secrets** store values such as tokens that a workflow needs. Add them in the repository settings, then read them as `${{ secrets.NAME }}`.

**What does this mean?** The value is hidden in logs and never lives in your code. Never print a secret, and never give secrets to workflows from untrusted forks."""
D['git.actions.4'] = """Two speed-ups for CI:

| Feature | What it does |
|---|---|
| **Cache** | saves downloaded dependencies between runs |
| **Matrix** | runs the same job for several versions, for example Python 3.11 and 3.12 |

```
strategy:
  matrix:
    python-version: ["3.11", "3.12"]
```

**What does this mean?** The matrix creates one job per value, so you test every version in parallel."""
D['git.actions.5'] = """**GitHub Pages** hosts a static website straight from a repository for free. An Actions workflow can build the site and publish it.

**What does this mean?** Push to `main`, the workflow builds the pages, and your site updates at `https://username.github.io/repo/`. Good for a portfolio or project documentation."""
D['git.security.1'] = """**Never commit** `.env` files, API keys, passwords or private keys.

**What does this mean?** Git keeps every version forever. A secret committed once is in history even after you delete the file, and bots scan public repositories within minutes. Put secrets in `.gitignore`, keep a `.env.example` with fake values, and load real ones from the environment."""
D['git.security.2'] = """**Dependabot** watches your dependencies and opens pull requests to update vulnerable or old ones. **Security alerts** warn you when a library you use has a known vulnerability.

**What does this mean?** Turn both on in the repository security settings. Read each PR, let the tests run, then merge."""
D['git.security.3'] = """**Branch protection** rules stop risky changes to `main`: require a PR, require reviews, require checks to pass, block force pushes.

**What does this mean?** Nobody can push straight to `main`, so every change is reviewed and tested first, including your own."""
D['git.security.4'] = """If a secret was committed: **first revoke it** (rotate the key at the provider). Only then clean the history with a tool such as `git filter-repo` or BFG and force-push.

**What does this mean?** Assume the secret is already stolen. Removing it from history stops further spread, but only rotating the key makes it harmless. Tell collaborators to re-clone."""
D['git.pkgs.1'] = """A **release** packages a tag with notes and optional files (an APK, a zip) for download. Good notes say what is new, what was fixed and what to watch for.

**What does this mean?** On GitHub choose a tag, write the notes (or use *Generate release notes*), attach files, then publish. A release marked *Latest* is what the "latest release" link points to."""
D['git.pkgs.2'] = """**GitHub Packages** and the **Container registry** (`ghcr.io`) host your packages and Docker images next to your code.

```
docker build -t ghcr.io/user/app:1.0 .
docker push ghcr.io/user/app:1.0
```

**What does this mean?** Your CI can build an image and push it, and your servers pull it from there. Authenticate with a token, never a password."""
D['git.portfolio.1'] = """A strong README answers four questions fast: **what is it, why does it matter, how do I run it, what does it look like?**

Include: a title and one-line summary, a screenshot or GIF, install and run steps that really work, usage examples, and the licence.

**What does this mean?** Most visitors decide in ten seconds. Test your own instructions on a clean machine."""
D['git.portfolio.2'] = """**Badges** are small status images at the top of a README: build passing, version, licence.

**What does this mean?** They give quick proof the project is alive and tested. Use a few that are true; too many look like noise."""
D['git.portfolio.3'] = """A **GitHub Pages** site can be your portfolio page. Use a repository named `username.github.io` for the main site, or any repository for a project page.

**What does this mean?** Keep it simple: who you are, three projects with links, and contact details. It loads fast and costs nothing."""
D['git.portfolio.4'] = """**Pin** up to six repositories on your profile to choose what visitors see first. Polish them: clear name, description, topics, README, and a licence. Add a profile photo and a short bio.

**What does this mean?** Your best work should be the first thing seen, not the newest."""
D['git.oss.1'] = """Search GitHub issues for the label `good first issue` or `help wanted`. Pick a project you use, with recent activity and friendly maintainers.

**What does this mean?** Read the issue fully, check nobody else is on it, and comment that you would like to try before you start."""
D['git.oss.2'] = """`CONTRIBUTING.md` explains how a project wants help: how to set up, code style, how to name branches, how to write commits and tests.

**What does this mean?** Following it makes your PR easy to accept. Also read the `CODE_OF_CONDUCT.md` and the issue templates."""
D['git.oss.3'] = """Your first pull request, step by step: fork, clone, branch, change one small thing, run the tests, commit, push, open the PR, then answer the review politely.

**What does this mean?** A small, clean, tested change is welcome. Expect feedback; it is part of learning, not criticism of you."""
D['git.cli.1'] = """`gh` is GitHub's command-line tool.

| Command | Does |
|---|---|
| `gh auth login` | sign in |
| `gh repo create` | create a repository |
| `gh pr create` | open a pull request |
| `gh issue list` | list issues |
| `gh run list` | list workflow runs |

**What does this mean?** You can do the common GitHub tasks without leaving the terminal, and script them."""
D['git.cli.2'] = """GitHub has a **REST API**: you send HTTPS requests and get JSON back.

```
gh api repos/OWNER/REPO/releases/latest
```

**What does this mean?** The URL names the thing, the method (GET, POST...) says the action, and a token proves who you are. Responses are paged, so ask for more pages when needed."""
D['git.internals.1'] = """Inside `.git`, everything is stored as **objects**, each named by the hash of its content.

| Object | Holds |
|---|---|
| **blob** | the contents of one file |
| **tree** | a folder: names pointing at blobs and other trees |
| **commit** | a tree, its parent commit(s), author and message |
| **tag** | a name for a commit |

**What does this mean?** A branch is only a file containing a commit hash. Because names come from content, identical files are stored once and history cannot be changed silently."""
G['git.internals.1'] = [dict(type='tree', root=dict(label='commit', kids=[dict(label='tree (root)', kids=[dict(label='blob README'), dict(label='tree src', kids=[dict(label='blob app.py')])])]), caption='One commit points to a tree; trees point to blobs and other trees.')]
D['git.internals.2'] = """Git saves space with **packfiles**: many objects are packed into one file and stored as small differences from each other. `git gc` (garbage collection) repacks and removes unreachable objects.

**What does this mean?** A repository with a long history stays small. You rarely need to run it yourself."""
D['git.interview.1'] = """Two common team workflows:

| | GitHub Flow | Trunk-based |
|---|---|---|
| Branches | short feature branches, PR into `main` | very short or none, commit to `main` often |
| Release | deploy `main` | deploy `main`, hide unfinished work with flags |
| Needs | reviews, CI | strong automated tests |

**What does this mean?** Both keep `main` deployable. Pick the one your team can test well."""
D['git.interview.2'] = """Frequent questions and short answers:

- **merge vs rebase?** Merge keeps the true history with a merge commit; rebase makes it linear by rewriting your commits.
- **reset vs revert?** Reset moves the branch back (rewrites); revert adds an opposite commit (safe when shared).
- **fetch vs pull?** Fetch downloads; pull downloads and merges.
- **How do you fix a conflict?** Edit the markers, `git add`, then commit.
- **How do you recover a lost commit?** `git reflog`, then reset or branch to its hash.

**What does this mean?** Answer in one sentence, then give a small example from your own work."""
D['git.interview.3'] = """Lab challenge: do the full flow once without help.

Create a repo, add a README, branch, commit, push, open a PR, create a conflict on purpose and resolve it, squash, tag a release and write the release notes.

**What does this mean?** If you can do this from memory you know the daily Git workflow."""
