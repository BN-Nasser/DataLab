# Store flavor: no app/Terminal updater UI, plan row only, consent sheet before downloads. Negative control: github flavor unchanged.
import threading, http.server, socketserver, functools, json
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8177),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
def fake(store):
    return """window.__calls=[];window.Android={info:()=>JSON.stringify({versionCode:40,versionName:'2.9.20',store:%s}),pyList:()=>'[]',listBackups:()=>'[]',secretHas:()=>false,
updCheck:u=>{window.__calls.push('updCheck')},updInstall:()=>{window.__calls.push('updInstall')},termInstall:()=>{window.__calls.push('termInstall')},
fetchText:(id,u)=>{window.__calls.push('fetch:'+id)},pyDownload:j=>{window.__calls.push('pyDownload')}};""" % ('true' if store else 'false')
def ok(n,c): print(('PASS ' if c else 'FAIL ')+n); return c
res=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for store in (True,False):
        pg=b.new_context(viewport={'width':360,'height':780}).new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.add_init_script(fake(store)); pg.goto('http://127.0.0.1:8177/index.html'); pg.wait_for_selector('.card'); pg.wait_for_timeout(7000)
        tag='store' if store else 'github'
        calls=pg.evaluate('window.__calls')
        res.append(ok(tag+': updater check at launch '+('absent' if store else 'present'), (not any(c in('updCheck','fetch:uamain') for c in calls)) if store else ('updCheck' in calls)))
        res.append(ok(tag+': home update icon '+('absent' if store else 'present'), (pg.query_selector('.updbtn') is None) if store else (pg.query_selector('.updbtn') is not None)))
        pg.evaluate("document.querySelector('.iconbtn[data-v=settings]').click()"); pg.wait_for_timeout(800)
        t=pg.inner_text('body')
        res.append(ok(tag+': settings app-update card '+('absent' if store else 'present'), (pg.query_selector('#u-url') is None) if store else (pg.query_selector('#u-url') is not None)))
        res.append(ok(tag+': terminal card '+('absent' if store else 'present'), (pg.query_selector('#tm-card') is None) if store else (pg.query_selector('#tm-card') is not None)))
        rows=pg.evaluate("[...document.querySelectorAll('.uar')].map(e=>e.dataset.k)")
        res.append(ok(tag+': update rows '+str(rows), (set(rows)=={'plan'}) if store else (set(rows)=={'app','plan','term'})))
        pg.screenshot(path='/downloads/app/shots/store_settings_%s.png'%tag)
        # consent before download
        pg.evaluate("""import('./js/util.js').then(m=>{ const B=m.makeBridge(); window.__ev=[]; B.on('pydl',v=>window.__ev.push(v)); B.pyDownload(JSON.stringify([{name:'a.whl',size:1500000,sha:'0'.repeat(64),url:'https://cdn.jsdelivr.net/x/a.whl'}])); })"""); pg.wait_for_timeout(500)
        sheet=pg.query_selector('#dc-ok') is not None
        direct='pyDownload' in pg.evaluate('window.__calls')
        if store:
            res.append(ok('store: consent sheet shown, nothing downloaded yet', sheet and not direct))
            txt=pg.inner_text('.sheetm'); res.append(ok('store: sheet names host and size', 'cdn.jsdelivr.net' in txt and '1.5 MB' in txt and 'SHA-256' in txt))
            pg.screenshot(path='/downloads/app/shots/store_consent.png')
            pg.click('#dc-no'); pg.wait_for_timeout(300)
            res.append(ok('store: cancel -> no download, error event', 'pyDownload' not in pg.evaluate('window.__calls') and 'cancelled' in ''.join(pg.evaluate('window.__ev'))))
            pg.evaluate("""import('./js/util.js').then(m=>{ m.makeBridge().pyDownload(JSON.stringify([{name:'a.whl',size:10,sha:'0'.repeat(64),url:'https://cdn.jsdelivr.net/x/a.whl'}])); })"""); pg.wait_for_timeout(300)
            pg.click('#dc-ok'); pg.wait_for_timeout(300)
            res.append(ok('store: Download -> native download starts', 'pyDownload' in pg.evaluate('window.__calls')))
        else:
            res.append(ok('github: no sheet, direct native download (unchanged)', (not sheet) and direct))
        res.append(ok(tag+': no page errors', not errs)); print(errs)
print('ALL PASS' if all(res) else 'SOME FAIL', sum(res),'/',len(res))
