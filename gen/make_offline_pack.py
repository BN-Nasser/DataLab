# Builds the importable offline pack: one stored zip of every file Pyodide + packages + Alpine ISO need,
# split into 24 MB parts (Drive upload limit 25 MB). Writes www/js/offlinepack.js with sha256/size.
import zipfile, hashlib, os, json, sys
SRC = '/tmp/fw/vendor/pyodide'   # built by: cp -r www /tmp/fw && python3 gen/full_pack.py /tmp/fw/vendor/pyodide
OUT = '/downloads/out/pack'; os.makedirs(OUT, exist_ok=True)
NAME = 'DataLab-offline-pack.zip'
z = zipfile.ZipFile(OUT + '/' + NAME, 'w', zipfile.ZIP_STORED)
for f in sorted(os.listdir(SRC)): z.write(SRC + '/' + f, f)
z.close()
d = open(OUT + '/' + NAME, 'rb').read(); sha = hashlib.sha256(d).hexdigest(); size = len(d)
for old in os.listdir(OUT):
    if '.part' in old: os.remove(OUT + '/' + old)
n = 0
for i in range(0, size, 24000000):
    open(OUT + '/%s.part%02d' % (NAME, n), 'wb').write(d[i:i + 24000000]); n += 1
open('/downloads/app/www/js/offlinepack.js', 'w').write('export const OFFLINE_PACK = %s;\n' % json.dumps({'name': NAME, 'sha': sha, 'size': size, 'parts': n}))
print(sha, size, n)
