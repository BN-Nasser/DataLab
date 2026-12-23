export const SETUP_SCRIPT = `#!/data/data/com.termux/files/usr/bin/bash
# DataLab setup for Termux. Needs internet. Takes a while (often 20-60 min on a phone).
# If a step fails, the script stops and tells you which one. Run it again: finished steps are quick.
set -e
step() { echo; echo "=== $1"; }
step "1/5 Update Termux packages"
pkg update -y && pkg upgrade -y
step "2/5 Install Python and data libraries (prebuilt)"
pkg install -y build-essential libzmq rust python patchelf libjpeg-turbo git python-numpy python-pandas matplotlib
step "3/5 Create the DataLab Python environment"
mkdir -p "$HOME/datalab/notebooks"
cd "$HOME/datalab"
python -m venv --system-site-packages env
. env/bin/activate
python -m pip install -U pip
step "4/5 Install JupyterLab (slow: some parts compile)"
pip install jupyterlab seaborn
step "5/5 Create the helper commands"
python -c "import secrets;print(secrets.token_hex(16))" > "$HOME/datalab/token.txt"
mkdir -p "$PREFIX/bin"
cat > "$PREFIX/bin/jl" <<'EOS'
#!/data/data/com.termux/files/usr/bin/bash
cd "$HOME/datalab" && . env/bin/activate
command -v termux-wake-lock >/dev/null && termux-wake-lock
exec jupyter lab --no-browser --ip=127.0.0.1 --port=8888 --notebook-dir="$HOME/datalab/notebooks" --IdentityProvider.token="$(cat $HOME/datalab/token.txt)"
EOS
cat > "$PREFIX/bin/jl-token" <<'EOS'
#!/data/data/com.termux/files/usr/bin/bash
cat "$HOME/datalab/token.txt"
EOS
cat > "$PREFIX/bin/datalab-test" <<'EOS'
#!/data/data/com.termux/files/usr/bin/bash
cd "$HOME/datalab" && . env/bin/activate
python - <<'PY'
import numpy, pandas, matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
df = pandas.DataFrame({"x": numpy.arange(5), "y": numpy.arange(5) ** 2})
plt.plot(df.x, df.y); plt.savefig("/data/data/com.termux/files/usr/tmp/datalab-chart.png")
print("numpy", numpy.__version__, "pandas", pandas.__version__, "matplotlib", matplotlib.__version__)
print("CHART SELF-TEST: PASS")
PY
EOS
chmod +x "$PREFIX/bin/jl" "$PREFIX/bin/jl-token" "$PREFIX/bin/datalab-test"
echo
echo "DONE. Next: run   datalab-test   then   jl   and keep Termux open."
echo "Your token:  $(cat $HOME/datalab/token.txt)"
`;

export const DB_SCRIPT = `#!/data/data/com.termux/files/usr/bin/bash
# DataLab: REAL MariaDB (MySQL-compatible) and REAL PostgreSQL in Termux. Needs internet once.
set -e
echo "=== 1/3 Install"
pkg update -y
pkg install -y mariadb postgresql
echo "=== 2/3 First-time setup"
[ -d "$PREFIX/var/lib/mysql/mysql" ] || mysql_install_db
[ -d "$PREFIX/var/lib/postgresql" ] || { mkdir -p "$PREFIX/var/lib/postgresql"; initdb "$PREFIX/var/lib/postgresql"; }
echo "=== 3/3 Helper commands"
cat > "$PREFIX/bin/db-start" <<'EOS'
#!/data/data/com.termux/files/usr/bin/bash
command -v termux-wake-lock >/dev/null && termux-wake-lock
pgrep -x mariadbd >/dev/null || (mysqld_safe --datadir="$PREFIX/var/lib/mysql" >/dev/null 2>&1 &)
pg_ctl -D "$PREFIX/var/lib/postgresql" -l "$PREFIX/var/lib/postgresql/log.txt" start 2>/dev/null || true
sleep 4
echo "MariaDB: run   mysql"
echo "PostgreSQL: run   psql postgres"
EOS
cat > "$PREFIX/bin/db-stop" <<'EOS'
#!/data/data/com.termux/files/usr/bin/bash
pg_ctl -D "$PREFIX/var/lib/postgresql" stop 2>/dev/null || true
mysqladmin shutdown 2>/dev/null || true
EOS
chmod +x "$PREFIX/bin/db-start" "$PREFIX/bin/db-stop"
echo "DONE. Run  db-start  then  mysql  or  psql postgres"
`;

