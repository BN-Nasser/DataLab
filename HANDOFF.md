# DataLab Mobile 2.0 handoff (checkpoint 1, Fri Nov 27 ~9:05 PM EET)
Goal: ONE complete 2.0 APK (same key, versionCode 3+, package com.datalab.mobile). User: Mohamed (BN-Nasser GitHub only). English UI + Arabic toggle. Premium dark UI, label REAL vs SIMULATED, say what is tested/not tested on A23.

## Done (all in www/)
- 1.0.1 scroll fix (css/app.css bottom block). APK 1.0.1 already delivered.
- In-app Python (Pyodide 0.27.7, Py 3.12.7) in a Web Worker: js/pyworker.js, js/pyrun.js, js/py.js (Notebook / Files / Console / Termux tabs), explain.js (error explainer), trace mode (sys.settrace stepper). Tested: test/pytest_ui.py 12/12.
- Lesson engine js/learn.js: step -> lesson with exercises, auto-check, ticks roadmap step. Roadmap shows green practice badge; area header says how many steps have hands-on (honesty line).
- Lessons: lessons_py.js (pydata core/numpy/pandas/viz), lessons_sh.js (Linux, simulated shell), lessons_git.js + gitsim.js (Git simulator), lessons_dk.js + dockersim.js (Docker simulator). test/lessons.test.mjs: 53 exercises, every solution passes, none pass untouched.
- APP_VERSION is already 1.1.0 in core.js: set to 2.0.0 and android versionCode 3, versionName 2.0.0 before build.

## TODO (in order)
1. Fix/finish test/learn_ui.py (python lesson step: my test clicked prac nth(1) = 2nd lesson; use nth(0) in pydata.core). Run it, view shots/lesson_*.png.
2. Flashcard review mode (Library in app.js currently lists only).
3. Premium UI polish pass (spacing, type, motion, empty/loading states, tablet layout), re-run test/scroll.py (add python/lesson screens).
4. Update docs INSTALL_AND_FIRST_BACKUP.md; release notes: hands-on list, checklist-only list (K8s, DevOps, rag, mlops, llm, ocr, freelance, most SQL steps use SQL Studio lessons/exercises not step-linked), not proven on A23 (Pyodide load time ~5-20 s, memory with scipy/sklearn, worker in real WebView, touch editing).
5. Optional if time: SQL lesson-step links, more Python/Linux/Git/Docker lessons, K8s kubectl drill sim.
6. Build: rm www/package.json copy; copy www to android/app/src/main/assets/www; set versionCode 3 / 2.0.0 in android/app/build.gradle; `timeout 115 /downloads/app/build.sh`; verify cert SHA-256 0eaea5c37c6f58312b0e9b77f5283db648ef87e214becd4ec9cd331ebc02820e with apksigner (PATH $HOME/android/sdk/build-tools/34.0.0, JDK17). Keystore at app/keys (store pass (in the Drive keys folder), alias datalab) is in the user's Drive, NOT in this zip.
7. Pyodide bundle (57 MB) is excluded from the zip: re-download from https://cdn.jsdelivr.net/pyodide/v0.27.7/full/ : pyodide.js, pyodide.asm.js, pyodide.asm.wasm, python_stdlib.zip, pyodide-lock.json, plus the 20 package files named in the lock (numpy pandas matplotlib scipy scikit-learn sqlite3 pytz python-dateutil + deps: contourpy cycler fonttools joblib kiwisolver matplotlib-pyodide openblas packaging pillow pyparsing six threadpoolctl), trim lock json to those 20 packages; seaborn-0.13.2-py3-none-any.whl from PyPI into vendor/pyodide/.
## Test notes
Test servers must be ThreadingTCPServer (single-threaded blocks wasm). Headless runs >115 s get killed: split tests; background jobs die when bash returns.

