import threading, http.server, socketserver, functools
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8173),functools.partial(Q,directory='/tmp/fp2')); threading.Thread(target=srv.serve_forever,daemon=True).start()
O='/downloads/out/uptodown/screenshots/'
HIDE="""()=>{document.querySelectorAll('button,span,div,a,b,i,small').forEach(e=>{if(e.children.length<=2&&/^\\s*(Army[- ]filter off|Army[- ]friendly|Army-friendly steps only)\\s*$/i.test(e.innerText||'')) e.style.display='none';if(e.matches&&e.matches('[data-act=army]'))e.style.display='none'})}"""
def shot(pg,name):
    pg.evaluate(HIDE); pg.wait_for_timeout(250); pg.screenshot(path=O+name)
def th(pg,t): pg.evaluate("t=>{document.documentElement.dataset.theme=t}",t); pg.wait_for_timeout(300)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_context(viewport={'width':360,'height':780},device_scale_factor=3).new_page(); pg.set_default_timeout(15000)
    pg.goto('http://127.0.0.1:8173/index.html'); pg.wait_for_selector('.card'); pg.wait_for_timeout(1500)
    shot(pg,'01-home.png')
    pg.evaluate("document.querySelector('[data-act=area][data-v=myplan]').click()"); pg.wait_for_timeout(700); shot(pg,'02-plan.png'); pg.click('[data-act=back]')
    pg.click('.nav a[data-v=sql]'); pg.wait_for_selector('#sq-run'); pg.click('#sq-run'); pg.wait_for_selector('#sq-out table'); shot(pg,'03-sql.png')
    pg.click('.nav a[data-v=nb]'); pg.wait_for_selector('#nb-cells .cell')
    cells=lambda: pg.locator('#nb-cells .cell')
    pg.click('#nb-addc'); i=cells().count()-1; ta=cells().nth(i).locator('textarea'); ta.fill('sales = {"Cairo": 120, "Giza": 95, "Alex": 80}\nfor c, v in sales.items():\n    print(c, v)\nprint("total", sum(sales.values()))'); ta.dispatch_event('input'); cells().nth(i).locator('.cplay').click()
    pg.wait_for_selector('#nb-cells .cell:nth-last-child(2) .cout >*', timeout=100000); pg.wait_for_timeout(1500); pg.evaluate("document.querySelector('#nb-cells .cell:nth-last-child(2)').scrollIntoView({block:'center'})"); pg.wait_for_timeout(300); shot(pg,'04-python-notebook.png')
    pg.wait_for_selector('#nb-cells .cell:nth-last-child(2) .cout >*', timeout=100000); pg.wait_for_timeout(1500); pg.evaluate("document.querySelector('#nb-cells .cell:nth-last-child(2)').scrollIntoView({block:'center'})"); pg.wait_for_timeout(300); shot(pg,'04-python-notebook.png')
    pg.click('.nav a[data-v=jup]'); pg.wait_for_timeout(800); shot(pg,'05-jupyter-folders.png')
    pg.click('.nav a[data-v=data]'); pg.wait_for_selector('[data-fold]'); shot(pg,'06-data-folders.png')
    pg.click('[data-fold=sql]'); pg.wait_for_timeout(400); shot(pg,'07-data-sql-folder.png')
    pg.click('.nav a[data-v=lx]'); pg.wait_for_selector('#lx-in')
    for c in ['pwd','mkdir -p ~/work/api','echo hello > ~/work/hello.txt','ls -la ~/work','cat ~/work/hello.txt']:
        pg.fill('#lx-in',c); pg.press('#lx-in','Enter')
    pg.wait_for_timeout(500); shot(pg,'08-linux-lab.png')
    pg.click('.nav a[data-v=home]'); pg.wait_for_timeout(2000); th(pg,'dracula'); shot(pg,'09-theme-dracula.png')
    th(pg,'light'); shot(pg,'10-theme-light.png')
    b.close()
print('done')
