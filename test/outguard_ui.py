import threading, http.server, socketserver, functools
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8157),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
bad=[]; errs=[]
def ok(name,cond,extra=''):
    print(('PASS ' if cond else 'FAIL ')+name,extra)
    if not cond: bad.append(name)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_context(viewport={'width':412,'height':915}).new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(15000)
    pg.goto('http://127.0.0.1:8157/index.html'); pg.wait_for_selector('.card')
    r=pg.evaluate("""async () => {
      const py = await import('./js/py.js');
      const R = {};
      // merge: two appends of the same stream join
      let o1 = []; py.pushText(o1, 'hello ', false); py.pushText(o1, 'world', false);
      R.merge = o1.length === 1 && o1[0].s === 'hello world';
      // flood: 300k chars into one stream gets capped with a trim note
      let o2 = []; for (let i = 0; i < 300; i++) py.pushText(o2, 'x'.repeat(1000), false);
      R.capped = o2.length === 1 && o2[0].s.length <= 121000 && o2[0].s.indexOf('characters not shown') > 0 && o2[0].s[0] === 'x' && o2[0].s.endsWith('x');
      // rolling tail: newest text survives at the end
      let last = 'TAILMARKER-END-9';
      for (let i = 0; i < 10; i++) py.pushText(o2, 'TAILMARKER-END-' + i, false);
      R.rolls = o2[0].s.endsWith(last);
      // err stream is separate
      py.pushText(o2, 'boom', true);
      R.errSeparate = o2.length === 2 && o2[1].k === 'err' && o2[1].s === 'boom';
      // renderOut: a 40k single output renders the tail with a note
      const box = document.createElement('div'); document.body.appendChild(box);
      const big = [{ k: 'out', s: 'y'.repeat(40000) }];
      py.renderOut(box, big);
      const txt = box.textContent;
      R.longNote = txt.indexOf('Long output (40000 characters)') >= 0;
      R.longTail = box.querySelector('pre').textContent.length === 24000;
      // skip-unchanged: second render with no changes keeps the same DOM nodes
      const n1 = box.firstChild; py.renderOut(box, big); R.skipSame = box.firstChild === n1;
      // changed stream re-renders
      py.pushText(big, 'more', false); py.renderOut(box, big); R.reRender = box.firstChild !== n1;
      // slowLoadHint: loading past the limit hints, ready resets
      const h1 = py.slowLoadHint({ st: 'loading' }, 1000, 50);
      const h2 = py.slowLoadHint({ st: 'loading' }, 2000, 50);
      const h3 = py.slowLoadHint({ st: 'ready' }, 3000, 50);
      const h4 = py.slowLoadHint({ st: 'loading' }, 4000, 50);
      R.hint = h1 === null && typeof h2 === 'string' && h2.indexOf('Retry') >= 0 && h3 === null && h4 === null;
      // throttledRender: first render is immediate, bursts coalesce, trailing render lands
      const box2 = document.createElement('div'); document.body.appendChild(box2);
      const os = [{ k: 'out', s: 'one' }];
      const f = py.throttledRender(box2, os);
      f(); const first1 = box2.firstChild;
      for (let i = 0; i < 5; i++) { py.pushText(os, ' more' + i, false); f(); }
      R.burstSkipped = box2.firstChild === first1;
      await new Promise(r => setTimeout(r, 180));
      R.trailingLanded = box2.firstChild !== first1 && box2.textContent.indexOf('more4') >= 0;
      // flush renders immediately
      const n2 = box2.firstChild; py.pushText(os, ' FIN', false); f.flush();
      R.flushImmediate = box2.firstChild !== n2 && box2.textContent.indexOf('FIN') >= 0;
      return R;
    }""")
    for k in ['merge','capped','rolls','errSeparate','longNote','longTail','skipSame','reRender','hint','burstSkipped','trailingLanded','flushImmediate']:
        ok(k, bool(r.get(k)), str(r.get(k)))
    # segment smoke: Console and Files render without errors (paint path)
    pg.click('.nav a[data-v=nb]'); pg.wait_for_selector('#py-seg')
    pg.click('#py-seg [data-v=con]'); pg.wait_for_selector('#co-run'); pg.wait_for_timeout(200)
    ok('console segment renders', pg.locator('#co-out').count()==1)
    pg.click('#py-seg [data-v=files]'); pg.wait_for_timeout(300)
    ok('files segment renders', pg.locator('#pf-run').count()==1)
    ok('no page errors', not errs, str(errs[:2]))
    b.close()
print('bad',bad,'pageerrors',errs[:3])