## Update (checkpoint 2)
- Added: flash.js (flashcards), pyrun inline fallback, pyworker IIFE, version 2.0.0 (code 3).
- APK size fix: the 59 MB Pyodide bundle is NOT in the APK anymore (APK 5.2 MB). The app downloads it once on first Python run (js/pymanifest.js lists files, sizes, SHA-256, URLs on cdn.jsdelivr.net, pinned 0.27.7). Java bridge: pyList/pyDownload/pyDelete in MainActivity; files stored in filesDir/pyodide and served via shouldInterceptRequest for /www/vendor/pyodide/*. pyrun.js ensurePack() shows the download sheet. Tested with a fake bridge (test/pack_ui.py). NOT tested in a real WebView: worker requests going through the interceptor.
- Build: copy www to android/app/src/main/assets/www, delete package.json, delete from assets/www/vendor/pyodide everything except pyodide.js, pyodide-lock.json, seaborn wheel, then build.sh.
- Remaining: only real-phone verification (user).

## 2.1 in progress (started 9:27 PM Nov 27). Single release, versionCode 4 / versionName 2.1.0 when built (NOT bumped yet).
Done so far (tested in headless Chrome, not on device):
- kubesim.js + lessons_k8s.js: Kubernetes simulator (kubectl subset, helm minimal), 21 exercises on 8 roadmap steps (k8s.arch.2, pods.1/2, net.1, cfg.1, sched.2, ops.1/2). test/lessons.test.mjs covers them: 74 terminal exercises pass.
- lessons_sql.js: 15 SQL lessons / ~25 exercises on REAL SQLite (sql.js, Retail db) linked to roadmap steps sql.foundations.5, select.1-4, filter.1-5, agg.1-3, joins.1-2. sqlExercise() in learn.js. test/sql_lesson_ui.py passes. Solutions verified in Python sqlite (all non-empty).
- py.js makeEditor takes opts.hl (SQL highlighter).
TODO for 2.1 (in order): DevOps hands-on (devops.ci.1 CI pipeline YAML checker etc.), GitHub area (Settings token only by user; real REST calls: list repos, create repo, push files via contents API; user taps to confirm; BN-Nasser only), Arabic lesson text (translation layer for lesson bodies/tasks, English remains source), in-app updater (design in /downloads/out/UPDATE_FLOW_DESIGN.md; native download + install via REQUEST_INSTALL_PACKAGES, verify SHA-256 and signature), PGlite (WASM Postgres; check size, would be a download pack like Pyodide), more SQL steps (functions, subq, cte, window), release notes 2.1, bump version, rebuild, verify cert 0eaea5c3...2820e.

### 2.1 checkpoint 2 additions (9:34 PM)
- DONE: GitHub tools (js/gh.js + MainActivity.ghCall; token stays native, locked to BN-Nasser, confirm screen before any change; test/gh_ui.py passes with fake bridge; NOT tested against real GitHub).
- DONE: makeBridge() is now a singleton (fixes 2.0.0 bug: pyrun re-created the bridge and dropped native callbacks like the backup-folder 'folder' event).
- DONE: DevOps hands-on: lessons_cfg.js, 8 exercises (GitHub Actions, Terraform, Ansible, secrets, scanning), CHECKED BY PATTERN, not executed. test/cfg.test.mjs, test/cfg_ui.py.
- REMAINING: in-app updater, Arabic lesson text, PGlite, more SQL steps, release notes 2.1, bump to versionCode 4 / 2.1.0, rebuild (strip pyodide from assets as in the 2.0 notes), verify cert, tests (scroll.py, scroll2.py, pytest_ui, learn_ui, sql_lesson_ui, gh_ui, pack_ui, lessons.test.mjs, cfg.test.mjs).

### 2.1 checkpoint 3 (9:36 PM)
- Version bumped to versionCode 4 / 2.1.0 (core.js APP_VERSION and android/app/build.gradle). Debug-compiled and signed build OK (5.2 MB).
- DONE: in-app updater: Settings > App update (js/upd.js; MainActivity.updCheck/updInstall; FileProvider + res/xml/file_paths.xml). User pastes an https latest.json address (format in UPDATE_FLOW_DESIGN.md: versionCode, versionName, apkUrl, sha256, notes). Native side verifies SHA-256, package name, newer versionCode, same signing certificate, then opens Android's installer. Asks for "install unknown apps" permission when needed. test/upd_ui.py passes (fake bridge). NOT tested on a device.
- REMAINING: Arabic lesson text, PGlite (evaluate size; would be a download pack like Pyodide), more SQL steps (functions, subq, cte, window), release notes 2.1, full test run, final build + cert check.

### 2.1 checkpoint 4 (9:38 PM)
- DONE: PGlite (real PostgreSQL in WASM). vendor/pglite (17 MB uncompressed, about 5.5 MB inside the APK) is BUNDLED in the APK (no download). SQL screen has a new "Postgres" sub-tab (js/pgpane.js): editor, run, result table, persistent scratch DB (IndexedDB), reset button, 6 practice exercises each in its own scratch schema. test/pg_ui.py passes; all 6 solutions verified. Start time in headless desktop Chrome about 5 s; expected slower on the A23. NOT tested in the real WebView (wasm via asset loader; the loader sets application/wasm).
- DONE: SQL lessons now 23 lessons on roadmap steps (added functions.1,2,4; subq.1,2; cte.1; window.1,2).
- REMAINING: Arabic lesson text (mechanism + translations, see below once started), release notes 2.1, full test run (scroll, scroll2, pytest_ui, learn_ui, sql_lesson_ui, gh_ui, pack_ui, upd_ui, pg_ui, cfg_ui, lessons.test.mjs, cfg.test.mjs), final build with pyodide stripped from assets (keep vendor/pglite!), cert check.

### Arabic lesson text (in progress, 9:39 PM)
- Mechanism DONE: js/ar_lessons.js merges per-area files (ar_py.js done: 16 Python lessons). learn.js shows an Arabic card + Arabic task line above the English text when the app language is Arabic (code and terms stay English). test/ar.test.mjs reports coverage and checks task counts.
- TODO: translate remaining lessons (Linux 12 in lessons_sh.js, Git 14, Docker 5, K8s 8, SQL 23, DevOps 5): create ar_sh.js, ar_git.js, ar_dk.js, ar_k8s.js, ar_sql.js, ar_cfg.js with the same shape { t, b, x:[...] } (x length = number of exercises) and spread them into AR in ar_lessons.js. Style used: simple Egyptian-leaning Arabic, technical terms in English.

- Arabic update 9:40 PM: ar_py.js, ar_sh.js, ar_git.js done (43 of 84 lessons). Remaining: Docker 5, K8s 8, SQL 23, DevOps cfg 5 (run `node test/ar.test.mjs` for the missing list).

### Checkpoint 6 (9:41 PM): Arabic lesson text COMPLETE for all 84 lessons (ar_py, ar_sh, ar_git, ar_dk, ar_k8s, ar_sql, ar_cfg; test/ar.test.mjs 84/84; test/ar_ui.py passes). Shown when the app language is Arabic: Arabic card above the English text, Arabic task line above each English task.
REMAINING FOR 2.1.0: write RELEASE_NOTES_2.1.md and update INSTALL doc; run ALL tests (scroll.py, scroll2.py, pytest_ui, learn_ui, fc_ui, sql_lesson_ui, gh_ui, pack_ui, upd_ui, pg_ui, cfg_ui, ar_ui, lessons.test.mjs, cfg.test.mjs, ar.test.mjs); final build: copy www to android/app/src/main/assets/www, delete package.json, delete from assets/www/vendor/pyodide everything except pyodide.js, pyodide-lock.json, seaborn wheel (KEEP vendor/pglite), run build.sh; apksigner verify cert 0eaea5c37c6f58312b0e9b77f5283db648ef87e214becd4ec9cd331ebc02820e; aapt versionCode 4 / 2.1.0; check APK size under 20 MB; send APK + notes + zip to main.

## 2.2.0 (versionCode 5)
New lessons are generated from gen/*.py by gen/gen.py (verifies every solution in real Python, writes www/js/lessons_gai.js and ar_gai.js). Edit gen/d_*.py, rerun `python3 gen/gen.py`. UI test: test/gai_ui.py (port 8097, needs /tmp/gai_sols.json from a node dump). Release notes: RELEASE_NOTES_2.2.md.

## 2.3.0 (versionCode 6)
More generators: gen/d_sql.py (SQL, real SQLite), gen/d_cfg.py (Linux, Docker, GitHub, pattern-checked). gen/verify_sql.py checks SQL solutions on an in-memory COPY. NEVER run SQL against www/data/*.db directly: an earlier check wrote tables into Retail_Training.db; it was restored from the 2.2.0 build (md5 836663c9...). Check that md5 before every build.

## 2.3.1 (error display)
www/js/errui.js (errBox, reveal, watchMsg, arPy, arSql, installGlobalErrors) wired into learn.js, py.js (renderOut), sqlstudio.js, pgpane.js, app.js. Tests: test/err_ui.py (8100), test/err2_ui.py (8101). Kill stale test servers before running (pkill -f test/). Next: 2.4 = fill ~190 roadmap steps without lessons (see gap list in chat), notebook/editor/debug test pass.

## 2.4 backlog (user requests, Nov 28 00:00)
1. Fill ~190 roadmap steps without lessons. DONE: Linux 77/80 (d_gap1,2), Git 57/57 and Docker 36/38 (d_gap3), SQL 80/99 (d_gap4, real SQLite verified by gen/verify_sql2.py). Tests: node gen/dump_sols.mjs (needs /tmp/newsteps.json from step ids in d_gap*.py) then python3 test/gap_ui.py LO HI in chunks of ~30 (all 120 new steps PASS in headless Chrome). Next: SQL, Git, Docker, Python, RAG, K8s, DevOps, freelance. Method: gen/d_gap*.py using M(step,title,body,task,pattern,msg,sol,at,ab,ax) from d_gap2 (pattern-checked, solution asserted); P for py, S for sql in d_sql style; then python3 gen.py; coverage: node /tmp/cov.mjs (recreate from HANDOFF if lost: step id must appear in lessons_*.js).
2. Notebook/editor/debug thorough tests (err2_ui.py exists; add trace/debug, cell ops).
3. pip/micropip section: verify what works in Pyodide offline vs online; honest limits.
4. PostgreSQL (PGlite) real; MySQL cannot be a real server on phone -> label compatibility/simulated; verify engine switching.
5. Data hub: download datasets by URL with checksums, file picker import (CSV/JSON/SQLite) into SQL and Python, many large datasets as download-on-demand packs (need https sources; label which need internet).
6. Keep REAL/SIMULATED/PATTERN labels and not-proven list. APK must stay <20MB.

## 2.4 progress (12:30 AM)
- Lesson gap-fill done: d_gap1-7, all 67+120 new steps pass gap_ui.py. Coverage complete except Setup checklist.
- Remaining: notebook/editor/debug tests, pip/micropip section, MySQL compat mode label + PGlite switch test, Data hub (file picker, URL download, dataset packs), release 2.4.0 (versionCode 8).
- 12:32 Data hub DONE: www/data/dspacks.json (26 packs pinned to commit SHAs with sha256, ~8 MB total, download on demand), URL download (https only, 25 MB cap), file picker (csv/tsv/json/xlsx/sqlite). test/data_ui.py (port 8103) 11/11 (real internet from sandbox; tamper rejected).
- NEXT: MySQL compat label + engine switch test, pip/micropip section, notebook/debug tests, release.
- 12:35 MySQL compat mode DONE (js/mysqlpane.js, SQL tab 'my', labelled SIMULATED; test/engines_ui.py 13/13 incl. PGlite + switching). pip DONE (js/pipview.js + pipJob in pyworker.js, Python tab 'Packages'; test/pip_ui.py tabulate/sympy/statsmodels/bs4 OK, psycopg2 fails honestly; ports 8103-8106).
- NEXT: notebook/editor/debug/trace test (test/nb_ui.py), regression suite, release 2.4.0.
- 12:55 2.4.0 BUILT (versionCode 8), cert OK, md5 836663c9 OK. Files in /downloads/out. Backlog complete. Older UI tests (learn_ui gh_ui pack_ui upd_ui pg_ui cfg_ui ar_ui fc_ui) not re-run.

## 2.5 plan (started 06:10, user: "continue the additions")
1. Re-run older UI suites: learn_ui gh_ui pack_ui upd_ui pg_ui cfg_ui ar_ui fc_ui nb_ui; fix failures.
2. Deepen weakest courses (exercises, quizzes, interview banks, datasets, projects). Keep REAL/SIMULATED/PATTERN labels.
3. Checkpoint zip often (/downloads/out/datalab-2.5-wip.zip). Report only releases/decisions.
- 06:17 2.5 WIP: older UI suites re-run, all pass (learn_ui test updated to find lessons by content; syntax error check uses .errbox). Added interview quiz: www/js/bank1.js (149 MCQ, 10 decks, hand-written distractors), flash.js openQuiz, Library sheet entry; test/quiz_ui.py 4/4 (port 8131). Bank cards are quiz-only (not in daily flashcard due count) unless a deck is picked in review.
- NEXT: bank2.js (more decks: networking, security, stats, data eng, system design, python output puzzles), more dataset packs, more exercises in weakest courses (docker 2 ids? k8s), mini projects.

## 2.5.0 released (versionCode 9)
Quiz banks, drills (gen/drills.py, drillview.js, test/drills_ui.py port 8133), 44 packs. Ideas next: K8s/DevOps/Freelance exercises, mini projects, SQL on new datasets. Bump to 2.6.0 / versionCode 10.

## 2.6 plan (in progress, files still say 2.5.0)
Done: drills 42 -> 62 (gen/drills_extra.py exec'd by drills.py; drills_ui 20/20 for 42-62). Next: K8s/DevOps/Freelance exercises, mini projects, SQL drills on new datasets, more quiz decks. Release as 2.6.0 / versionCode 10 with RELEASE_NOTES_2.6.0.md.
2.6 progress: bank4.js added (54 Qs: K8s, DevOps, Freelance, Git, Linux; CHECKED BY READING; quiz_ui 4/4). Quiz now 337 Qs. Next: SQL drills on new datasets, mini projects; then release 2.6.0.
2.6.0 released (versionCode 10): sqldrills (gen/sqldrills.py, test/sqldrills_ui.py port 8134), +20 py drills, bank4, scrollable .seg. Next 2.7: mini projects, more Linux/Docker real exercises, bump to 2.7.0 / versionCode 11.
2.7.0 released (versionCode 11): drills_proj.py (10 mini projects), +11 sql drills. Next 2.8: more projects (SQL+pandas on packs), Linux/Docker exercises. Bump to 2.8.0 / versionCode 12.
2.8 progress (unreleased, files say 2.7.0): +10 py mini projects already in 2.7; added Linux Lab challenges c15-c26 (shell.js, shell.test passes). Next: git/docker/k8s sim challenges, more quiz decks, projects. Release no earlier than ~10:00 AM as 2.8.0/versionCode 12.

## 2.8 PLAN from user voice notes 07:32-07:44 (batch into ONE release not before ~10:00; report only at release/decision)
Mohamed wants: (1) FREE MODE prominent (skip lessons; free Python/SQL/terminal) (2) verify Jupyter-like notebook + all libs (3) MySQL/Postgres portals honest (4) REAL Alpine terminal (not Ubuntu) (5) FULL OFFLINE variant: Pyodide pack + datasets bundled, same package id/key, higher versionCode, size no concern (<=~10GB), say real size + delivery path (agent_message limit 20MB; Drive upload tool `tools google-drive upload --file-path`, size limit unknown; do NOT upload to his Drive without main's OK) (6) real MySQL/MariaDB: investigate Alpine guest vs Termux (7) file area + terminal over it, folders, multiple py files, JSON/YAML create/edit, pip install (8) MANY premium themes (light/dark/more) + suggest & build more features (very premium).
STATUS: Alpine terminal DONE in code: www/js/alpine.js (v86 in www/vendor/v86, ISO fetched via native pyDownload into pyDir, host dl-cdn.alpinelinux.org allowed in MainActivity.java), Linux tab seg Lab|Alpine (renderLinux). test/alpine_ui.py (port 8137) boots in 100s in headless Chrome, runs commands (PASS). Save/resume session (IndexedDB) NOT yet proven: investigating with /tmp/v86/s.mjs (node). Daemonize long tests with python double-fork (bash background jobs die when the call returns).
TODO order: finish alpine save/resume; project-file terminal + folders + JSON/YAML (Files tab, py.js); themes; Termux real MariaDB/Postgres script; free mode card; libs test; full offline build; regression; release 2.8.0 (versionCode 12), full = 13.
PROGRESS 7:53: yamlmini.js + test/yaml.test.mjs done (17 pass). NEXT: projterm.js (terminal over project files, in py.js as 'Terminal' seg; helpers from py.js: loadBins, applySync, execOpts), JSON/YAML Check/Format buttons in Files tab; alpine save/resume check (/tmp/v86/s.log may be lost).
PROGRESS 8:04: Alpine gzip save/resume FIXED+TESTED (alpine_ui.py 6/6: boot 103s, save 91MB gz, resume 2s). projterm.js wired in py.js (Terminal seg) but UNTESTED; test/term_ui.py written (port 8140, selectors #tm-in #tm-go #tm-out, nav a[data-v=nb], seg [data-v=term]) not yet run - run it daemonized, fix failures. Then: files_ui (Files tab json/yaml buttons, folder chip), themes, Termux MariaDB card, Free mode card, notebook libs UI test, FULL OFFLINE v13, regressions, release 2.8.0 not before ~10:00.
PROGRESS 8:07: term_ui.py 12/12 PASS (terminal, folders, py files w/ args, json/yaml check/fmt/convert). Next: Files-tab buttons test, themes, Termux MariaDB card, Free mode card, notebook libs test, full offline v13, regressions.
PROGRESS 8:08: themes DONE (12 themes, js/themes.js, html[data-theme], Settings picker; test/theme_ui.py screenshots ok). Settings picker click not UI-tested yet.
PROGRESS 8:09: Free mode Home card DONE (test/free_ui.py 6/6 incl theme persist). Termux DB card (DB_SCRIPT mariadb+postgres) DONE untested in UI. Next: notebook libs UI test, Files-tab json buttons test, FULL OFFLINE v13, regressions.
PROGRESS 8:10: libs_ui.py PASS (numpy pandas scipy sklearn matplotlib seaborn import + sklearn fit + pip list in Pyodide, via project terminal). Next: FULL OFFLINE v13.
PROGRESS 8:20: FULL variant scaffolding done: gen/full_pack.py (97 pkgs, 180MB verified sha, offline pip + statsmodels/sympy/networkx/duckdb/pyyaml/bs4/openpyxl import tested in Chrome via test/full_ui.py), gen/build_full.sh VC (not yet run), js/pyrun.js isFullBuild() flag (fullbuild.flag), alpine haveIso. Native bundled-serving path (asset fallthrough) untested on device. Next: run build_full.sh once for size, regressions, Files-tab json buttons test.
PROGRESS 8:27: regressions all PASS (scroll2 quiz ar cfg data nb learn + node tests); drills_ui 0 72 / sqldrills_ui 0 41 running -> /tmp/dr.log (needs args lo hi). Full APK test build OK: 224.8MB, versionCode 13, cert ok (gen/build_full.sh 13 -> DataLabMobile-full.apk). test/files_ui.py written (port 8145) NOT yet passing/verified: run daemonized with log. Then bump version to 2.8.0/vc12 in core.js+build.gradle, build slim, release ~10:00 with full APK Drive question.
PROGRESS 8:31: files_ui.py 7/7 PASS; drills 72/72, sqldrills 41/41 PASS. ALL 2.8 TODO items done except polish. Remaining: optional extra features (ideas: snippets library, keyboard key bar for code, run history), update docs/notes for release, bump version 2.8.0 vc12 (core.js APP_VERSION + build.gradle), slim build, full build (gen/build_full.sh 13, after slim since build.sh shares assets dir), cert check, release msgs at ~9:55-10:00. Full APK ask for main: upload 225MB via Drive (needs OK) ; versionCode scheme: slim=12, full=13; after full installed only ship full.
PROGRESS 8:35: snippets (js/snippets.js, Files tab chip) DONE, test/snip_ui.py pass. Ideas left: more quiz decks, more projects. Else ready for release steps.
PROGRESS 8:38: visual check of Free card + theme picker OK. Everything built for 2.8; idle until 9:55 release wake. Release steps: bump version (core.js APP_VERSION 2.8.0, build.gradle vc12/name 2.8.0), slim recipe build, then gen/build_full.sh 13 (set versionName too), verify certs, send.
RELEASED 8:51: 2.8.0 vc12 slim sha 6625fee1..., FULL vc13 225MB sha eecf5994... (not yet delivered; Drive question to main). Source zip /downloads/out/datalab-2.8.0-source.zip
RELEASED 8:56: 2.8.1 vc14 slim w/ in-app Import offline pack (Settings), cert ok, sha f9b83d19...; pack parts DataLab-offline-pack.zip.partNN (11) sha 8b8b6818... size 245373242 on Drive. Native import code compiles, UNTESTED on device. Next: try single-file hosting for FULL apk via browser (Drive web upload) per main.
RELEASED 9:05: 2.8.2 vc15 slim: Settings Downloads (core/extra/alpine from official CDNs, resume via Range, sha256) + pack import. sha 426e58fe... Tests: dl_ui 3/3, regs pass. Native download resume UNTESTED on device.
PROGRESS 9:10: updater: prefilled DEFAULT_UPDATE_URL (BN-Nasser/datalab-releases, name UNCONFIRMED), autoCheck at start, Home update card; test/upd2_ui.py pass; gen/make_latest.py. Not released (batch). Awaiting main on repo name + publish method. Next release would be 2.8.3 vc16.
9:11 WAITING for vault notice: GitHub BN-Nasser login. Then acquire lease --save-cookies (github.com/login), tools vault fill kind login name 'GitHub BN-Nasser', handle 2FA via parent, create PUBLIC repo BN-Nasser/datalab-releases (README), create release with assets DataLabMobile.apk + latest.json (python3 gen/make_latest.py APK VC VN notes) via browser upload-file. Only that repo. Current published candidate: 2.8.2 vc15 (but updater only exists in 2.8.3+ build; ship 2.8.3 vc16 with autocheck first).
9:11 built 2.8.3 vc16 (updater autocheck) APK /downloads/out/DataLabMobile-2.8.3.apk sha 09cbe57f... NOT sent to main yet; plan: publish as first GitHub release + send to main/Drive when repo ready (also a later 2.8.4 vc17 needed to test update flow: update from 2.8.3 -> newer).
9:18 GitHub route stopped (passkey). prepared /downloads/out/gh: APK 2.8.3 + latest.json + STEPS-AR.txt for manual upload
9:26 GitHub repo BN-Nasser/datalab-releases live, v2.8.3 published+verified. Updater URL live. Next: 2.8.4 vc17 (batch) publish needs Mobile push approval again.
9:30 Decision B: no TOTP; each GitHub release needs GitHub Mobile push (relay number via main). Batch releases. Saved browser session on config-h may still be signed in.
9:33 NEW ICON (gen/make_icon.py -> res/drawable ic_bg/ic_fg/ic_mono, adaptive+monochrome) in working tree for 2.8.4, awaiting review. NOTE: /downloads/app/DataLabMobile.apk now = 2.8.3 sources + new icon (NOT the published 2.8.3; published copy is /downloads/out/gh/DataLabMobile.apk sha 09cbe57f). Bump to 2.8.4/vc17 before shipping.
9:40 2.8.4 vc17 built (icon D), staged /downloads/out/r284 (apk, latest.json, datalab-source.zip, import-source.yml). NOT published. README preview pending.
PROGRESS 10:02 2.8.4 vc17 rebuilt with Downloads folders (dlgroups.js, downloads.js). sha 14ba5de5... staged in out/r284. NOT published; waiting for Mohamed go.
PROGRESS 10:21 2.8.5 vc18 built (gear/theme icons, Focus picker). staged out/r285, sha 25d20f25... NOT published, waiting go. Also: 2.8.4 published; import workflow had 0 runs (recheck).
PROGRESS 10:32 2.8.6 vc19 built (DataLab name, premium update UI), staged out/r286 as DataLab.apk sha 93372fa1. Next: on go rename repo datalab-releases->DataLab, test redirects, publish v2.8.6. 2.8.7 planned: offline-ready screen, start-here card, search.
PLAN 10:34 (Mohamed 10:32): ONE release 2.9.0 (vc20) = staged 2.8.6 base (DataLab rename, premium update UI, already built/tested, out/r286) + items 1-6. Do NOT publish 2.8.6. Do NOT rename repo yet: rename BN-Nasser/datalab-releases -> DataLab together with the 2.9.0 release after his go; first test old latest.json/APK URLs redirect (old apps 2.8.4/2.8.5 use them), rename back if not. Release asset name DataLab.apk, latest.json apkUrl on BN-Nasser/DataLab. Send main screenshots of new features, main asks for one go.
Items: (1) offline drill checklist screen (export, airplane mode, force-close, reopen, Python cell, SQL query; user-run, self-ticking) (2) "Get ready for offline" screen: shows missing packs/backup/Alpine, one-tap download, green offline-ready check (reuse downloads.js DL_GROUPS) (3) backup reminder + restore test button (4) low-storage guard before big downloads (navigator.storage.estimate) (5) "Start here" card on Home, OFF by default, suggestion only (next 3 steps + due cards), respects Focus (6) offline search across lessons/cheatsheets/snippets. Skipped: lock, Arabic polish.
Release steps: build slim (see recipe), verify cert 0eaea5c3..., stage /downloads/out/r290, latest.json via gen/make_latest.py APK 20 2.9.0 "notes", source zip from /tmp/src (refresh files), regress (upd2,upd_ui,upd4,focus,dl,free,scroll2,term,airplane,pack,libs,learn).

## 10:40 UPDATE (2.9.0 scope grew; ONE release, still needs Mohamed's go via main)
DONE in tree (not built yet): extras.js wired into app.js (Home chips Search/Offline, backup reminder, Start here, Settings card w/ Offline/Drill/Restore test/Start here toggle), freeBytes (Java + util bridge) + space guard in downloads.js and offline sheet, test/extras_ui.py (4 pass), MySQL layer rewrite in mysqlpane.js (translate with string-protect, ON DUPLICATE KEY, INSERT IGNORE, TRUNCATE, INTERVAL math, SHOW/DESC/USE/CREATE DATABASE, error mapping 1146/1054/1062/1064, many funcs, registerFuncs for variadics, "What works" sheet, SUPPORTED list), test/mysql_ui.py (all pass), engines_ui updated.
TODO: (a) Linux READY SNAPSHOT route (Mohamed approved ~90 MB download, fast open, Alpine ISO boot stays fallback; premium terminal), (b) Termux one-page setup as secondary (already www/js/termux.js), (c) proot = separate later 2.9.x track, tell main risk first, NOTHING risky in main build unless opt-in, (d) bump 2.9.0/vc20, build, regression, stage /downloads/out/r290, screenshots to main, (e) after go: rename repo to DataLab, test old URLs redirect, publish.

## 10:46 UPDATE
DONE: Linux ready snapshot built (/downloads/out/r290/alpine-ready.bin.gz, 90,955,057 B, sha 3209d978...ae153), alpine.js wired (ALPINE_SNAP, Open Linux fast ~2.8s in headless Chrome, ISO fallback, colors, chips, history, font size, copy, clear), Java allowlist for github.com/BN-Nasser/*/releases/download (URL uses datalab-releases/v2.9.0; redirects after rename), make_dlgroups updated, test/snap_ui.py passes, test/mksnap.py regenerates. Terminal screenshot /downloads/out/s290/terminal.png.
Snapshot is attached to ISO (cdrom) so BOTH files needed offline (ISO 51 MB + snapshot 91 MB).
TODO: update dl_ui test (linux folder now 2 files?), bump 2.9.0/20, build, regression, screenshots (search, offline sheet, drill, reminder, restore test, low-space, MySQL what-works sheet, terminal), stage r290 (APK, latest.json, source zip, + alpine-ready.bin.gz asset must be uploaded in the release), HANDOFF/zip, report. Main asked (10:42) for honest scope of embedded Termux-terminal track (see my report).

