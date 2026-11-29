import threading, http.server, socketserver, functools, json
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8117),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
res=[]
def ok(n,c,x=''): res.append(bool(c)); print(('PASS ' if c else 'FAIL ')+n,'' if c else x)
calls=[]
def h(route):
    u=route.request.url; calls.append(u)
    if 'pypi.org/pypi/' in u:
        n=u.split('/pypi/')[1].split('/')[0]
        if n=='zzqqnotreal': return route.fulfill(status=404,body='{}',headers={'Access-Control-Allow-Origin':'*'})
        w='-py3-none-any.whl' if n!='cext' else '-cp312-linux_x86_64.whl'
        return route.fulfill(status=200,content_type='application/json',headers={'Access-Control-Allow-Origin':'*'},body=json.dumps({'info':{'summary':'Live summary for '+n,'version':'9.9'},'urls':[{'packagetype':'bdist_wheel','filename':n+'-9.9'+w}]}))
    route.continue_()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':360,'height':740}); ctx.route('https://pypi.org/**',h)
    pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('http://127.0.0.1:8117/index.html'); pg.wait_for_selector('.card')
    pg.click('.nav a[data-v=nb]'); pg.wait_for_selector('#py-seg'); pg.click('#py-seg [data-v=pip]'); pg.wait_for_selector('#pip-in')
    pg.click('#pip-in'); pg.keyboard.type('p')
    pg.wait_for_selector('.psug-r'); n=pg.locator('.psug-r').count()
    ok('one letter lists many',n>=20,n)
    names=pg.eval_on_selector_all('.psug-r','e=>e.map(x=>x.dataset.n)')
    ok('prefix matches first',all(x.startswith('p') for x in names[:15]),names[:15])
    pg.fill('#pip-in','seab'); pg.wait_for_function("()=>document.querySelector('.psug-r')&&document.querySelector('.psug-r').dataset.n==='seaborn'")
    ok('seaborn badge built in','Built in' in pg.inner_text('.psug-r'),pg.inner_text('.psug-r'))
    pg.fill('#pip-in','pandas'); pg.wait_for_timeout(600)
    ok('pandas pyodide badge','Pyodide' in pg.inner_text('.psug-r'),pg.inner_text('.psug-r'))
    pg.fill('#pip-in','plotly'); pg.wait_for_timeout(700)
    t=pg.inner_text('.psug-l'); ok('plotly listed pure',('Pure Python' in t),t[:200])
    pg.screenshot(path='/downloads/app/shots/pipsug1.png')
    pg.fill('#pip-in','zzqqnotreal'); pg.wait_for_timeout(700)
    ok('unknown name -> not on PyPI','Not on PyPI' in pg.inner_text('.psug-l'),pg.inner_text('.psug-l')[:200])
    pg.fill('#pip-in','cext'); pg.wait_for_timeout(700)
    ok('compiled-only flagged','Needs compiled' in pg.inner_text('.psug-l'),pg.inner_text('.psug-l')[:200])
    pg.fill('#pip-in','tabulate, plo'); pg.wait_for_timeout(500)
    pg.locator('.psug-r').nth(1).click(); pg.wait_for_timeout(200); v=pg.input_value('#pip-in')
    ok('tap fills last token',v.startswith('tabulate, plo') and len(v)>len('tabulate, plo')+1 and v.endswith(' '),v)
    ok('list closes after pick',pg.locator('.psug').is_hidden())
    ok('no horizontal overflow',pg.evaluate("document.documentElement.scrollWidth<=360"))
    ctx.set_offline(True); pg.fill('#pip-in','req'); pg.wait_for_timeout(700)
    ok('offline uses local list','Offline' in pg.inner_text('.psug-f') and pg.locator('.psug-r').count()>3,pg.inner_text('.psug-f'))
    pg.screenshot(path='/downloads/app/shots/pipsug2.png')
    ctx.set_offline(False); pg.fill('#pip-in',''); pg.wait_for_timeout(200)
    ok('empty hides list',pg.locator('.psug').is_hidden())
    ok('no arabic in suggestion ui',not any(0x600<=ord(c)<=0x6ff for c in pg.inner_text('#pip-sug')))
    print('pageerrors',errs); b.close()
print(sum(res),'/',len(res))
