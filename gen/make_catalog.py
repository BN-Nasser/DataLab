# usage: make_catalog.py course.json pdfdir drive_ids.json > www/js/chapters_pdf.js
# drive_ids.json: {"<pdf file name>": "<Drive file id>"}. Builds the app catalog keyed by module id with pinned SHA-256.
import json, sys, os, hashlib
D = json.load(open(sys.argv[1])); pdfdir = sys.argv[2]; ids = json.load(open(sys.argv[3]))
out = {}
for a in D:
    for c in a['chapters']:
        if not c['lessons']: continue
        import re
        slug = f'{a["id"]}-{c["n"]:02d}-' + re.sub(r'[^a-z0-9]+', '-', c['title'].lower()).strip('-')[:40] + '.pdf'
        p = os.path.join(pdfdir, slug)
        if slug not in ids or not os.path.exists(p): continue
        b = open(p, 'rb').read()
        out[c['id']] = {'f': slug, 'id': ids[slug], 'sha': hashlib.sha256(b).hexdigest(), 'b': len(b)}
print('export const PDFS = ' + json.dumps(out, indent=0) + ';')
