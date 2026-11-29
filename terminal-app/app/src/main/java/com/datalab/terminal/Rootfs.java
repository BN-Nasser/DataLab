package com.datalab.terminal;

import android.content.Context;
import android.system.Os;
import java.io.*;
import java.util.zip.GZIPInputStream;

/** Unpacks the bundled Alpine rootfs and the bundled .apk packages (plain tar.gz) with no network. */
public class Rootfs {
    public interface Progress { void on(String msg); }

    public static File dir(Context c) { return new File(c.getFilesDir(), "rootfs"); }
    public static File dirOf(Context c, String d) { return "ubuntu".equals(d) ? new File(c.getFilesDir(), "rootfs-ubuntu") : dir(c); }
    public static File ubuntuMarker(Context c) { return new File(c.getFilesDir(), "ubuntu.ok"); }
    public static org.json.JSONObject ubuntuInfo(Context c) throws Exception {
        try (InputStream in = c.getAssets().open("ubuntu.json")) { ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[4096]; int n; while ((n = in.read(b)) > 0) o.write(b, 0, n); return new org.json.JSONObject(o.toString("UTF-8")); }
    }
    public static boolean ubuntuReady(Context c) {
        try { return ubuntuMarker(c).exists() && readAll(ubuntuMarker(c)).trim().equals(ubuntuInfo(c).getString("sha256")) && new File(dirOf(c, "ubuntu"), "bin/bash").exists(); } catch (Exception e) { return false; }
    }
    /** Downloads the official Ubuntu Base tarball (sha256 pinned in the signed APK), unpacks it next to Alpine. Needs the internet once. */
    public static void installUbuntu(Context c, Progress p) throws Exception {
        org.json.JSONObject o = ubuntuInfo(c);
        String sha = o.getString("sha256");
        File dl = new File(c.getFilesDir(), "packs"); dl.mkdirs();
        File f = new File(dl, "ubuntu.tar.gz");
        if (!(f.exists() && sha256(f).equals(sha))) {
            File part = new File(dl, "ubuntu.part"); part.delete();
            java.net.HttpURLConnection h = (java.net.HttpURLConnection) new java.net.URL(o.getString("url")).openConnection();
            h.setConnectTimeout(20000); h.setReadTimeout(30000); h.setInstanceFollowRedirects(true);
            if (h.getResponseCode() != 200) throw new IOException("Ubuntu download failed: HTTP " + h.getResponseCode());
            long total = h.getContentLengthLong();
            try (InputStream in = h.getInputStream(); FileOutputStream out = new FileOutputStream(part)) {
                byte[] b = new byte[1 << 16]; int n; long got = 0, last = 0;
                while ((n = in.read(b)) > 0) { out.write(b, 0, n); got += n; if (got - last > 262144) { last = got; p.on("Downloading Ubuntu" + (total > 0 ? ": " + (got * 100 / total) + "%" : ": " + (got >> 20) + " MB")); } }
            }
            if (!sha256(part).equals(sha)) { part.delete(); throw new IOException("Ubuntu download failed the integrity check"); }
            f.delete(); part.renameTo(f);
        }
        File root = dirOf(c, "ubuntu");
        deleteRec(root); root.mkdirs();
        p.on("Unpacking Ubuntu");
        try (InputStream in = new FileInputStream(f)) { untar(in, root, false); }
        p.on("Configuring Ubuntu");
        for (String n : new String[]{"etc/resolv.conf", "etc/hosts", "etc/shells", "root/.bashrc", "root/.profile"}) deleteRec(new File(root, n));
        writeFile(new File(root, "etc/resolv.conf"), "nameserver 8.8.8.8\nnameserver 1.1.1.1\n", 0644);
        writeFile(new File(root, "etc/hosts"), "127.0.0.1 localhost\n::1 localhost\n", 0644);
        writeFile(new File(root, "etc/shells"), "/bin/sh\n/bin/bash\n", 0644);
        writeFile(new File(root, "etc/apt/apt.conf.d/99datalab"), "APT::Sandbox::User \"root\";\nAcquire::Retries \"3\";\nDpkg::Options:: \"--force-unsafe-io\";\n", 0644);
        writeFile(new File(root, "root/.bashrc"),
            "export PS1='\\[\\e[1;38;5;81m\\]\\u\\[\\e[0m\\]@\\[\\e[1;38;5;114m\\]datalab\\[\\e[0m\\] \\[\\e[38;5;179m\\]\\w\\[\\e[0m\\] \\$ '\n" +
            "alias ls='ls --color=auto'\nalias ll='ls -lah --color=auto'\nalias grep='grep --color=auto'\nexport LANG=C.UTF-8\nHISTCONTROL=ignoredups; HISTSIZE=5000\n", 0644);
        writeFile(new File(root, "root/.profile"), "[ -f ~/.bashrc ] && . ~/.bashrc\n", 0644);
        writeFile(new File(root, "root/README.txt"), "Ubuntu 24.04 Base (arm64) under proot. Run: apt update && apt install python3 nano git. Needs internet for apt.\n", 0644);
        new File(root, "tmp").mkdirs(); new File(root, "root").mkdirs();
        writeFile(ubuntuMarker(c), sha + "\n", 0644);
        f.delete();
    }

