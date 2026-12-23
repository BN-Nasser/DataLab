import threading, http.server, socketserver, functools, sys
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8100),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
CASES=[('pydata','pydata.core.1','py','x = (1 +\nprint(x'),('pydata','pydata.core.1','py','print(undefined_name)'),
('sql','sql.select.5','sql','SELEC nope FROM'),('sql','sql.select.5','sql','SELECT nope FROM products'),
('linux','linux.fs.2','term','nonsensecmd --x'),('docker','docker.run.1','term','docker nonsense'),('rag','rag.api.1','cfg','garbage')]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for area,step,kind,code in CASES:
        pg=b.new_context(viewport={'width':412,'height':915}).new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto('http://127.0.0.1:8100/index.html'); pg.wait_for_selector('.card')
        pg.locator(f'[data-act=area][data-v={area}]').first.click(); pg.wait_for_selector('.mod')
        for i in range(pg.locator('.mod .mh').count()):
            try: pg.locator('.mod .mh').nth(i).click(timeout=1500)
            except Exception: pass
        loc=pg.locator(f'.prac[data-v="{step}"]')
        if not loc.count(): print('NOSTEP',step); continue
        loc.first.click(); pg.wait_for_selector('.ex'); ex=pg.locator('.ex').first
        if kind=='term':
            inp=ex.locator('input,textarea').first; inp.fill(code); inp.press('Enter'); pg.wait_for_timeout(800)
            print(kind,step,'->',repr(ex.inner_text()[-160:]))
        else:
            ta=ex.locator('textarea'); ta.fill(code); ta.dispatch_event('input')
            btn=ex.locator('.run') if ex.locator('.run').count() else ex.locator('.chk')
            btn.first.click(); pg.wait_for_timeout(4000)
            print(kind,repr(code[:20]),'-> msg:',repr(ex.locator('.msg').inner_text()[:160]),'| out:',repr(ex.locator('.out').inner_text()[:120]) if ex.locator('.out').count() else '')
        pg.screenshot(path=f'/downloads/app/shots/err_{kind}_{step}.png'); pg.context.close()
