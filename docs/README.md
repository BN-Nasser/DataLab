<div align="center">

<img src="docs/icon.png" width="120" alt="DataLab icon">

<h1>DataLab</h1>

<p><b>A premium, offline-first study lab for Android: SQL, Python, Jupyter-style notebooks, a Linux terminal, and editable roadmaps with progress.</b></p>

<p>English UI with an Arabic toggle. Lesson content in English with Arabic on top. Free, no ads, no account.</p>

<p><code>com.datalab.mobile</code> &middot; Android 8.0+ &middot; MIT licensed</p>

<p><a href="https://github.com/BN-Nasser/DataLab/releases/latest/download/DataLab.apk"><b>Download the latest APK</b></a> &middot; <a href="https://github.com/BN-Nasser/DataLab/releases">All releases</a></p>

</div>

---

## Screenshots

<p align="center">
<img src="docs/screenshots/01-home.png" width="190" alt="Home">
<img src="docs/screenshots/02-roadmap.png" width="190" alt="Editable roadmap">
<img src="docs/screenshots/03-sql.png" width="190" alt="SQL Studio">
<img src="docs/screenshots/04-python-notebook.png" width="190" alt="Python notebook">
</p>
<p align="center">
<img src="docs/screenshots/05-linux-lab.png" width="190" alt="Linux lab">
<img src="docs/screenshots/09-settings.png" width="190" alt="Settings and Downloads">
<img src="docs/screenshots/10-downloads.png" width="190" alt="Downloads in folders">
<img src="docs/screenshots/06-theme-light.png" width="190" alt="Light theme">
<img src="docs/screenshots/07-theme-dracula.png" width="190" alt="Dracula theme">
</p>

> **How these were made:** real renders of the app's own code in headless Chrome at phone size (412 x 892) with the bundled sample data. They are **not** screenshots from a physical phone.

## What you get

| Area | What it does | Label |
| --- | --- | --- |
| **SQL Studio** | Run, plan and debug queries on 6 bundled sample databases. Autocomplete, schema browser, drills with checkers (41), CLI mode. | **REAL** SQLite (sql.js) |
| **PostgreSQL** | Real PostgreSQL running in the app (PGlite) for Postgres-only syntax. | **REAL** |
| **MySQL / MariaDB** | Compatibility mode on SQLite. Real MySQL or MariaDB only through the included Termux script. | **SIMULATED** |
| **Python** | Python 3.12 in the app (Pyodide): notebook cells, a console, project files with imports, `pip install` of bundled wheels, 72 drills with checkers. numpy, pandas, scipy, scikit-learn, matplotlib, seaborn, statsmodels, sympy, networkx, duckdb and more. | **REAL** |
| **Project terminal** | `mkdir`, `cd`, `ls`, `cat`, `echo >`, `rm`, `tree`, `python file.py`, `pip`, JSON/YAML check and format, over your project files. | **REAL** (not a full shell) |
| **Linux lab** | Guided challenges and quiz questions in a safe, simulated shell. | **SIMULATED** |
| **Alpine Linux** | Real Alpine 3.24 in an x86 emulator (v86). 32-bit, slow, no internet inside. Saves and resumes. | **REAL**, emulated |
| **Roadmaps** | Editable steps, modules and progress. No daily tasks. | **REAL** |
| **Themes** | 12 themes (dark, light, AMOLED and more), SVG icons, a soft glow you can turn off. | **REAL** |
| **Arabic** | UI toggle and Arabic explanations on top of English lessons. | **REAL** |
| **Updates** | Checks this repo for a new version and installs it after verifying its SHA-256, package name and signing key, and that the version number is higher. | **REAL** |

## Install

1. On your phone, open the **[latest APK](https://github.com/BN-Nasser/DataLab/releases/latest/download/DataLab.apk)**.
2. Allow "Install unknown apps" for your browser or file manager when Android asks.
3. Open **DataLab**. The first start works fully offline for SQL and the roadmaps.

Check the file if you like: the SHA-256 of every release is in its `latest.json` next to the APK.

## Offline Python and Linux

The base app is small (about 20 MB). Python's libraries and the Alpine image are large, so they come in two ways:

- **In the app:** Settings > Downloads. Pick a section or "Download everything". Files come from official servers (jsDelivr for Python packages, Alpine's CDN for the image), each checked with SHA-256. Downloads resume if they stop.
- **Without internet on the phone:** Settings > Offline pack, then pick the pack parts you copied to the phone.

After that, everything runs in airplane mode.

## Updating

Open the app with Wi-Fi on. It looks at this repo about 4 seconds after start. If a newer version exists, an **Update available** card shows on Home. Tap it, confirm, and Android installs the update over the old one. Your progress and data stay, because the package name and signing key are the same and the version number goes up.

## Tested and not proven

Honesty matters more than a long list.

**Tested (headless Chrome, scripted, passing):** airplane mode with all outside requests blocked, then a pandas/numpy cell and an SQL query both ran; roadmaps, SQL, Python, terminal, files, themes, Arabic, offline pack and downloader screens; all 72 Python and 41 SQL drills against their reference solutions; unit tests for the core, shell and updater logic. The APK builds, is signed with the release key and installs as `com.datalab.mobile`.

**Not proven on a real phone yet:** the file picker, joining and unpacking the offline pack, resuming a download, installing an update from inside the app, the Alpine emulator's speed, and general smoothness on low-end hardware. These are written and logic-tested but have not been run on a physical Android device.

**Known limits:** MySQL and MariaDB are compatibility mode only. Alpine runs slowly. The Linux lab is a simulation, not a real shell. Some lessons are checked by pattern rather than executed.

## Source and building

The `android/` folder is the Android app, `www/` is the app UI and lessons (plain JavaScript modules), `gen/` holds the generators for drills and packs, `test/` holds the browser and node tests.

```bash
# web app tests (headless Chrome + node), then a signed APK with your own key
python3 test/term_ui.py
./build.sh          # needs JDK 17, Gradle 8.7, Android SDK 34 and your own keystore
```

Large runtime files (Pyodide, the Alpine image) are not in this repo. The app downloads them from their official sources. You need your own signing key to build; the release key is private.

## License and credits

MIT for the app code (see [LICENSE](LICENSE)). Third-party pieces keep their own licenses: sql.js (MIT), v86 (BSD-2-Clause), PGlite (Apache-2.0), SheetJS community build (Apache-2.0), Pyodide and the Python packages (their own licenses, downloaded at runtime). The sample databases are training data.
