import threading, http.server, socketserver, functools
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8198),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
def ok(n,c,x=''): print(('PASS ' if c else 'FAIL ')+n,'' if c else x,flush=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':412,'height':915},device_scale_factor=2,is_mobile=True,has_touch=True)
    pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('http://127.0.0.1:8198/index.html'); pg.wait_for_selector('.card'); pg.click('.nav a[data-v=nb]'); pg.wait_for_selector('#nb-cells .cell')
    n=pg.locator('#nb-cells > .cell').count(); ok('bars = cells+1', pg.locator('.cadd').count()==n+1, (n,pg.locator('.cadd').count()))
    pg.locator('.cadd').nth(2).locator('[data-k=code]').click(); pg.wait_for_timeout(300)
    ok('add code below cell 2', pg.locator('#nb-cells > .cell').count()==n+1 and pg.locator('#nb-cells > .cell').nth(2).locator('textarea').count()==1)
    ok('new cell focused', pg.evaluate("document.activeElement && document.activeElement.tagName")=='TEXTAREA')
    pg.locator('.cadd').nth(0).locator('[data-k=md]').click(); pg.wait_for_timeout(300)
    ok('add text at top', pg.locator('#nb-cells > .cell').count()==n+2 and pg.locator('#nb-cells > .cell').nth(0).locator('.cedit').count()==1)
    c0=pg.locator('#nb-cells > .cell').count()
    pg.locator('#nb-cells > .cell').nth(0).locator('.cdel').click(); pg.wait_for_timeout(300)
    ok('delete empty text cell (no prompt)', pg.locator('#nb-cells > .cell').count()==c0-1)
    pg.on('dialog',lambda d:d.accept())
    c1=pg.locator('#nb-cells > .cell').count(); pg.locator('#nb-cells > .cell').nth(1).locator('.cdel').click(); pg.wait_for_timeout(300)
    ok('delete cell with code (confirm)', pg.locator('#nb-cells > .cell').count()==c1-1)
    pg.screenshot(path='/downloads/app/shots/nb3_cells.png')
    # run & advance needs the real Pyodide vendor (trimmed in some test environments)
    probe=pg.evaluate("async()=>{try{const r=await fetch('vendor/pyodide/python_stdlib.zip',{method:'HEAD'});return r.ok}catch(e){return false}}")
    if not probe: print('SKIP run/advance + retry checks: Pyodide vendor not runnable here',flush=True)
    if probe:
     cells=pg.locator('#nb-cells > .cell'); fi=pg.evaluate("[...document.querySelectorAll('#nb-cells > .cell')].findIndex(c=>c.querySelector('.cplay'))"); first=cells.nth(fi)
     ta=first.locator('textarea'); ta.fill('print(21*2)'); ta.dispatch_event('input')
     first.locator('.cnext').click(); first.locator('.cout pre').first.wait_for(timeout=120000)
     pg.wait_for_timeout(500)
     ok('run result', '42' in cells.nth(fi).locator('.cout').inner_text())
     ok('focus advanced to next cell', pg.evaluate("document.activeElement.closest('.cell')===document.querySelectorAll('#nb-cells > .cell')[%d]"%(fi+1)))
     # last cell advance creates a new one
     cn=pg.locator('#nb-cells > .cell').count(); last=cells.nth(cn-1)
     if last.locator('textarea').count():
        t2=last.locator('textarea'); t2.fill('1+1'); t2.dispatch_event('input'); last.locator('.cnext').click(); pg.wait_for_timeout(4000)
        ok('advance on last cell adds one', pg.locator('#nb-cells > .cell').count()==cn+1)
    # fatal path
    pg2=ctx.new_page(); pg2.route('**/python_stdlib.zip', lambda r: r.fulfill(status=404, body='nope'))
    pg2.goto('http://127.0.0.1:8198/index.html'); pg2.wait_for_selector('.card'); pg2.click('.nav a[data-v=nb]'); pg2.wait_for_selector('#nb-cells .cell')
    pg2.locator('#nb-cells > .cell').nth(1).locator('.cplay').click()
    pg2.wait_for_selector('.pystat.bad',timeout=90000)
    ok('banner failed + Retry visible', pg2.locator('#py-retry').is_visible(), pg2.locator('.pystat').inner_text())
    ok('cell shows error not hang', 'failed to start' in pg2.locator('#nb-cells > .cell').nth(1).locator('.cout').inner_text())
    pg2.click('#py-diag'); pg2.wait_for_selector('.pydiag'); t=pg2.locator('.pydiag').inner_text()
    ok('log names the 404 stdlib', 'python_stdlib.zip: HTTP 404' in t, t[-600:])
    pg2.wait_for_timeout(2500); t2=pg2.locator('.pydiag').inner_text()
    ok('log has SHA-256 section, names bad/failed files (SIMULATED: files 404 here)', 'runtime file SHA-256' in t2 and ('HASH BAD' in t2 or 'hash fail' in t2) and 'python_stdlib.zip' in t2.split('runtime file SHA-256')[1], t2[-400:])
    pg2.screenshot(path='/downloads/app/shots/nb3_diag.png')
    pg2.keyboard.press('Escape'); pg2.evaluate("document.querySelectorAll('.sheetm').forEach(e=>e.remove())")
    if probe:
        pg2.unroute('**/python_stdlib.zip'); pg2.click('#py-retry'); pg2.wait_for_selector('.pystat.ready',timeout=120000)
        ok('Retry recovers after files fixed', True)
        pg2.locator('#nb-cells > .cell').nth(1).locator('.cplay').click(); pg2.wait_for_function("!/failed to start/.test(document.querySelectorAll('#nb-cells > .cell')[1].querySelector('.cout').innerText) && document.querySelectorAll('#nb-cells > .cell')[1].querySelector('.cout').innerText.length>0",timeout=90000)
        ok('cell runs after retry', True, pg2.locator('#nb-cells > .cell').nth(1).locator('.cout').inner_text()[:80])
    print('errs',errs[:3])
