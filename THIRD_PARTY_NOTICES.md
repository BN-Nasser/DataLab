# Third-party notices

DataLab's own code is licensed under the GNU General Public License v3.0 (see LICENSE).
It bundles the third-party files below. Each keeps its own license. All of them are compatible with GPL-3.0.
"Source" is where the upstream code lives. Anything marked UNVERIFIED was not confirmed against the upstream file for the exact bundled version.

| Component | Location | Version | License | Source |
|---|---|---|---|---|
| sql.js (SQLite compiled to WASM) | www/vendor/sql-wasm.js, sql-wasm.wasm | not recorded | MIT | https://github.com/sql-js/sql.js (SQLite itself is public domain) |
| PGlite (Postgres compiled to WASM) | www/vendor/pglite/ | not recorded | Apache-2.0 (upstream package.json); PostgreSQL itself uses the PostgreSQL License | https://github.com/electric-sql/pglite |
| v86 (x86 emulator) | www/vendor/v86/libv86.js, v86.wasm | not recorded | BSD-2-Clause (license file kept at www/vendor/v86/LICENSE) | https://github.com/copy/v86 |
| SeaBIOS and VGABIOS images | www/vendor/v86/seabios.bin, vgabios.bin | not recorded | LGPL (UNVERIFIED: from upstream knowledge, not checked against the files) | https://github.com/copy/v86 and https://www.seabios.org |
| KaTeX | www/vendor/katex/ | 0.16.11 | MIT (fonts are distributed with KaTeX under its license) | https://github.com/KaTeX/KaTeX |
| SheetJS (xlsx mini build) | www/vendor/xlsx.mini.min.js | 0.18.5 | Apache-2.0 | https://github.com/SheetJS/sheetjs |
| Pyodide loader | www/vendor/pyodide/pyodide.js, pyodide-lock.json | 0.27.7 | MPL-2.0 | https://github.com/pyodide/pyodide |
| seaborn wheel | www/vendor/pyodide/seaborn-0.13.2-py3-none-any.whl | 0.13.2 | BSD-3-Clause | https://github.com/mwaskom/seaborn |
| Termux terminal-view and terminal-emulator (Terminal app) | terminal-app/libs/*.aar | exact build not recorded | Apache-2.0 (Termux marks these libraries as an exception to its GPLv3; they derive from Android Terminal Emulator) | https://github.com/termux/termux-app |

## Not bundled, downloaded by the user inside the app
- The full Pyodide runtime and Python packages (numpy, pandas, matplotlib, scipy, scikit-learn and others), under their own licenses (mostly BSD, MIT, MPL-2.0).
- Linux images for the Linux Lab (Alpine, Ubuntu) and the Terminal packs, under their own licenses (GPL, MIT, BSD and others).
- Practice databases and lesson content in www/data are DataLab's own work.

## Notes
- Version numbers are taken from the files where they were found. Where the version is not recorded here, the license was checked on the upstream project's current license file and may need a re-check against the exact bundled build.
- The Alpine and Ubuntu root file systems in terminal-app/app/src/main/assets are third-party distributions with their own licenses.

## Checked against upstream (byte-for-byte)
These bundled files are identical to the upstream release file, so a reviewer can verify them:
| File | Upstream URL | SHA-256 |
|---|---|---|
| www/vendor/pyodide/pyodide.js (Pyodide 0.27.7) | https://cdn.jsdelivr.net/pyodide/v0.27.7/full/pyodide.js | b4cb23a53aba19c221659b9fb40a2f18281d685691dc06647fb0afd0681baf98 |
| www/vendor/katex/katex.min.js (KaTeX 0.16.11) | https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js | e6bfe5deebd4c7ccd272055bab63bd3ab2c73b907b6e6a22d352740a81381fd4 |
| www/vendor/xlsx.mini.min.js (SheetJS 0.18.5) | https://cdn.sheetjs.com/xlsx-0.18.5/package/dist/xlsx.mini.min.js | 3120abba1fd0ea031f25ab22ac93e726f6f63467da1a6349b82e82f3df5d775c |

## NOT matched to an upstream release file
sql.js (sql-wasm.js, sql-wasm.wasm: not equal to any sql.js 1.8 to 1.14 npm file), PGlite (pglite.wasm, pglite.data, initdb.wasm and the bundled JS chunks: not equal to PGlite 0.2 or 0.3 npm files) and v86 (libv86.js, v86.wasm, seabios.bin, vgabios.bin) are vendored builds whose exact upstream version and build steps were not recorded. katex.min.css differs from the 0.16.11 CDN file (cause not recorded).
Their license files are listed above. They are the main open question for a from-source build.
