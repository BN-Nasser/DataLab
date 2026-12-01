"""Tiny diagram toolkit: spec -> inline SVG string. Used by the PDF generator (and the same specs can feed the app).
Specs (dict): type = flow | table | venn | tree | stack | compare
 flow   : nodes[list of str], hl[list of index], caption
 table  : title, cols[list], rows[list of list], hl_rows[list of idx], hl_cols[list of idx], dim_rows[list]
 venn   : a, b (labels), fill in {inner,left,right,all,left_only,right_only,none}, caption
 tree   : root{label, kids:[...]}  (nested dicts)
 stack  : layers[list of str] top->bottom, hl[list]
 compare: left{title, lines[]}, right{title, lines[]}
"""
from html import escape as E
BLUE, DARK, GREEN, ORANGE, GREY, LIGHT = '#2f6bff', '#0f1a30', '#1fa463', '#e08a00', '#6b7a99', '#eef2fb'
def wrap(w, h, body, cap='', maxw=None):
    c = f'<div class="dcap">{E(cap)}</div>' if cap else ''
    return (f'<div class="diagram"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="100%" '
            f'style="max-width:{maxw or 600}px;display:block;margin:0 auto" font-family="DejaVu Sans, Arial, sans-serif">{body}</svg>{c}</div>')
def _t(x, y, s, size=13, fill=DARK, anchor='middle', weight='normal'):
    return f'<text x="{x}" y="{y}" font-size="{size}" fill="{fill}" text-anchor="{anchor}" font-weight="{weight}">{E(str(s))}</text>'
def arrow(x1, y1, x2, y2, col=GREY):
    return (f'<line x1="{x1}" y1="{y1}" x2="{x2-6}" y2="{y2}" stroke="{col}" stroke-width="2"/>'
            f'<polygon points="{x2},{y2} {x2-8},{y2-5} {x2-8},{y2+5}" fill="{col}"/>')
def flow(s):
    n = s['nodes']; hl = set(s.get('hl', [])); W = 640; m = 8
    bw = (W - 2 * m - 26 * (len(n) - 1)) / len(n); H = 74; b = []
    for i, t in enumerate(n):
        x = m + i * (bw + 26); on = i in hl
        b.append(f'<rect x="{x:.1f}" y="14" width="{bw:.1f}" height="46" rx="8" fill="{BLUE if on else LIGHT}" stroke="{BLUE}" stroke-width="1.5"/>')
        words = str(t).split(' ', 1) if len(str(t)) > 12 else [str(t)]
        if len(words) == 2:
            b.append(_t(x + bw / 2, 34, words[0], 11.5, '#fff' if on else DARK, weight='bold')); b.append(_t(x + bw / 2, 50, words[1], 11.5, '#fff' if on else DARK, weight='bold'))
        else:
            b.append(_t(x + bw / 2, 42, words[0], 12.5, '#fff' if on else DARK, weight='bold'))
        if i < len(n) - 1: b.append(arrow(x + bw + 2, 37, x + bw + 24, 37))
    return wrap(W, H, ''.join(b), s.get('caption', ''))
def table(s):
    cols = s['cols']; rows = s['rows']; hr = set(s.get('hl_rows', [])); hc = set(s.get('hl_cols', [])); dr = set(s.get('dim_rows', []))
    cw = min(120, 600 / len(cols)); W = cw * len(cols) + 20; rh = 26; top = 30 if s.get('title') else 8
    H = top + rh * (len(rows) + 1) + 10; b = []
    if s.get('title'): b.append(_t(10, 20, s['title'], 12.5, BLUE, 'start', 'bold'))
    for j, c in enumerate(cols):
        b.append(f'<rect x="{10 + j * cw}" y="{top}" width="{cw}" height="{rh}" fill="{DARK}"/>' + _t(10 + j * cw + cw / 2, top + 17, c, 11.5, '#fff', weight='bold'))
    for i, r in enumerate(rows):
        y = top + rh * (i + 1)
        for j, v in enumerate(r):
            fill = '#d6f2e3' if i in hr else ('#e7e9f0' if i in dr else ('#fff' if i % 2 == 0 else '#f4f7fd'))
            if j in hc: fill = '#fff0cf'
            txtcol = '#a0a8bb' if i in dr else DARK
            b.append(f'<rect x="{10 + j * cw}" y="{y}" width="{cw}" height="{rh}" fill="{fill}" stroke="#d5dcec"/>' + _t(10 + j * cw + cw / 2, y + 17, v, 11.5, txtcol))
    return wrap(W, H, ''.join(b), s.get('caption', ''), int(W * 1.15))