## 10:55 UPDATE (read first)
- Mohamed (10:51) REMOVED the Linux ready snapshot: code/Java allowlist/dlgroups removed, file moved to /downloads/out/alpine-ready.bin.gz.removed. Existing Alpine ISO terminal + Lab kept (assumption, told main). Terminal UI upgrades (colors, chips, history, A-/A+, copy/clear) kept. Native terminal (Termux libs + proot) = separate beta APK later, NOT in 2.9.0 unless testable; if not: Linux course readable + commands shown, "native terminal coming in beta".
- MY PLAN built + tested (test/plan_ui.py 13/13): www/js/plan.js, core.js (step d/est/hours/mode/res/at, module goal/dates/deliverable, area.view), packs.js (validate + VIEW_KEYS data-only options: curve, desc, hours, dates, compact, accent, startOpen, banner, hideDone; diff report), tools/mkplan.mjs <rafiq.json> <version> <outdir> [view.json] (signs with keys/pack-signing-private.jwk), bundled www/data/plan.datalabpack (v1, from /downloads/datalab_plan-70a2aa17.json), Java fetchText (github.com/BN-Nasser/*/releases/download only), Home card, auto-check every 6h, manual button, 'Plan updated' diff sheet. Plan release plan: separate PRE-RELEASE tag plan-data on datalab-releases (so /latest stays the app) with assets plan.datalabpack (+plan.manifest.json). URL in plan.js PLAN_URL (datalab-releases; redirects after rename).
- Mohamed wants TWO releases on GitHub (app + plan) -> after his go publish v2.9.0 AND prerelease plan-data.
- Also done since 10:46: MySQL layer, extras, version 2.9.0/vc20 in core.js/build.gradle.
- TODO: rebuild APK (recipe), regression incl. plan_ui, shots290.py + plan screenshots to main, stage /downloads/out/r290 (DataLab.apk, latest.json via gen/make_latest.py, datalab-source.zip from /tmp/src copy), plan assets in /tmp/plan1 (copy to r290/plan), checkpoint zip, report sha + ONE go question.
- Linux course "practice buttons send commands to terminal": not started; check lessons for 'linux' area and how exercises run (lab.js simulated terminal) before promising.

## 11:04 STATE: GO RECEIVED (main relayed Mohamed 10:54: publish 2.9.0 + plan release, no further ask)
Staged /downloads/out/r290: DataLab.apk (vc20, sha in latest.json), latest.json, datalab-source.zip, plan/plan.datalabpack + plan.manifest.json (v1). Regression: all passed except pending check of plan_ui/theme_ui/scroll in /tmp/reg2.log (if file gone, rerun test/plan_ui.py).
NEXT: (1) browser lease config-h (GitHub BN-Nasser, push approval via main if asked), rename datalab-releases -> DataLab, test OLD URLs .../datalab-releases/releases/latest/download/latest.json redirect; revert rename if not reliable; (2) publish release v2.9.0 (DataLab.apk, latest.json, datalab-source.zip); (3) publish PRE-RELEASE tag plan-data with plan.datalabpack + plan.manifest.json (tick "pre-release", NOT latest); PLAN_URL in plan.js uses datalab-releases/.../plan-data/plan.datalabpack; (4) verify public links, sha; (5) report to main with screenshots /downloads/out/s290 (+ plan_*.png). (6) then native terminal beta APK track (separate package, targetSdk 28, Termux AAR from jitpack, Alpine aarch64 minirootfs, proot) - sources checked reachable: jitpack terminal-emulator aar, dl-cdn alpine aarch64, proot-me releases v5.5.0.

## 11:08 PUBLISHED 2.9.0 (all done, verified)
Repo renamed to BN-Nasser/DataLab. Release v2.9.0 (Latest) + pre-release plan-data live; shas verified from public links; old URLs redirect (old DataLabMobile.apk latest link 404, harmless). Report sent to main with screenshots.
NEXT: native terminal beta (separate package, same key, Termux terminal-view/emulator Apache libs, Alpine aarch64 minirootfs, proot; bash+zsh+fish preinstalled offline, shell picker in settings default bash, show measured start seconds). Main wants "tell me when ready". Open: Linux-course practice buttons -> terminal (never built).

## 11:14 NATIVE TERMINAL BETA started (Mohamed OK'd: Pyodide in app, native python3 in beta; bash+zsh+fish, picker default bash)
Work dir /downloads/beta. Finding: upstream proot-me v5.5.0 release "proot" is x86-64 only (useless). Use Alpine aarch64 packages instead: proot-5.4.0-r2.apk + talloc-2.4.4-r1.apk (musl, dynamic; run via rootfs ld-musl-aarch64.so.1 --library-path). Downloaded: alpine-minirootfs-3.24.4-aarch64.tar.gz (sha 4b14c18f...), those two apks. Termux libs on JitPack reachable (com.github.termux.termux-app:terminal-view/terminal-emulator v0.118.1).
Plan: new gradle project /downloads/beta/app, package com.datalab.terminal, signing key same, targetSdk 28. First run: unpack rootfs into filesDir, install bash zsh fish python3 py3-pip numpy pandas via apk (needs network in build step; do the install at BUILD time offline-bundling needs aarch64 exec -> NOT possible in sandbox (no qemu). So packages must be fetched as .apk files and unpacked by app/Java at first run (offline bundle = apk files in assets), run apk --no-network? Simplest: bundle needed .apk files, extract with tar in Java).

## 11:20 DataLab Terminal companion (main/Mohamed approved: second app, linked from DataLab; NO dates)
Why not inside DataLab: target 34 can't exec data-dir files; target 28 may block in-place update on Android 14. Project /downloads/beta (gradle: settings flatDir app/libs, app/src/main/java/com/datalab/terminal/{MainActivity,Rootfs}.java, assets pkgs/*.apk (56 Alpine pkgs, resolve.py makes pkgs.txt) + rootfs.tar.gz). Built /downloads/beta/DataLabTerminal.apk (com.datalab.terminal vc1 0.1.0-beta, target 28, same cert, ~53MB). Host test: Rootfs.untar verified on /tmp/rf (bash,zsh,fish,python3.14,numpy,pandas,proot,talloc present). Launch: rootfs/lib/ld-musl --library-path ... usr/bin/proot ... env -i ... shell -l; auto-retry PROOT_NO_SECCOMP=1; status bar shows seconds to prompt. NOT run on aarch64 (no emulator).
TODO: (1) DataLab side: Terminal button (Settings + Home) -> intent to com.datalab.terminal (cmd extra, referrer sig check) else offer install from GitHub release; (2) Linux course practice buttons "Run in terminal" send cmd; (3) release DataLab 2.9.1 vc21 + companion APK in the same release (asset DataLabTerminal.apk) + latest.json unchanged; companion update check later; (4) README/NOTICE with licences (Termux libs Apache-2.0, Alpine, proot GPL-2, zsh/fish/bash licences) in the companion; (5) tell main honest state.

## 11:32 2.9.1 (vc21) staged: /downloads/out/r291
Updater rewrite (verified cache, foreground installer launch, SAF update folder, delete old APKs). Terminal companion link + Try in real Linux. APK sha 8c103629d0444097848ecfab0b1b35bf7efab0d5130d170d3281b90b6dc23308. Terminal APK is BETA-UNTESTED-ON-DEVICE. Publish v2.9.1 (Latest) + pre-release `terminal`.

## 12:00 PUBLISHED 2.9.2 (vc22, sha 956b7268...) and Terminal 0.3.0-beta (vc4, sha 25e4eaf1...) 
- Terminal rootfs bug: AGP unzips .gz assets; asset now rootfs.bin. Packs (pack-py.tar, pack-data.tar) downloaded by the terminal on first launch, sha pinned in assets/packs.json.
- latest.json has a "terminal" entry (gen/make_latest.py ... 5th arg = terminal.json). GitHub asset replacement: remove old asset + Update release, wait ~40s, then re-edit and upload new (names get N- prefix, rename). Old URL cached ~2 min.
- Stage dirs /downloads/out/r291, r292. Terminal source in /downloads/beta.
- NEXT 2.9.3: unified update screen (3 rows: app, plan, terminal, Update all) + same 3 rows as first Settings section. Then checkpoint zip.

## 12:50 Nov 28 handoff update
- Published: DataLab v2.9.5 (vc 25, Latest), Terminal 0.5.0-beta (vc 8, `terminal` pre-release). v2.9.3/2.9.4 earlier.
- Real A23 proof (Mohamed screenshot 12:41): Terminal starts. Launch mode 0 worked (seccomp on, --link2symlink, -0; no "compat mode" in status). Earlier exit 255 not reproduced; cause unknown (log: step 5 no -0 + link2symlink exit 255). Modes: 0 default, 1 no seccomp, 2 also no link2symlink; Diag log via Log chip.
- Terminal 0.5.0: Linux chip: Login Ubuntu / Login Alpine / Plain Android shell / Logout (back to Alpine). Ubuntu Base 24.04.5 arm64 downloaded in-app (sha a91d5a93... pinned in assets/ubuntu.json), unpacked to filesDir/rootfs-ubuntu, run by Alpine's proot. Intent extra "distro" from DataLab (same signature). Suggestion bar, keyboard button, Enter key.
- DataLab 2.9.5: Alpine (real) tab has "Open Ubuntu / Open Alpine (Terminal app)" buttons (B.openTerminalIn). Keyboard fix (kbd.js, wrapper flex fix).
- Ubuntu path untested on device (download, untar of pax tar, apt under proot).
- Stage dirs: /downloads/out/r297 (latest). Terminal sources /downloads/beta, DataLab /downloads/app.

## Nov 28 1:45 PM: Terminal 0.5.1-beta (vc 9) published
Suggest filter (typos dropped, commands/paths first), fish valid-path underline off, top chips shortened, Storage binds (/sdcard, /storage/emulated/0, /android/system), Storage chip + permission request, root/LAYOUT.txt. DataLab 2.9.5 latest.json points to terminal 0.5.1. Stage: /downloads/out/r298. Untested on device.


## 2.9.8 (vc28), 2.9.9 (vc29): see their GitHub release notes (Try-in-real-terminal buttons, quiz bank 6, 80 drills).

# HANDOFF 2.9.10 (vc30) — A23 experience bundle: robustness, offline, terminal

Chain: read this first, then HANDOFF-2.9.9.md and older. Package com.datalab.mobile,
signing cert SHA-256 0eaea5c37c6f58312b0e9b77f5283db648ef87e214becd4ec9cd331ebc02820e
(unchanged). Terminal app untouched at 0.5.1-beta vc9. store pass … (redacted — lives only
in keys/STORE_PASS.txt and the Drive copy).

## What changed (10 items)

py.js
1. Output flood guard: one output stream caps at 120000 chars (first+last 60000 kept, tail
   rolls, note says how many middle characters were dropped). A runaway print loop no longer
   grows memory without bound.
2. renderOut skips the DOM rebuild when the outputs signature is unchanged (kills the
   re-render-per-chunk cost that could freeze the phone during long runs).
3. A single output longer than 30000 chars renders as a note plus the last 24000 chars.
4. Figures cap at 24 per cell with "[figures trimmed: showing 24 of N]".
5. throttledRender: streaming re-renders coalesce to about 10/s in Notebook and Files runs.
6. Console: streaming paints throttled; each console entry trims at 20000 chars.
7. Slow-start watchdog: if Python stays in 'loading' for 45 s, the status shows
   "Still starting…" and Retry appears (previously it could sit on "Starting Python…"
   forever).
8. Run all guard: pressing Run all while a run is active toasts instead of queueing.

extras.js
9. Offline drill sheet now shows live automatic checks at the top (Python pack, Alpine,
   Backup) plus a "fix these first" hint; the manual checklist is unchanged. The
   Get-ready-for-offline sheet points to the Settings sideload card when downloads are
   missing.

offpack.js + app.js
10. Offline pack card restored to Settings. It had been dead code since at least 2.9.6
    (import present, never mounted), so the 245 MB sideload path was unreachable even
    though the native packImport code is intact. The Arabic steps block was removed
    (no Arabic UI rule). The "installed" chip now checks the real file list, not a flag.

projterm.js
11. Project terminal input history survives app restarts (last 100 commands per project).

app.js
12. Boot recovery: if the saved state cannot be read, the app keeps a copy under
    'state_broken', starts fresh, and points to Settings > Restore (backups are safe).
    If the state is from a NEWER app version, a blocking message explains to update —
    the app does not wipe anything.

## Tests
New: outguard_ui (15 checks), drillauto_ui (8), termhist_ui (4), bootrec_ui (5).
Fixed: offpack_ui 4/4 (was failing since 2.9.6 because the card was gone).
Full suite green: bank 413 Qs, shell 18, lessons 74/0, simlabs 32/0, packs 11,
drills 80, sqldrills 41, all UI tests; scroll2 14/15 (pre-existing linux touch-scrolls).
Not runnable in the sandbox: airplane_ui and every Pyodide-running test (full Pyodide
vendor is not in the sandbox by design). Native packImport on a real phone remains
UNTESTED — good candidate for the A23 checks.

## Build
Recipe /downloads/BUILD-RECIPE.txt. Assets sync is line 19. APK about 19.6 MB.
Retail_Training.db md5 836663c9dd056d6d1777197b30d6602a checked before build.