    public static File marker(Context c) { return new File(c.getFilesDir(), "rootfs.ok"); }
    public static final String VERSION = "1";

    public static boolean ready(Context c) {
        File m = marker(c);
        try { return m.exists() && VERSION.equals(readAll(m).trim()); } catch (Exception e) { return false; }
    }

    static String readAll(File f) throws IOException {
        try (FileInputStream in = new FileInputStream(f)) { ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[4096]; int n; while ((n = in.read(b)) > 0) o.write(b, 0, n); return o.toString("UTF-8"); }
    }

    public static void install(Context c, Progress p) throws Exception {
        File root = dir(c);
        deleteRec(root);
        root.mkdirs();
        p.on("Unpacking Linux base");
        try (InputStream in = c.getAssets().open("rootfs.bin")) { untar(in, root, false); }
        String[] pk = c.getAssets().list("pkgs");
        java.util.Arrays.sort(pk);
        int i = 0;
        for (String n : pk) {
            i++;
            p.on("Installing packages " + i + "/" + pk.length);
            try (InputStream in = c.getAssets().open("pkgs/" + n)) { untar(in, root, true); }
        }
        p.on("Configuring");
        writeFile(new File(root, "etc/resolv.conf"), "nameserver 8.8.8.8\nnameserver 1.1.1.1\n", 0644);
        writeFile(new File(root, "etc/shells"), "/bin/sh\n/bin/ash\n/bin/bash\n/bin/zsh\n/usr/bin/fish\n", 0644);
        writeFile(new File(root, "etc/hosts"), "127.0.0.1 localhost\n::1 localhost\n", 0644);
        writeFile(new File(root, "etc/profile.d/datalab.sh"), "export LANG=C.UTF-8\nexport PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin\n", 0644);
        writeFile(new File(root, "root/.bashrc"),
            "export PS1='\\[\\e[1;38;5;81m\\]\\u\\[\\e[0m\\]@\\[\\e[1;38;5;114m\\]datalab\\[\\e[0m\\] \\[\\e[38;5;179m\\]\\w\\[\\e[0m\\] \\$ '\n" +
            "alias ls='ls --color=auto'\nalias ll='ls -lah --color=auto'\nalias grep='grep --color=auto'\nalias py=python3\nexport EDITOR=nano\n" +
            "HISTCONTROL=ignoredups; HISTSIZE=5000\nbind 'set show-all-if-ambiguous on' 2>/dev/null\n", 0644);
        writeFile(new File(root, "root/.bash_profile"), "[ -f ~/.bashrc ] && . ~/.bashrc\n", 0644);
        writeFile(new File(root, "root/.zshrc"),
            "autoload -Uz compinit && compinit -u\nautoload -Uz colors && colors\nsetopt prompt_subst hist_ignore_dups share_history\nHISTFILE=~/.zsh_history; HISTSIZE=5000; SAVEHIST=5000\n" +
            "PROMPT='%F{81}%n%f@%F{114}datalab%f %F{179}%~%f %# '\nalias ls='ls --color=auto'; alias ll='ls -lah --color=auto'; alias py=python3\nexport EDITOR=nano\n" +
            "zstyle ':completion:*' menu select\n" +
            "[ -f /usr/share/zsh/plugins/zsh-autosuggestions/zsh-autosuggestions.zsh ] && source /usr/share/zsh/plugins/zsh-autosuggestions/zsh-autosuggestions.zsh\n" +
            "[ -f /usr/share/zsh/plugins/zsh-syntax-highlighting/zsh-syntax-highlighting.zsh ] && source /usr/share/zsh/plugins/zsh-syntax-highlighting/zsh-syntax-highlighting.zsh\n", 0644);
        writeFile(new File(root, "root/.config/fish/config.fish"),
            "set -g fish_greeting\nfunction fish_prompt\n  set_color 5fd7ff; printf '%s' $USER; set_color normal; printf '@'; set_color 87d787; printf 'datalab '; set_color d7af5f; printf '%s' (prompt_pwd); set_color normal; printf ' > '\nend\n" +
            "alias ll='ls -lah'\nalias py=python3\nset -gx EDITOR nano\n", 0644);
        writeFile(new File(root, "root/README.txt"),
            "DataLab Terminal beta. Alpine Linux (aarch64) under proot. Shells: bash, zsh, fish. Python 3, pip, numpy, pandas and git come from a one-time download on first launch (needs internet once). After that everything works offline except pip install and git clone.\n", 0644);
        new File(root, "tmp").mkdirs(); new File(root, "root").mkdirs();
        writeFile(marker(c), VERSION + "\n", 0644);
    }