def venn(s):
    f = s.get('fill', 'inner'); W, H = 420, 170; b = []
    cl = '<clipPath id="ca"><circle cx="165" cy="85" r="62"/></clipPath><clipPath id="cb"><circle cx="255" cy="85" r="62"/></clipPath>'
    b.append(cl)
    def circ(cx, fill): return f'<circle cx="{cx}" cy="85" r="62" fill="{fill}" fill-opacity=".9" />'
    on, off = '#7db3ff', '#eef2fb'
    left = on if f in ('left', 'all', 'left_only') else off; right = on if f in ('right', 'all', 'right_only') else off
    b.append(circ(165, left)); b.append(circ(255, right))
    inner = on if f in ('inner', 'left', 'right', 'all') else off
    if f in ('left_only', 'right_only'): inner = off
    b.append(f'<g clip-path="url(#ca)"><circle cx="255" cy="85" r="62" fill="{inner}"/></g>')
    b.append('<circle cx="165" cy="85" r="62" fill="none" stroke="#2f6bff" stroke-width="2"/><circle cx="255" cy="85" r="62" fill="none" stroke="#2f6bff" stroke-width="2"/>')
    b.append(_t(132, 90, s.get('a', 'A'), 12.5, DARK, weight='bold')); b.append(_t(288, 90, s.get('b', 'B'), 12.5, DARK, weight='bold'))
    return wrap(W, H, ''.join(b), s.get('caption', ''), 420)
def tree(s):
    root = s['root']; lv = {}; pos = {}
    def walk(n, d=0):
        lv.setdefault(d, []).append(n); [walk(k, d + 1) for k in n.get('kids', [])]
    walk(root); W = 640; H = 60 + 62 * (len(lv) - 1); b = []
    for d, ns in lv.items():
        for i, n in enumerate(ns): pos[id(n)] = (W * (i + 1) / (len(ns) + 1), 28 + 62 * d)
    def edges(n):
        for k in n.get('kids', []):
            x1, y1 = pos[id(n)]; x2, y2 = pos[id(k)]
            b.append(f'<line x1="{x1}" y1="{y1+16}" x2="{x2}" y2="{y2-16}" stroke="{GREY}" stroke-width="1.6"/>'); edges(k)
    edges(root)
    for d, ns in lv.items():
        for n in ns:
            x, y = pos[id(n)]; w = max(70, 9 * len(n['label']))
            b.append(f'<rect x="{x-w/2}" y="{y-15}" width="{w}" height="30" rx="7" fill="{LIGHT if d else BLUE}" stroke="{BLUE}"/>' + _t(x, y + 5, n['label'], 11.5, DARK if d else '#fff', weight='bold'))
    return wrap(W, H, ''.join(b), s.get('caption', ''))
def stack(s):
    L = s['layers']; hl = set(s.get('hl', [])); W = 420; H = 12 + 44 * len(L); b = []
    for i, t in enumerate(L):
        on = i in hl
        b.append(f'<rect x="60" y="{10+i*44}" width="300" height="38" rx="6" fill="{BLUE if on else LIGHT}" stroke="{BLUE}"/>' + _t(210, 34 + i * 44, t, 13, '#fff' if on else DARK, weight='bold'))
    return wrap(W, H, ''.join(b), s.get('caption', ''))
def compare(s):
    l, r = s['left'], s['right']; n = max(len(l['lines']), len(r['lines'])); H = 50 + 22 * n + 10; W = 640; b = []
    for k, (side, x, col) in enumerate([(l, 10, BLUE), (r, 330, GREEN)]):
        b.append(f'<rect x="{x}" y="6" width="300" height="{H-12}" rx="9" fill="#fafbff" stroke="{col}" stroke-width="1.6"/>' + _t(x + 150, 30, side['title'], 13.5, col, weight='bold'))
        for i, ln in enumerate(side['lines']): b.append(_t(x + 14, 54 + 22 * i, ln, 11.5, DARK, 'start'))
    return wrap(W, H, ''.join(b), s.get('caption', ''))
R = dict(flow=flow, table=table, venn=venn, tree=tree, stack=stack, compare=compare)
def render(spec): return R[spec['type']](spec)

# ---------- automatic diagrams from solutions ----------
from gloss import GL
import re
SUBCMD = {'git','docker','kubectl','systemctl','apt','helm','gh','pip','npm','journalctl','ufw','conda','alembic','ollama','snap','tmux','docker-compose','compose','ip','dpkg'}
ROLE = {'prog': ('#2f6bff', 'program'), 'sub': ('#7b4dff', 'action'), 'flag': ('#e08a00', 'option'), 'arg': ('#1fa463', 'target / value'), 'pipe': ('#6b7a99', 'pipe'), 'redir': ('#c2410c', 'redirect')}
def _tokens(line):
    toks = re.findall(r"\"[^\"]*\"|'[^']*'|\S+", line.strip()); out = []; newcmd = True; sub_ok = False
    for t in toks:
        if t in ('|', '&&', '||', ';'): out.append((t, 'pipe')); newcmd = True; continue
        if re.match(r'^(\d?>>?|<)$', t) or t.startswith('>') : out.append((t, 'redir')); continue
        if newcmd:
            out.append((t, 'prog')); newcmd = False; sub_ok = t in SUBCMD or t == 'sudo'; continue
        if sub_ok and not t.startswith('-') and t in ('compose','install','update','upgrade','add','commit','push','pull','run','build','get','apply','create','delete','describe','logs','exec','ps','images','pull','rm','init','clone','status','branch','switch','merge','rebase','revert','reset','restore','stash','tag','diff','log','checkout','fetch','remote','enable','start','stop','restart','list','pr','repo','scale','expose','set','rollout','config','autoscale','volume','network','stats','history','info','login','prune','up','down','uninstall','show','cat-file','count-objects','inspect','top','attach','swarm','service','pull','kill','cp','mv','daemon-reload','status'):
            out.append((t, 'sub')); sub_ok = False; continue
        out.append((t, 'flag' if t.startswith('-') else 'arg'))
    return out
