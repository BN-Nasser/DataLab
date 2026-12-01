package com.datalab.mobile;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Base64;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.appcompat.app.AppCompatActivity;
import androidx.documentfile.provider.DocumentFile;
import androidx.webkit.WebViewAssetLoader;
import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;

public class MainActivity extends AppCompatActivity {
    static final int REQ_PICK_FOLDER = 101, REQ_CREATE_DOC = 102, REQ_FILE_CHOOSER = 103, REQ_PACK = 104, REQ_PICK_APKDIR = 105;
    boolean resumed = false;
    String packSha = ""; long packSize = 0;
    WebView web;
    ValueCallback<Uri[]> fileCallback;
    String pendingExportB64;
    SharedPreferences prefs;

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        prefs = getSharedPreferences("datalab", MODE_PRIVATE);
        web = new WebView(this);
        setContentView(web);
        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
            .addPathHandler("/", new WebViewAssetLoader.AssetsPathHandler(this)).build();
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        web.setBackgroundColor(0xFF070B14);
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if ("appassets.androidplatform.net".equals(u.getHost())) {
                    String p = u.getPath();
                    if (p == null || p.equals("/")) p = "/www/index.html";
                    else if (!p.startsWith("/www/")) p = "/www" + p;
                    if (p.startsWith("/www/vendor/pyodide/")) {
                        String nm = p.substring("/www/vendor/pyodide/".length());
                        java.io.File pf = new java.io.File(pyDir(), nm);
                        if (nm.indexOf('/') < 0 && !nm.contains("..") && pf.isFile()) {
                            try {
                                String mt = nm.endsWith(".wasm") ? "application/wasm" : nm.endsWith(".js") ? "text/javascript" : nm.endsWith(".json") ? "application/json" : "application/octet-stream";
                                java.util.HashMap<String, String> hh = new java.util.HashMap<>(); hh.put("Access-Control-Allow-Origin", "*"); hh.put("Content-Length", String.valueOf(pf.length()));
                                return new WebResourceResponse(mt, null, 200, "OK", hh, new java.io.FileInputStream(pf));
                            } catch (Exception e) { }
                        }
                    }
                    WebResourceResponse res = loader.shouldInterceptRequest(u.buildUpon().path(p).build());
                    if (res != null && p.endsWith(".wasm")) res.setMimeType("application/wasm");
                    if (res != null && (p.endsWith(".js") || p.endsWith(".mjs"))) res.setMimeType("text/javascript");
                    if (res != null && p.endsWith(".css")) res.setMimeType("text/css");
                    if (res != null && p.endsWith(".json")) res.setMimeType("application/json");
                    return res;
                }
                return null;
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if ("appassets.androidplatform.net".equals(u.getHost())) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { }
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = cb;
                try {
                    Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                    i.addCategory(Intent.CATEGORY_OPENABLE);
                    i.setType("*/*");
                    i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
                    startActivityForResult(Intent.createChooser(i, "Choose file"), REQ_FILE_CHOOSER);
                } catch (Exception e) { fileCallback = null; return false; }
                return true;
            }
        });
        web.addJavascriptInterface(new Bridge(), "Android");
        web.loadUrl("https://appassets.androidplatform.net/www/index.html");
    }

    @Override protected void onResume() {
        super.onResume(); resumed = true;
        try {
            if (prefs.getBoolean("auto_install", false)) {
                prefs.edit().putBoolean("auto_install", false).apply();
                java.io.File f = pendingApk();
                if (f != null && apkIsNewer(f)) { launchInstaller(f); js("window.__native && window.__native('updinst'," + JSONObject.quote(new JSONObject().put("done", true).put("launched", true).put("late", true).toString()) + ")"); }
            }
        } catch (Exception e) { }
        try { if (prefs.getBoolean("auto_install_term", false)) { prefs.edit().putBoolean("auto_install_term", false).apply(); java.io.File f = termPending(); if (f != null) { launchInstaller(f); js("window.__native && window.__native('terminst'," + JSONObject.quote(new JSONObject().put("done", true).put("launched", true).put("late", true).toString()) + ")"); } } } catch (Exception e) { }
    }
    @Override protected void onPause() { resumed = false; super.onPause(); }

    java.io.File updDir() { java.io.File d = new java.io.File(getFilesDir(), "updates"); d.mkdirs(); return d; }
    java.io.File pendingApk() { String n = prefs.getString("pending_apk", null); if (n == null) return null; java.io.File f = new java.io.File(updDir(), n); return f.exists() ? f : null; }
    java.io.File termPending() {
        try { java.io.File f = new java.io.File(new java.io.File(updDir(), "term"), "terminal.apk"); if (!f.exists()) return null;
            PackageInfo nw = getPackageManager().getPackageArchiveInfo(f.getAbsolutePath(), 0); if (nw == null || !"com.datalab.terminal".equals(nw.packageName)) return null;
            long v = Build.VERSION.SDK_INT >= 28 ? nw.getLongVersionCode() : nw.versionCode; long iv = 0;
            try { PackageInfo pi = getPackageManager().getPackageInfo("com.datalab.terminal", 0); iv = Build.VERSION.SDK_INT >= 28 ? pi.getLongVersionCode() : pi.versionCode; } catch (Exception e) { }
            return v > iv ? f : null; } catch (Exception e) { return null; }
    }
    long curVersionCode() { try { PackageInfo cur = getPackageManager().getPackageInfo(getPackageName(), 0); return Build.VERSION.SDK_INT >= 28 ? cur.getLongVersionCode() : cur.versionCode; } catch (Exception e) { return 0; } }
    boolean apkIsNewer(java.io.File f) {
        try { PackageInfo nw = getPackageManager().getPackageArchiveInfo(f.getAbsolutePath(), 0); if (nw == null || !getPackageName().equals(nw.packageName)) return false;
            long v = Build.VERSION.SDK_INT >= 28 ? nw.getLongVersionCode() : nw.versionCode; return v > curVersionCode(); } catch (Exception e) { return false; }
    }
    static String sha256Of(java.io.File f) throws Exception {
        java.security.MessageDigest md = java.security.MessageDigest.getInstance("SHA-256");
        try (java.io.InputStream in = new java.io.FileInputStream(f)) { byte[] b = new byte[65536]; int n; while ((n = in.read(b)) > 0) md.update(b, 0, n); }
        StringBuilder hx = new StringBuilder(); for (byte x : md.digest()) hx.append(String.format("%02x", x)); return hx.toString();
    }
    // The "store" flavor does not declare REQUEST_INSTALL_PACKAGES: no in-app APK updater and no Terminal installer.
    boolean isStore() {
        try {
            PackageInfo pi = getPackageManager().getPackageInfo(getPackageName(), PackageManager.GET_PERMISSIONS);
            if (pi.requestedPermissions != null) for (String p : pi.requestedPermissions) if ("android.permission.REQUEST_INSTALL_PACKAGES".equals(p)) return false;
            return true;
        } catch (Exception e) { return false; }
    }
    void launchInstaller(java.io.File apk) { if (isStore()) return;
        final Uri uri = androidx.core.content.FileProvider.getUriForFile(this, "com.datalab.mobile.fileprovider", apk);
        Intent i = new Intent(Intent.ACTION_INSTALL_PACKAGE); i.setDataAndType(uri, "application/vnd.android.package-archive");
        i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK); i.putExtra(Intent.EXTRA_NOT_UNKNOWN_SOURCE, true);
        try { startActivity(i); return; } catch (Exception e) { }
        Intent v = new Intent(Intent.ACTION_VIEW); v.setDataAndType(uri, "application/vnd.android.package-archive");
        v.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK); startActivity(v);
    }
    /** Copies the verified APK into the folder chosen once in Settings. Returns the saved file name, or null if no folder or on failure. */
    String saveApkToFolder(java.io.File apk, long vc) {
        try {
            String t = prefs.getString("apk_tree", null); if (t == null) return null;
            DocumentFile dir = DocumentFile.fromTreeUri(this, Uri.parse(t)); if (dir == null || !dir.canWrite()) return null;
            String name = "DataLab-" + vc + ".apk";
            DocumentFile ex = dir.findFile(name);
            if (ex != null && ex.length() == apk.length()) return name;
            if (ex != null) ex.delete();
            DocumentFile nf = dir.createFile("application/vnd.android.package-archive", name); if (nf == null) return null;
            try (java.io.InputStream in = new java.io.FileInputStream(apk); OutputStream o = getContentResolver().openOutputStream(nf.getUri())) { byte[] b = new byte[65536]; int n; while ((n = in.read(b)) > 0) o.write(b, 0, n); }
            return name;
        } catch (Exception e) { return null; }
    }

    @Override public void onBackPressed() {
        web.evaluateJavascript("window.__back && window.__back()", v -> {
            if (!"true".equals(v)) runOnUiThread(() -> super.onBackPressed());
        });
    }

    @Override protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req == REQ_FILE_CHOOSER && fileCallback != null) {
            Uri[] r = null;
            if (res == RESULT_OK && data != null) {
                if (data.getClipData() != null) {
                    ClipData c = data.getClipData(); r = new Uri[c.getItemCount()];
                    for (int i = 0; i < r.length; i++) r[i] = c.getItemAt(i).getUri();
                } else if (data.getData() != null) r = new Uri[]{data.getData()};
            }
            fileCallback.onReceiveValue(r); fileCallback = null;
        } else if (req == REQ_PACK) {
            if (res == RESULT_OK && data != null) {
                final java.util.ArrayList<Uri> us = new java.util.ArrayList<>();
                if (data.getClipData() != null) { ClipData c = data.getClipData(); for (int i = 0; i < c.getItemCount(); i++) us.add(c.getItemAt(i).getUri()); }
                else if (data.getData() != null) us.add(data.getData());
                importPack(us);
            } else js("window.__native && window.__native('packimp', '{\"cancel\":true}')");
        } else if (req == REQ_PICK_FOLDER) {
            if (res == RESULT_OK && data != null && data.getData() != null) {
                Uri t = data.getData();
                getContentResolver().takePersistableUriPermission(t, Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
                prefs.edit().putString("backup_tree", t.toString()).apply();
                js("window.__native && window.__native('folder', " + JSONObject.quote(t.toString()) + ")");
            } else js("window.__native && window.__native('folder', null)");
        } else if (req == REQ_PICK_APKDIR) {
            if (res == RESULT_OK && data != null && data.getData() != null) {
                Uri t = data.getData();
                try { getContentResolver().takePersistableUriPermission(t, Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION); } catch (Exception e) { }
                prefs.edit().putString("apk_tree", t.toString()).apply();
                DocumentFile d = DocumentFile.fromTreeUri(this, t);
                try { js("window.__native && window.__native('updfolder', " + JSONObject.quote(new JSONObject().put("name", d != null && d.getName() != null ? d.getName() : "folder").toString()) + ")"); } catch (Exception e) { }
            } else js("window.__native && window.__native('updfolder', " + JSONObject.quote("{}") + ")");
        } else if (req == REQ_CREATE_DOC) {
            boolean ok = false;
            if (res == RESULT_OK && data != null && data.getData() != null && pendingExportB64 != null) {
                try (OutputStream o = getContentResolver().openOutputStream(data.getData())) {
                    o.write(Base64.decode(pendingExportB64, Base64.DEFAULT)); ok = true;
                } catch (Exception e) { }
            }
            pendingExportB64 = null;
            js("window.__native && window.__native('exported', " + ok + ")");
        }
    }

    java.io.File pyDir() { java.io.File d = new java.io.File(getFilesDir(), "pyodide"); if (!d.exists()) d.mkdirs(); return d; }
    volatile boolean pyBusy = false;
    volatile String ghLogin = null;
    String ghHttp(String tok, String method, String path, String body) throws Exception {
        java.net.HttpURLConnection c = (java.net.HttpURLConnection) new java.net.URL("https://api.github.com" + path).openConnection();
        c.setRequestMethod(method); c.setConnectTimeout(20000); c.setReadTimeout(30000);
        c.setRequestProperty("Authorization", "Bearer " + tok); c.setRequestProperty("Accept", "application/vnd.github+json"); c.setRequestProperty("X-GitHub-Api-Version", "2022-11-28"); c.setRequestProperty("User-Agent", "DataLabMobile");
        if (body != null && !method.equals("GET")) { c.setDoOutput(true); c.setRequestProperty("Content-Type", "application/json"); try (java.io.OutputStream os = c.getOutputStream()) { os.write(body.getBytes(StandardCharsets.UTF_8)); } }
        int code = c.getResponseCode(); java.io.InputStream in = code >= 400 ? c.getErrorStream() : c.getInputStream();
        StringBuilder sb = new StringBuilder(); if (in != null) { try (java.io.BufferedReader br = new java.io.BufferedReader(new java.io.InputStreamReader(in, StandardCharsets.UTF_8))) { String ln; while ((ln = br.readLine()) != null) { sb.append(ln).append('\n'); if (sb.length() > 400000) break; } } }
        return code + "\n" + sb;
    }
    void packMsg(JSONObject o) { js("window.__native && window.__native('packimp','" + o.toString().replace("\\", "\\\\").replace("'", "") + "')"); }
    void importPack(final java.util.ArrayList<Uri> us) {
        if (pyBusy) { try { packMsg(new JSONObject().put("err", "busy, try again")); } catch (Exception e) { } return; } pyBusy = true;
        new Thread(() -> {
            java.io.File tmp = new java.io.File(pyDir(), "offline.pack.tmp");
            try {
                final java.util.ArrayList<String[]> names = new java.util.ArrayList<>();
                java.util.ArrayList<Uri> sorted = new java.util.ArrayList<>(us);
                final java.util.HashMap<Uri, String> nm = new java.util.HashMap<>();
                for (Uri u : sorted) { DocumentFile d = DocumentFile.fromSingleUri(MainActivity.this, u); nm.put(u, d != null && d.getName() != null ? d.getName() : u.toString()); }
                java.util.Collections.sort(sorted, (a, b) -> nm.get(a).compareTo(nm.get(b)));
                long total = 0; JSONArray order = new JSONArray();
                for (Uri u : sorted) { DocumentFile d = DocumentFile.fromSingleUri(this, u); total += d != null ? d.length() : 0; order.put(nm.get(u)); }
                if (total != packSize) throw new Exception("Wrong total size: picked " + sorted.size() + " files, " + total + " bytes, expected " + packSize + ". Pick all parts (names end .part00 to .part09), each once.");
                java.security.MessageDigest md = java.security.MessageDigest.getInstance("SHA-256");
                long done = 0, lastRep = 0; byte[] buf = new byte[262144];
                try (java.io.FileOutputStream fo = new java.io.FileOutputStream(tmp)) {
                    for (Uri u : sorted) {
                        try (java.io.InputStream in = getContentResolver().openInputStream(u)) {
                            int n; while ((n = in.read(buf)) > 0) { fo.write(buf, 0, n); md.update(buf, 0, n); done += n;
                                if (done - lastRep > 2000000) { lastRep = done; packMsg(new JSONObject().put("phase", "join").put("bytes", done).put("total", total)); } }
                        }
                    }
                }
                StringBuilder hx = new StringBuilder(); for (byte x : md.digest()) hx.append(String.format("%02x", x));
                String got = hx.toString();
                if (!got.equals(packSha)) { tmp.delete(); packMsg(new JSONObject().put("err", "Checksum does not match (got " + got.substring(0, 12) + ", expected " + packSha.substring(0, 12) + "). A part is wrong or from another build. Nothing was installed.").put("sha", got).put("order", order)); return; }
                packMsg(new JSONObject().put("phase", "unpack").put("sha", got));
                int cnt = 0;
                try (java.util.zip.ZipInputStream zi = new java.util.zip.ZipInputStream(new java.io.BufferedInputStream(new java.io.FileInputStream(tmp), 262144))) {
                    java.util.zip.ZipEntry e;
                    while ((e = zi.getNextEntry()) != null) {
                        String en = e.getName(); if (e.isDirectory() || en.indexOf('/') >= 0 || en.contains("..")) continue;
                        java.io.File part = new java.io.File(pyDir(), en + ".part"); java.io.File out = new java.io.File(pyDir(), en);
                        try (java.io.FileOutputStream fo = new java.io.FileOutputStream(part)) { int n; while ((n = zi.read(buf)) > 0) fo.write(buf, 0, n); }
                        if (out.exists()) out.delete(); if (!part.renameTo(out)) throw new Exception("rename failed " + en); cnt++;
                    }
                }
                tmp.delete();
                packMsg(new JSONObject().put("done", true).put("files", cnt).put("sha", got).put("order", order));
            } catch (Exception e) {
                try { tmp.delete(); packMsg(new JSONObject().put("err", String.valueOf(e.getMessage()))); } catch (Exception x) { }
            } finally { pyBusy = false; }
        }).start();
    }
    void js(String code) { runOnUiThread(() -> web.evaluateJavascript(code, null)); }

    class Bridge {
        @JavascriptInterface public String pyList() {
            JSONArray a = new JSONArray(); java.io.File[] fs = pyDir().listFiles();
            if (fs != null) for (java.io.File f : fs) if (!f.getName().endsWith(".part")) a.put(f.getName() + ":" + f.length());
            return a.toString();
        }
        @JavascriptInterface public void packImport(String sha, long size) {
            packSha = sha; packSize = size;
            runOnUiThread(() -> { try { Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT); i.addCategory(Intent.CATEGORY_OPENABLE); i.setType("*/*"); i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true); startActivityForResult(i, REQ_PACK); } catch (Exception e) { } });
        }
        @JavascriptInterface public void pyDelete() { java.io.File[] fs = pyDir().listFiles(); if (fs != null) for (java.io.File f : fs) f.delete(); }
        @JavascriptInterface public void pyDownload(String json) {
            if (pyBusy) return; pyBusy = true;
            new Thread(() -> {
                String cur = "";
                try {
                    JSONArray arr = new JSONArray(json); long total = 0; for (int i = 0; i < arr.length(); i++) total += arr.getJSONObject(i).getLong("size");
                    long done = 0;
                    for (int i = 0; i < arr.length(); i++) {
                        JSONObject o = arr.getJSONObject(i); cur = o.getString("name"); String url = o.getString("url"); long size = o.getLong("size"); String sha = o.getString("sha");
                        if (cur.indexOf('/') >= 0 || cur.contains("..")) throw new Exception("bad name");
                        Uri uu = Uri.parse(url); String host = uu.getHost();
                        if (!"https".equals(uu.getScheme()) || !("cdn.jsdelivr.net".equals(host) || "files.pythonhosted.org".equals(host) || "dl-cdn.alpinelinux.org".equals(host))) throw new Exception("blocked host");
                        java.io.File out = new java.io.File(pyDir(), cur);
                        if (out.isFile() && out.length() == size) { done += size; continue; }
                        java.io.File part = new java.io.File(pyDir(), cur + ".part");
                        java.security.MessageDigest md = java.security.MessageDigest.getInstance("SHA-256");
                        long have = part.isFile() ? part.length() : 0; boolean resume = have > 0 && have < size;
                        if (!resume && part.exists()) part.delete();
                        java.net.HttpURLConnection c = (java.net.HttpURLConnection) new java.net.URL(url).openConnection(); c.setConnectTimeout(20000); c.setReadTimeout(30000); c.setInstanceFollowRedirects(true);
                        if (resume) c.setRequestProperty("Range", "bytes=" + have + "-");
                        int rc = c.getResponseCode();
                        if (resume && rc == 200) { resume = false; part.delete(); }
                        else if (resume && rc == 206) { try (java.io.InputStream pin = new java.io.FileInputStream(part)) { byte[] pb = new byte[65536]; int pn; while ((pn = pin.read(pb)) > 0) md.update(pb, 0, pn); } }
                        else if (rc != 200) { if (rc == 416) part.delete(); throw new Exception("HTTP " + rc); }
                        long got = resume ? have : 0, lastRep = 0;
                        try (java.io.InputStream in = c.getInputStream(); java.io.FileOutputStream fo = new java.io.FileOutputStream(part, resume)) {
                            byte[] buf = new byte[65536]; int n;
                            while ((n = in.read(buf)) > 0) { fo.write(buf, 0, n); md.update(buf, 0, n); got += n;
                                if (done + got - lastRep > 400000) { lastRep = done + got; js("window.__native('pydl','" + new JSONObject().put("name", cur).put("bytes", done + got).put("total", total).toString().replace("'", "") + "')"); } }
                        }
                        StringBuilder hx = new StringBuilder(); for (byte x : md.digest()) hx.append(String.format("%02x", x));
                        if (got != size || !hx.toString().equals(sha)) { if (got >= size) part.delete(); throw new Exception("checksum mismatch or incomplete"); }
                        if (!part.renameTo(out)) throw new Exception("rename failed");
                        done += size;
                    }
                    js("window.__native('pydl','" + new JSONObject().put("done", true).put("bytes", total).put("total", total).toString() + "')");
                } catch (Exception e) {
                    try { js("window.__native('pydl','" + new JSONObject().put("err", (cur + ": " + e.getMessage()).replace("'", "")).toString() + "')"); } catch (Exception x) { }
                } finally { pyBusy = false; }
            }).start();
        }
        @JavascriptInterface public void fetchText(String id, String url) {
            new Thread(() -> {
                String res;
                try {
                    Uri u = Uri.parse(url); String h = u.getHost(); String pth = u.getPath() == null ? "" : u.getPath();
                    if (!"https".equals(u.getScheme()) || !"github.com".equals(h) || !pth.startsWith("/BN-Nasser/") || !(pth.contains("/releases/download/") || pth.contains("/releases/latest/download/"))) throw new Exception("Only BN-Nasser release files can be fetched here.");
                    java.net.HttpURLConnection c = (java.net.HttpURLConnection) new java.net.URL(url).openConnection(); c.setConnectTimeout(15000); c.setReadTimeout(20000); c.setInstanceFollowRedirects(true);
                    int rc = c.getResponseCode(); if (rc != 200) throw new Exception("HTTP " + rc);
                    java.io.ByteArrayOutputStream bo = new java.io.ByteArrayOutputStream(); byte[] b = new byte[8192]; int n; try (java.io.InputStream in = c.getInputStream()) { while ((n = in.read(b)) > 0) { bo.write(b, 0, n); if (bo.size() > 2097152) throw new Exception("File too large"); } }
                    res = new JSONObject().put("id", id).put("ok", true).put("body", bo.toString("UTF-8")).toString();
                } catch (Exception e) { try { res = new JSONObject().put("id", id).put("ok", false).put("err", String.valueOf(e.getMessage())).toString(); } catch (Exception x) { res = "{}"; } }
                js("window.__native('fetchtxt'," + JSONObject.quote(res) + ")");
            }).start();
        }
        @JavascriptInterface public long freeBytes() { try { android.os.StatFs sf = new android.os.StatFs(getFilesDir().getAbsolutePath()); return sf.getAvailableBytes(); } catch (Exception e) { return -1; } }
        @JavascriptInterface public String info() {
            try {
                PackageInfo pi = getPackageManager().getPackageInfo(getPackageName(), 0);
                JSONObject o = new JSONObject();
                o.put("package", getPackageName());
                o.put("versionName", pi.versionName);
                o.put("versionCode", Build.VERSION.SDK_INT >= 28 ? pi.getLongVersionCode() : pi.versionCode);
                o.put("sdk", Build.VERSION.SDK_INT);
                o.put("model", Build.MODEL);
                o.put("hasFolder", prefs.getString("backup_tree", null) != null);
                o.put("termux", isInstalled("com.termux"));
                o.put("store", isStore());
                return o.toString();
            } catch (Exception e) { return "{}"; }
        }
        boolean isInstalled(String pkg) { try { getPackageManager().getPackageInfo(pkg, 0); return true; } catch (Exception e) { return false; } }

        @JavascriptInterface public void pickBackupFolder() {
            runOnUiThread(() -> {
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE);
                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
                startActivityForResult(i, REQ_PICK_FOLDER);
            });
        }
        DocumentFile backupDir(boolean create) {
            String t = prefs.getString("backup_tree", null);
            if (t == null) return null;
            DocumentFile root = DocumentFile.fromTreeUri(MainActivity.this, Uri.parse(t));
            if (root == null || !root.canWrite()) return null;
            DocumentFile d = root.findFile("DataLab");
            if (d == null && create) d = root.createDirectory("DataLab");
            if (d == null) return null;
            DocumentFile bk = d.findFile("backup");
            if (bk == null && create) bk = d.createDirectory("backup");
            return bk;
        }
        /** Writes UTF-8 text file into <picked folder>/DataLab/backup. Returns "ok" or an error string. */
        @JavascriptInterface public String writeBackup(String name, String content) {
            try {
                DocumentFile dir = backupDir(true);
                if (dir == null) return "no-folder";
                DocumentFile ex = dir.findFile(name);
                if (ex != null) ex.delete();
                DocumentFile f = dir.createFile("application/json", name);
                if (f == null) return "create-failed";
                try (OutputStream o = getContentResolver().openOutputStream(f.getUri(), "wt")) { o.write(content.getBytes(StandardCharsets.UTF_8)); }
                return "ok";
            } catch (Exception e) { return "error:" + e.getMessage(); }
        }
        @JavascriptInterface public String listBackups() {
            JSONArray a = new JSONArray();
            try {
                DocumentFile dir = backupDir(false);
                if (dir != null) for (DocumentFile f : dir.listFiles()) {
                    if (f.isFile() && f.getName() != null && f.getName().endsWith(".json")) {
                        JSONObject o = new JSONObject(); o.put("name", f.getName()); o.put("size", f.length()); o.put("modified", f.lastModified()); a.put(o);
                    }
                }
            } catch (Exception e) { }
            return a.toString();
        }
        @JavascriptInterface public String readBackup(String name) {
            try {
                DocumentFile dir = backupDir(false);
                if (dir == null) return null;
                DocumentFile f = dir.findFile(name);
                if (f == null) return null;
                try (InputStream in = getContentResolver().openInputStream(f.getUri())) {
                    ByteArrayOutputStream bo = new ByteArrayOutputStream(); byte[] buf = new byte[8192]; int n;
                    while ((n = in.read(buf)) > 0) bo.write(buf, 0, n);
                    return bo.toString("UTF-8");
                }
            } catch (Exception e) { return null; }
        }
        @JavascriptInterface public void deleteBackup(String name) {
            try { DocumentFile dir = backupDir(false); if (dir != null) { DocumentFile f = dir.findFile(name); if (f != null) f.delete(); } } catch (Exception e) { }
        }
        /** Save-as through the system file dialog. b64 = file bytes. Result via window.__native('exported', bool). */
        @JavascriptInterface public void exportFile(String name, String mime, String b64) {
            pendingExportB64 = b64;
            runOnUiThread(() -> {
                Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE); i.setType(mime); i.putExtra(Intent.EXTRA_TITLE, name);
                startActivityForResult(i, REQ_CREATE_DOC);
            });
        }
        // ---- secure token storage (Android Keystore AES-GCM) ----
        SecretKey key() throws Exception {
            KeyStore ks = KeyStore.getInstance("AndroidKeyStore"); ks.load(null);
            if (!ks.containsAlias("datalab_secret")) {
                KeyGenerator kg = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
                kg.init(new KeyGenParameterSpec.Builder("datalab_secret", KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                    .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).setKeySize(256).build());
                return kg.generateKey();
            }
            return (SecretKey) ks.getKey("datalab_secret", null);
        }
        @JavascriptInterface public boolean secretSet(String name, String value) {
            ghLogin = null;
            try {
                if (value == null || value.isEmpty()) { prefs.edit().remove("sec_" + name).apply(); return true; }
                Cipher c = Cipher.getInstance("AES/GCM/NoPadding"); c.init(Cipher.ENCRYPT_MODE, key());
                byte[] ct = c.doFinal(value.getBytes(StandardCharsets.UTF_8));
                prefs.edit().putString("sec_" + name, Base64.encodeToString(c.getIV(), Base64.NO_WRAP) + ":" + Base64.encodeToString(ct, Base64.NO_WRAP)).apply();
                return true;
            } catch (Exception e) { return false; }
        }
        @JavascriptInterface public boolean secretHas(String name) { return prefs.getString("sec_" + name, null) != null; }
        /** Only used by the app's own native-side calls; JS never reads the raw token back for display. */
        @JavascriptInterface public String secretGet(String name) {
            try {
                String v = prefs.getString("sec_" + name, null); if (v == null) return null;
                String[] p = v.split(":"); Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
                c.init(Cipher.DECRYPT_MODE, key(), new GCMParameterSpec(128, Base64.decode(p[0], Base64.NO_WRAP)));
                return new String(c.doFinal(Base64.decode(p[1], Base64.NO_WRAP)), StandardCharsets.UTF_8);
            } catch (Exception e) { return null; }
        }
        // ---- GitHub (native side only: the token never reaches JavaScript). Account locked to BN-Nasser. ----
        @JavascriptInterface public void ghCall(String id, String method, String path, String body) {
            new Thread(() -> {
                int code = 0; String resp = "";
                try {
                    String tok = secretGet("github");
                    if (tok == null || tok.isEmpty()) { code = -1; resp = "No token saved. Add it in Settings > GitHub."; }
                    else if (!path.startsWith("/") || path.contains("..") || path.contains("//") || !(method.equals("GET") || method.equals("POST") || method.equals("PUT"))) { code = -2; resp = "Blocked request."; }
                    else if (!(path.equals("/user") || path.startsWith("/user/repos") || path.startsWith("/repos/BN-Nasser/"))) { code = -2; resp = "Blocked: only the BN-Nasser account is allowed."; }
                    else {
                        if (!method.equals("GET") && !"BN-Nasser".equals(ghLogin)) {
                            String who = ghHttp(tok, "GET", "/user", null);
                            org.json.JSONObject o = new org.json.JSONObject(who.substring(who.indexOf('\n') + 1));
                            if (!"BN-Nasser".equalsIgnoreCase(o.optString("login"))) { throw new Exception("This token belongs to '" + o.optString("login") + "', not BN-Nasser. Nothing was changed."); }
                            ghLogin = "BN-Nasser";
                        }
                        String r = ghHttp(tok, method, path, body); code = Integer.parseInt(r.substring(0, r.indexOf('\n'))); resp = r.substring(r.indexOf('\n') + 1);
                    }
                } catch (Exception e) { code = -3; resp = String.valueOf(e.getMessage()); }
                try { final String out = new JSONObject().put("id", id).put("status", code).put("body", resp).toString(); js("window.__native('gh'," + JSONObject.quote(out) + ")"); } catch (Exception x) { }
            }).start();
        }
        // ---- In-app updater: https only, SHA-256 and signing-certificate checked before Android's own installer opens ----
        @JavascriptInterface public void updCheck(String url) { if (isStore()) return;
            new Thread(() -> {
                String res;
                try {
                    Uri u = Uri.parse(url); if (!"https".equals(u.getScheme())) throw new Exception("Update address must start with https://");
                    java.net.HttpURLConnection c = (java.net.HttpURLConnection) new java.net.URL(url).openConnection(); c.setConnectTimeout(15000); c.setReadTimeout(20000); c.setInstanceFollowRedirects(true);
                    if (c.getResponseCode() != 200) throw new Exception("HTTP " + c.getResponseCode());
                    java.io.ByteArrayOutputStream bo = new java.io.ByteArrayOutputStream(); byte[] b = new byte[4096]; int n; try (java.io.InputStream in = c.getInputStream()) { while ((n = in.read(b)) > 0 && bo.size() < 65536) bo.write(b, 0, n); }
                    res = new JSONObject().put("ok", true).put("body", bo.toString("UTF-8")).toString();
                } catch (Exception e) { try { res = new JSONObject().put("ok", false).put("err", String.valueOf(e.getMessage())).toString(); } catch (Exception x) { res = "{}"; } }
                js("window.__native('updchk'," + JSONObject.quote(res) + ")");
            }).start();
        }
        // ---- chapter PDFs: public Google Drive file (anyone with the link), fetched straight to the phone's Downloads/DataLab ----
        @JavascriptInterface public void pdfGet(String id, String fileId, String sha, String name) {
            new Thread(() -> {
                try {
                    if (fileId == null || !fileId.matches("[A-Za-z0-9_-]{10,80}")) throw new Exception("Bad file id");
                    if (name == null || !name.matches("[A-Za-z0-9._-]{3,100}\\.pdf")) throw new Exception("Bad file name");
                    java.io.File dir = new java.io.File(getCacheDir(), "pdf"); dir.mkdirs();
                    java.io.File part = new java.io.File(dir, name + ".part");
                    String url = "https://drive.usercontent.google.com/download?id=" + fileId + "&export=download&confirm=t";
                    String cookie = null; boolean ok = false; String lastErr = "";
                    for (int attempt = 0; attempt < 3 && !ok; attempt++) {
                        java.net.URL uu = new java.net.URL(url);
                        String host = uu.getHost(); if (!"https".equals(uu.getProtocol()) || !(host.equals("drive.usercontent.google.com") || host.equals("drive.google.com"))) throw new Exception("Blocked address");
                        java.net.HttpURLConnection c = (java.net.HttpURLConnection) uu.openConnection(); c.setConnectTimeout(20000); c.setReadTimeout(30000); c.setInstanceFollowRedirects(true);
                        if (cookie != null) c.setRequestProperty("Cookie", cookie);
                        int rc = c.getResponseCode(); if (rc != 200) { lastErr = "HTTP " + rc; continue; }
                        String ct = String.valueOf(c.getContentType()).toLowerCase();
                        if (ct.contains("text/html")) {
                            // Drive's "can't scan for viruses" / confirm page: read the form and repeat with its fields.
                            java.io.ByteArrayOutputStream bo = new java.io.ByteArrayOutputStream(); byte[] b = new byte[8192]; int n; try (java.io.InputStream in = c.getInputStream()) { while ((n = in.read(b)) > 0 && bo.size() < 400000) bo.write(b, 0, n); }
                            String html = bo.toString("UTF-8");
                            java.util.regex.Matcher fm = java.util.regex.Pattern.compile("<form[^>]*action=\"([^\"]+)\"").matcher(html);
                            if (!fm.find()) { lastErr = "Drive returned a page instead of the file (the file may not be shared as anyone with the link)"; break; }
                            StringBuilder q = new StringBuilder(); java.util.regex.Matcher im = java.util.regex.Pattern.compile("<input[^>]*type=\"hidden\"[^>]*name=\"([^\"]+)\"[^>]*value=\"([^\"]*)\"").matcher(html);
                            while (im.find()) { if (q.length() > 0) q.append('&'); q.append(java.net.URLEncoder.encode(im.group(1), "UTF-8")).append('=').append(java.net.URLEncoder.encode(im.group(2).replace("&amp;", "&"), "UTF-8")); }
                            String act = fm.group(1).replace("&amp;", "&"); url = act + (act.contains("?") ? "&" : "?") + q;
                            java.util.List<String> ck = c.getHeaderFields().get("Set-Cookie"); if (ck != null && !ck.isEmpty()) { StringBuilder cs = new StringBuilder(); for (String x : ck) { if (cs.length() > 0) cs.append("; "); cs.append(x.split(";")[0]); } cookie = cs.toString(); }
                            continue;
                        }
                        long total = c.getContentLengthLong(), got = 0, last = 0;
                        try (java.io.InputStream in = c.getInputStream(); java.io.FileOutputStream fo = new java.io.FileOutputStream(part)) {
                            byte[] b = new byte[65536]; int n; while ((n = in.read(b)) > 0) { fo.write(b, 0, n); got += n; if (got - last > 300000) { last = got; js("window.__native('pdfget'," + JSONObject.quote(new JSONObject().put("id", id).put("bytes", got).put("total", total).toString()) + ")"); } }
                        }
                        ok = true;
                    }
                    if (!ok) throw new Exception(lastErr.isEmpty() ? "Could not download the file" : lastErr);
                    byte[] head = new byte[5]; try (java.io.FileInputStream fi = new java.io.FileInputStream(part)) { fi.read(head); }
                    if (!new String(head, "ISO-8859-1").startsWith("%PDF")) { part.delete(); throw new Exception("The downloaded file is not a PDF. Discarded."); }
                    if (!sha256Of(part).equalsIgnoreCase(sha)) { part.delete(); throw new Exception("Checksum does not match. Download discarded."); }
                    android.content.ContentValues cv = new android.content.ContentValues();
                    cv.put(android.provider.MediaStore.Downloads.DISPLAY_NAME, name); cv.put(android.provider.MediaStore.Downloads.MIME_TYPE, "application/pdf"); cv.put(android.provider.MediaStore.Downloads.RELATIVE_PATH, "Download/DataLab");
                    Uri existing = null; try (android.database.Cursor cu = getContentResolver().query(android.provider.MediaStore.Downloads.EXTERNAL_CONTENT_URI, new String[]{android.provider.MediaStore.Downloads._ID}, android.provider.MediaStore.Downloads.DISPLAY_NAME + "=? AND " + android.provider.MediaStore.Downloads.RELATIVE_PATH + " LIKE ?", new String[]{name, "Download/DataLab%"}, null)) { if (cu != null && cu.moveToFirst()) existing = android.content.ContentUris.withAppendedId(android.provider.MediaStore.Downloads.EXTERNAL_CONTENT_URI, cu.getLong(0)); }
                    if (existing != null) getContentResolver().delete(existing, null, null);
                    Uri dst = getContentResolver().insert(android.provider.MediaStore.Downloads.EXTERNAL_CONTENT_URI, cv); if (dst == null) throw new Exception("Could not create the file in Downloads");
                    try (java.io.InputStream in = new java.io.FileInputStream(part); OutputStream out = getContentResolver().openOutputStream(dst)) { byte[] b = new byte[65536]; int n; while ((n = in.read(b)) > 0) out.write(b, 0, n); }
                    part.delete();
                    js("window.__native('pdfget'," + JSONObject.quote(new JSONObject().put("id", id).put("done", true).put("uri", dst.toString()).put("path", "Download/DataLab/" + name).toString()) + ")");
                } catch (Exception e) { try { js("window.__native('pdfget'," + JSONObject.quote(new JSONObject().put("id", id).put("err", String.valueOf(e.getMessage())).toString()) + ")"); } catch (Exception x) { } }
            }).start();
        }
        @JavascriptInterface public boolean pdfOpen(String uri) {
            try { Uri u = Uri.parse(uri); if (!"content".equals(u.getScheme())) return false; Intent i = new Intent(Intent.ACTION_VIEW).setDataAndType(u, "application/pdf").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK); startActivity(i); return true; } catch (Exception e) { return false; }
        }
        @JavascriptInterface public void updInstall(String url, String sha, long versionCode) { if (isStore()) return;
            new Thread(() -> {
                try {
                    Uri u = Uri.parse(url); if (!"https".equals(u.getScheme())) throw new Exception("Update address must start with https://");
                    if (Build.VERSION.SDK_INT >= 26 && !getPackageManager().canRequestPackageInstalls()) {
                        js("window.__native('updinst'," + JSONObject.quote(new JSONObject().put("needperm", true).toString()) + ")");
                        runOnUiThread(() -> { try { startActivity(new Intent(android.provider.Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName()))); } catch (Exception e) { } });
                        return;
                    }
                    java.io.File dir = updDir();
                    final String fname = "DataLab-" + versionCode + ".apk";
                    java.io.File apk = new java.io.File(dir, fname);
                    boolean reused = false;
                    if (apk.exists() && sha256Of(apk).equalsIgnoreCase(sha)) reused = true;
                    else {
                        java.io.File[] old = dir.listFiles(); if (old != null) for (java.io.File f : old) f.delete();
                        java.io.File part = new java.io.File(dir, fname + ".part");
                        java.net.HttpURLConnection c = (java.net.HttpURLConnection) new java.net.URL(url).openConnection(); c.setConnectTimeout(20000); c.setReadTimeout(30000); c.setInstanceFollowRedirects(true);
                        if (c.getResponseCode() != 200) throw new Exception("HTTP " + c.getResponseCode());
                        long total = c.getContentLengthLong(); long got = 0, last = 0;
                        try (java.io.InputStream in = c.getInputStream(); java.io.FileOutputStream fo = new java.io.FileOutputStream(part)) {
                            byte[] b = new byte[65536]; int n; while ((n = in.read(b)) > 0) { fo.write(b, 0, n); got += n; if (got - last > 500000) { last = got; js("window.__native('updinst'," + JSONObject.quote(new JSONObject().put("bytes", got).put("total", total).toString()) + ")"); } }
                        }
                        if (!sha256Of(part).equalsIgnoreCase(sha)) { part.delete(); throw new Exception("Checksum does not match. Download discarded."); }
                        if (!part.renameTo(apk)) throw new Exception("Could not store the downloaded file.");
                    }
                    PackageInfo cur = getPackageManager().getPackageInfo(getPackageName(), PackageManager.GET_SIGNING_CERTIFICATES);
                    PackageInfo nw = getPackageManager().getPackageArchiveInfo(apk.getAbsolutePath(), PackageManager.GET_SIGNING_CERTIFICATES);
                    if (nw == null || !getPackageName().equals(nw.packageName)) { apk.delete(); throw new Exception("This file is not a DataLab APK. Discarded."); }
                    long nvc = Build.VERSION.SDK_INT >= 28 ? nw.getLongVersionCode() : nw.versionCode, cvc = Build.VERSION.SDK_INT >= 28 ? cur.getLongVersionCode() : cur.versionCode;
                    if (nvc <= cvc) { apk.delete(); throw new Exception("The file is not newer than the installed app."); }
                    java.util.Set<String> a = new java.util.HashSet<>(), bb = new java.util.HashSet<>();
                    for (android.content.pm.Signature sg : cur.signingInfo.getApkContentsSigners()) a.add(Base64.encodeToString(sg.toByteArray(), Base64.NO_WRAP));
                    if (nw.signingInfo == null) { apk.delete(); throw new Exception("File is not signed. Discarded."); }
                    for (android.content.pm.Signature sg : nw.signingInfo.getApkContentsSigners()) bb.add(Base64.encodeToString(sg.toByteArray(), Base64.NO_WRAP));
                    if (!a.equals(bb)) { apk.delete(); throw new Exception("Signed with a different key than the installed app. Discarded."); }
                    prefs.edit().putString("pending_apk", fname).putLong("pending_vc", nvc).apply();
                    String saved = saveApkToFolder(apk, nvc);
                    boolean launched = false;
                    if (resumed) { final java.io.File fa = apk; runOnUiThread(() -> { try { launchInstaller(fa); } catch (Exception e) { } }); launched = true; }
                    else prefs.edit().putBoolean("auto_install", true).apply();
                    JSONObject r = new JSONObject().put("done", true).put("launched", launched).put("reused", reused).put("hasFolder", prefs.getString("apk_tree", null) != null);
                    if (saved != null) r.put("saved", saved);
                    js("window.__native('updinst'," + JSONObject.quote(r.toString()) + ")");
                } catch (Exception e) { try { js("window.__native('updinst'," + JSONObject.quote(new JSONObject().put("err", String.valueOf(e.getMessage())).toString()) + ")"); } catch (Exception x) { } }
            }).start();
        }
        @JavascriptInterface public String updInfo() {
            try {
                JSONObject o = new JSONObject(); java.io.File f = pendingApk();
                if (f != null && apkIsNewer(f)) { o.put("have", true).put("name", f.getName()).put("size", f.length()).put("vc", prefs.getLong("pending_vc", 0)); }
                else o.put("have", false);
                String t = prefs.getString("apk_tree", null);
                if (t != null) { DocumentFile d = DocumentFile.fromTreeUri(MainActivity.this, Uri.parse(t)); o.put("folder", d != null && d.getName() != null ? d.getName() : "chosen folder"); }
                return o.toString();
            } catch (Exception e) { return "{}"; }
        }
        @JavascriptInterface public boolean updOpenInstaller() { if (isStore()) return false;
            try { java.io.File f = pendingApk(); if (f == null || !apkIsNewer(f)) return false;
                if (Build.VERSION.SDK_INT >= 26 && !getPackageManager().canRequestPackageInstalls()) { runOnUiThread(() -> { try { startActivity(new Intent(android.provider.Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName()))); } catch (Exception e) { } }); return true; }
                runOnUiThread(() -> { try { launchInstaller(f); } catch (Exception e) { } }); return true; } catch (Exception e) { return false; }
        }
        @JavascriptInterface public void updPickFolder() {
            runOnUiThread(() -> {
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE);
                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
                startActivityForResult(i, REQ_PICK_APKDIR);
            });
        }
        @JavascriptInterface public boolean updOpenFolder() {
            try {
                String t = prefs.getString("apk_tree", null);
                if (t != null) {
                    Uri tree = Uri.parse(t); Uri doc = android.provider.DocumentsContract.buildDocumentUriUsingTree(tree, android.provider.DocumentsContract.getTreeDocumentId(tree));
                    Intent i = new Intent(Intent.ACTION_VIEW); i.setDataAndType(doc, android.provider.DocumentsContract.Document.MIME_TYPE_DIR); i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                    try { startActivity(i); return true; } catch (Exception e) { }
                }
                startActivity(new Intent(android.app.DownloadManager.ACTION_VIEW_DOWNLOADS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); return true;
            } catch (Exception e) { return false; }
        }
        /** Deletes old DataLab-N.apk files (app cache copy and chosen folder), keeping the newest N. */
        @JavascriptInterface public String updDeleteOld() {
            try {
                long newest = 0; int deleted = 0;
                java.util.regex.Pattern p = java.util.regex.Pattern.compile("^DataLab-(\\d+)\\.apk$");
                java.io.File[] fs = updDir().listFiles();
                java.util.List<DocumentFile> docs = new java.util.ArrayList<>();
                String t = prefs.getString("apk_tree", null);
                if (t != null) { DocumentFile d = DocumentFile.fromTreeUri(MainActivity.this, Uri.parse(t)); if (d != null) for (DocumentFile x : d.listFiles()) docs.add(x); }
                if (fs != null) for (java.io.File f : fs) { java.util.regex.Matcher m = p.matcher(f.getName()); if (m.matches()) newest = Math.max(newest, Long.parseLong(m.group(1))); }
                for (DocumentFile x : docs) { String n = x.getName(); if (n == null) continue; java.util.regex.Matcher m = p.matcher(n); if (m.matches()) newest = Math.max(newest, Long.parseLong(m.group(1))); }
                if (fs != null) for (java.io.File f : fs) { java.util.regex.Matcher m = p.matcher(f.getName()); if ((m.matches() && Long.parseLong(m.group(1)) < newest) || f.getName().endsWith(".part")) { if (f.delete()) deleted++; } }
                for (DocumentFile x : docs) { String n = x.getName(); if (n == null) continue; java.util.regex.Matcher m = p.matcher(n); if (m.matches() && Long.parseLong(m.group(1)) < newest) { if (x.delete()) deleted++; } }
                return new JSONObject().put("deleted", deleted).put("keptVc", newest).toString();
            } catch (Exception e) { return "{\"err\":" + JSONObject.quote(String.valueOf(e.getMessage())) + "}"; }
        }
        // ---- Termux and misc ----
        @JavascriptInterface public void copyText(String label, String text) {
            ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
            cm.setPrimaryClip(ClipData.newPlainText(label, text));
        }
        @JavascriptInterface public boolean openTermux() {
            Intent i = getPackageManager().getLaunchIntentForPackage("com.termux");
            if (i == null) return false; startActivity(i); return true;
        }
        // ---- DataLab Terminal companion (second app, same signing key) ----
        @JavascriptInterface public long termVersion() {
            try { PackageInfo pi = getPackageManager().getPackageInfo("com.datalab.terminal", 0); return Build.VERSION.SDK_INT >= 28 ? pi.getLongVersionCode() : pi.versionCode; } catch (Exception e) { return 0; }
        }
        @JavascriptInterface public boolean openTerminal(String cmd) {
            try {
                Intent i = getPackageManager().getLaunchIntentForPackage("com.datalab.terminal");
                if (i == null) return false;
                if (cmd != null && cmd.length() > 0 && cmd.length() < 2000) i.putExtra("cmd", cmd);
                i.addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
                startActivity(i); return true;
            } catch (Exception e) { return false; }
        }
        @JavascriptInterface public boolean openTerminalIn(String distro, String cmd) {
            try {
                Intent i = getPackageManager().getLaunchIntentForPackage("com.datalab.terminal");
                if (i == null) return false;
                if ("ubuntu".equals(distro) || "alpine".equals(distro)) i.putExtra("distro", distro);
                if (cmd != null && cmd.length() > 0 && cmd.length() < 2000) i.putExtra("cmd", cmd);
                i.addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
                startActivity(i); return true;
            } catch (Exception e) { return false; }
        }
        @JavascriptInterface public void termInstall(String url, String sha) { if (isStore()) return;
            new Thread(() -> {
                try {
                    Uri u = Uri.parse(url); String h = u.getHost(); String pth = u.getPath() == null ? "" : u.getPath();
                    if (!"https".equals(u.getScheme()) || !"github.com".equals(h) || !pth.startsWith("/BN-Nasser/") || !pth.contains("/releases/download/")) throw new Exception("Only BN-Nasser release files can be installed.");
                    if (Build.VERSION.SDK_INT >= 26 && !getPackageManager().canRequestPackageInstalls()) {
                        js("window.__native('terminst'," + JSONObject.quote(new JSONObject().put("needperm", true).toString()) + ")");
                        runOnUiThread(() -> { try { startActivity(new Intent(android.provider.Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName()))); } catch (Exception e) { } });
                        return;
                    }
                    java.io.File dir = new java.io.File(updDir(), "term"); dir.mkdirs();
                    java.io.File apk = new java.io.File(dir, "terminal.apk"); java.io.File part = new java.io.File(dir, "terminal.part"); part.delete();
                    boolean reused = apk.exists() && sha256Of(apk).equalsIgnoreCase(sha);
                    if (!reused) {
                        apk.delete();
                        java.net.HttpURLConnection c = (java.net.HttpURLConnection) new java.net.URL(url).openConnection(); c.setConnectTimeout(20000); c.setReadTimeout(30000); c.setInstanceFollowRedirects(true);
                        if (c.getResponseCode() != 200) throw new Exception("HTTP " + c.getResponseCode());
                        long total = c.getContentLengthLong(); long got = 0, last = 0;
                        try (java.io.InputStream in = c.getInputStream(); java.io.FileOutputStream fo = new java.io.FileOutputStream(part)) {
                            byte[] b = new byte[65536]; int n; while ((n = in.read(b)) > 0) { fo.write(b, 0, n); got += n; if (got - last > 1000000) { last = got; js("window.__native('terminst'," + JSONObject.quote(new JSONObject().put("bytes", got).put("total", total).toString()) + ")"); } }
                        }
                        if (!sha256Of(part).equalsIgnoreCase(sha)) { part.delete(); throw new Exception("Checksum does not match. Download discarded."); }
                        if (!part.renameTo(apk)) throw new Exception("Could not save the download.");
                    }
                    PackageInfo cur = getPackageManager().getPackageInfo(getPackageName(), PackageManager.GET_SIGNING_CERTIFICATES);
                    PackageInfo nw = getPackageManager().getPackageArchiveInfo(apk.getAbsolutePath(), PackageManager.GET_SIGNING_CERTIFICATES);
                    if (nw == null || !"com.datalab.terminal".equals(nw.packageName)) { apk.delete(); throw new Exception("This file is not the DataLab Terminal app. Discarded."); }
                    java.util.Set<String> a = new java.util.HashSet<>(), bb = new java.util.HashSet<>();
                    for (android.content.pm.Signature sg : cur.signingInfo.getApkContentsSigners()) a.add(Base64.encodeToString(sg.toByteArray(), Base64.NO_WRAP));
                    if (nw.signingInfo == null) { apk.delete(); throw new Exception("File is not signed. Discarded."); }
                    for (android.content.pm.Signature sg : nw.signingInfo.getApkContentsSigners()) bb.add(Base64.encodeToString(sg.toByteArray(), Base64.NO_WRAP));
                    if (!a.equals(bb)) { apk.delete(); throw new Exception("Signed with a different key than DataLab. Discarded."); }
                    boolean launched = false;
                    if (resumed) { final java.io.File fa = apk; runOnUiThread(() -> { try { launchInstaller(fa); } catch (Exception e) { } }); launched = true; }
                    else prefs.edit().putBoolean("auto_install_term", true).apply();
                    js("window.__native('terminst'," + JSONObject.quote(new JSONObject().put("done", true).put("launched", launched).put("reused", reused).toString()) + ")");
                } catch (Exception e) { try { js("window.__native('terminst'," + JSONObject.quote(new JSONObject().put("err", String.valueOf(e.getMessage())).toString()) + ")"); } catch (Exception x) { } }
            }).start();
        }
        /** true if a verified terminal APK newer than the installed terminal is on disk. */
        @JavascriptInterface public boolean termHavePending() { return termPending() != null; }
        @JavascriptInterface public boolean termOpenInstaller() { if (isStore()) return false;
            try { final java.io.File f = termPending(); if (f == null) return false; runOnUiThread(() -> { try { launchInstaller(f); } catch (Exception e) { } }); return true; } catch (Exception e) { return false; }
        }
        @JavascriptInterface public void openJupyter(String url) {
            Intent i = new Intent(MainActivity.this, JupyterActivity.class); i.putExtra("url", url); startActivity(i);
        }
        @JavascriptInterface public void openUrl(String url) {
            try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (Exception e) { }
        }
        @JavascriptInterface public void openBatterySettings() {
            try { startActivity(new Intent(android.provider.Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)); } catch (Exception e) { }
        }
        @JavascriptInterface public void openDevSettings() {
            try { startActivity(new Intent(android.provider.Settings.ACTION_APPLICATION_DEVELOPMENT_SETTINGS)); } catch (Exception e) { }
        }
    }
}
