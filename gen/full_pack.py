# Usage: python3 gen/full_pack.py DEST_PYODIDE_DIR
# Copies the verified full Pyodide 0.27.7 package set (fullpack/wheels, sha256 checked when downloaded) into DEST
# and writes a lock file that lists only the bundled packages, so pip install NAME works offline.
import json, sys, shutil, os
D = sys.argv[1]; F = '/downloads/app/fullpack/'
L = json.load(open(F + 'lock.json')); names = json.load(open(F + 'names.json'))
L['packages'] = {n: L['packages'][n] for n in names}
for n in names: shutil.copy(F + 'wheels/' + L['packages'][n]['file_name'], D)
json.dump(L, open(D + '/pyodide-lock.json', 'w'))
print(len(names), 'packages')
