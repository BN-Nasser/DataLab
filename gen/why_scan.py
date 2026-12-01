import re, json, sys, os

def split_top(s):
    # split string s at top-level commas (depth 0), respecting quotes and brackets
    parts, depth, cur, i, q = [], 0, '', 0, None
    while i < len(s):
        c = s[i]
        if q:
            cur += c
            if c == '\\' and i + 1 < len(s):
                cur += s[i+1]; i += 2; continue
            if c == q: q = None
            i += 1; continue
        if c in "'\"`": q = c; cur += c; i += 1; continue
        if c in '([{': depth += 1
        elif c in ')]}': depth -= 1
        if c == ',' and depth == 0:
            parts.append(cur); cur = ''; i += 1; continue
        cur += c; i += 1
    if cur.strip(): parts.append(cur)
    return parts

def scan(path):
    src = open(path).read()
    out = []
    # find L( calls at depth 0 of the exported array
    for m in re.finditer(r"(?<![\w$])L\('([^']+)'", src):
        step = m.group(1)
        # find matching close paren of L( by scanning
        i = src.index('(', m.start()) + 1
        depth, q, j = 1, None, i
        while j < len(src) and depth:
            c = src[j]
            if q:
                if c == '\\': j += 2; continue
                if c == q: q = None
                j += 1; continue
            if c in "'\"`": q = c
            elif c in '([{': depth += 1
            elif c in ')]}': depth -= 1
            j += 1
        call = src[i:j-1]
        args = split_top(call)
        # engine arg present in some files: L(step, engine, title, body, ex)
        # ex is always the LAST arg, an array starting with [
        ex = args[-1].strip()
        if not ex.startswith('['):
            print('WARN no array for', step, path); continue
        body_arg = args[-2]
        title_m = re.match(r"\s*'((?:[^'\\]|\\.)*)'", args[-3] if len(args) >= 5 else args[-3]) if len(args) >= 4 else None
        title = ''
        for a in args[1:-1]:
            tm = re.match(r"\s*'((?:[^'\\]|\\.)*)'\s*$", a)
            if tm: title = tm.group(1); break
        items = split_top(ex[1:ex.rindex(']')])
        for k, it in enumerate(items):
            it2 = it.strip()
            has_why = re.search(r"(?<![\w$])why\s*:", it2) is not None
            def field(name):
                fm = re.search(r"(?<![\w$])" + name + r"\s*:\s*('(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`|\"(?:[^\"\\]|\\.)*\")", it2, re.S)
                return fm.group(1)[:160] if fm else ''
            out.append(dict(file=os.path.basename(path), step=step, title=title, idx=k,
                            has_why=has_why, task=field('task'), solution=field('solution'), hint=field('hint')))
    return out

allx = []
for f in sorted(os.listdir('www/js')):
    if f.startswith('lessons_') and f.endswith('.js'):
        allx += scan('www/js/' + f)
missing = [x for x in allx if not x['has_why']]
json.dump(allx, open('/tmp/why_all.json','w'), indent=1)
json.dump(missing, open('/tmp/why_missing.json','w'), indent=1)
from collections import Counter
c = Counter(x['file'] for x in missing)
t = Counter(x['file'] for x in allx)
for f in sorted(t): print(f, 'total', t[f], 'missing_why', c.get(f,0))
print('TOTAL', len(allx), 'MISSING', len(missing))
