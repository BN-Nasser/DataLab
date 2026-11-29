import threading, http.server, socketserver, functools
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8104),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
res=[]
def ok(n,c,x=''): res.append(bool(c)); print(('PASS ' if c else 'FAIL ')+n,'' if c else x)
def setq(pg,sel,q): pg.locator(sel+' textarea').fill(q); pg.locator(sel+' textarea').dispatch_event('input')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_context(viewport={'width':412,'height':915}).new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('http://127.0.0.1:8104/index.html'); pg.wait_for_selector('.card')
    pg.click('.nav a[data-v=sql]'); pg.wait_for_selector('#sq-run')
    # 1 SQLite
    pg.fill('#sq-ed',"SELECT count(*) AS n FROM customers"); pg.dispatch_event('#sq-ed','input'); pg.click('#sq-run'); pg.wait_for_selector('#sq-out table',timeout=20000)
    ok('sqlite runs', pg.inner_text('#sq-out').strip()!='')
    # 2 MySQL compat
    pg.click('[data-sub=my]'); pg.wait_for_selector('#my-run')
    ok('mysql labelled simulated', 'SIMULATED' in pg.inner_text('#my-ed')+pg.inner_text('.card') and 'not a MySQL server' in pg.inner_text('.card'))
    pg.click('#my-ex'); pg.click('#my-run'); pg.wait_for_selector('#my-out table',timeout=20000)
    o=pg.inner_text('#my-out'); ok('mysql example (AUTO_INCREMENT/ENGINE/CONCAT/GROUP_CONCAT SEPARATOR)','Cairo' in o and '2 students' in o and 'Omar, Youssef' in o, o)
    ok('translation notes shown','Translated for SQLite' in pg.inner_text('#my-notes'))
    for q,exp,name in [("SHOW TABLES;",'students','show tables'),("DESCRIBE students;",'varchar','describe'.lower()),("SELECT DATE_FORMAT('2026-11-28','%d/%m/%Y') AS d, YEAR('2026-11-28') y, LEFT('abcdef',3) l, IF(1,'a','b') i, DATEDIFF('2026-11-28','2026-11-01') dd, LPAD('7',3,'0') p;",'28/11/2026','functions'),("SELECT `name` FROM `students` WHERE score > 80 LIMIT 0, 5;",'Omar','backticks+LIMIT a,b')]:
        setq(pg,'#my-ed',q); pg.click('#my-run'); pg.wait_for_timeout(700); o=pg.inner_text('#my-out'); ok('mysql '+name, exp.lower() in o.lower(), o)
    o=pg.inner_text('#my-out')
    setq(pg,'#my-ed',"SELECT DATE_FORMAT('2026-11-28','%d/%m/%Y') AS d, YEAR('2026-11-28') y, LEFT('abcdef',3) l, IF(1,'a','b') i, DATEDIFF('2026-11-28','2026-11-01') dd, LPAD('7',3,'0') p;"); pg.click('#my-run'); pg.wait_for_timeout(700); o=pg.inner_text('#my-out')
    ok('function values', all(x in o for x in ['28/11/2026','2026','abc','27','007']), o)
    setq(pg,'#my-ed',"CREATE PROCEDURE p() BEGIN SELECT 1; END;"); pg.click('#my-run'); pg.wait_for_selector('#my-msg .errbox',timeout=10000)
    ok('unsupported gives clear error card', 'not supported' in pg.inner_text('#my-msg'), pg.inner_text('#my-msg'))
    pg.screenshot(path='/downloads/app/shots/mysql_compat.png')
    # 3 Postgres real
    pg.click('[data-sub=pg]'); pg.wait_for_selector('#pg-run')
    setq(pg,'#pg-ed',"SELECT version() AS v, generate_series(1,3) AS n;"); pg.click('#pg-run'); pg.wait_for_selector('#pg-out table',timeout=90000)
    o=pg.inner_text('#pg-out'); ok('postgres real (version string)', 'PostgreSQL' in o, o)
    # 4 switch back and forth: state kept and engines independent
    pg.click('[data-sub=my]'); pg.wait_for_selector('#my-run'); setq(pg,'#my-ed',"SELECT COUNT(*) AS c FROM students;"); pg.click('#my-run'); pg.wait_for_timeout(800)
    ok('switch back to mysql keeps its data', '3' in pg.inner_text('#my-out'), pg.inner_text('#my-out'))
    pg.click('[data-sub=editor]'); pg.wait_for_selector('#sq-run'); pg.fill('#sq-ed',"SELECT count(*) AS n FROM students"); pg.dispatch_event('#sq-ed','input'); pg.click('#sq-run'); pg.wait_for_selector('#sq-out .errbox',timeout=10000)
    ok('sqlite is separate (no students table there)', 'students' in pg.inner_text('#sq-out'))
    print('pageerrors',errs); b.close()
print(sum(res),'/',len(res))