    // ---- optional packs (python, numpy, pandas, git): downloaded once from the BN-Nasser release, sha256 pinned inside the signed APK ----
    public static org.json.JSONArray packList(Context c) throws Exception {
        try (InputStream in = c.getAssets().open("packs.json")) { ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[4096]; int n; while ((n = in.read(b)) > 0) o.write(b, 0, n); return new org.json.JSONArray(o.toString("UTF-8")); }
    }
    static File packOk(Context c, String name) { return new File(c.getFilesDir(), "packs/" + name + ".ok"); }
    public static boolean packDone(Context c, org.json.JSONObject p) {
        try { return packOk(c, p.getString("name")).exists() && readAll(packOk(c, p.getString("name"))).trim().equals(p.getString("sha256")); } catch (Exception e) { return false; }
    }
    public static boolean allPacksDone(Context c) {
        try { org.json.JSONArray a = packList(c); for (int i = 0; i < a.length(); i++) if (!packDone(c, a.getJSONObject(i))) return false; return true; } catch (Exception e) { return false; }
    }
    static String sha256(File f) throws Exception {
        java.security.MessageDigest d = java.security.MessageDigest.getInstance("SHA-256");
        try (FileInputStream in = new FileInputStream(f)) { byte[] b = new byte[1 << 16]; int n; while ((n = in.read(b)) > 0) d.update(b, 0, n); }
        StringBuilder sb = new StringBuilder(); for (byte x : d.digest()) sb.append(String.format("%02x", x)); return sb.toString();
    }
    /** Downloads (or reuses) each missing pack, verifies sha256, installs. Throws on network or hash failure; base shell keeps working. */
    public static void installPacks(Context c, Progress p) throws Exception {
        org.json.JSONArray a = packList(c);
        File dir = new File(c.getFilesDir(), "packs"); dir.mkdirs();
        File root = dir(c);
        for (int i = 0; i < a.length(); i++) {
            org.json.JSONObject o = a.getJSONObject(i);
            if (packDone(c, o)) continue;
            String name = o.getString("name"), sha = o.getString("sha256"); long size = o.getLong("size");
            File f = new File(dir, "pack-" + name + ".tar");
            String lbl = o.optString("title", name) + " (" + (size / 1048576) + " MB)";
            if (!(f.exists() && f.length() == size && sha256(f).equals(sha))) {
                File part = new File(dir, "pack-" + name + ".part"); part.delete();
                java.net.HttpURLConnection h = (java.net.HttpURLConnection) new java.net.URL(o.getString("url")).openConnection();
                h.setConnectTimeout(20000); h.setReadTimeout(30000); h.setInstanceFollowRedirects(true);
                try (InputStream in = h.getInputStream(); FileOutputStream out = new FileOutputStream(part)) {
                    byte[] b = new byte[1 << 16]; int n; long got = 0, last = 0;
                    while ((n = in.read(b)) > 0) { out.write(b, 0, n); got += n; if (got - last > 262144) { last = got; p.on("Downloading " + lbl + ": " + (got * 100 / size) + "%"); } }
                }
                if (part.length() != size || !sha256(part).equals(sha)) { part.delete(); throw new IOException("Downloaded file for " + name + " failed the integrity check"); }
                f.delete(); part.renameTo(f);
            }
            p.on("Installing " + lbl);
            installPackTar(f, root);
            writeFile(packOk(c, name), sha + "\n", 0644);
            f.delete();
        }
    }
    /** pack = plain ustar tar whose entries are Alpine .apk files */
    static void installPackTar(File tar, File root) throws Exception {
        try (InputStream in = new BufferedInputStream(new FileInputStream(tar), 1 << 16)) {
            byte[] h = new byte[512];
            while (readFull(in, h, 512)) {
                boolean zero = true; for (int i = 0; i < 512; i++) if (h[i] != 0) { zero = false; break; }
                if (zero) break;
                String name = str(h, 0, 100); long size = octal(h, 124, 12); char type = (char) h[156];
                if ((type == '0' || type == 0) && name.endsWith(".apk")) {
                    File tmp = new File(tar.getParentFile(), "cur.apk");
                    try (FileOutputStream fo = new FileOutputStream(tmp)) { byte[] b = new byte[1 << 16]; long left = size; while (left > 0) { int k = in.read(b, 0, (int) Math.min(b.length, left)); if (k < 0) throw new IOException("short pack"); fo.write(b, 0, k); left -= k; } }
                    skipPad(in, size);
                    try (InputStream ai = new FileInputStream(tmp)) { untar(ai, root, true); }
                    tmp.delete();
                } else { skipN(in, size); skipPad(in, size); }
            }
        }
    }

