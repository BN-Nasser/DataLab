# Runs every MySQL (SIMULATED) and PostgreSQL (REAL) exercise in the real engines: solution must run and return a result; a wrong query must fail the compare.
import threading, http.server, socketserver, functools, sys, json
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript','.mjs':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8197),functools.partial(Q,directory='/tmp/fp3')); threading.Thread(target=srv.serve_forever,daemon=True).start()
eng=sys.argv[1] if len(sys.argv)>1 else 'my'
JS='''async (eng) => {
 const L = await import('./js/learn.js'); const mods = await import(eng==='my' ? './js/lessons_my.js' : './js/lessons_pgx.js');
 const lessons = Object.values(mods).flat(); const out=[];
 return lessons.map(l=>({step:l.step,n:l.ex.length,ex:l.ex.map(e=>({id:e.id,setup:e.setup||'',solution:e.solution,ordered:!!e.ordered}))}));
}'''
RUN='''async ([eng, setup, sql]) => {
 const m = await import('./js/learn.js');
 return await m.__runDialect(eng, setup, sql);
}'''
bad=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_context().new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(120000)
    pg.goto('http://127.0.0.1:8197/index.html'); pg.wait_for_selector('.card')
    data=pg.evaluate(JS,eng); n=0
    for l in data:
        for e in l['ex']:
            n+=1
            try:
                a=pg.evaluate(RUN,[eng,e['setup'],e['solution']])
                ok = len(a['columns'])>0
                # negative control: an unrelated query must differ
                wrong=pg.evaluate(RUN,[eng,e['setup'],'SELECT 1 AS zz'])
                diff = wrong['columns']!=a['columns'] or wrong['values']!=a['values']
                print(('PASS ' if ok and diff else 'FAIL ')+e['id'], len(a['values']),'rows', flush=True)
                if not(ok and diff): bad.append(e['id'])
            except Exception as ex:
                print('FAIL',e['id'],str(ex)[:200]); bad.append(e['id'])
    print('exercises',n,'page errors',errs[:2])
    b.close()
print('FAILED' if bad else 'ALL PASS',bad); sys.exit(1 if bad else 0)
