# For every MiniMind/LearnHarness exercise: starter must FAIL the test, solution must PASS (plain CPython, pure-Python exercises). Exit 1 on any problem.
import json, re, subprocess, sys, os
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'www', 'js', 'lessons_mm.js')).read()
bad = 0; n = 0
for name in ['LESSONS_MINIMIND', 'LESSONS_LEARNH']:
    arr = json.loads(re.search(r'export const ' + name + r' = (.*?);\n', src, re.S).group(1))
    for l in arr:
        for e in l['ex']:
            n += 1
            def run(code):
                r = subprocess.run([sys.executable, '-c', code + '\n' + e['test']], capture_output=True, text=True, timeout=30)
                return r.returncode, (r.stderr or '')[-300:]
            rs, es = run(e['starter']); rp, ep = run(e['sol'])
            if rs == 0: print('FAIL starter passes', e['id']); bad += 1
            if rp != 0: print('FAIL solution fails', e['id'], ep); bad += 1
            for k in ('task', 'hint', 'why'):
                if not e.get(k): print('FAIL missing', k, e['id']); bad += 1
print(n, 'exercises checked,', 'PROBLEMS' if bad else 'ALL OK', bad); sys.exit(1 if bad else 0)