    public static void writeFile(File f, String s, int mode) throws Exception {
        f.getParentFile().mkdirs();
        try (FileOutputStream o = new FileOutputStream(f)) { o.write(s.getBytes("UTF-8")); }
        Os.chmod(f.getAbsolutePath(), mode);
    }

    static void deleteRec(File f) {
        try { if (f.exists() && !java.nio.file.Files.isSymbolicLink(f.toPath()) && f.isDirectory()) { File[] l = f.listFiles(); if (l != null) for (File x : l) deleteRec(x); } f.delete(); } catch (Exception e) { }
    }

    static long octal(byte[] b, int off, int len) {
        long v = 0; int i = off; int end = off + len;
        while (i < end && (b[i] == ' ' || b[i] == 0)) i++;
        for (; i < end && b[i] >= '0' && b[i] <= '7'; i++) v = v * 8 + (b[i] - '0');
        return v;
    }
    static String str(byte[] b, int off, int len) {
        int e = off; while (e < off + len && b[e] != 0) e++;
        try { return new String(b, off, e - off, "UTF-8"); } catch (Exception x) { return ""; }
    }
    static boolean readFull(InputStream in, byte[] b, int n) throws IOException {
        int r = 0; while (r < n) { int k = in.read(b, r, n - r); if (k < 0) return r > 0 ? true : false; r += k; } return true;
    }

