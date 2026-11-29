import json, sys
import d_rag, d_llm, d_ops, d_more, d_sql, d_cfg, d_gap1, d_gap2, d_gap3, d_gap4, d_gap5, d_gap6, d_gap7
from d_more import SQLX
from d_rag import PY
from d_ops import CFG
js = json.dumps
def jsre(r):
    if r.startswith('(?s)'): r=r[4:].replace('.*','[\\s\\S]*')
    return r
ok = True
# verify py
for (step,title,body,exs,at,ab,ax) in PY:
    assert len(exs)==len(ax),(step,'ar count')
    for i,(task,starter,test,hint,sol) in enumerate(exs):
        g={}
        try:
            exec(sol,g); exec(test,g)
        except BaseException as e:
            print('SOL FAIL',step,i+1,repr(e)); ok=False
        g={}
        try:
            exec(starter,g); exec(test,g); print('STARTER PASSES',step,i+1); ok=False
        except BaseException: pass
if not ok: sys.exit(1)
out=["// Hands-on GenAI / MLOps / DevOps lessons added in 2.2. py = REAL Python (Pyodide). cfg = CHECKED BY PATTERN (nothing is executed).","const L = (step, engine, title, body, ex) => ({ step, engine, title, body, ex: ex.map((e, i) => ({ id: step + '#' + (i + 1), ...(engine === 'sql' ? { db: 'Retail_Training.db' } : {}), ...e })) });","const need = (t, list) => { for (const [re, msg] of list) if (!new RegExp(re, 'm').test(t)) return msg; return null; };","export const LESSONS_GAI = ["]
for (step,title,body,exs,at,ab,ax) in PY:
    e=",\n".join("    { task: %s, starter: %s, test: %s, hint: %s, sol: %s }"%tuple(js(x) for x in (t,s,te,h,so)) for (t,s,te,h,so) in exs)
    out.append("  L(%s, 'py', %s, %s, [\n%s\n  ]),"%(js(step),js(title),js(body),e))
for (step,title,body,exs,at,ab,ax) in CFG:
    assert len(exs)==len(ax),(step,'ar count')
    es=[]
    for (task,lang,starter,checks,hint,sol) in exs:
        es.append("    { task: %s, lang: %s, starter: %s, test: t => need(t, %s), hint: %s, solution: %s }"%(js(task),js(lang),js(starter),js([[jsre(r),m] for r,m in checks]),js(hint),js(sol)))
    out.append("  L(%s, 'cfg', %s, %s, [\n%s\n  ]),"%(js(step),js(title),js(body),",\n".join(es)))
for (step,title,body,exs,at,ab,ax) in SQLX:
    assert len(exs)==len(ax)
    es=",\n".join("    { task: %s, solution: %s, hint: %s%s }"%(js(x[0]),js(x[1]),js(x[2]),(", db: "+js({'HR':'HR_Training.db'}[x[3]]) if len(x)>3 else "")) for x in exs)
    out.append("  L(%s, 'sql', %s, %s, [\n%s\n  ]),"%(js(step),js(title),js(body),es))
out.append("];")
open('/downloads/app/www/js/lessons_gai.js','w').write("\n".join(out)+"\n")
ar=["export const AR_GAI = {"]
for (step,title,body,exs,at,ab,ax) in PY+CFG+SQLX:
    ar.append("%s: { t: %s, b: %s, x: %s },"%(js(step),js(at),js(ab),js(ax)))
ar.append("};")
open('/downloads/app/www/js/ar_gai.js','w').write("\n".join(ar)+"\n")
print(len(PY),'py',len(CFG),'cfg lessons; exercises',sum(len(x[3]) for x in PY+CFG))
