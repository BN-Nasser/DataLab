import threading, http.server, socketserver, functools, sys
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8098),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
res=[]
def ok(n,c,x=''): res.append(bool(c)); print(('PASS ' if c else 'FAIL ')+n,'' if c else x)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':412,'height':915},device_scale_factor=2.625,is_mobile=True,has_touch=True)
    pg=ctx.new_page(); cdp=ctx.new_cdp_session(pg)
    pg.goto('http://127.0.0.1:8098/index.html'); pg.wait_for_selector('.card')
    def tp(t,y): cdp.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':([{'x':200,'y':y}] if t!='touchEnd' else [])})
    def swipe(dist=-600):
        y0=700 if dist<0 else 150; step=-25 if dist<0 else 25; tp('touchStart',y0); y=y0
        for _ in range(min(40,abs(dist)//25+1)): y+=step; tp('touchMove',max(10,min(900,y))); pg.wait_for_timeout(12)
        tp('touchEnd',y); pg.wait_for_timeout(450)
    def check(name):
        info=pg.evaluate("(()=>{const c=document.querySelector('.content');const n=document.querySelector('.nav').getBoundingClientRect();return {sh:c.scrollHeight,ch:c.clientHeight,st:c.scrollTop,navBottom:n.bottom,vh:innerHeight,docScroll:document.scrollingElement.scrollTop}})()")
        ok(name+' nav visible', info['navBottom']<=info['vh']+1, info)
        if info['sh']>info['ch']+5:
            swipe(); st=pg.evaluate("document.querySelector('.content').scrollTop"); ok(name+' touch-scrolls', st>50, (info,st))
            [swipe(-5000) for _ in range(6)]; info2=pg.evaluate("(()=>{const c=document.querySelector('.content');return c.scrollTop+c.clientHeight>=c.scrollHeight-2})()"); ok(name+' reaches bottom', info2)
            [swipe(5000) for _ in range(6)]
        else: print('  (no overflow on',name,')',info)
    check('home')
    pg.locator('[data-act=area][data-v=sql]').first.click(); pg.wait_for_selector('.mod'); check('roadmap')
    pg.locator('.mod .mh').first.click(); check('roadmap-open')
    pg.click('[data-act=back]'); pg.click('.nav a[data-v=sql]'); pg.wait_for_selector('#sq-run'); pg.click('#sq-run'); pg.wait_for_selector('#sq-out table'); check('sql')
    pg.click('[data-sub=lessons]'); pg.wait_for_selector('[data-ex]'); check('lessons')
    pg.click('[data-sub=ex]'); pg.wait_for_selector('[data-e]'); check('exercises')
    pg.click('[data-sub=schema]'); check('schema')
    pg.click('.nav a[data-v=lx]'); pg.wait_for_selector('#lx-in'); check('linux')
    pg.click('.nav a[data-v=nb]'); pg.wait_for_selector('#nb-cells .cell'); check('python-notebook')
    pg.click('.nav a[data-v=home]'); pg.locator('[data-act=area][data-v=linux]').first.click(); pg.wait_for_selector('.mod'); pg.locator('.mod .mh').nth(1).click(); pg.locator('.prac').first.click(); pg.wait_for_selector('.ex'); check('lesson')
    pg.click('.nav a[data-v=data]'); pg.wait_for_selector('#dh-imp'); check('data')
    pg.click('.nav a[data-v=home]'); pg.click('[data-v=settings]'); pg.wait_for_selector('#bk-status'); check('settings')
    pg.screenshot(path='/downloads/app/shots/s_settings_412.png')
    b.close()
print('RESULT',sum(res),'/',len(res))