    /** Minimal tar reader: files, dirs, symlinks, hardlinks, GNU long names, pax paths. skipDot = skip .PKGINFO/.SIGN style entries of .apk. */
    static void untar(InputStream raw, File root, boolean skipDot) throws Exception {
        InputStream in = new GZIPInputStream(new BufferedInputStream(raw, 1 << 16), 1 << 16);
        byte[] h = new byte[512];
        String longName = null, longLink = null;
        String rootPath = root.getCanonicalPath();
        while (true) {
            if (!readFull(in, h, 512)) break;
            boolean zero = true; for (int i = 0; i < 512; i++) if (h[i] != 0) { zero = false; break; }
            if (zero) { // may be followed by more gzip members (apk has 3); keep reading
                continue;
            }
            String name = str(h, 0, 100);
            String prefix = str(h, 345, 155);
            if (prefix.length() > 0 && h[257] == 'u') name = prefix + "/" + name;
            long size = octal(h, 124, 12);
            int mode = (int) octal(h, 100, 8);
            char type = (char) h[156];
            String link = str(h, 157, 100);
            if (type == 'L') { byte[] d = new byte[(int) size]; readFull(in, d, (int) size); longName = str(d, 0, d.length); skipPad(in, size); continue; }
            if (type == 'K') { byte[] d = new byte[(int) size]; readFull(in, d, (int) size); longLink = str(d, 0, d.length); skipPad(in, size); continue; }
            if (type == 'x' || type == 'g') {
                byte[] d = new byte[(int) size]; readFull(in, d, (int) size); skipPad(in, size);
                String s = new String(d, "UTF-8");
                for (String ln : s.split("\n")) { int sp = ln.indexOf(' '); int eq = ln.indexOf('=');
                    if (sp > 0 && eq > sp) { String k = ln.substring(sp + 1, eq), v = ln.substring(eq + 1); if (k.equals("path")) longName = v; else if (k.equals("linkpath")) longLink = v; } }
                continue;
            }
            if (longName != null) { name = longName; longName = null; }
            if (longLink != null) { link = longLink; longLink = null; }
            while (name.startsWith("./")) name = name.substring(2);
            while (name.startsWith("/")) name = name.substring(1);
            boolean skip = name.isEmpty() || (skipDot && name.startsWith("."));
            File out = new File(root, name);
            if (!skip && !out.getCanonicalPath().startsWith(rootPath)) skip = true;
            if (type == '5') {
                if (!skip) { out.mkdirs(); try { Os.chmod(out.getAbsolutePath(), (mode | 0700) & 07777); } catch (Exception e) { } }
            } else if (type == '2') {
                if (!skip) { out.getParentFile().mkdirs(); try { out.delete(); } catch (Exception e) { } Os.symlink(link, out.getAbsolutePath()); }
            } else if (type == '1') {
                if (!skip) { out.getParentFile().mkdirs(); File tgt = new File(root, link); if (out.exists()) out.delete(); if (tgt.exists()) copy(tgt, out); try { Os.chmod(out.getAbsolutePath(), mode & 07777); } catch (Exception e) { } }
            } else if (type == '0' || type == 0 || type == '7') {
                if (skip) { skipN(in, size); skipPad(in, size); continue; }
                out.getParentFile().mkdirs();
                if (out.exists() || java.nio.file.Files.isSymbolicLink(out.toPath())) out.delete();
                try (FileOutputStream fo = new FileOutputStream(out)) {
                    byte[] buf = new byte[1 << 16]; long left = size;
                    while (left > 0) { int k = in.read(buf, 0, (int) Math.min(buf.length, left)); if (k < 0) throw new IOException("short tar"); fo.write(buf, 0, k); left -= k; }
                }
                skipPad(in, size);
                try { Os.chmod(out.getAbsolutePath(), (mode | 0400) & 07777); } catch (Exception e) { }
                continue;
            }
            // other types: skip content
            skipN(in, size); skipPad(in, size);
        }
    }
    static void copy(File a, File b) throws IOException {
        try (FileInputStream i = new FileInputStream(a); FileOutputStream o = new FileOutputStream(b)) { byte[] buf = new byte[1 << 16]; int n; while ((n = i.read(buf)) > 0) o.write(buf, 0, n); }
    }
    static void skipN(InputStream in, long n) throws IOException { byte[] b = new byte[8192]; while (n > 0) { int k = in.read(b, 0, (int) Math.min(b.length, n)); if (k < 0) break; n -= k; } }
    static void skipPad(InputStream in, long size) throws IOException { long p = (512 - (size % 512)) % 512; skipN(in, p); }
}
