package com.datalab.terminal;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.*;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.*;
import android.util.TypedValue;
import android.view.*;
import android.widget.*;
import com.termux.terminal.*;
import com.termux.view.TerminalView;
import com.termux.view.TerminalViewClient;
import java.io.File;

public class MainActivity extends Activity implements TerminalSessionClient, TerminalViewClient {
    static final int BG = Color.parseColor("#070B14"), PANEL = Color.parseColor("#101828"), ACC = Color.parseColor("#5FD7FF"), TXT = Color.parseColor("#E6EDF7"), DIM = Color.parseColor("#8A96AB");
    TerminalView tv; TerminalSession session; TextView status, shellChip, setupMsg;
    FrameLayout host; LinearLayout setupBox; SharedPreferences prefs;
    boolean ctrl, alt; Button ctrlBtn, altBtn;
    boolean ctrlLock, altLock, volDown, volUp, volKeys = true, keepOn; long lastCtrlTap, lastAltTap; int theme;
    java.util.ArrayList<TerminalSession> sess = new java.util.ArrayList<>(); boolean addNew; TerminalSession trackOld; LinearLayout tabsRow; HorizontalScrollView tabsSv; int[] origColors;
    boolean sugOn = true; int fontSp = 14; long t0, tFirst; boolean firstOut; boolean noSeccomp; int mode; boolean diagShown; boolean kbOn; HorizontalScrollView chipsSv; String pendingDistro; TextView distroChip; LinearLayout sugRow; HorizontalScrollView sugScroll; java.util.Set<String> cmdSet = new java.util.TreeSet<>(); java.util.List<String> hist = new java.util.ArrayList<>(); String lastLine = ""; String sugKey = "\u0000"; String pendingCmd; long setupMs;
    final Handler ui = new Handler(Looper.getMainLooper());
    final Runnable sugTick = this::refreshSug;

