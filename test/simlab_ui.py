import threading, http.server, socketserver, functools, sys, json, re
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8150),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()

src=open('/downloads/app/www/js/simlabs.js').read()
def sols(kid):
    out=[]
    for m in re.finditer(r"\{ id: '(g|d|k)\d+'.*?sol: '((?:[^'\\]|\\.)*)'", src, re.S):
        for line in m.group(2).replace('\\n','\n').split('\n'):
            out.append(line)
    return out
# simpler: import via node dump
import subprocess
dump=subprocess.run(['node','-e',"""
import('/downloads/app/www/js/simlabs.js').then(m=>{const o={};for(const[k,K]of Object.entries(m.SIM_KINDS))o[k]=K.CH.map(c=>({id:c.id,title:c.title,sol:c.sol}));console.log(JSON.stringify(o))})
"""],capture_output=True,text=True)
CH=json.loads(dump.stdout)
bad=[]; errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_context(viewport={'width':412,'height':915}).new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(30000)
    pg.goto('http://127.0.0.1:8150/index.html'); pg.wait_for_selector('.card')
    pg.click('.nav a[data-v=lx]'); pg.wait_for_selector('#lx-seg'); pg.click('#lx-seg [data-v=lab]'); pg.wait_for_selector('#lx-kind')
    # shell lab unchanged sanity
    if 'Linux Lab' in pg.inner_text('#lx-body'): pass
    pg.screenshot(path='/downloads/app/shots/lab_shell.png')
    for kind in ['git','dk','k8s']:
        pg.click(f'#lx-kind [data-v={kind}]'); pg.wait_for_selector('#lx-ch')
        for c in CH[kind]:
            for line in c['sol'].split('\n'):
                pg.fill('#lx-in',line); pg.click('#lx-go')
            txt=pg.inner_text('#lx-out')
            if f'[challenge done: {c["title"]}]' not in txt: bad.append((kind,c['id'],c['title'],txt[-160:]))
        n_done=pg.evaluate(f"()=>Object.keys((JSON.parse(localStorage.getItem('datalab-state')||'{{}}').state||{{}})['lab_{kind}']||{{}}).length") if False else None
        ch=pg.inner_text('#lx-ch')
        if f"{len(CH[kind])}/{len(CH[kind])}" not in ch and 'All ' not in ch: bad.append((kind,'counter',ch[:120]))
    # persistence: reload, git ticks must survive
    pg.reload(); pg.wait_for_selector('.card')
    pg.click('.nav a[data-v=lx]'); pg.wait_for_selector('#lx-seg'); pg.click('#lx-seg [data-v=lab]'); pg.wait_for_selector('#lx-kind')
    pg.click('#lx-kind [data-v=git]'); pg.wait_for_selector('#lx-ch')
    if 'All 12 challenges done' not in pg.inner_text('#lx-ch'): bad.append(('git','persist',pg.inner_text('#lx-ch')[:120]))
    pg.screenshot(path='/downloads/app/shots/lab_git_done.png')
    print('bad',bad,'pageerrors',errs[:3]); b.close()
    sys.exit(1 if bad or errs else 0)
