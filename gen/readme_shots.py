# Fresh README screenshots: headless Chrome, 412x892 @2x, real app code, bundled sample data. Not a phone.
import threading, http.server, socketserver, functools
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8171),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
O='/downloads/app/docs/screenshots/'
HIDE="""()=>{document.querySelectorAll('button,span,div,a,b,i,small').forEach(e=>{if(e.children.length<=2&&/^\\s*(Army[- ]filter off|Army[- ]friendly|Army-friendly steps only)\\s*$/i.test(e.innerText||'')) e.style.display='none';if(e.matches&&e.matches('[data-act=army]'))e.style.display='none'})}"""
def shot(pg,path):
    pg.evaluate(HIDE); pg.wait_for_timeout(150); pg.screenshot(path=path)
def th(pg,t): pg.evaluate("t=>{document.documentElement.dataset.theme=t}",t); pg.wait_for_timeout(300)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_context(viewport={'width':412,'height':892},device_scale_factor=2).new_page(); pg.set_default_timeout(120000)
    pg.goto('http://127.0.0.1:8171/index.html'); pg.wait_for_selector('.card'); pg.wait_for_timeout(1200)
    shot(pg,O+'01-home.png')
    pg.locator('[data-act=area][data-v=sql]').first.click(); pg.wait_for_selector('.mod'); pg.locator('.mod .mh').first.click(); pg.wait_for_timeout(500); shot(pg,O+'02-roadmap.png'); pg.click('[data-act=back]')
    pg.click('.nav a[data-v=sql]'); pg.wait_for_selector('#sq-run'); pg.click('#sq-run'); pg.wait_for_selector('#sq-out table'); shot(pg,O+'03-sql.png')
    pg.click('.nav a[data-v=nb]'); pg.wait_for_selector('#nb-cells .cell')
    cells=lambda: pg.locator('#nb-cells .cell')
    pg.click('#nb-addc'); i=cells().count()-1; ta=cells().nth(i).locator('textarea'); ta.fill('import pandas as pd\ndf = pd.DataFrame({"city":["Cairo","Giza","Alex"],"sales":[120,95,80]})\ndf.describe()'); ta.dispatch_event('input'); cells().nth(i).locator('.cplay').click()
    pg.wait_for_selector('#nb-cells .cell:last-child .cout table, #nb-cells .cell:last-child .cout .pyout'); pg.wait_for_timeout(1500); pg.evaluate("document.querySelector('#nb-cells .cell:last-child').scrollIntoView({block:'center'})"); pg.wait_for_timeout(300); shot(pg,O+'04-python-notebook.png')
    pg.click('.nav a[data-v=lx]'); pg.wait_for_selector('#lx-in')
    for c in ['pwd','mkdir -p ~/work/api','echo hello > ~/work/hello.txt','ls -la ~/work','cat ~/work/hello.txt']:
        pg.fill('#lx-in',c); pg.press('#lx-in','Enter')
    pg.wait_for_timeout(500); shot(pg,O+'05-linux-lab.png')
    pg.click('.nav a[data-v=home]'); pg.wait_for_timeout(6000)
    for k,t in [('06-theme-light','light'),('07-theme-dracula','dracula'),('08-theme-amoled','amoled')]:
        th(pg,t); shot(pg,O+k+'.png')
    th(pg,'midnight')
    pg.evaluate("document.querySelector('.iconbtn[data-v=settings]').click()"); pg.wait_for_timeout(600); shot(pg,O+'09-settings.png')
    pg.evaluate("document.querySelector('[data-fold=ds]').click()"); pg.evaluate("document.querySelector('#dl-card').scrollIntoView()"); pg.wait_for_timeout(500); shot(pg,O+'10-downloads.png')
    b.close()
print('done')
