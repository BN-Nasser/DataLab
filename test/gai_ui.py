import threading, http.server, socketserver, functools, json
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8097),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
S=json.load(open('/downloads/app/test/gai_sols.json'))
def ok(n,c): print(('PASS ' if c else 'FAIL ')+n)
tests=[('linux','linux.script.5'),('linux','linux.proc.5'),('docker','docker.d-compose.3'),('git','git.actions.4'),('git','git.history.4'),('linux','linux.svc.4')]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for area,step in tests:
        pg=b.new_context(viewport={'width':412,'height':915}).new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto('http://127.0.0.1:8097/index.html'); pg.wait_for_selector('.card')
        pg.locator(f'[data-act=area][data-v={area}]').first.click(); pg.wait_for_selector('.mod')
        ok(step+' banner','hands-on' in pg.inner_text('.content'))
        for i in range(pg.locator('.mod .mh').count()):
            try: pg.locator('.mod .mh').nth(i).click(timeout=2000)
            except Exception: pass
        pg.locator(f'.prac[data-v="{step}"]').first.scroll_into_view_if_needed(); pg.locator(f'.prac[data-v="{step}"]').first.click(); pg.wait_for_selector('.ex')
        n=pg.locator('.ex').count()
        for i,sol in enumerate(S[step]):
            ex=pg.locator('.ex').nth(i); ta=ex.locator('textarea'); ta.fill(sol); ta.dispatch_event('input'); ex.locator('.chk').click()
            try: ex.locator('.pass').wait_for(state='visible',timeout=20000); ok(f'{step} ex{i+1}',True)
            except Exception: ok(f'{step} ex{i+1}',False); print(ex.locator('.msg').inner_text()[:200])
        print(step,'errs',errs[:2])
        if step=='rag.llm.3': pg.screenshot(path='/downloads/app/shots/gai_rag.png')
        pg.context.close()
