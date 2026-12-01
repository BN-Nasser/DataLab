import re, json, sys

def split_top(s):
    parts, depth, cur, i, q = [], 0, '', 0, None
    while i < len(s):
        c = s[i]
        if not q and c == '\\':
            cur += s[i:i+2]; i += 2; continue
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
            parts.append((cur, i - len(cur))); cur = ''; i += 1; continue
        cur += c; i += 1
    if cur.strip(): parts.append((cur, i - len(cur)))
    return parts

def find_calls(src):
    # yields (step, call_args_str, args_start_offset)
    for m in re.finditer(r"(?<![\w$])L\(\s*(['\"])(.*?)\1", src):
        step = m.group(2)
        i = src.index('(', m.start()) + 1
        depth, q, j = 1, None, i
        while j < len(src) and depth:
            c = src[j]
            if not q and c == '\\': j += 2; continue
            if q:
                if c == '\\': j += 2; continue
                if c == q: q = None
                j += 1; continue
            if c in "'\"`": q = c
            elif c in '([{': depth += 1
            elif c in ')]}': depth -= 1
            j += 1
        yield step, src[i:j-1], i

batch = json.load(open(sys.argv[1]))
byfile = {}
for b in batch: byfile.setdefault(b['file'], []).append(b)

for f, items in byfile.items():
    path = 'www/js/' + f
    src = open(path).read()
    edits = []  # (offset, text) insertions
    calls = list(find_calls(src))
    used = {}
    for b in items:
        occ, last_idx = used.get(b['step'], (0, -1))
        if b['idx'] <= last_idx: occ += 1
        used[b['step']] = (occ, b['idx'])
        n = -1
        for step, args, off in calls:
            if step != b['step']: continue
            n += 1
            if n < occ: continue
            if step != b['step']: continue
            parts = split_top(args)
            ex_arg, ex_off = parts[-1]
            exs = ex_arg.strip()
            if not exs.startswith('['):
                print('SKIP non-array', f, step); continue
            inner_off = off + ex_off + ex_arg.index('[') + 1
            inner = exs[1:exs.rindex(']')]
            objs = split_top(inner)
            if b['idx'] >= len(objs):
                print('SKIP bad idx', f, step, b['idx'], 'have', len(objs)); continue
            obj, ooff = objs[b['idx']]
            brace = obj.index('{')
            ins_at = inner_off + ooff + brace + 1
            why_js = json.dumps(b['why'], ensure_ascii=False)
            edits.append((ins_at, ' why: ' + why_js + ','))
            break
        else:
            print('SKIP step not found', f, b['step'])
    for off2, txt in sorted(edits, reverse=True):
        src = src[:off2] + txt + src[off2:]
    open(path, 'w').write(src)
    print(f, 'inserted', len(edits), 'of', len(items))
