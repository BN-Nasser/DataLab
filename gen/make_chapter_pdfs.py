#!/usr/bin/env python3
"""Builds one premium PDF per chapter (template module) from the lesson data. English only.
Structure per chapter: cover, contents, Part 1 Explanation, Part 1 Explanation, Part 2 Arabic summary (no exercises).
usage: make_chapter_pdfs.py course.json OUTDIR [area_id[:chapter_n] ...]"""
import sys, json, html, re, os, subprocess, hashlib, markdown, shutil
src, out = sys.argv[1], sys.argv[2]; only = sys.argv[3:]
os.makedirs(out, exist_ok=True)
D = json.load(open(src))
import glob, importlib.util
DEEP = {}; GR = {}
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import diagrams
for f in sorted(glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'deep', '*.py'))):
    sp = importlib.util.spec_from_file_location('deep_mod', f); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m); DEEP.update(getattr(m, 'D', {})); GR.update(getattr(m, 'G', {}))
CSS = """
@page { size: A4; margin: 18mm 16mm 20mm 16mm; }
@page :first { margin: 0; }
*{box-sizing:border-box} body{font-family:'Inter','DejaVu Sans',Helvetica,Arial,sans-serif;color:#1b2333;font-size:10.5pt;line-height:1.55;margin:0}
.cover{height:297mm;width:210mm;padding:28mm 22mm;background:linear-gradient(160deg,#0b1220 0%,#14233f 60%,#1c2f57 100%);color:#fff;page-break-after:always;position:relative}
.cover .brand{letter-spacing:.35em;font-size:10pt;color:#7fd1ff;text-transform:uppercase}
.cover h1{font-size:34pt;line-height:1.1;margin:70mm 0 6mm 0;font-weight:800}
.cover .course{font-size:15pt;color:#a9c4ff}
.cover .chip{display:inline-block;margin-top:14mm;padding:2mm 5mm;border-radius:20px;border:1px solid #7fd1ff;color:#7fd1ff;font-size:9.5pt;letter-spacing:.08em}
.cover .foot{position:absolute;left:22mm;bottom:20mm;right:22mm;color:#8da2c8;font-size:9pt;border-top:1px solid #2b3f68;padding-top:4mm}
h2.part{font-size:20pt;color:#0b1220;border-left:5px solid #2f6bff;padding-left:4mm;margin:0 0 6mm 0;page-break-before:always}
h2.part small{display:block;font-size:9pt;color:#6b7a99;font-weight:500;letter-spacing:.08em;text-transform:uppercase;margin-bottom:1mm}
h3.lesson{font-size:14.5pt;color:#16315f;margin:8mm 0 3mm 0;page-break-after:avoid}
h4{font-size:11pt;color:#2f6bff;margin:5mm 0 2mm 0;page-break-after:avoid}
p{margin:0 0 3mm 0} ul,ol{margin:0 0 3mm 5mm;padding-left:4mm} li{margin-bottom:1mm}
code{font-family:'DejaVu Sans Mono',Menlo,monospace;font-size:9pt;background:#eef2fb;padding:.3mm 1.2mm;border-radius:2px;color:#12306b}
pre{font-family:'DejaVu Sans Mono',Menlo,monospace;font-size:8.6pt;line-height:1.45;background:#0f1a30;color:#e6edff;padding:4mm;border-radius:4px;border-left:4px solid #2f6bff;white-space:pre-wrap;word-wrap:break-word;margin:0 0 4mm 0;page-break-inside:avoid}
pre code{background:none;color:inherit;padding:0;font-size:inherit}
blockquote{margin:0 0 4mm 0;padding:3mm 4mm;background:#fff7e6;border-left:4px solid #f5a524;color:#5a4310;font-size:9.5pt}
.toc{padding:22mm 18mm 0 18mm;page-break-after:always} .toc h2{font-size:20pt;margin:0 0 8mm 0} .toc li{margin-bottom:2.5mm;font-size:11pt}
.toc .lab{font-size:8.5pt;color:#6b7a99;margin-left:2mm}
.ex{border:1px solid #d5dcec;border-radius:6px;padding:4mm 5mm;margin:0 0 5mm 0;page-break-inside:avoid;background:#fafbff}
.ex .tag{font-size:8.5pt;letter-spacing:.08em;text-transform:uppercase;color:#2f6bff;font-weight:700;margin-bottom:1.5mm}
.why{background:#eaf7ef;border-left:4px solid #1fa463;padding:3mm 4mm;border-radius:3px;margin-top:2mm;font-size:10pt}
.why b{color:#136c43}
.hint{color:#5b6882;font-size:9.5pt;margin:1mm 0}
.lines{margin-top:3mm} .lines div{border-bottom:1px solid #c7d0e6;height:7mm}
.label{display:inline-block;font-size:8pt;padding:.6mm 2.4mm;border-radius:10px;color:#fff;margin-left:2mm;vertical-align:middle;letter-spacing:.05em}
.REAL{background:#1fa463}.SIMULATED{background:#e08a00}.CHECKED{background:#6b7a99}
.lesson ~ table, table{border-collapse:collapse;margin:2mm 0 4mm 0;font-size:9.5pt;width:100%}
th{background:#16315f;color:#fff;text-align:left;padding:1.8mm 3mm;font-weight:600}
td{border-bottom:1px solid #d5dcec;padding:1.6mm 3mm;vertical-align:top}
tr:nth-child(even) td{background:#f4f7fd}
.diagram{margin:2mm 0 5mm 0;padding:3mm;border:1px solid #d5dcec;border-radius:6px;background:#fff;page-break-inside:avoid}
.dcap{font-size:8.8pt;color:#5b6882;margin-top:1.5mm;text-align:center}
.ar{font-family:"Noto Naskh Arabic","Noto Sans Arabic","DejaVu Sans",sans-serif;font-size:11.5pt;line-height:1.9;text-align:right}.ar ul{padding-right:6mm;padding-left:0}
.note{font-size:9pt;color:#6b7a99;margin-top:6mm}
"""
AR = {}
for _f in sorted(glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)),'deep','ar_*.py'))):
    _ns = {}; exec(open(_f).read(), _ns); AR.update(_ns.get('AR', {}))
