# Writes www/js/diag_data.js: {step: [svg html, ...]} from the hand diagram specs in gen/deep (same drawings as the PDFs).
import sys, os, glob, importlib.util, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import diagrams
GR = {}; DP = {}
for f in sorted(glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'deep', '*.py'))):
    sp = importlib.util.spec_from_file_location('deep_mod', f); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m); GR.update(getattr(m, 'G', {})); DP.update(getattr(m, 'D', {}))
out = {k: [diagrams.render(s) for s in v] for k, v in GR.items()}
open('/downloads/app/www/js/diag_data.js', 'w').write('export const DIAGS = ' + json.dumps(out, ensure_ascii=False) + ';\n')
open('/downloads/app/www/js/diag_data.js', 'a').write('export const DEEPS = ' + json.dumps(DP, ensure_ascii=False) + ';\n')
print(len(DP), 'deep texts');print(len(out), 'steps with diagrams', sum(len(v) for v in out.values()), 'drawings')