def looks_like_command(text):
    first = text.strip().split('\n')[0].strip()
    if not first or first.startswith(('#', '-', '[', '{', '<', '//', '"', "'")) : return False
    t = first.split()[0]
    return bool(re.match(r'^[a-z][a-z0-9_.\-/]*$', t)) and (t in SUBCMD or t in {'ls','cd','cat','grep','find','sed','awk','sort','uniq','cut','head','tail','wc','echo','touch','mkdir','cp','mv','rm','chmod','chown','tar','curl','ssh','ping','ps','kill','du','df','ln','diff','umask','source','export','man','sudo','rsync','dig','ss','bash','sleep','mount','alias','tr','xargs','tee','git','docker','kubectl','helm','gh','trivy','ssh-keygen','cat','locate','cp','which','uname','less','nano','vim','unset','env'})
def anatomy(code, max_lines=4):
    lines = [l for l in code.strip().split('\n') if l.strip()][:max_lines]
    W = 640; y = 6; b = []
    for ln in lines:
        if not looks_like_command(ln): continue
        toks = _tokens(ln)
        for i in range(1, len(toks)):
            if toks[i-1][0] == 'sudo' and toks[i][1] in ('arg', 'sub'): toks[i] = (toks[i][0], 'prog')
        x = 8
        for t, r in toks:
            col, name = ROLE[r]
            lab = GL.get(t.strip('"\''), '') or GL.get(t.split('=')[0], '') or (name if r != 'arg' else 'value')
            if r == 'arg' and not GL.get(t): lab = 'path / value' if ('/' in t or '.' in t or '~' in t) else 'value'
            if r == 'pipe': lab = 'feeds next' if t == '|' else 'then'
            w = max(34, 7.4 * len(t) + 16, 5.6 * len(lab) + 8)
            if x + w > W - 8: x = 8; y += 58
            b.append(f'<rect x="{x}" y="{y}" width="{w}" height="28" rx="6" fill="{col}" fill-opacity=".14" stroke="{col}" stroke-width="1.4"/>')
            b.append(f'<text x="{x+w/2}" y="{y+19}" font-size="12" fill="{DARK}" text-anchor="middle" font-family="DejaVu Sans Mono, monospace">{E(t if len(t)<46 else t[:43]+"...")}</text>')
            b.append(f'<text x="{x+w/2}" y="{y+42}" font-size="9" fill="{col}" text-anchor="middle">{E(lab)}</text>')
            x += w + 6
        y += 62
    if not b: return ''
    return wrap(W, y + 2, ''.join(b), 'What each piece means. Blue: program. Purple: action. Orange: option. Green: target or value.')
SQL_ORDER = [('FROM / JOIN', r'\b(FROM|JOIN)\b'), ('WHERE', r'\bWHERE\b'), ('GROUP BY', r'\bGROUP\s+BY\b'), ('HAVING', r'\bHAVING\b'), ('SELECT', r'\bSELECT\b'), ('ORDER BY', r'\bORDER\s+BY\b'), ('LIMIT', r'\bLIMIT\b')]
def sql_flow(code):
    stmts = [s for s in re.split(r';', code) if re.search(r'\bSELECT\b', s, re.I)]
    if not stmts: return ''
    s = stmts[-1]
    hl = [i for i, (n, rx) in enumerate(SQL_ORDER) if re.search(rx, s, re.I)]
    return flow(dict(nodes=[n for n, _ in SQL_ORDER], hl=hl, caption='The order SQL really runs a query. Blue steps are used in this lesson\'s example.'))
def py_func(code):
    m = re.search(r'^def\s+(\w+)\s*\((.*?)\)\s*:', code, re.M)
    if not m: return ''
    args = m.group(2).strip() or 'nothing'
    return flow(dict(nodes=['input: ' + args, m.group(1) + '()', 'return value'], hl=[1], caption='A function takes inputs, does its work, and hands back one result.'))
def auto(engine, code):
    try:
        if engine == 'sql': return sql_flow(code)
        if engine == 'py': return py_func(code) or ''
        return ''
    except Exception: return ''