def md(t):
    t = re.sub(r"\\`", "`", t)
    return markdown.markdown(t, extensions=['fenced_code', 'tables', 'sane_lists'])
def esc(s): return html.escape(s or '')
def lab(l):
    if not l: return ''
    c = 'CHECKED' if l.startswith('CHECKED') else l
    return f'<span class="label {c}">{esc(l)}</span>'
def chapter_html(a, c):
    labs = sorted({l['label'] for l in c['lessons'] if l['label']})
    labtxt = ' / '.join(labs) if labs else ''
    h = [f'<html><head><meta charset="utf-8"><style>{CSS}</style></head><body>']
    h.append(f'<div class="cover"><div class="brand">DataLab</div><h1>{esc(c["title"])}</h1><div class="course">{esc(a["name"])} &middot; Chapter {c["n"]}</div>'
             + (f'<div class="chip">{esc(labtxt)}</div>' if labtxt else '') +
             '<div class="foot">Read this chapter, then open the same chapter in the DataLab app and solve its exercises in order.</div></div>')
    h.append('<div class="toc"><h2>In this chapter</h2><ol>' + ''.join(f'<li>{esc(l["title"])}{lab(l["label"])}</li>' for l in c['lessons']) + '</ol>'
             '<p class="note"><b>How to use this PDF.</b> Part 1 explains each topic with worked examples and diagrams. Part 2 is a short Arabic summary. The exercises are in the app only.</p></div>')
    h.append('<h2 class="part" style="page-break-before:auto"><small>Part 1</small>Explanation</h2>')
    for l in c['lessons']:
        h.append(f'<h3 class="lesson">{esc(l["title"])}{lab(l["label"])}</h3>' + md(DEEP.get(l['step'], l['body'])) + (''.join(diagrams.render(sp) for sp in GR.get(l['step'], [])) or diagrams.auto(l['engine'], (l['ex'][0]['solution'] if l['ex'] else ''))))
    ar = AR.get(f"{a['id']}:{c['n']}")
    if ar:
        h.append('<h2 class="part"><small>Part 2</small>Arabic summary</h2><div class="ar" dir="rtl" lang="ar">' + md(ar) + '</div>')
    h.append('<p class="note">Practice for this chapter lives in the DataLab app: open the same chapter and solve its exercises in order.</p>')
    h.append('</body></html>')
    return '\n'.join(h)
index = []
for a in D:
    for c in a['chapters']:
        key = f'{a["id"]}:{c["n"]}'
        if only and not any(key == o or a['id'] == o for o in only): continue
        if not c['lessons']: continue
        slug = f'{a["id"]}-{c["n"]:02d}-' + re.sub(r'[^a-z0-9]+', '-', c['title'].lower()).strip('-')[:40]
        hp = f'/tmp/pdfwork/{slug}.html'; os.makedirs('/tmp/pdfwork', exist_ok=True)
        open(hp, 'w').write(chapter_html(a, c))
        pdf = os.path.join(out, slug + '.pdf')
        subprocess.run(['google-chrome', '--headless=new', '--no-sandbox', '--disable-gpu', '--no-pdf-header-footer', f'--print-to-pdf={pdf}', 'file://' + hp], check=True, capture_output=True)
        b = open(pdf, 'rb').read()
        index.append({'area': a['id'], 'chapter': c['n'], 'title': c['title'], 'file': slug + '.pdf', 'bytes': len(b), 'sha256': hashlib.sha256(b).hexdigest()})
        print(slug, len(b))
_pj = os.path.join(out, 'chapters.part.json')
_old = json.load(open(_pj)) if os.path.exists(_pj) else []
_m = {x['file']: x for x in _old}; _m.update({x['file']: x for x in index})
json.dump(sorted(_m.values(), key=lambda x: (x['area'], x['chapter'])), open(_pj, 'w'), indent=1)
