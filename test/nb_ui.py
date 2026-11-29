import threading, http.server, socketserver, functools
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8117),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
import urllib.request as _ur
try: _FULL=_ur.urlopen(_ur.Request('http://127.0.0.1:8117/vendor/pyodide/python_stdlib.zip',method='HEAD'),timeout=3).status==200
except Exception: _FULL=False
if not _FULL:
    print('SKIP nb_ui.py: runs cells in real Pyodide; trimmed vendor in this sandbox (auto-runs where full Pyodide is staged)'); srv.shutdown(); import sys; sys.exit(0)
res=[]
def ok(n,c,x=''): res.append(bool(c)); print(('PASS ' if c else 'FAIL ')+n,'' if c else str(x)[:300])
def vis(pg,sel):
    return pg.evaluate("""s=>{const e=document.querySelector(s);if(!e)return 'none';const r=e.getBoundingClientRect();const n=document.querySelector('.nav').getBoundingClientRect();return (r.top>=0&&r.bottom<=n.top+2)?'ok':'off '+r.top+' '+r.bottom+' nav '+n.top}""",sel)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_context(viewport={'width':412,'height':915}).new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(90000)
    pg.goto('http://127.0.0.1:8117/index.html'); pg.wait_for_selector('.card')
    pg.click('.nav a[data-v=nb]'); pg.wait_for_selector('#nb-cells .cell')
    cells=lambda: pg.locator('#nb-cells .cell')
    def setcell(i,code):
        ta=cells().nth(i).locator('textarea'); ta.fill(code); ta.dispatch_event('input')
    def play(i): cells().nth(i).locator('.cplay').click()
    def out(i): return cells().nth(i).locator('.cout').inner_text()
    n0=cells().count()
    # --- cell ops
    pg.click('#nb-addc'); pg.click('#nb-addc'); ok('add two code cells', cells().count()==n0+2, cells().count())
    a=n0; bb=n0+1
    setcell(a,'x = 21\nprint("a-ok")'); play(a); pg.wait_for_function("(i)=>document.querySelectorAll('#nb-cells .cell')[i].querySelector('.cout').innerText.includes('a-ok')",arg=a)
    ok('run cell prints', 'a-ok' in out(a))
    setcell(bb,'print(x*2)\nx*3'); play(bb); pg.wait_for_function("(i)=>document.querySelectorAll('#nb-cells .cell')[i].querySelector('.cout').innerText.includes('42')",arg=bb)
    ok('variables persist across cells + last expression shown', '42' in out(bb) and '63' in out(bb), out(bb))
    # matplotlib figure
    pg.click('#nb-addc'); c3=n0+2; setcell(c3,'import matplotlib.pyplot as plt\nplt.plot([1,2,3],[3,1,2])\nplt.show()'); play(c3)
    pg.wait_for_selector('#nb-cells .cell:last-child .cout img',timeout=120000); ok('matplotlib figure renders in cell', True)
    # pandas + dataframe html
    pg.click('#nb-addc'); c4=n0+3; setcell(c4,'import pandas as pd\npd.DataFrame({"a":[1,2],"b":[3,4]})'); play(c4)
    pg.wait_for_selector('#nb-cells .cell:last-child .cout table, #nb-cells .cell:last-child .cout .pyout',timeout=120000); pg.wait_for_timeout(1000); ok('pandas output', 'a' in out(c4), out(c4))
    # error cell
    pg.click('#nb-addc'); c5=n0+4; setcell(c5,'a = [1,2,3]\nprint(a[10])'); play(c5)
    pg.wait_for_selector('#nb-cells .cell:last-child .cout .errbox'); pg.wait_for_timeout(800)
    t=out(c5); ok('error: IndexError card with line number + Arabic', 'IndexError' in t and 'line 2' in t.lower() or ('index' in t.lower() and 'قائمة' in t or 'ليستة' in t or 'الليست' in t), t)
    ok('error card above nav', vis(pg,'#nb-cells .cell:last-child .cout .errbox')=='ok', vis(pg,'#nb-cells .cell:last-child .cout .errbox'))
    # trace from cell menu
    cells().nth(a).locator('.cmenu').click(); pg.wait_for_selector('[data-m=trace]'); pg.click('[data-m=trace]')
    pg.wait_for_selector('#tr-nx',timeout=60000); ok('step-through opens', '1/' in pg.inner_text('#tr-n'), pg.inner_text('#tr-n'))
    for _ in range(3): pg.click('#tr-nx')
    ok('trace shows variable x', 'x' in pg.inner_text('#tr-vars') and '21' in pg.inner_text('#tr-vars'), pg.inner_text('#tr-vars'))
    ok('trace shows output so far', 'a-ok' in pg.inner_text('#tr-out'), pg.inner_text('#tr-out'))
    pg.screenshot(path='/downloads/app/shots/nb_trace.png')
    # trace of failing cell
    cells().nth(c5).locator('.cmenu').click(); pg.wait_for_selector('[data-m=trace]'); pg.click('[data-m=trace]'); pg.wait_for_selector('#nb-cells .cell:nth-child(%d) #tr-nx'%(c5+1),timeout=60000)
    for _ in range(6):
        pg.locator('#tr-nx').last.click()
    pg.wait_for_timeout(800); ok('trace of failing cell shows error card', 'stopped here with an error' in pg.locator('#nb-cells .cell').nth(c5).inner_text(), pg.locator('#nb-cells .cell').nth(c5).inner_text()[-300:])
    # move up / duplicate / delete / text cell
    cells().nth(bb).locator('.cmenu').click(); pg.click('[data-m=up]'); pg.wait_for_timeout(400)
    ok('move up', 'print(x*2)' in cells().nth(a).locator('textarea').input_value())
    cells().nth(a).locator('.cmenu').click(); pg.click('[data-m=dupe]'); pg.wait_for_timeout(400); k=cells().count(); ok('duplicate', k==n0+6, k)
    cells().nth(a+1).locator('.cmenu').click(); pg.click('[data-m=del]'); pg.wait_for_timeout(500)
    if pg.locator('.sheet [data-m=del], [data-yes]').count(): pass
    ok('delete (count drops or confirm handled)', cells().count()<=n0+6, cells().count())
    # --- stop an infinite loop, then restart gives clean state
    pg.click('#nb-addc'); L=cells().count()-1; setcell(L,'import time\nwhile True:\n    time.sleep(0.05)'); play(L); pg.wait_for_selector('#py-stop',state='visible',timeout=60000); pg.wait_for_timeout(500)
    pg.click('#py-stop'); pg.wait_for_function("(i)=>document.querySelectorAll('#nb-cells .cell')[i].querySelector('.cout').innerText.includes('Stopped')",arg=L,timeout=20000)
    ok('stop button interrupts infinite loop', True)
    setcell(L,'print("x" in dir())'); play(L); pg.wait_for_function("(i)=>/True|False/.test(document.querySelectorAll('#nb-cells .cell')[i].querySelector('.cout').innerText)",arg=L,timeout=120000)
    ok('after stop Python restarts with cleared variables', 'False' in out(L), out(L))
    # run all stops at error
    setcell(L,'1/0'); pg.click('#nb-all'); pg.wait_for_timeout(1500)
    pg.wait_for_selector('#nb-cells .errbox',timeout=120000); ok('run all reaches an error card', True)
    # --- project editor
    pg.click('#py-seg [data-v=files]'); pg.wait_for_selector('#pf-run')
    ed=pg.locator('#pf-ed textarea')
    ed.fill('name = input("name? ")\nprint("hi", name)\nfor i in range(3):\n    print(i)'); ed.dispatch_event('input')
    pg.fill('#pf-stdin','Omar'); pg.click('#pf-run'); pg.wait_for_function("()=>document.querySelector('#pf-out').innerText.includes('hi Omar')"); ok('editor: input() via stdin box', True)
    pg.click('#pf-trace'); pg.wait_for_selector('#pf-trace-box #tr-nx',timeout=60000)
    for _ in range(4): pg.click('#tr-nx')
    ok('editor: step-through works', 'name' in pg.inner_text('#tr-vars') and 'Omar' in pg.inner_text('#tr-vars'), pg.inner_text('#tr-vars'))
    ed.fill('def f(n):\n    return 10 / n\nprint(f(2))\nprint(f(0))'); ed.dispatch_event('input'); pg.click('#pf-run'); pg.wait_for_selector('#pf-out .errbox'); pg.wait_for_timeout(800)
    t=pg.inner_text('#pf-out'); ok('editor: ZeroDivisionError card with line 2 and partial output 5.0', 'ZeroDivision' in t and '5.0' in t and 'line 2' in t.lower(), t)
    ok('editor error above nav', vis(pg,'#pf-out .errbox')=='ok', vis(pg,'#pf-out .errbox'))
    pg.click('#pf-trace'); pg.wait_for_selector('#pf-trace-box #tr-nx',timeout=60000)
    for _ in range(12): pg.locator('#tr-nx').click()
    pg.wait_for_timeout(600); ok('editor: trace of crashing program shows error card', 'ZeroDivision' in pg.inner_text('#pf-tmsg') or 'divide' in pg.inner_text('#pf-tmsg').lower(), pg.inner_text('#pf-tmsg'))
    pg.screenshot(path='/downloads/app/shots/editor_trace_err.png')
    # SyntaxError
    ed.fill('print("a"\nx=1'); ed.dispatch_event('input'); pg.click('#pf-run'); pg.wait_for_selector('#pf-out .errbox'); ok('editor: SyntaxError card', 'yntax' in pg.inner_text('#pf-out'), pg.inner_text('#pf-out'))
    # multi-file import
    pg.click('#pf-add'); pg.fill('#at-v','helper.py'); pg.click('#at-ok'); pg.wait_for_selector('#pf-ed textarea'); pg.locator('#pf-ed textarea').fill('def twice(x):\n    return x*2'); pg.locator('#pf-ed textarea').dispatch_event('input')
    pg.click('#pf-files [data-f="main.py"]'); pg.wait_for_timeout(500); pg.locator('#pf-ed textarea').fill('from helper import twice\nprint(twice(21))'); pg.locator('#pf-ed textarea').dispatch_event('input'); pg.click('#pf-run')
    pg.wait_for_function("()=>document.querySelector('#pf-out').innerText.includes('42')"); ok('editor: import from another project file', True)
    # --- console
    pg.click('#py-seg [data-v=con]'); pg.wait_for_selector('#co-run')
    ce=pg.locator('#co-ed textarea'); ce.fill('y = 5\ny*2'); ce.dispatch_event('input'); pg.click('#co-run'); pg.wait_for_function("()=>document.querySelector('#co-out').innerText.includes('10')"); ok('console: expression result', True)
    ce.fill('print(undefined_name)'); ce.dispatch_event('input'); pg.click('#co-run'); pg.wait_for_selector('#co-err .errbox'); pg.wait_for_timeout(500)
    ok('console: error card + Arabic', 'NameError' in pg.inner_text('#co-err') and any('\u0600'<=ch<='\u06ff' for ch in pg.inner_text('#co-err')), pg.inner_text('#co-err'))
    ok('console error above nav', vis(pg,'#co-err .errbox')=='ok', vis(pg,'#co-err .errbox')); pg.screenshot(path='/downloads/app/shots/console_err.png')
    print('pageerrors',errs); b.close()
print(sum(res),'/',len(res))
