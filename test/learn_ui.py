import threading, http.server, socketserver, functools, time
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8095),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
res=[]
def ok(n,c,x=''): res.append(bool(c)); print(('PASS ' if c else 'FAIL ')+n,'' if c else x)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_context(viewport={'width':412,'height':915},device_scale_factor=2,is_mobile=True,has_touch=True).new_page(); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('http://127.0.0.1:8095/index.html'); pg.wait_for_selector('.card')
    # Linux lesson
    pg.locator('[data-act=area][data-v=linux]').first.click(); pg.wait_for_selector('.mod')
    ok('hands-on banner', 'hands-on' in pg.inner_text('.content'))
    pg.locator('.mod .mh').nth(1).click()
    pg.wait_for_selector('.prac')
    for _i in range(pg.locator('.prac').count()):
        pg.locator('.prac').nth(_i).click(); pg.wait_for_selector('.ex')
        if pg.locator('.ex .ln').count() and 'docs' in pg.inner_text('.content'): break
        pg.click('[data-act=lessonback]'); pg.wait_for_selector('.mod'); pg.locator('.mod .mh').nth(1).click() if not pg.locator('.prac').count() else None
    ex=pg.locator('.ex').first; ex.locator('.ln').fill('cd docs'); ex.locator('.go').click(); ex.locator('.ln').fill('pwd'); ex.locator('.go').click()
    pg.wait_for_selector('.ex .pass:visible'); ok('linux exercise passes via UI', True)
    pg.screenshot(path='/downloads/app/shots/lesson_sh.png')
    pg.click('[data-act=lessonback]'); pg.wait_for_selector('.mod')
    # git lesson
    pg.click('[data-act=back]'); pg.locator('[data-act=area][data-v=git]').first.click(); pg.wait_for_selector('.mod'); pg.locator('.mod .mh').first.click()
    for _i in range(pg.locator('.prac').count()):
        pg.locator('.prac').nth(_i).click(); pg.wait_for_selector('.ex')
        if pg.locator('.ex .ln').count() and 'git init' in pg.inner_text('.content'): break
        pg.click('[data-act=lessonback]'); pg.wait_for_selector('.mod')
    ex=pg.locator('.ex').first; ex.locator('.ln').fill('git init'); ex.locator('.go').click(); pg.wait_for_selector('.ex .pass:visible'); ok('git exercise passes', True)
    pg.click('[data-act=lessonback]'); pg.click('[data-act=back]')
    # python lesson with real python (needs the full Pyodide vendor; trimmed in some test environments)
    probe=pg.evaluate("async()=>{try{const r=await fetch('vendor/pyodide/python_stdlib.zip',{method:'HEAD'});return r.ok}catch(e){return false}}")
    if not probe:
        print('SKIP python checks: Pyodide vendor not runnable in this environment'); print('errors',errs[:4]); b.close(); print('RESULT',sum(res),'/',len(res)); raise SystemExit(0)
    pg.locator('[data-act=area][data-v=pydata]').first.click(); pg.wait_for_selector('.mod'); pg.locator('.mod .mh').nth(1).click(); pg.locator('.prac').first.click(); pg.wait_for_selector('.ex')
    ex=pg.locator('.ex').first; ta=ex.locator('textarea'); ta.fill('name = "Omar"\nage = 24\nprint(f"{name} is {age}")'); ta.dispatch_event('input'); ex.locator('.chk').click()
    pg.wait_for_selector('.ex >> nth=0 >> .pass:visible',timeout=90000); ok('python check passes', True)
    ex2=pg.locator('.ex').nth(1); ta=ex2.locator('textarea'); ta.fill('nums = [4,8,15,16,23,42]\nlast = nums[-1]\ntotal = sum(nums'); ta.dispatch_event('input'); ex2.locator('.chk').click()
    pg.wait_for_selector('.ex >> nth=1 >> .errbox',timeout=30000); ok('syntax error explained', 'read' in ex2.locator('.errbox').inner_text().lower() or 'bracket' in ex2.locator('.errbox').inner_text().lower(), ex2.locator('.errbox').inner_text())
    ta.fill('nums = [4,8,15,16,23,42]\nlast = nums[-1]\ntotal = sum(nums)'); ta.dispatch_event('input'); ex2.locator('.trc').click(); pg.wait_for_selector('#tr-code',timeout=30000); pg.click('#tr-nx'); pg.click('#tr-nx')
    ok('trace shows variables', 'nums' in pg.inner_text('#tr-vars'), pg.inner_text('#tr-vars'))
    pg.screenshot(path='/downloads/app/shots/lesson_py.png')
    ex2.locator('.chk').click(); pg.wait_for_selector('.ex >> nth=1 >> .pass:visible',timeout=30000)
    pg.click('[data-act=lessonback]'); pg.wait_for_selector('.mod')
    print('errors',errs[:4]); b.close()
print('RESULT',sum(res),'/',len(res))
