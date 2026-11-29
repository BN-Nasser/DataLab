import threading, http.server, socketserver, functools, json, sys
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
socketserver.ThreadingTCPServer.allow_reuse_address=True
root=sys.argv[1] if len(sys.argv)>1 else '/downloads/app/www'
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8157),functools.partial(Q,directory=root)); threading.Thread(target=srv.serve_forever,daemon=True).start()
def ok(n,c): print(('PASS ' if c else 'FAIL ')+n)
MD="""# Title مرحبا
Some **bold**, *ital*, ~~gone~~ and `code` with [a link](https://example.com).

- one
  - nested
- [x] done
1. first
2. second

> quote

| a | b |
|---|:-:|
| 1 | 2 |

$$E=mc^2$$

Inline $x^2+1$ and price $5 and $6.

```py
print(1)
```
---
نص عربي طويل هنا
"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_context(viewport={'width':360,'height':780}).new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.add_init_script("window.__urls=[];window.__blobs=[];const _c=URL.createObjectURL;URL.createObjectURL=b=>{window.__blobs.push(b);return _c.call(URL,b)};window.Android={info:()=>JSON.stringify({versionCode:4,versionName:'2.1.0'}),pyList:()=>'[]',listBackups:()=>'[]',secretHas:()=>false,exportFile:(n,m,b)=>{window.__exp=[n,decodeURIComponent(escape(atob(b)))]},openUrl:u=>{window.__urls.push(u)}};")
    pg.goto('http://127.0.0.1:8157/index.html'); pg.wait_for_selector('.card')
    pg.click('.nav a[data-v=nb]'); pg.wait_for_selector('#nb-cells .cell')
    cells=lambda: pg.locator('#nb-cells .cell')
    n0=cells().count()
    pg.click('#nb-addm'); pg.wait_for_timeout(300)
    ok('new md cell starts in edit', cells().nth(n0).locator('textarea').count()==1)
    ta=cells().nth(n0).locator('textarea'); ta.fill(MD); ta.dispatch_event('input')
    cells().nth(n0).locator('.cplay').click(); pg.wait_for_timeout(1200)
    c=cells().nth(n0); h=c.locator('.mdc')
    ok('run renders (no textarea)', c.locator('textarea').count()==0 and h.count()==1)
    ok('heading', h.locator('.mdh.h1').count()==1)
    ok('bold/ital/strike/code', h.locator('b').count()>=1 and h.locator('i').count()>=1 and h.locator('s').count()==1 and h.locator('code').count()>=1)
    ok('nested list', h.locator('ul ul li').count()==1)
    ok('ordered list', h.locator('ol li').count()==2)
    ok('task item', h.locator('li.mdtask').count()==1)
    ok('blockquote', h.locator('blockquote').count()==1)
    ok('table', h.locator('table.mdt th').count()==2 and h.locator('td').count()==2)
    ok('code block', h.locator('pre.code').count()==1 and 'print(1)' in h.locator('pre.code').inner_text())
    ok('hr', h.locator('hr').count()==1)
    ok('math rendered (KaTeX)', h.locator('.mdm.ok .katex').count()==2)
    ok('price dollars not math', 'price $5 and $6' in h.inner_text())
    ok('arabic dir=auto', h.locator('p[dir=auto]').count()>=2 and 'نص عربي' in h.inner_text())
    h.locator('a.mdl').click(); pg.wait_for_timeout(200); ok('link goes to bridge', pg.evaluate('window.__urls')==['https://example.com'])
    c.scroll_into_view_if_needed(); c.screenshot(path='/downloads/app/shots/md1.png')
    # double tap to edit
    h.locator('.mdh').dblclick(); pg.wait_for_timeout(300)
    ok('double tap edits, content kept', c.locator('textarea').count()==1 and 'E=mc^2' in c.locator('textarea').input_value())
    c.locator('.cplay').click(); pg.wait_for_timeout(300); ok('run renders again', c.locator('textarea').count()==0)
    c.locator('.cedit').click(); pg.wait_for_timeout(300); ok('Edit button edits', c.locator('textarea').count()==1)
    ta=c.locator('textarea'); ta.press('Shift+Enter'); pg.wait_for_timeout(500); ok('Shift+Enter renders', cells().nth(n0).locator('.mdc').count()==1)
    # convert md -> code keeps text
    cells().nth(n0).locator('.cmenu').click(); pg.wait_for_selector('[data-m=type]'); pg.click('[data-m=type]'); pg.wait_for_timeout(500)
    c=cells().nth(n0); ok('md->code keeps content', c.locator('textarea').count()==1 and '# Title' in c.locator('textarea').input_value() and 'Code' in c.locator('.chip').first.inner_text())
    c.locator('.cmenu').click(); pg.wait_for_selector('[data-m=type]'); pg.click('[data-m=type]'); pg.wait_for_timeout(500)
    c=cells().nth(n0); ok('code->md keeps content and renders', c.locator('.mdc .mdh').count()==1 and 'Markdown' in c.locator('.chip').first.inner_text())
    # ipynb import keeps types, export keeps types
    nbj={"nbformat":4,"nbformat_minor":5,"metadata":{},"cells":[
      {"cell_type":"markdown","metadata":{},"source":["# Hi\n","text $a$"]},
      {"cell_type":"code","metadata":{},"execution_count":None,"source":["print(1)"],"outputs":[]},
      {"cell_type":"raw","metadata":{},"source":["raw note"]},
      {"cell_type":"markdown","metadata":{},"source":["second **md**"]}]}
    open('/tmp/t.ipynb','w').write(json.dumps(nbj))
    pg.click('#nb-menu'); pg.wait_for_selector('[data-a=imp]')
    with pg.expect_file_chooser() as fc: pg.click('[data-a=imp]')
    fc.value.set_files('/tmp/t.ipynb'); pg.wait_for_timeout(1200)
    kinds=pg.evaluate("[...document.querySelectorAll('#nb-cells .cell .chip')].map(e=>e.innerText.split(' ')[0])")
    ok('import kinds', kinds==['Markdown','Code','Markdown','Markdown'])
    ok('imported md rendered with math', pg.locator('#nb-cells .cell').first.locator('.mdh').count()==1)
    pg.click('#nb-menu'); pg.wait_for_selector('[data-a=exp]')
    pg.click('[data-a=exp]'); pg.wait_for_timeout(800)
    ex=json.loads(pg.evaluate('window.__exp[1]'))
    ok('export types', [c['cell_type'] for c in ex['cells']]==['markdown','code','markdown','markdown'])
    ok('export md source intact', ''.join(ex['cells'][0]['source'])=='# Hi\ntext $a$')
    ok('no page errors', not errs); print(errs)
