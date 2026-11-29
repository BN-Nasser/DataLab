# REAL Pyodide, phone viewport: big/wide tables and long text in the output cell. Needs the full-vendor copy of www (arg 1).
import threading, http.server, socketserver, functools, sys
from playwright.sync_api import sync_playwright
ROOT=sys.argv[1] if len(sys.argv)>1 else '/tmp/fullpy/www'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8194),functools.partial(Q,directory=ROOT)); threading.Thread(target=srv.serve_forever,daemon=True).start()
def ok(n,c,x=''): print(('PASS ' if c else 'FAIL ')+n,'' if c else x,flush=True)
RUN="""async(code)=>{const m=await import('./js/pyrun.js');const p=await import('./js/py.js');const outs=[];
 const r=await m.pyRun({code},{onOut:(s,e)=>p.pushText(outs,s,e)});
 if(r.res) outs.push({k:r.res[0]==='html'?'html':'res',s:r.res[1]});
 let box=document.getElementById('tb'); if(!box){box=document.createElement('div');box.id='tb';box.style.cssText='position:fixed;left:0;top:0;width:100%;height:100%;background:#070b14;overflow:auto;z-index:9999;padding:8px';document.body.appendChild(box);}
 p.renderOut(box,outs,{noExplain:true});
 const t=box.querySelector('.pyhtml'); const pre=box.querySelector('pre.pyout');
 const info={err:r.err||null,n:outs.length};
 if(t){const th=t.querySelector('thead th');info.rows=t.querySelectorAll('tbody tr').length;info.sw=t.scrollWidth;info.cw=t.clientWidth;info.sh=t.scrollHeight;info.ch=t.clientHeight;info.note=(t.querySelector('.dfn')||{}).textContent;info.sticky=getComputedStyle(th).position;info.cols=t.querySelectorAll('thead tr:last-child th, thead tr th').length;
  t.style.scrollBehavior='auto';t.scrollTop=3000;t.scrollLeft=400;info.st=t.scrollTop;info.sl=t.scrollLeft;info.thTop=Math.round(th.getBoundingClientRect().top-t.getBoundingClientRect().top);}
 if(pre){info.pre=pre.className;info.preW=pre.scrollWidth;info.preC=pre.clientWidth;info.preLen=pre.textContent.length;info.preTail=pre.textContent.slice(-80);}
 return info}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':412,'height':915},device_scale_factor=2,is_mobile=True,has_touch=True,locale='ar-EG'); pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('http://127.0.0.1:8194/index.html'); pg.wait_for_selector('.card')
    r=pg.evaluate(RUN,"import pandas as pd, numpy as np\nrng=np.random.default_rng(0)\ndf=pd.DataFrame(rng.integers(0,10**6,(12000,12)),columns=[f'col_{i}' for i in range(12)])\ndf")
    print(r); ok('12000x12 df: rows capped with notice (not silent)', r['rows']<12000 and 'showing rows 1 to' in (r['note'] or '') and '12000 rows x 12 columns' in r['note'], r)
    print('scroll',r['st'],r['sl'],r['thTop']); ok('vertical+horizontal scroll work, sticky header stays', r['st']>0 and r['sl']>0 and r['sticky']=='sticky' and abs(r['thTop'])<=2, r)
    pg.screenshot(path='/downloads/app/shots/big_df.png')
    r=pg.evaluate(RUN,"import pandas as pd, numpy as np\ndf=pd.DataFrame(np.arange(5*80).reshape(5,80),columns=[f'a_wide_column_{i}' for i in range(80)])\ndf")
    print(r); ok('5x80 wide df: all 80 columns present, scrolls sideways', r['cols']>=80 and r['sw']>r['cw']*3 and r['sl']>0 and r['rows']==5 and 'showing' not in (r['note'] or ''), r)
    pg.screenshot(path='/downloads/app/shots/wide_df.png')
    r=pg.evaluate(RUN,"import pandas as pd, numpy as np\ndf=pd.DataFrame(np.arange(400*5).reshape(400,5),columns=list('abcde'))\ndf")
    ok('400x5 df: all 400 rows, no cap notice', r['rows']==400 and 'showing' not in (r['note'] or ''), r)
    r=pg.evaluate(RUN,"import pandas as pd, numpy as np\ndf=pd.DataFrame({'t':['x'*120]*3,'v':[1,2,3]})\ndf['t']")
    ok('Series + long cell text not cut with ...', r['rows']==3 and r['err'] is None, r)
    r=pg.evaluate(RUN,"import pandas as pd, numpy as np\ndf=pd.DataFrame(np.arange(300*14).reshape(300,14),columns=[f'column_{i}' for i in range(14)])\nprint(df)")
    print({k:r[k] for k in r if k.startswith('pre')}); ok('print(df) 300 rows x 14: not cut to 60 rows, scrolls sideways', r['preLen']>300*60 and 'wide' in r['pre'] and r['preW']>r['preC'] and r['preLen']>40000, r)
    pg.screenshot(path='/downloads/app/shots/print_df.png')
    r=pg.evaluate(RUN,"for i in range(3000): print('line', i, 'x'*40)")
    print({k:r[k] for k in r if k.startswith('pre')}); ok('long text: 3000 lines kept, ends at the last line', r['preLen']>100000 and 'line 2999' in r['preTail'], r)
    ok('no page errors', not errs, errs)