    static final String[][] SHELLS = {
        {"bash", "/bin/bash", "Default. Fast, familiar, works everywhere."},
        {"zsh", "/bin/zsh", "Autosuggestions, syntax colours, menu completion."},
        {"fish", "/usr/bin/fish", "Friendly: suggestions and colours with no setup."}};

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        prefs = getSharedPreferences("term", MODE_PRIVATE); sugOn = prefs.getBoolean("suggest", true);
        fontSp = prefs.getInt("font", 14); volKeys = prefs.getBoolean("vol", true); theme = prefs.getInt("theme", 0); keepOn = prefs.getBoolean("keep", false);
        if (keepOn) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        origColors = TerminalColors.COLOR_SCHEME.mDefaultColors.clone();
        getWindow().setStatusBarColor(BG); getWindow().setNavigationBarColor(BG);
        LinearLayout root = new LinearLayout(this); root.setOrientation(LinearLayout.VERTICAL); root.setBackgroundColor(BG);
        // top bar
        LinearLayout bar = new LinearLayout(this); bar.setOrientation(LinearLayout.VERTICAL); bar.setPadding(dp(14), dp(8), dp(10), dp(8)); bar.setBackgroundColor(PANEL);
        LinearLayout titles = new LinearLayout(this); titles.setOrientation(LinearLayout.VERTICAL);
        TextView t = new TextView(this); t.setText("DataLab Terminal"); t.setTextColor(TXT); t.setTextSize(17); t.setTypeface(Typeface.DEFAULT_BOLD);
        status = new TextView(this); status.setTextColor(DIM); status.setTextSize(11); status.setText("Alpine Linux  |  BETA");
        titles.addView(t); titles.addView(status);
        bar.addView(titles, new LinearLayout.LayoutParams(-1, -2));
        chipsSv = new HorizontalScrollView(this); chipsSv.setHorizontalScrollBarEnabled(false); LinearLayout chips = new LinearLayout(this); chips.setOrientation(LinearLayout.HORIZONTAL); chips.setPadding(0, dp(8), 0, 0); chipsSv.addView(chips); bar.addView(chipsSv);
        distroChip = chip(""); paintDistroChip(); distroChip.setOnClickListener(v -> pickDistro()); chips.addView(distroChip);
        shellChip = chip(""); paintShellChip(); shellChip.setOnClickListener(v -> pickShell()); chips.addView(shellChip);
        TextView paste = chip("Paste"); paste.setOnClickListener(v -> onPasteTextFromClipboard(session)); chips.addView(paste);
        TextView nw = chip("+ New"); nw.setOnClickListener(v -> newSession()); chips.addView(nw);
        TextView hs = chip("History"); hs.setOnClickListener(v -> showHistory()); chips.addView(hs);
        TextView tl = chip("Tools"); tl.setOnClickListener(v -> showTools()); chips.addView(tl);
        TextView kb = chip("Keyboard"); kb.setOnClickListener(v -> { if (kbOn) hideKeyboard(); else showKeyboard(); }); chips.addView(kb);
        final TextView sgc = chip(sugOn ? "Suggest: On" : "Suggest: Off");
        sgc.setOnClickListener(v -> { sugOn = !sugOn; prefs.edit().putBoolean("suggest", sugOn).apply(); sgc.setText(sugOn ? "Suggest: On" : "Suggest: Off"); if (sugScroll != null) sugScroll.setVisibility(sugOn ? View.VISIBLE : View.GONE); if (sugOn) { sugKey = "\u0001"; refreshSug(); } });
        chips.addView(sgc);
        TextView stc = chip("Storage"); stc.setOnClickListener(v -> storageTap()); chips.addView(stc);
        TextView logc = chip("Log"); logc.setOnClickListener(v -> showDiag()); chips.addView(logc);
        root.addView(bar);
        tabsSv = new HorizontalScrollView(this); tabsSv.setHorizontalScrollBarEnabled(false); tabsSv.setBackgroundColor(BG); tabsRow = new LinearLayout(this); tabsRow.setOrientation(LinearLayout.HORIZONTAL); tabsRow.setPadding(dp(8), dp(4), dp(8), dp(4)); tabsSv.addView(tabsRow); tabsSv.setVisibility(View.GONE); root.addView(tabsSv);
        host = new FrameLayout(this);
        root.addView(host, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1));
        root.addView(suggestBar());
        root.addView(extraKeys());
        new Thread(() -> { try { final java.util.Set<String> c = Suggest.scanCommands(Rootfs.dir(this)); final java.util.List<String> h = Suggest.readHistory(Rootfs.dir(this)); ui.post(() -> { cmdSet = c; hist = h; refreshSug(); }); } catch (Throwable e) { } }).start();
        setContentView(root);
        tv = new TerminalView(this, null); tv.setTerminalViewClient(this); tv.setTextSize(sp(fontSp)); tv.setTypeface(Typeface.MONOSPACE);
        host.addView(tv, new FrameLayout.LayoutParams(-1, -1));
        tv.setOnTouchListener((v, ev) -> { if (ev.getAction() == MotionEvent.ACTION_UP) ui.postDelayed(this::showKeyboard, 50); return false; });
        setupBox = new LinearLayout(this); setupBox.setOrientation(LinearLayout.VERTICAL); setupBox.setGravity(Gravity.CENTER); setupBox.setBackgroundColor(BG);
        setupMsg = new TextView(this); setupMsg.setTextColor(TXT); setupMsg.setTextSize(15); setupMsg.setGravity(Gravity.CENTER);
        ProgressBar pb = new ProgressBar(this); setupBox.addView(pb); setupBox.addView(setupMsg);
        host.addView(setupBox, new FrameLayout.LayoutParams(-1, -1));
        handleIntent(getIntent());
        if (pendingDistro != null) { prefs.edit().putString("distro", pendingDistro).apply(); pendingDistro = null; }
        if (Rootfs.ready(this) && Rootfs.allPacksDone(this)) start(); else firstSetup();
    }

    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); handleIntent(i); if (pendingDistro != null) { String pd = pendingDistro; pendingDistro = null; if (!pd.equals(distro())) loginDistro(pd); } if (pendingCmd != null && session != null && session.isRunning()) typePending(); }

    void handleIntent(Intent i) {
        if (i == null) return;
        String dx = i.getStringExtra("distro");
        if (dx != null && (dx.equals("ubuntu") || dx.equals("alpine"))) {
            try { Uri ref0 = getReferrer(); String pk0 = ref0 != null ? ref0.getHost() : null;
                if (pk0 != null && getPackageManager().checkSignatures(pk0, getPackageName()) == PackageManager.SIGNATURE_MATCH) { pendingDistro = dx; } } catch (Exception e) { }
            i.removeExtra("distro");
        }
        String cmd = i.getStringExtra("cmd");
        if (cmd == null) return;
        // only DataLab (same signing key) may pre-type a command
        try {
            Uri ref = getReferrer(); String pkg = ref != null ? ref.getHost() : null;
            if (pkg != null && getPackageManager().checkSignatures(pkg, getPackageName()) == PackageManager.SIGNATURE_MATCH) pendingCmd = cmd;
        } catch (Exception e) { }
        i.removeExtra("cmd");
    }

    void typePending() {
        if (pendingCmd == null || session == null) return;
        byte[] b; try { b = pendingCmd.replace("\n", " ").getBytes("UTF-8"); } catch (Exception e) { return; }
        session.write(b, 0, b.length); // typed, NOT run: he presses Enter
        pendingCmd = null;
    }

    void firstSetup() {
        setupBox.setVisibility(View.VISIBLE); setupMsg.setText("First start: unpacking Linux");
        final long s = SystemClock.elapsedRealtime();
        new Thread(() -> {
            try {
                if (!Rootfs.ready(this)) Rootfs.install(this, m -> ui.post(() -> setupMsg.setText(m + "\nOne time only, a minute or two")));
            } catch (Throwable e) {
                ui.post(() -> { java.io.StringWriter sw = new java.io.StringWriter(); e.printStackTrace(new java.io.PrintWriter(sw)); String st = sw.toString(); if (st.length() > 600) st = st.substring(0, 600); setupMsg.setText("Setup failed: " + e + "\n\n" + (e instanceof java.io.IOException && String.valueOf(e.getMessage()).contains("ENOSPC") ? "Not enough storage (needs about 600 MB).\n\n" : "") + st); });
                return;
            }
            String note = null;
            try { Rootfs.installPacks(this, m -> ui.post(() -> setupMsg.setText(m + "\nOne time only. Needs internet once."))); }
            catch (Throwable e) { note = "Python, numpy, pandas and git are not installed yet (" + (e.getMessage() != null ? e.getMessage() : e.toString()) + "). Connect to the internet and reopen the app to finish. bash, zsh and fish work now."; }
            setupMs = SystemClock.elapsedRealtime() - s;
            final String fn = note;
            ui.post(() -> { start(); if (fn != null) Toast.makeText(this, fn, Toast.LENGTH_LONG).show(); });
        }).start();
    }

    String shellId() { return prefs.getString("shell", "bash"); }
    String[] shellInfo() { for (String[] s : SHELLS) if (s[0].equals(shellId())) return s; return SHELLS[0]; }

    String distro() { return prefs.getString("distro", "alpine"); }
    String distroLabel() { String d = distro(); return d.equals("ubuntu") ? "Ubuntu" : d.equals("plain") ? "Plain" : "Alpine"; }
    File rootDir() { return Rootfs.dirOf(this, distro().equals("ubuntu") ? "ubuntu" : "alpine"); }

    void start() {
        setupBox.setVisibility(View.GONE);
        paintShellChip(); paintDistroChip();
        trackOld = null;
        if (session != null && !addNew) { trackOld = session; try { session.finishIfRunning(); } catch (Exception e) { } }
        sugKey = "\u0000"; reloadSug();
        String dn = distro();
        fixFish();
        String tmp = new File(getFilesDir(), "ptmp").getAbsolutePath(); new File(tmp).mkdirs();
        java.util.ArrayList<String> env = new java.util.ArrayList<>();
        t0 = SystemClock.elapsedRealtime(); firstOut = false;
        if (dn.equals("plain")) {
            File home = new File(getFilesDir(), "home"); home.mkdirs();
            env.add("HOME=" + home); env.add("TERM=xterm-256color"); env.add("PATH=/system/bin:/system/xbin"); env.add("PS1=plain $ ");
            session = new TerminalSession("/system/bin/sh", home.getAbsolutePath(), new String[]{"sh"}, env.toArray(new String[0]), 4000, this);
            track(session); tv.attachSession(session); ui.postDelayed(this::showKeyboard, 400);
            status.setText("Plain Android shell (no Linux). Tap Linux to log in.");
            return;
        }
        File host = Rootfs.dir(this);            // Alpine: holds the musl loader and proot
        File guest = rootDir();                  // the system we log in to
        boolean ub = dn.equals("ubuntu");
        String ld = new File(host, "lib/ld-musl-aarch64.so.1").getAbsolutePath();
        String gsh = ub ? "/bin/bash" : shellInfo()[1];
        java.util.ArrayList<String> a = new java.util.ArrayList<>();
        a.add(ld); a.add("--library-path"); a.add(host + "/usr/lib:" + host + "/lib");
        a.add(host + "/usr/bin/proot"); a.add("--kill-on-exit"); if (mode < 2) a.add("--link2symlink"); a.add("-0"); a.add("-r"); a.add(guest.getAbsolutePath());
        a.add("-b"); a.add("/dev"); a.add("-b"); a.add("/proc"); a.add("-b"); a.add("/sys");
        writeLayout(guest);
        if (new File("/storage/emulated/0").exists()) { a.add("-b"); a.add("/storage/emulated/0:/sdcard"); a.add("-b"); a.add("/storage/emulated/0:/storage/emulated/0"); }
        if (new File("/system").exists()) { a.add("-b"); a.add("/system:/android/system"); }
        a.add("-w"); a.add("/root");
        a.add("/usr/bin/env"); a.add("-i"); a.add("HOME=/root"); a.add("USER=root"); a.add("LOGNAME=root"); a.add("TERM=xterm-256color"); a.add("COLORTERM=truecolor"); a.add("LANG=C.UTF-8");
        a.add("PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"); a.add("SHELL=" + gsh); a.add("TMPDIR=/tmp");
        a.add(gsh); a.add("-l");
        env.add("PROOT_TMP_DIR=" + tmp); env.add("TMPDIR=" + tmp); env.add("PATH=/system/bin");
        if (mode >= 1) env.add("PROOT_NO_SECCOMP=1");
        launchMode = mode;
        session = new TerminalSession(ld, guest.getAbsolutePath(), a.toArray(new String[0]), env.toArray(new String[0]), 4000, this);
        track(session); tv.attachSession(session); ui.postDelayed(this::showKeyboard, 400);
        String nm = ub ? "Ubuntu" : shellId();
        status.setText("Starting " + nm + "...");
        ui.postDelayed(() -> { if (session != null && !firstOut) status.setText("Still starting " + nm + " (first run can take a few seconds)"); }, 4000);
    }

    int launchMode;
    void writeLayout(File guest) {
        try {
            new File(guest, "sdcard").mkdirs(); new File(guest, "storage/emulated/0").mkdirs(); new File(guest, "android/system").mkdirs();
            Rootfs.writeFile(new File(guest, "root/LAYOUT.txt"),
                "Where things are\n\n" +
                "~  (/root)        your home inside this Linux. Private to this app. mkdir, cp, mv, nano all work here.\n" +
                "/                 the Linux system itself (Alpine or Ubuntu). It is a separate system inside the app, not Android.\n" +
                "/sdcard           your phone's shared storage (Downloads, Documents, DCIM...). Tap the Storage chip once to allow access.\n" +
                "                  Create folders and copy files here to share them with other apps: mkdir /sdcard/DataLab ; cp file /sdcard/DataLab/\n" +
                "                  Tip: use cp without -a or -p here (Android storage does not keep Linux owners).\n" +
                "/android/system   Android's own system folder, read-only, for looking around.\n\n" +
                "Not reachable: other apps' private folders and /sdcard/Android/data (Android blocks them).\n", 0644);
        } catch (Throwable e) { }
    }
    void storageTap() {
        if (Build.VERSION.SDK_INT >= 23 && checkSelfPermission(android.Manifest.permission.WRITE_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{android.Manifest.permission.READ_EXTERNAL_STORAGE, android.Manifest.permission.WRITE_EXTERNAL_STORAGE}, 7);
            Toast.makeText(this, "Allow file access, then tap Storage again.", Toast.LENGTH_LONG).show();
            return;
        }
        send("cd /sdcard\r");
    }
    void fixFish() {
        try {
            File f = new File(Rootfs.dir(this), "root/.config/fish/config.fish");
            if (f.exists() && !Rootfs.readAll(f).contains("fish_color_valid_path")) {
                try (java.io.FileWriter w = new java.io.FileWriter(f, true)) { w.write("\nset -g fish_color_valid_path normal\nset -g fish_color_autosuggestion 7a869e\n"); }
            }
        } catch (Throwable e) { }
    }
    void reloadSug() {
        final File r = distro().equals("plain") ? Rootfs.dir(this) : rootDir();
        new Thread(() -> { try { final java.util.Set<String> c = Suggest.scanCommands(r); final java.util.List<String> h = Suggest.readHistory(r); ui.post(() -> { cmdSet = c; hist = h; sugKey = "\u0000"; refreshSug(); }); } catch (Throwable e) { } }).start();
    }
    void paintDistroChip() {
        if (chipsSv != null) chipsSv.post(() -> chipsSv.scrollTo(0, 0));
        if (distroChip == null) return;
        distroChip.setText(distroLabel() + "  \u25BE"); distroChip.setTextColor(ACC); distroChip.setTypeface(Typeface.DEFAULT_BOLD);
    }
    void loginDistro(String d) {
        prefs.edit().putString("distro", d).apply(); mode = 0; noSeccomp = false; diagShown = false; paintDistroChip();
        if (d.equals("ubuntu") && !Rootfs.ubuntuReady(this)) { setupUbuntu(); return; }
        start();
    }
    void setupUbuntu() {
        setupBox.setVisibility(View.VISIBLE); setupMsg.setText("Getting Ubuntu (about 29 MB). One time only. Needs internet.");
        new Thread(() -> {
            try { Rootfs.installUbuntu(this, m -> ui.post(() -> setupMsg.setText(m + "\nOne time only. Needs internet."))); }
            catch (Throwable e) {
                final String m = e.getMessage() != null ? e.getMessage() : e.toString();
                ui.post(() -> { prefs.edit().putString("distro", "alpine").apply(); Toast.makeText(this, "Ubuntu not installed: " + m + ". Connect to the internet and try Login Ubuntu again.", Toast.LENGTH_LONG).show(); start(); });
                return;
            }
            ui.post(this::start);
        }).start();
    }
    void pickDistro() {
        final android.app.Dialog dlg = new android.app.Dialog(this);
        dlg.requestWindowFeature(Window.FEATURE_NO_TITLE);
        LinearLayout box = new LinearLayout(this); box.setOrientation(LinearLayout.VERTICAL); box.setPadding(dp(20), dp(10), dp(20), dp(22));
        GradientDrawable sheet = new GradientDrawable(); sheet.setColor(PANEL); float r = dp(24); sheet.setCornerRadii(new float[]{r, r, r, r, 0, 0, 0, 0}); box.setBackground(sheet);
        View handle = new View(this); GradientDrawable hg = new GradientDrawable(); hg.setCornerRadius(dp(3)); hg.setColor(Color.parseColor("#34415C")); handle.setBackground(hg);
        LinearLayout.LayoutParams hp = new LinearLayout.LayoutParams(dp(40), dp(5)); hp.gravity = Gravity.CENTER_HORIZONTAL; hp.bottomMargin = dp(14); box.addView(handle, hp);
        TextView h = new TextView(this); h.setText("Linux"); h.setTextColor(TXT); h.setTextSize(20); h.setTypeface(Typeface.DEFAULT_BOLD); box.addView(h);
        TextView sub = new TextView(this); sub.setText("Log in to a system. Logout returns to the normal Alpine shell."); sub.setTextColor(DIM); sub.setTextSize(12); sub.setPadding(0, dp(2), 0, dp(4)); box.addView(sub);
        String cur = distro();
        String[][] rows = {
            {"ubuntu", "Login Ubuntu 24.04", Rootfs.ubuntuReady(this) ? "Installed. apt, glibc, a big package set." : "Downloads about 29 MB once (internet needed), then works offline. apt needs internet."},
            {"alpine", "Login Alpine", "Small and fast. bash, zsh, fish, Python (default)."},
            {"plain", "Plain Android shell", "No Linux. Safe mode if something fails."}};
        for (String[] s : rows) {
            boolean on = s[0].equals(cur);
            LinearLayout row = new LinearLayout(this); row.setOrientation(LinearLayout.HORIZONTAL); row.setGravity(Gravity.CENTER_VERTICAL); row.setPadding(dp(14), dp(12), dp(14), dp(12));
            GradientDrawable g = new GradientDrawable(); g.setCornerRadius(dp(16)); g.setColor(on ? Color.parseColor("#14304A") : Color.parseColor("#1A2438")); if (on) g.setStroke(dp(2), ACC); row.setBackground(g);
            LinearLayout col = new LinearLayout(this); col.setOrientation(LinearLayout.VERTICAL);
            TextView n = new TextView(this); n.setText(s[1]); n.setTextColor(TXT); n.setTextSize(16); n.setTypeface(Typeface.DEFAULT_BOLD);
            TextView d = new TextView(this); d.setText(s[2]); d.setTextColor(DIM); d.setTextSize(12);
            col.addView(n); col.addView(d); row.addView(col, new LinearLayout.LayoutParams(0, -2, 1));
            TextView ck = new TextView(this); ck.setText(on ? "\u2713" : ""); ck.setTextColor(ACC); ck.setTextSize(20); ck.setTypeface(Typeface.DEFAULT_BOLD); row.addView(ck);
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, -2); lp.topMargin = dp(10); box.addView(row, lp);
            row.setOnClickListener(v -> { dlg.dismiss(); if (!on) loginDistro(s[0]); });
        }
        if (!cur.equals("alpine")) {
            TextView lo = new TextView(this); lo.setText("Logout (back to normal Alpine shell)"); lo.setGravity(Gravity.CENTER); lo.setTextColor(Color.parseColor("#FFB4A2")); lo.setTextSize(15); lo.setTypeface(Typeface.DEFAULT_BOLD); lo.setPadding(dp(14), dp(13), dp(14), dp(13));
            GradientDrawable lg = new GradientDrawable(); lg.setCornerRadius(dp(16)); lg.setStroke(dp(1), Color.parseColor("#6B3A33")); lo.setBackground(lg);
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, -2); lp.topMargin = dp(14); box.addView(lo, lp);
            lo.setOnClickListener(v -> { dlg.dismiss(); loginDistro("alpine"); });
        }
        dlg.setContentView(box);
        Window w = dlg.getWindow();
        if (w != null) { w.setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(Color.TRANSPARENT)); w.setLayout(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT); w.setGravity(Gravity.BOTTOM); }
        dlg.show();
    }

    @Override public void onTextChanged(TerminalSession s) {
        if (!firstOut) { firstOut = true; tFirst = SystemClock.elapsedRealtime() - t0;
            status.setText(String.format(java.util.Locale.US, "%s ready in %.1f s" + (setupMs > 0 ? "  |  setup %.0f s" : "") + (noSeccomp ? "  |  compat mode" : "") + "  |  BETA", distro().equals("ubuntu") ? "Ubuntu" : shellId(), tFirst / 1000.0, setupMs / 1000.0));
            ui.postDelayed(this::typePending, 600); }
        if (s != session) return;
        tv.onScreenUpdated();
        ui.removeCallbacks(sugTick); ui.postDelayed(sugTick, 70);
    }
    @Override public void onSessionFinished(TerminalSession s) {
        if (!sess.isEmpty() && !sess.contains(s)) return;
        if (sess.size() > 1 && sess.contains(s)) { int was = sess.indexOf(s); sess.remove(s); if (s == session) switchTo(Math.min(was, sess.size() - 1)); else paintTabs(); return; }
        if (distro().equals("plain")) { status.setText("Session ended. Tap Linux to log in."); return; }
        if (!firstOut || SystemClock.elapsedRealtime() - t0 < 4000) {
            if (mode < 2) { mode++; noSeccomp = true; status.setText("Retrying in compatibility mode " + mode + "..."); ui.postDelayed(this::start, 300); return; }
            status.setText("Shell stopped at start (exit " + s.getExitStatus() + "). Opening the diagnostic log...");
            if (!diagShown) { diagShown = true; showDiag(); }
        } else status.setText("Session ended. Tap the shell button to start again.");
    }
    @Override public void onTitleChanged(TerminalSession s) { }
    @Override public void onCopyTextToClipboard(TerminalSession s, String t) { ((ClipboardManager) getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("t", t)); Toast.makeText(this, "Copied", Toast.LENGTH_SHORT).show(); }
    @Override public void onPasteTextFromClipboard(TerminalSession s) {
        ClipData c = ((ClipboardManager) getSystemService(CLIPBOARD_SERVICE)).getPrimaryClip();
        if (c != null && c.getItemCount() > 0 && s != null && s.getEmulator() != null) { CharSequence t = c.getItemAt(0).coerceToText(this); if (t != null) { final String txt = t.toString(); final int n = txt.trim().split("\n").length;
            if (n > 1) new AlertDialog.Builder(this, android.R.style.Theme_Material_Dialog_Alert).setTitle("Paste " + n + " lines?").setMessage("Each line will be typed into the shell.").setPositiveButton("Paste", (d, w) -> s.getEmulator().paste(txt)).setNegativeButton("Cancel", null).show();
            else s.getEmulator().paste(txt); } }
    }
    @Override public void onBell(TerminalSession s) { }
    @Override public void onColorsChanged(TerminalSession s) { }
    @Override public void onTerminalCursorStateChange(boolean b) { }
    @Override public Integer getTerminalCursorStyle() { return null; }
    @Override public void logError(String a, String b) { }
    @Override public void logWarn(String a, String b) { }
    @Override public void logInfo(String a, String b) { }
    @Override public void logDebug(String a, String b) { }
    @Override public void logVerbose(String a, String b) { }
    @Override public void logStackTraceWithMessage(String a, String b, Exception e) { }
    @Override public void logStackTrace(String a, Exception e) { }

    // TerminalViewClient
    @Override public float onScale(float scale) {
        float s = fontSp * scale; if (scale < 0.9f || scale > 1.1f) { fontSp = Math.max(8, Math.min(28, Math.round(s))); prefs.edit().putInt("font", fontSp).apply(); tv.setTextSize(sp(fontSp)); return 1f; } return scale;
    }
    @Override public void onSingleTapUp(MotionEvent e) { showKeyboard(); }
    @Override public boolean shouldBackButtonBeMappedToEscape() { return false; }
    @Override public boolean shouldEnforceCharBasedInput() { return true; }
    @Override public boolean shouldUseCtrlSpaceWorkaround() { return false; }
    @Override public boolean isTerminalViewSelected() { return true; }
    @Override public void copyModeChanged(boolean b) { }
    @Override public boolean onKeyDown(int k, KeyEvent e, TerminalSession s) { if (k == KeyEvent.KEYCODE_ENTER) noteEnter(); return false; }
    @Override public boolean onKeyUp(int k, KeyEvent e) { return false; }
    @Override public boolean onLongPress(MotionEvent e) { return false; }
    @Override public boolean readControlKey() { return ctrl || (volKeys && volDown); }
    @Override public boolean readAltKey() { return alt; }
    @Override public boolean readShiftKey() { return false; }
    @Override public boolean readFnKey() { return false; }
    @Override public boolean onCodePoint(int cp, boolean ctrlDown, TerminalSession s) {
        if (volKeys && volUp) { String m = volMap(cp); if (m != null) { send(m); return true; } }
        if (ctrl || alt) { boolean c = ctrl, a = alt; if (!ctrlLock) ctrl = false; if (!altLock) alt = false; ui.post(this::refreshMods);
            if (a) s.write(new byte[]{27}, 0, 1);
            if (c && cp >= 'a' && cp <= 'z') { s.write(new byte[]{(byte) (cp - 'a' + 1)}, 0, 1); return true; }
            if (c && cp >= 'A' && cp <= 'Z') { s.write(new byte[]{(byte) (cp - 'A' + 1)}, 0, 1); return true; }
            if (a) { s.writeCodePoint(false, cp); return true; } }
        return false;
    }
    @Override public void onEmulatorSet() { applyTheme(); }

    void showDiag() {
        final TextView out = new TextView(this); out.setTextIsSelectable(true); out.setTypeface(Typeface.MONOSPACE); out.setTextSize(10.5f); out.setTextColor(TXT); out.setPadding(dp(12), dp(8), dp(12), dp(8)); out.setText("Running checks, about 30 seconds...");
        ScrollView sv = new ScrollView(this); sv.addView(out);
        final String[] res = {""};
        AlertDialog d = new AlertDialog.Builder(this, android.R.style.Theme_Material_Dialog_Alert).setTitle("Diagnostic log").setView(sv)
            .setPositiveButton("Copy", null).setNeutralButton("Share", null).setNegativeButton("Close", null).create();
        d.show();
        d.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v -> { ((ClipboardManager) getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("log", res[0])); Toast.makeText(this, "Copied", Toast.LENGTH_SHORT).show(); });
        d.getButton(AlertDialog.BUTTON_NEUTRAL).setOnClickListener(v -> { Intent i = new Intent(Intent.ACTION_SEND); i.setType("text/plain"); i.putExtra(Intent.EXTRA_TEXT, res[0]); startActivity(Intent.createChooser(i, "Share log")); });
        new Thread(() -> { String r; try { r = Diag.report(this, shellInfo()[1]); } catch (Throwable e) { r = "Diagnostics failed: " + e; } final String rr = r; res[0] = rr; ui.post(() -> out.setText(rr)); }).start();
    }

    void showKeyboard() {
        tv.setFocusable(true); tv.setFocusableInTouchMode(true); tv.requestFocus();
        final android.view.inputmethod.InputMethodManager im = (android.view.inputmethod.InputMethodManager) getSystemService(INPUT_METHOD_SERVICE);
        im.showSoftInput(tv, android.view.inputmethod.InputMethodManager.SHOW_IMPLICIT);
        ui.postDelayed(() -> { if (!im.isActive(tv) || !kbOn) { im.showSoftInput(tv, android.view.inputmethod.InputMethodManager.SHOW_FORCED); } }, 150);
        kbOn = true;
    }
    void hideKeyboard() {
        ((android.view.inputmethod.InputMethodManager) getSystemService(INPUT_METHOD_SERVICE)).hideSoftInputFromWindow(tv.getWindowToken(), 0); kbOn = false;
    }

    View suggestBar() {
        sugScroll = new HorizontalScrollView(this); sugScroll.setBackgroundColor(Color.parseColor("#0B1220")); sugScroll.setHorizontalScrollBarEnabled(false);
        sugRow = new LinearLayout(this); sugRow.setOrientation(LinearLayout.HORIZONTAL); sugRow.setGravity(Gravity.CENTER_VERTICAL); sugRow.setPadding(dp(8), dp(4), dp(8), dp(4));
        sugScroll.addView(sugRow, new FrameLayout.LayoutParams(-2, -1));
        sugScroll.setLayoutParams(new LinearLayout.LayoutParams(-1, dp(46)));
        paintSug(new java.util.ArrayList<>(), null);
        sugScroll.setVisibility(sugOn ? View.VISIBLE : View.GONE);
        return sugScroll;
    }

    void paintSug(java.util.List<Suggest.Item> items, String line) {
        sugRow.removeAllViews();
        if (items.isEmpty()) {
            TextView h = new TextView(this); h.setTextColor(Color.parseColor("#5C687E")); h.setTextSize(12); h.setPadding(dp(8), 0, dp(8), 0);
            h.setText(line == null ? "Suggestions appear here while you type. Tap one to add it." : "No suggestions for this."); sugRow.addView(h); return;
        }
        for (Suggest.Item it : items) {
            TextView c = new TextView(this); c.setTextSize(14); c.setTypeface(Typeface.MONOSPACE); c.setGravity(Gravity.CENTER_VERTICAL); c.setPadding(dp(12), 0, dp(12), 0); c.setSingleLine(true);
            int fg = it.kind.equals("dir") ? Color.parseColor("#7DB8FF") : it.kind.equals("hist") ? Color.parseColor("#C9A7FF") : ACC;
            android.text.SpannableString sp = new android.text.SpannableString(it.label);
            int n = Math.min(it.typed, it.label.length());
            if (it.kind.equals("hist")) n = Math.min(it.typed, it.label.length());
            sp.setSpan(new android.text.style.ForegroundColorSpan(DIM), 0, n, 0);
            sp.setSpan(new android.text.style.ForegroundColorSpan(fg), n, it.label.length(), 0);
            sp.setSpan(new android.text.style.StyleSpan(Typeface.BOLD), n, it.label.length(), 0);
            c.setText(sp);
            GradientDrawable g = new GradientDrawable(); g.setCornerRadius(dp(18)); g.setColor(Color.parseColor("#16213A")); g.setStroke(dp(1), Color.parseColor("#26365A")); c.setBackground(g);
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-2, dp(34)); lp.setMargins(dp(3), 0, dp(3), 0);
            c.setOnClickListener(v -> { send(it.insert); ui.postDelayed(this::refreshSug, 120); });
            sugRow.addView(c, lp);
        }
        sugScroll.scrollTo(0, 0);
    }

    void refreshSug() {
        try {
            if (!sugOn || session == null || sugRow == null) return;
            TerminalEmulator em = session.getEmulator();
            if (em == null || em.isAlternateBufferActive()) { paintSug(new java.util.ArrayList<>(), null); sugKey = "\u0000"; return; }
            int row = em.getCursorRow(), col = em.getCursorCol();
            String t = em.getScreen().getSelectedText(0, row, em.mColumns, row);
            if (t == null) t = "";
            if (col < t.length()) t = t.substring(0, col);
            String line = Suggest.parsePrompt(t.replaceAll("\\s+$", t.endsWith(" ") ? " " : ""));
            if (line != null) lastLine = line;
            String key = String.valueOf(line);
            if (key.equals(sugKey)) return;
            sugKey = key;
            if (line == null) { paintSug(new java.util.ArrayList<>(), null); return; }
            paintSug(Suggest.compute(line, distro().equals("plain") ? Rootfs.dir(this) : rootDir(), hist, cmdSet), line);
        } catch (Throwable e) { }
    }

    void refreshMods() { style(ctrlBtn, ctrl); style(altBtn, alt); if (ctrlBtn != null) ctrlBtn.setText(ctrlLock ? "CTRL\u2022" : "CTRL"); if (altBtn != null) altBtn.setText(altLock ? "ALT\u2022" : "ALT"); }

    void noteEnter() { if (lastLine != null && Suggest.validLine(lastLine, cmdSet)) { hist.add(lastLine.trim()); if (hist.size() > 3000) hist.remove(0); } sugKey = "\u0000"; ui.postDelayed(this::refreshSug, 150); }

    void send(String s) { if (s.equals("\r")) noteEnter(); if (session == null) return; try { byte[] b = s.getBytes("UTF-8"); session.write(b, 0, b.length); } catch (Exception e) { } }

    void sendKey(String k) {
        boolean c = ctrl, a = alt;
        if (a) send("\u001b");
        if (c && k.length() == 1) { char ch = k.charAt(0); if (ch >= 'a' && ch <= 'z') ch = (char) (ch - 32); if (ch >= '@' && ch <= '_') k = String.valueOf((char) (ch & 0x1f)); }
        send(k);
        if (!ctrlLock) ctrl = false; if (!altLock) alt = false;
        if (c || a) refreshMods();
    }

    View keyRow(String[][] ks) {
        HorizontalScrollView sv = new HorizontalScrollView(this); sv.setBackgroundColor(PANEL); sv.setHorizontalScrollBarEnabled(false);
        LinearLayout l = new LinearLayout(this); l.setOrientation(LinearLayout.HORIZONTAL); l.setPadding(dp(6), dp(3), dp(6), dp(3));
        for (String[] k : ks) {
            Button b = new Button(this); b.setText(k[0]); b.setAllCaps(false); b.setTextSize(13); b.setMinWidth(0); b.setMinimumWidth(dp(44)); b.setPadding(dp(10), 0, dp(10), 0);
            style(b, false);
            if (k[0].equals("CTRL")) { ctrlBtn = b; b.setOnClickListener(v -> { long n = SystemClock.uptimeMillis(); if (ctrlLock) { ctrlLock = false; ctrl = false; } else if (ctrl && n - lastCtrlTap < 450) { ctrlLock = true; } else { ctrl = !ctrl; } lastCtrlTap = n; refreshMods(); }); }
            else if (k[0].equals("ALT")) { altBtn = b; b.setOnClickListener(v -> { long n = SystemClock.uptimeMillis(); if (altLock) { altLock = false; alt = false; } else if (alt && n - lastAltTap < 450) { altLock = true; } else { alt = !alt; } lastAltTap = n; refreshMods(); }); }
            else { b.setOnClickListener(v -> sendKey(k[1])); if (k[1].startsWith("\u001b[") && k[1].length() == 3 && "ABCD".indexOf(k[1].charAt(2)) >= 0) { b.setOnLongClickListener(v -> { sendKey(k[1]); return true; }); } }
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, dp(36)); lp.setMargins(dp(2), 0, dp(2), 0);
            l.addView(b, lp);
        }
        sv.addView(l); return sv;
    }

    View extraKeys() {
        LinearLayout col = new LinearLayout(this); col.setOrientation(LinearLayout.VERTICAL); col.setBackgroundColor(PANEL);
        col.addView(keyRow(new String[][]{{"ESC", "\u001b"}, {"/", "/"}, {"-", "-"}, {"HOME", "\u001b[H"}, {"\u2191", "\u001b[A"}, {"END", "\u001b[F"}, {"PgUp", "\u001b[5~"}, {"|", "|"}, {"~", "~"}, {"$", "$"}, {"_", "_"}, {"(", "("}, {")", ")"}, {"[", "["}, {"]", "]"}, {"{", "{"}, {"}", "}"}, {"<", "<"}, {">", ">"}, {"#", "#"}, {"@", "@"}, {"%", "%"}, {"^", "^"}}));
        col.addView(keyRow(new String[][]{{"TAB", "\t"}, {"CTRL", null}, {"ALT", null}, {"\u2190", "\u001b[D"}, {"\u2193", "\u001b[B"}, {"\u2192", "\u001b[C"}, {"PgDn", "\u001b[6~"}, {"ENTER", "\r"}, {"^C", "\u0003"}, {"^D", "\u0004"}, {"^Z", "\u001a"}, {"^L", "\u000c"}, {"^R", "\u0012"}, {"LAST", "\u001b[A\r"}, {"&", "&"}, {"*", "*"}, {"\\", "\\"}, {"'", "'"}, {"\"", "\""}, {"=", "="}, {":", ":"}, {";", ";"}, {"!", "!"}}));
        return col;
    }

    String volMap(int cp) {
        switch (Character.toLowerCase(cp)) {
            case 'w': return "\u001b[A"; case 's': return "\u001b[B"; case 'a': return "\u001b[D"; case 'd': return "\u001b[C";
            case 'e': return "\u001b"; case 't': return "\t"; case 'l': return "|"; case 'u': return "_"; case 'h': return "~";
            case 'p': return "\u001b[5~"; case 'n': return "\u001b[6~"; case 'g': return "\u001b[H"; case 'x': return "\u001b[F";
            case '1': return "\u001bOP"; case '2': return "\u001bOQ"; case '3': return "\u001bOR"; case '4': return "\u001bOS";
            case '5': return "\u001b[15~"; case '6': return "\u001b[17~"; case '7': return "\u001b[18~"; case '8': return "\u001b[19~"; case '9': return "\u001b[20~"; case '0': return "\u001b[21~";
            default: return null;
        }
    }

    @Override public boolean dispatchKeyEvent(KeyEvent e) {
        int k = e.getKeyCode();
        if (volKeys && (k == KeyEvent.KEYCODE_VOLUME_DOWN || k == KeyEvent.KEYCODE_VOLUME_UP)) {
            boolean down = e.getAction() == KeyEvent.ACTION_DOWN;
            if (k == KeyEvent.KEYCODE_VOLUME_DOWN) volDown = down; else volUp = down;
            return true;
        }
        return super.dispatchKeyEvent(e);
    }
    @Override protected void onPause() { super.onPause(); volDown = false; volUp = false; }

    // ---- sessions ----
    void track(TerminalSession ns) {
        if (!addNew && trackOld != null) sess.remove(trackOld);
        trackOld = null; addNew = false;
        sess.add(ns); paintTabs();
    }
    void newSession() {
        if (setupBox.getVisibility() == View.VISIBLE) return;
        if (sess.size() >= 8) { Toast.makeText(this, "8 sessions is the limit", Toast.LENGTH_SHORT).show(); return; }
        addNew = true; start();
    }
    void switchTo(int i) {
        if (i < 0 || i >= sess.size()) return;
        session = sess.get(i); tv.attachSession(session); tv.onScreenUpdated(); applyTheme();
        sugKey = "\u0000"; refreshSug(); paintTabs(); ui.postDelayed(this::showKeyboard, 100);
    }
    void paintTabs() {
        if (tabsRow == null) return;
        tabsRow.removeAllViews();
        tabsSv.setVisibility(sess.size() > 1 ? View.VISIBLE : View.GONE);
        for (int i = 0; i < sess.size(); i++) {
            final int idx = i; final TerminalSession ts = sess.get(i); boolean on = ts == session;
            TextView c = new TextView(this); c.setText((i + 1) + "  " + (distro().equals("plain") ? "sh" : shellId()) + "  \u00D7"); c.setTextSize(12); c.setPadding(dp(12), dp(6), dp(12), dp(6)); c.setTextColor(on ? BG : ACC);
            GradientDrawable g = new GradientDrawable(); g.setCornerRadius(dp(12)); g.setColor(on ? ACC : Color.parseColor("#14203A")); g.setStroke(dp(1), ACC); c.setBackground(g);
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-2, -2); lp.setMargins(dp(3), 0, dp(3), 0);
            c.setOnClickListener(v -> switchTo(idx));
            c.setOnLongClickListener(v -> { new AlertDialog.Builder(this, android.R.style.Theme_Material_Dialog_Alert).setTitle("Close session " + (idx + 1) + "?").setPositiveButton("Close", (d, w) -> { if (ts.isRunning()) ts.finishIfRunning(); else { int was = sess.indexOf(ts); sess.remove(ts); if (ts == session && !sess.isEmpty()) switchTo(Math.min(was, sess.size() - 1)); else paintTabs(); } }).setNegativeButton("Cancel", null).show(); return true; });
            tabsRow.addView(c, lp);
        }
    }

    // ---- themes ----
    static final String[][] THEMES = {
        {"DataLab dark"},
        {"Solarized dark", "#002b36", "#839496", "#93a1a1", "#073642", "#dc322f", "#859900", "#b58900", "#268bd2", "#d33682", "#2aa198", "#eee8d5", "#002b36", "#cb4b16", "#586e75", "#657b83", "#839496", "#6c71c4", "#93a1a1", "#fdf6e3"},
        {"Dracula", "#282a36", "#f8f8f2", "#f8f8f2", "#21222c", "#ff5555", "#50fa7b", "#f1fa8c", "#bd93f9", "#ff79c6", "#8be9fd", "#f8f8f2", "#6272a4", "#ff6e6e", "#69ff94", "#ffffa5", "#d6acff", "#ff92df", "#a4ffff", "#ffffff"},
        {"Light", "#fafafa", "#383a42", "#526fff", "#383a42", "#e45649", "#50a14f", "#c18401", "#0184bc", "#a626a4", "#0997b3", "#fafafa", "#4f525e", "#e06c75", "#98c379", "#e5c07b", "#61afef", "#c678dd", "#56b6c2", "#ffffff"},
        {"High contrast", "#000000", "#ffffff", "#ffff00", "#000000", "#ff5555", "#55ff55", "#ffff55", "#6c9bff", "#ff77ff", "#55ffff", "#ffffff", "#7f7f7f", "#ff8080", "#80ff80", "#ffff80", "#99bbff", "#ff99ff", "#80ffff", "#ffffff"}};
    void applyTheme() {
        try {
            int[] def = TerminalColors.COLOR_SCHEME.mDefaultColors;
            if (theme <= 0 || theme >= THEMES.length) { System.arraycopy(origColors, 0, def, 0, Math.min(origColors.length, def.length)); }
            else {
                String[] t = THEMES[theme]; java.util.Properties p = new java.util.Properties();
                p.setProperty("background", t[1]); p.setProperty("foreground", t[2]); p.setProperty("cursor", t[3]);
                for (int i = 0; i < 16; i++) p.setProperty("color" + i, t[4 + i]);
                TerminalColors.COLOR_SCHEME.updateWith(p);
            }
            java.util.ArrayList<TerminalSession> all = new java.util.ArrayList<>(sess); if (session != null && !all.contains(session)) all.add(session);
            for (TerminalSession x : all) { TerminalEmulator em = x.getEmulator(); if (em != null) em.mColors.reset(); }
            if (tv != null) tv.onScreenUpdated();
        } catch (Throwable e) { }
    }
    void pickTheme() {
        String[] labels = new String[THEMES.length]; Runnable[] acts = new Runnable[THEMES.length];
        for (int i = 0; i < THEMES.length; i++) { final int k = i; labels[i] = (i == theme ? "\u2713  " : "     ") + THEMES[i][0]; acts[i] = () -> { theme = k; prefs.edit().putInt("theme", k).apply(); applyTheme(); }; }
        sheet("Colors", "Saved for next time.", labels, acts);
    }

    // ---- tools and history ----
    String screenText() { try { return session.getEmulator().getScreen().getTranscriptTextWithoutJoinedLines().replaceAll("\\s+$", ""); } catch (Throwable e) { return ""; } }
    void showTools() {
        final String[] L = {"Copy screen text", "Share screen text", "Bigger text", "Smaller text", "Colors: " + THEMES[theme][0], "Keep screen on: " + (keepOn ? "On" : "Off"), "Volume keys (Ctrl and shortcuts): " + (volKeys ? "On" : "Off"), "Scroll to top", "Scroll to bottom", "Clear screen", "Reset terminal"};
        Runnable[] A = {
            () -> { ((ClipboardManager) getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("t", screenText())); Toast.makeText(this, "Copied", Toast.LENGTH_SHORT).show(); },
            () -> { Intent i = new Intent(Intent.ACTION_SEND); i.setType("text/plain"); i.putExtra(Intent.EXTRA_TEXT, screenText()); startActivity(Intent.createChooser(i, "Share")); },
            () -> { fontSp = Math.min(28, fontSp + 1); prefs.edit().putInt("font", fontSp).apply(); tv.setTextSize(sp(fontSp)); },
            () -> { fontSp = Math.max(8, fontSp - 1); prefs.edit().putInt("font", fontSp).apply(); tv.setTextSize(sp(fontSp)); },
            () -> pickTheme(),
            () -> { keepOn = !keepOn; prefs.edit().putBoolean("keep", keepOn).apply(); if (keepOn) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); },
            () -> { volKeys = !volKeys; prefs.edit().putBoolean("vol", volKeys).apply(); },
            () -> { try { tv.setTopRow(-session.getEmulator().getScreen().getActiveTranscriptRows()); tv.onScreenUpdated(); } catch (Throwable e) { } },
            () -> { tv.setTopRow(0); tv.onScreenUpdated(); },
            () -> send("\u000c"),
            () -> { try { session.reset(); } catch (Throwable e) { } }};
        sheet("Tools", "Font " + fontSp + "  |  " + sess.size() + (sess.size() == 1 ? " session" : " sessions"), L, A);
    }
    void showHistory() {
        java.util.ArrayList<String> items = new java.util.ArrayList<>(); java.util.HashSet<String> seen = new java.util.HashSet<>();
        for (int i = hist.size() - 1; i >= 0 && items.size() < 400; i--) { String h = hist.get(i); if (h != null && h.trim().length() > 0 && seen.add(h)) items.add(h); }
        final java.util.ArrayList<String> shown = new java.util.ArrayList<>(items);
        LinearLayout box = new LinearLayout(this); box.setOrientation(LinearLayout.VERTICAL); box.setPadding(dp(14), dp(8), dp(14), dp(8));
        final EditText q = new EditText(this); q.setHint("Search history"); q.setSingleLine(true); q.setTextColor(TXT); q.setHintTextColor(DIM); box.addView(q);
        final ListView lv = new ListView(this); final ArrayAdapter<String> ad = new ArrayAdapter<>(this, android.R.layout.simple_list_item_1, shown) {
            @Override public View getView(int p, View cv, ViewGroup par) { TextView t = (TextView) super.getView(p, cv, par); t.setTextColor(TXT); t.setTypeface(Typeface.MONOSPACE); t.setTextSize(13); return t; } };
        lv.setAdapter(ad); box.addView(lv, new LinearLayout.LayoutParams(-1, dp(320)));
        if (items.isEmpty()) { TextView e = new TextView(this); e.setText("No history yet. Commands you run show up here."); e.setTextColor(DIM); box.addView(e); }
        final AlertDialog d = new AlertDialog.Builder(this, android.R.style.Theme_Material_Dialog_Alert).setTitle("History").setView(box).setNegativeButton("Close", null).create();
        q.addTextChangedListener(new android.text.TextWatcher() {
            public void beforeTextChanged(CharSequence a, int b, int c, int e) { }
            public void onTextChanged(CharSequence a, int b, int c, int e) { shown.clear(); String f = a.toString().toLowerCase(); for (String it : items) if (f.isEmpty() || it.toLowerCase().contains(f)) shown.add(it); ad.notifyDataSetChanged(); }
            public void afterTextChanged(android.text.Editable e) { } });
        lv.setOnItemClickListener((p, v, i, id) -> { send(shown.get(i)); d.dismiss(); ui.postDelayed(this::showKeyboard, 150); });
        d.show();
    }
    void sheet(String title, String subtitle, String[] labels, Runnable[] acts) {
        final android.app.Dialog dlg = new android.app.Dialog(this);
        dlg.requestWindowFeature(Window.FEATURE_NO_TITLE);
        LinearLayout box = new LinearLayout(this); box.setOrientation(LinearLayout.VERTICAL); box.setPadding(dp(20), dp(10), dp(20), dp(18));
        GradientDrawable sh = new GradientDrawable(); sh.setColor(PANEL); float r = dp(24); sh.setCornerRadii(new float[]{r, r, r, r, 0, 0, 0, 0}); box.setBackground(sh);
        TextView h = new TextView(this); h.setText(title); h.setTextColor(TXT); h.setTextSize(20); h.setTypeface(Typeface.DEFAULT_BOLD); box.addView(h);
        TextView sb = new TextView(this); sb.setText(subtitle); sb.setTextColor(DIM); sb.setTextSize(12); sb.setPadding(0, dp(2), 0, dp(6)); box.addView(sb);
        ScrollView sc = new ScrollView(this); LinearLayout col = new LinearLayout(this); col.setOrientation(LinearLayout.VERTICAL); sc.addView(col);
        for (int i = 0; i < labels.length; i++) {
            final Runnable a = acts[i]; TextView row = new TextView(this); row.setText(labels[i]); row.setTextColor(TXT); row.setTextSize(15); row.setPadding(dp(14), dp(13), dp(14), dp(13));
            GradientDrawable g = new GradientDrawable(); g.setCornerRadius(dp(14)); g.setColor(Color.parseColor("#1A2438")); row.setBackground(g);
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, -2); lp.topMargin = dp(7); col.addView(row, lp);
            row.setOnClickListener(v -> { dlg.dismiss(); a.run(); });
        }
        box.addView(sc, new LinearLayout.LayoutParams(-1, -2));
        dlg.setContentView(box);
        Window w = dlg.getWindow();
        if (w != null) { w.setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(Color.TRANSPARENT)); w.setLayout(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT); w.setGravity(Gravity.BOTTOM); w.setDimAmount(0.55f); }
        dlg.show();
    }

    void style(Button b, boolean on) {
        GradientDrawable g = new GradientDrawable(); g.setCornerRadius(dp(8)); g.setColor(on ? ACC : Color.parseColor("#1C2740"));
        b.setBackground(g); b.setTextColor(on ? BG : TXT);
    }
    TextView chip(String s) {
        TextView t = new TextView(this); t.setText(s); t.setTextColor(ACC); t.setTextSize(13); t.setPadding(dp(11), dp(7), dp(11), dp(7));
        GradientDrawable g = new GradientDrawable(); g.setCornerRadius(dp(14)); g.setStroke(dp(1), ACC); t.setBackground(g);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-2, -2); lp.setMargins(dp(3), 0, dp(3), 0); t.setLayoutParams(lp); return t;
    }

    void paintShellChip() {
        if (shellChip == null) return;
        shellChip.setText(shellId() + "  \u25BE"); shellChip.setTextColor(ACC); shellChip.setTypeface(Typeface.DEFAULT_BOLD); shellChip.setContentDescription("Shell: " + shellId() + ". Tap to change.");
    }
    void pickShell() {
        final android.app.Dialog dlg = new android.app.Dialog(this);
        dlg.requestWindowFeature(Window.FEATURE_NO_TITLE);
        LinearLayout box = new LinearLayout(this); box.setOrientation(LinearLayout.VERTICAL); box.setPadding(dp(20), dp(10), dp(20), dp(22));
        GradientDrawable sheet = new GradientDrawable(); sheet.setColor(PANEL); float r = dp(24); sheet.setCornerRadii(new float[]{r, r, r, r, 0, 0, 0, 0}); box.setBackground(sheet);
        View handle = new View(this); GradientDrawable hg = new GradientDrawable(); hg.setCornerRadius(dp(3)); hg.setColor(Color.parseColor("#34415C")); handle.setBackground(hg);
        LinearLayout.LayoutParams hp = new LinearLayout.LayoutParams(dp(40), dp(5)); hp.gravity = Gravity.CENTER_HORIZONTAL; hp.bottomMargin = dp(14); box.addView(handle, hp);
        TextView h = new TextView(this); h.setText("Shell"); h.setTextColor(TXT); h.setTextSize(20); h.setTypeface(Typeface.DEFAULT_BOLD); box.addView(h);
        TextView sub = new TextView(this); sub.setText("Pick the shell for new sessions. Saved for next time."); sub.setTextColor(DIM); sub.setTextSize(12); sub.setPadding(0, dp(2), 0, dp(4)); box.addView(sub);
        for (String[] s : SHELLS) {
            boolean on = s[0].equals(shellId());
            LinearLayout row = new LinearLayout(this); row.setOrientation(LinearLayout.HORIZONTAL); row.setGravity(Gravity.CENTER_VERTICAL); row.setPadding(dp(14), dp(12), dp(14), dp(12));
            GradientDrawable g = new GradientDrawable(); g.setCornerRadius(dp(16)); g.setColor(on ? Color.parseColor("#14304A") : Color.parseColor("#1A2438")); if (on) g.setStroke(dp(2), ACC); row.setBackground(g);
            TextView ic = new TextView(this); ic.setText(">_"); ic.setTextColor(on ? BG : ACC); ic.setTypeface(Typeface.MONOSPACE, Typeface.BOLD); ic.setTextSize(15); ic.setGravity(Gravity.CENTER);
            GradientDrawable ig = new GradientDrawable(); ig.setCornerRadius(dp(12)); ig.setColor(on ? ACC : Color.parseColor("#22304B")); ic.setBackground(ig);
            row.addView(ic, new LinearLayout.LayoutParams(dp(44), dp(44)));
            LinearLayout col = new LinearLayout(this); col.setOrientation(LinearLayout.VERTICAL); col.setPadding(dp(14), 0, dp(8), 0);
            TextView n = new TextView(this); n.setText(s[0] + (s[0].equals("bash") ? "   default" : "")); n.setTextColor(TXT); n.setTextSize(16); n.setTypeface(Typeface.DEFAULT_BOLD);
            TextView d = new TextView(this); d.setText(s[2]); d.setTextColor(DIM); d.setTextSize(12);
            col.addView(n); col.addView(d); row.addView(col, new LinearLayout.LayoutParams(0, -2, 1));
            TextView ck = new TextView(this); ck.setText(on ? "\u2713" : ""); ck.setTextColor(ACC); ck.setTextSize(20); ck.setTypeface(Typeface.DEFAULT_BOLD); row.addView(ck);
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, -2); lp.topMargin = dp(10); box.addView(row, lp);
            row.setOnClickListener(v -> { dlg.dismiss(); if (!on) { prefs.edit().putString("shell", s[0]).apply(); paintShellChip(); start(); } });
        }
        dlg.setContentView(box);
        Window w = dlg.getWindow();
        if (w != null) { w.setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(Color.TRANSPARENT)); w.setLayout(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT); w.setGravity(Gravity.BOTTOM); w.setDimAmount(0.55f); }
        dlg.show();
    }

    int dp(int v) { return (int) TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, getResources().getDisplayMetrics()); }
    int sp(int v) { return (int) TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, v, getResources().getDisplayMetrics()); }
    @Override protected void onDestroy() { super.onDestroy(); }
}
