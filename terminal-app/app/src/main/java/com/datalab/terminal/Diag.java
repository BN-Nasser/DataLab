package com.datalab.terminal;

import android.content.Context;
import android.os.Build;
import java.io.*;
import java.util.*;

/** Runs the same launch steps as the terminal, one at a time, and records the real output. */
public class Diag {
    static String run(List<String> cmd, Map<String, String> env, File cwd, int secs) {
        StringBuilder sb = new StringBuilder();
        try {
            ProcessBuilder pb = new ProcessBuilder(cmd); pb.redirectErrorStream(true); pb.directory(cwd);
            pb.environment().clear(); pb.environment().putAll(env);
            final Process p = pb.start();
            final StringBuilder o = sb;
            Thread r = new Thread(() -> { try (InputStream in = p.getInputStream()) { byte[] b = new byte[4096]; int n; while ((n = in.read(b)) > 0) { synchronized (o) { if (o.length() < 6000) o.append(new String(b, 0, n, "UTF-8")); } } } catch (Exception e) { } });
            r.start();
            boolean done = p.waitFor(secs, java.util.concurrent.TimeUnit.SECONDS);
            if (!done) { p.destroyForcibly(); sb.append("\n[timed out after " + secs + " s]"); } else { r.join(1500); sb.append("\n[exit " + p.exitValue() + "]"); }
        } catch (Throwable e) { sb.append("[could not start: " + e + "]"); }
        String s; synchronized (sb) { s = sb.toString(); }
        return s.length() > 3500 ? s.substring(0, 3500) + "\n...[cut]" : s;
    }

    static String file(File f) {
        try {
            if (!java.nio.file.Files.isSymbolicLink(f.toPath()) && !f.exists()) return f.getPath().replace(f.getPath().split("/rootfs")[0], "") + ": MISSING";
            String t = java.nio.file.Files.isSymbolicLink(f.toPath()) ? " -> " + java.nio.file.Files.readSymbolicLink(f.toPath()) + " (link inside the Linux system, fine if it points to /bin/busybox)" : "";
            return f.getPath().replace(f.getPath().split("/rootfs")[0], "") + ": " + (java.nio.file.Files.isSymbolicLink(f.toPath()) ? "symlink" : f.length() + " bytes" + (f.canExecute() ? " exec" : " NOT-exec")) + t;
        } catch (Throwable e) { return f.getPath() + ": " + e; }
    }

    public static String report(Context c, String shellPath) {
        StringBuilder r = new StringBuilder();
        r.append("DataLab Terminal diagnostics\n");
        r.append("Device: ").append(Build.MANUFACTURER).append(' ').append(Build.MODEL).append(", Android ").append(Build.VERSION.RELEASE).append(" (API ").append(Build.VERSION.SDK_INT).append(")\n");
        r.append("ABI: ").append(Arrays.toString(Build.SUPPORTED_ABIS)).append(", targetSdk ").append(c.getApplicationInfo().targetSdkVersion).append("\n");
        try { r.append("SELinux: ").append(new BufferedReader(new FileReader("/proc/self/attr/current")).readLine()).append("\n"); } catch (Throwable e) { r.append("SELinux: unreadable\n"); }
        r.append("Rootfs ready: ").append(Rootfs.ready(c)).append(", packs done: ").append(Rootfs.allPacksDone(c)).append("\n\nFiles\n");
        File root = Rootfs.dir(c);
        for (String p : new String[]{"lib/ld-musl-aarch64.so.1", "usr/bin/proot", "usr/lib/libtalloc.so.2", "bin/busybox", "bin/sh", "bin/bash", "usr/bin/bash", "bin/zsh", "usr/bin/zsh", "usr/bin/fish", "usr/bin/env", "bin/env"})
            r.append(file(new File(root, p))).append("\n");
        File ld = new File(root, "lib/ld-musl-aarch64.so.1");
        String tmp = new File(c.getFilesDir(), "ptmp").getAbsolutePath(); new File(tmp).mkdirs();
        Map<String, String> env = new HashMap<>(); env.put("PATH", "/system/bin"); env.put("PROOT_TMP_DIR", tmp); env.put("TMPDIR", tmp);
        String lp = root + "/usr/lib:" + root + "/lib";
        List<String> base = new ArrayList<>(Arrays.asList(ld.getAbsolutePath(), "--library-path", lp));
        // 1: dependencies
        List<String> c1 = new ArrayList<>(base); c1.add("--list"); c1.add(root + "/usr/bin/proot");
        r.append("\n1) loader --list proot\n").append(run(c1, env, root, 10)).append("\n");
        // 2: version
        List<String> c2 = new ArrayList<>(base); c2.add(root + "/usr/bin/proot"); c2.add("--version");
        r.append("\n2) proot --version\n").append(run(c2, env, root, 10)).append("\n");
        // 3, 4: tiny command inside proot, with and without seccomp
        for (int i = 0; i < 2; i++) {
            Map<String, String> e = new HashMap<>(env); if (i == 1) e.put("PROOT_NO_SECCOMP", "1");
            List<String> c3 = new ArrayList<>(base); c3.addAll(Arrays.asList(root + "/usr/bin/proot", "-v", "3", "-0", "-r", root.getAbsolutePath(), "-b", "/dev", "-b", "/proc", "-w", "/", "/bin/busybox", "echo", "HELLO_FROM_PROOT"));
            r.append("\n").append(3 + i).append(") busybox echo in proot").append(i == 1 ? " (no seccomp)" : "").append("\n").append(run(c3, e, root, 15)).append("\n");
        }
        // 5: link2symlink variant, no -0
        { Map<String, String> e = new HashMap<>(env); e.put("PROOT_NO_SECCOMP", "1");
          List<String> c5 = new ArrayList<>(base); c5.addAll(Arrays.asList(root + "/usr/bin/proot", "--link2symlink", "-r", root.getAbsolutePath(), "-b", "/dev", "-b", "/proc", "-w", "/", "/bin/busybox", "echo", "HELLO2"));
          r.append("\n5) with --link2symlink, no -0, no seccomp\n").append(run(c5, e, root, 15)).append("\n"); }
        // 6: selected shell
        { Map<String, String> e = new HashMap<>(env); e.put("PROOT_NO_SECCOMP", "1");
          List<String> c6 = new ArrayList<>(base); c6.addAll(Arrays.asList(root + "/usr/bin/proot", "-v", "2", "-0", "-r", root.getAbsolutePath(), "-b", "/dev", "-b", "/proc", "-w", "/root", "/usr/bin/env", "-i", "HOME=/root", "PATH=/usr/bin:/bin", shellPath, "-c", "echo SHELL_OK"));
          r.append("\n6) ").append(shellPath).append(" -c echo\n").append(run(c6, e, root, 15)).append("\n"); }
        String s = r.toString();
        try (FileOutputStream o = new FileOutputStream(new File(c.getFilesDir(), "diag.txt"))) { o.write(s.getBytes("UTF-8")); } catch (Throwable e) { }
        return s;
    }
}