export function renderNotebook(ctx, el) {
  const { t, esc, ic, B } = ctx; const info = B.info(); const tok = ctx.state.settings.jupyterToken || '';
  el.innerHTML = `<div class="top" style="--c:var(--nb)"><h1>${esc(t('notebook'))}</h1><span class="chip badge-real">${esc(t('real'))} Jupyter</span></div><div class="content" style="--c:var(--nb)">
  <div class="card sec"><div class="row"><b class="grow">Termux</b><span class="chip" style="--c:${info.termux ? 'var(--lx)' : 'var(--bad)'}">${info.termux ? 'installed' : 'not found'}</span></div>
   <div class="sm mu" style="line-height:1.6">Real JupyterLab runs inside Termux on your phone and opens here. Nothing is simulated. It needs a one-time setup with internet at home.${info.termux ? '' : ' Install Termux from F-Droid or its GitHub releases (not the old Play Store build).'}</div>
   <div class="row" style="flex-wrap:wrap"><span class="btn" id="nb-term">${ic('linux')}${esc(t('openTermux'))}</span></div></div>
  <div class="card sec"><b>1. Setup script</b><div class="mu sm" style="line-height:1.6">Copy it, open Termux, paste, press Enter. It installs Python, numpy, pandas, matplotlib, JupyterLab and the commands <code>jl</code>, <code>jl-token</code>, <code>datalab-test</code>.</div>
   <div class="row"><span class="btn sm" id="nb-copy">${ic('file')}${esc(t('copy'))}</span><span class="btn sm ghost" id="nb-view">View</span></div></div>
  <div class="card sec"><b>2. Check and start</b><div class="sm" style="line-height:1.6">In Termux run these, one at a time:</div><code class="cmd">datalab-test</code><div class="mu xs">must print CHART SELF-TEST: PASS</div><code class="cmd">jl</code><div class="mu xs">starts JupyterLab. Leave Termux running.</div><code class="cmd">jl-token</code><div class="mu xs">prints the token to paste below.</div></div>
  <div class="card sec"><b>3. Open JupyterLab</b><input class="inp mono" id="nb-tok" placeholder="token from jl-token" value="${esc(tok)}" autocapitalize="off" autocomplete="off" spellcheck="false">
   <span class="btn" id="nb-open">${ic('notebook')}${esc(t('jupyter'))}</span><div class="mu xs">Opens http://127.0.0.1:8888 inside the app (only this phone can reach it). The token is kept in the app only to build the link.</div></div>
  <div class="card sec"><b>Keep Termux alive</b><div class="mu sm" style="line-height:1.6">Android can stop Termux in the background. Do these once: Termux battery set to Unrestricted; in Developer options turn on "Disable child process restrictions" if your phone has it; tap Acquire wakelock in the Termux notification. The Galaxy A23 has 6 GB RAM, so keep other heavy apps closed while Jupyter runs.</div>
   <div class="row" style="flex-wrap:wrap"><span class="btn sm ghost" id="nb-bat">Battery settings</span><span class="btn sm ghost" id="nb-dev">Developer options</span></div></div>
  <div class="card sec"><div class="row"><b class="grow">Real MySQL (MariaDB) and PostgreSQL</b><span class="chip badge-real">REAL · native in Termux</span></div><div class="sm mu" style="line-height:1.6">This is the honest way to get the real servers: the actual MariaDB (MySQL-compatible) and PostgreSQL run natively in Termux, not in the app. The SQL tab inside this app uses SQLite (real), PGlite (real PostgreSQL in WebAssembly) and a MySQL compatibility mode (not the real server). Not yet run on a phone.</div><div class="row" style="flex-wrap:wrap"><span class="btn sm" id="db-copy">${ic('file')}Copy DB setup</span><span class="btn sm ghost" id="db-view">View</span></div></div>
  <div class="card sec"><b>Optional: real Linux userland (Ubuntu or Alpine)</b><div class="sm mu" style="line-height:1.6">In Termux: <code class="cmd">pkg install -y proot-distro && proot-distro install alpine && proot-distro login alpine</code> Real native Linux userland, much faster than the emulated Alpine in the Linux tab. Use <code>ubuntu</code> instead of <code>alpine</code> for Ubuntu. Not yet run on a phone.</div></div>
  <div class="card sm mu" style="line-height:1.6">Status of this part: the setup commands follow current Termux guides, but I could not run them on an Android phone here. Run the script at home. If a step fails, send me the last 15 lines it printed.</div>
  </div>`;
  const $ = s => el.querySelector(s);
  $('#nb-term').onclick = () => { if (!B.termux()) ctx.toast('Termux is not installed'); };
  $('#nb-copy').onclick = () => { B.copy('DataLab setup', SETUP_SCRIPT); ctx.toast(t('copied')); };
  $('#nb-view').onclick = () => ctx.sheet(`<div class="h2">Setup script</div><div class="code mono xs" style="white-space:pre-wrap;user-select:text">${esc(SETUP_SCRIPT)}</div>`);
  $('#nb-open').onclick = () => { const tk = $('#nb-tok').value.trim(); ctx.state.settings.jupyterToken = tk; ctx.save(); B.jupyter('http://127.0.0.1:8888/lab' + (tk ? '?token=' + encodeURIComponent(tk) : '')); };
  $('#db-copy').onclick = () => { B.copy('DataLab DB setup', DB_SCRIPT); ctx.toast(t('copied')); };
  $('#db-view').onclick = () => ctx.sheet(`<div class="h2">DB setup script</div><div class="code mono xs" style="white-space:pre-wrap;user-select:text">${esc(DB_SCRIPT)}</div>`);
  $('#nb-bat').onclick = () => B.battery(); $('#nb-dev').onclick = () => B.dev();
}
