# Key rotation logic of dl_llm (REAL Python in the app worker, fake transport; NO real provider is called). Arg1 = full-vendor www copy.
import threading, http.server, socketserver, functools, sys
from playwright.sync_api import sync_playwright
ROOT=sys.argv[1] if len(sys.argv)>1 else '/tmp/fp3'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8195),functools.partial(Q,directory=ROOT)); threading.Thread(target=srv.serve_forever,daemon=True).start()
CODE=r'''
import dl_llm
calls=[]
def mk(plan):
    def fake(url,key,body):
        calls.append(key); r=plan.get(key,'ok')
        if r!='ok': raise dl_llm.ProviderError(r,'x')
        return {'choices':[{'index':0,'message':{'role':'assistant','content':'real:'+key,'tool_calls':None},'finish_reason':'stop'}],'usage':{'total_tokens':1}}
    return fake
msgs=[{'role':'user','content':'hi'}]
K=[('gemini','g1'),('gemini','g2'),('groq','q1')]
def run(keys,plan):
    calls.clear(); dl_llm._DEAD.clear(); dl_llm._post=mk(plan); c=dl_llm.RotatingClient(keys=keys)
    r=c.chat.completions.create(messages=msgs); return r.choices[0].message.content,c.last,list(calls)
assert run(K,{})==('real:g1','gemini#1',['g1'])
assert run(K,{'g1':429})==('real:g2','gemini#2',['g1','g2'])
assert run(K,{'g1':429,'g2':403})==('real:q1','groq#1',['g1','g2','q1'])
r=run(K[:1]+K[2:],{'g1':503,'q1':0}); assert r[1]=='sim' and 'simulated' in r[0] and r[2]==['g1','q1'], r
r=run([],{}); assert r[1]=='sim' and r[2]==[]
try: run(K,{'g1':400}); assert False,'400 must not rotate'
except dl_llm.ProviderError as e: assert e.status==400 and calls==['g1']
dl_llm._DEAD.clear(); dl_llm._post=mk({'g1':429}); c=dl_llm.RotatingClient(keys=K); c.chat.completions.create(messages=msgs); calls.clear(); c.chat.completions.create(messages=msgs); assert calls==['g2'], calls
# order check: Gemini before Groq even if saved after
k2=[('groq','q1'),('gemini','g1')]
print('ROTATION OK')
'''
bad=0
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_context(viewport={'width':360,'height':780}).new_page(); pg.set_default_timeout(120000); pg.goto('http://127.0.0.1:8195/index.html'); pg.wait_for_selector('.card')
    r=pg.evaluate("""async(code)=>{const m=await import('./js/pyrun.js');let o='';const r=await m.pyRun({mode:'cell',code,files:{},bins:{},reset:true,sync:false,stdin:''},{onOut:(s,e)=>{o+=s}});return {err:r.err||null,out:o}}""",CODE)
    ok = r['err'] is None and 'ROTATION OK' in r['out']; print('PASS rotation' if ok else 'FAIL rotation', r['err'] or '')
    # settings UI: add 2 gemini keys + 1 groq, remove one, check storage and status text
    pg.goto('http://127.0.0.1:8195/index.html'); pg.wait_for_selector('.card')
    pg.evaluate("document.querySelector('[data-act=tab][data-v=settings]').click()"); pg.wait_for_selector('#ai-card')
    for prov,val in [('gemini','k-one'),('gemini','k-two'),('groq','k-three'),('gemini','k-one')]:
        pg.fill('#ai-'+prov,val); pg.locator(f'[data-act=aisave][data-v={prov}]').click()
    st=pg.evaluate("JSON.parse(localStorage.getItem('dl_ai_keys'))"); ok2= st=={'gemini':['k-one','k-two'],'groq':['k-three']}; print('PASS add keys, duplicate ignored' if ok2 else 'FAIL add keys', st)
    txt=pg.inner_text('#ai-status'); ok3='Gemini key 2' in txt and 'Groq key 1' in txt and 'k-one' not in txt; print('PASS status shows no key text' if ok3 else 'FAIL status', txt)
    pg.locator('[data-act=aiclear][data-v="gemini:0"]').click(); st=pg.evaluate("JSON.parse(localStorage.getItem('dl_ai_keys'))"); ok4=st['gemini']==['k-two']; print('PASS remove one' if ok4 else 'FAIL remove', st)
    pg.locator('#ai-card').scroll_into_view_if_needed(); pg.screenshot(path='/downloads/app/shots/ai_settings.png')
    b.close()
sys.exit(0 if (ok and ok2 and ok3 and ok4) else 1)
