package com.datalab.terminal;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.regex.*;

/** Command, history and path suggestions for the line being typed. Pure logic, no Android calls, so it can be unit tested. */
public class Suggest {
    public static class Item {
        public final String label, insert, kind; public final int typed;
        Item(String label, String insert, String kind, int typed) { this.label = label; this.insert = insert; this.kind = kind; this.typed = typed; }
    }

    static final Pattern PROMPT = Pattern.compile("^\\S+@datalab\\s+\\S+\\s*[#$%>]\\s(.*)$");

    /** Text of the cursor row, left of the cursor. Returns the typed command line, or null when no shell prompt is on the row. */
    public static String parsePrompt(String rowLeftOfCursor) {
        if (rowLeftOfCursor == null) return null;
        String s = rowLeftOfCursor.replace("\u00a0", " ");
        Matcher m = PROMPT.matcher(s);
        if (m.matches()) return m.group(1);
        Matcher e = Pattern.compile("^\\S+@datalab\\s+\\S+\\s*[#$%>]\\s*$").matcher(s);
        return e.matches() ? "" : null;
    }

    public static Set<String> scanCommands(File root) {
        Set<String> out = new TreeSet<>();
        for (String d : new String[]{"usr/local/bin", "usr/bin", "bin", "usr/sbin", "sbin"}) {
            String[] l = new File(root, d).list();
            if (l != null) for (String n : l) if (!n.startsWith(".") && !n.contains(" ")) out.add(n);
        }
        out.addAll(Arrays.asList("cd", "export", "alias", "source", "echo", "exit", "history", "pwd", "unset", "type", "jobs", "fg", "bg", "set", "test", "read", "printf", "function", "abbr", "math", "string", "builtin", "command", "exec", "eval", "umask", "wait", "kill", "sudo", "time"));
        return out;
    }

    /** Most recent last. Reads bash, zsh and fish history files in the rootfs. */
    public static List<String> readHistory(File root) {
        List<String> h = new ArrayList<>();
        readLines(new File(root, "root/.bash_history"), h, 0);
        readLines(new File(root, "root/.zsh_history"), h, 1);
        readLines(new File(root, "root/.local/share/fish/fish_history"), h, 2);
        return h;
    }
    static void readLines(File f, List<String> out, int kind) {
        if (!f.exists() || f.length() > 4_000_000) return;
        try (BufferedReader r = new BufferedReader(new InputStreamReader(new FileInputStream(f), StandardCharsets.UTF_8))) {
            String ln;
            while ((ln = r.readLine()) != null) {
                if (kind == 1) { int i = ln.indexOf(';'); if (ln.startsWith(": ") && i > 0) ln = ln.substring(i + 1); }
                else if (kind == 2) { if (ln.startsWith("- cmd: ")) ln = ln.substring(7); else continue; }
                ln = ln.trim(); if (!ln.isEmpty() && ln.length() < 200) out.add(ln);
            }
        } catch (Exception e) { }
    }

    /** A history line counts only if its first word is a real command, a builtin, a path, or a variable assignment. Typos such as "cd.." or "l" are dropped. */
    static boolean validLine(String h, Set<String> cmds) {
        String t = h.trim(); if (t.isEmpty()) return false;
        int sp = t.indexOf(' '); String w = sp < 0 ? t : t.substring(0, sp);
        return cmds.contains(w) || w.startsWith("./") || w.startsWith("/") || w.startsWith("~/") || w.matches("[A-Za-z_][A-Za-z0-9_]*=.*");
    }

    public static List<Item> compute(String line, File root, List<String> hist, Set<String> cmds) {
        List<Item> res = new ArrayList<>();
        if (line == null) return res;
        LinkedHashSet<String> seen = new LinkedHashSet<>();
        List<Item> histItems = new ArrayList<>();
        // 1. history lines that start with what is typed (newest first); with an empty line, the newest few
        int hs = 0;
        for (int i = hist.size() - 1; i >= 0 && hs < 4; i--) {
            String h = hist.get(i);
            if (h.equals(line) || !h.startsWith(line) || !validLine(h, cmds) || !seen.add(h)) continue;
            histItems.add(new Item(h, h.substring(line.length()), "hist", line.length())); hs++;
        }
        if (line.isEmpty()) return histItems;
        int sp = line.lastIndexOf(' ');
        String word = line.substring(sp + 1);
        boolean first = sp < 0 || line.substring(0, sp + 1).trim().matches("(sudo|time|env|nohup|xargs)?");
        if (first && !word.contains("/")) {
            List<String> c = new ArrayList<>();
            for (String n : cmds) if (n.startsWith(word) && !n.equals(word)) c.add(n);
            Collections.sort(c, (a, b) -> a.length() != b.length() ? a.length() - b.length() : a.compareTo(b));
            for (String n : c) { if (res.size() >= 14) break; res.add(new Item(n, n.substring(word.length()) + " ", "cmd", word.length())); }
        } else if (!word.startsWith("-")) {
            String dirPart = word.contains("/") ? word.substring(0, word.lastIndexOf('/') + 1) : "";
            String part = word.substring(dirPart.length());
            File dir;
            if (dirPart.startsWith("/")) dir = new File(root, dirPart.substring(1));
            else if (dirPart.startsWith("~/")) dir = new File(root, "root/" + dirPart.substring(2));
            else dir = new File(root, "root/" + dirPart);
            String[] l = dir.list();
            if (l != null) {
                Arrays.sort(l, String.CASE_INSENSITIVE_ORDER);
                for (String n : l) {
                    if (res.size() >= 18) break;
                    if (!n.startsWith(part) || n.equals(part) || n.contains(" ")) continue;
                    if (n.startsWith(".") && !part.startsWith(".")) continue;
                    boolean d = new File(dir, n).isDirectory();
                    res.add(new Item(n + (d ? "/" : ""), n.substring(part.length()) + (d ? "/" : " "), d ? "dir" : "file", part.length()));
                }
            }
        }
        res.addAll(histItems);
        return res;
    }
}
