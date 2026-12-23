import threading, http.server, socketserver, functools, json
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8093),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
FAKE="""window.__calls=[];window.Android={info:()=>'{}',pyList:()=>'[]',listBackups:()=>'[]',secretHas:()=>true,secretSet:()=>true,
ghCall:function(id,m,p,b){window.__calls.push([m,p,b]);let st=200,body={};if(p=='/user')body={login:'BN-Nasser',public_repos:3};else if(p.startsWith('/user/repos')&&m=='GET')body=[{name:'a',private:true}];else if(m=='POST'){st=201;body={full_name:'BN-Nasser/x'}}else if(m=='GET'){st=404;body={message:'Not Found'}}else{body={content:{html_url:'https://github.com/BN-Nasser/x/blob/main/f.md'}}}
setTimeout(()=>window.__native('gh',JSON.stringify({id:id,status:st,body:JSON.stringify(body)})),30)}};"""
def ok(n,c): print(('PASS ' if c else 'FAIL ')+n)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_context(viewport={'width':412,'height':915}).new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.add_init_script(FAKE); pg.goto('http://127.0.0.1:8093/index.html'); pg.wait_for_selector('.card')
    pg.evaluate("document.querySelector('[data-v=settings]')&&document.querySelector('[data-v=settings]').click()")
    pg.wait_for_selector('[data-act=ghtools]'); pg.click('[data-act=ghtools]'); pg.wait_for_selector('#gh-v')
    pg.click('#gh-v'); pg.wait_for_function("document.querySelector('#gh-out').innerText.includes('Signed in')"); ok('verify',True)
    pg.click('#gh-c'); pg.fill('#n-name','my-repo'); pg.click('#n-go'); pg.wait_for_selector('#gc-ok')
    n0=pg.evaluate('window.__calls.length'); ok('no call before confirm', n0==1); pg.screenshot(path='shots/gh_confirm.png')
    pg.click('#gc-ok'); pg.wait_for_function("document.querySelector('#gh-out').innerText.includes('Created')")
    c=pg.evaluate('window.__calls'); ok('create is private', json.loads(c[-1][2])['private'] is True)
    pg.click('#gh-p'); pg.fill('#p-repo','x'); pg.fill('#p-path','f.md'); pg.fill('#p-body','hi'); pg.click('#p-go'); pg.click('#gc-ok')
    pg.wait_for_function("document.querySelector('#gh-out').innerText.includes('Pushed')"); ok('push',True); print('errs',errs)
