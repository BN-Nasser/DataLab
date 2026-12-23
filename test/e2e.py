import threading, http.server, socketserver, functools, json, sys, os, time
from playwright.sync_api import sync_playwright
ROOT='/downloads/app/www'; SH='/downloads/app/shots'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
H=functools.partial(Q,directory=ROOT)
socketserver.TCPServer.allow_reuse_address=True
srv=socketserver.TCPServer(('127.0.0.1',8099),H); threading.Thread(target=srv.serve_forever,daemon=True).start()
errs=[]; res=[]
def ok(name,cond,extra=''):
    res.append((name,bool(cond))); print(('PASS ' if cond else 'FAIL ')+name+(' '+str(extra) if not cond else ''))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':540,'height':1204},device_scale_factor=2,accept_downloads=True)
    pg=ctx.new_page()
    pg.on('pageerror',lambda e:errs.append('pageerror '+str(e)))
    pg.on('console',lambda m:errs.append('console '+m.text) if m.type=='error' else None)
    pg.on('dialog',lambda d:d.accept('My query'))
    pg.goto('http://127.0.0.1:8099/index.html'); pg.wait_for_selector('.card',timeout=15000)
    ok('home renders 13 area cards', pg.locator('[data-act=area]').count()>=13, pg.locator('[data-act=area]').count())
    pg.screenshot(path=SH+'/01_home.png')
    # open SQL area
    pg.locator('[data-act=area][data-v=sql]').first.click(); pg.wait_for_selector('.mod')
    left0=pg.locator('.card b').first.inner_text()
    pg.locator('.mod .mh').first.click(); pg.wait_for_selector('.step')
    pg.locator('.step .cb').first.click(); pg.wait_for_selector('.step.done')
    left1=pg.locator('.card b').first.inner_text()
    ok('tick updates steps left instantly', left0!=left1, (left0,left1))
    pg.screenshot(path=SH+'/02_roadmap.png')
    # step sheet edit
    pg.locator('.step .tt').nth(1).click(); pg.wait_for_selector('#e-title'); pg.fill('#e-title','My edited step'); pg.click('#e-save')
    ok('edited step title shown', pg.locator('text=My edited step').count()==1)
    pg.locator('.step .tt').nth(2).click(); pg.wait_for_selector('#e-split'); pg.fill('#e-split','part A\npart B'); pg.click('#e-splitb')
    ok('split step', pg.locator('text=part A').count()==1 and pg.locator('text=part B').count()==1)
    pg.screenshot(path=SH+'/03_stepedit.png')
    # add step
    pg.locator('[data-act=addstep]').first.click(); pg.wait_for_selector('#p-v'); pg.fill('#p-v','Custom step X'); pg.click('#p-ok')
    ok('add custom step', pg.locator('text=Custom step X').count()==1)
    # army filter
    pg.locator('[data-act=army]').first.click(); pg.wait_for_timeout(200)
    ok('army filter hides non-army', pg.locator('.step').count()<8, pg.locator('.step').count())
    pg.locator('[data-act=army]').first.click(); pg.click('[data-act=back]')
    # SQL
    pg.click('.nav a[data-v=sql]'); pg.wait_for_selector('#sq-run',timeout=15000)
    pg.click('#sq-run'); pg.wait_for_selector('#sq-out table'); n=pg.locator('#sq-out tbody tr').count()
    ok('sql default query returns 10 rows', n==10, n)
    pg.screenshot(path=SH+'/04_sql_editor.png')
    pg.fill('#sq-ed','SELECT customer_id, FROM custmers'); pg.click('#sq-run'); pg.wait_for_selector('#sq-out .err')
    ok('error explained', 'comma' in pg.locator('#sq-out').inner_text().lower() or 'custmers' in pg.locator('#sq-out').inner_text().lower(), pg.locator('#sq-out').inner_text())
    pg.screenshot(path=SH+'/05_sql_error.png')
    pg.fill('#sq-ed',"SELECT city, COUNT(*) AS c FROM customers WHERE city='Cairo' GROUP BY city"); pg.click('#sq-dbg'); pg.wait_for_selector('#sq-out .card')
    ok('debug shows stages', pg.locator('#sq-out .card').count()>=3, pg.locator('#sq-out .card').count())
    pg.screenshot(path=SH+'/06_sql_debug.png')
    pg.click('#sq-exp'); pg.wait_for_selector('#sq-out .code'); ok('explain plan', 'SCAN' in pg.locator('#sq-out').inner_text() or 'SEARCH' in pg.locator('#sq-out').inner_text())
    # autocomplete chip
    pg.fill('#sq-ed','SELECT * FROM cust'); pg.evaluate("document.querySelector('#sq-ed').dispatchEvent(new Event('input'))"); pg.wait_for_selector('#sq-ed-chips .chip')
    ok('autocomplete suggests customers', 'customers' in pg.locator('#sq-ed-chips').inner_text())
    # schema
    pg.click('[data-sub=schema]'); pg.wait_for_selector('#sq-pane .card'); ok('schema lists tables', pg.locator('#sq-pane .card').count()>=3)
    pg.screenshot(path=SH+'/07_sql_schema.png')
    # exercises
    pg.click('[data-sub=ex]'); pg.wait_for_selector('[data-e]'); pg.locator('[data-e]').first.click(); pg.wait_for_selector('#ex-ed')
    pg.fill('#ex-ed','SELECT customer_id FROM customers LIMIT 10'); pg.click('#ex-check'); pg.wait_for_selector('#ex-out .card')
    ok('wrong exercise answer rejected', 'Not the same' in pg.locator('#ex-out').inner_text())
    pg.click('#ex-sol'); pg.click('#ex-use'); pg.click('#ex-check'); pg.wait_for_timeout(600)
    ok('right exercise answer accepted', 'Correct' in pg.locator('#ex-out').inner_text(), pg.locator('#ex-out').inner_text())
    pg.screenshot(path=SH+'/08_sql_exercise.png')
    # cli
    pg.click('#ex-back'); pg.click('[data-sub=cli]'); pg.wait_for_selector('#cli-in')
    for c in ['.tables','select count(*) as n from customers;']:
        pg.fill('#cli-in',c); pg.press('#cli-in','Enter')
    t=pg.locator('#cli-out').inner_text(); ok('cli works', 'customers' in t and 'n' in t, t)
    pg.screenshot(path=SH+'/09_sql_cli.png')
    # lessons
    pg.click('[data-sub=lessons]'); pg.wait_for_selector('[data-ex]'); ok('lessons listed', pg.locator('[data-ex]').count()>=10)
    # linux
    pg.click('.nav a[data-v=lx]'); pg.wait_for_selector('#lx-in')
    for c in ['pwd','ls -la','mkdir -p ~/work/api/src','echo hello > ~/work/hello.txt','cat ~/work/hello.txt']:
        pg.fill('#lx-in',c); pg.press('#lx-in','Enter')
    t=pg.locator('#lx-out').inner_text(); ok('lab runs commands', 'hello' in t and '/home/user' in t)
    ok('lab challenge progress', pg.locator('#lx-ch').inner_text().startswith('4/14') or pg.locator('#lx-ch').inner_text().startswith('3/14') , pg.locator('#lx-ch').inner_text()[:30])
    pg.screenshot(path=SH+'/10_linux.png')
    # data hub
    pg.click('.nav a[data-v=data]'); pg.wait_for_selector('#dh-imp')
    open('/tmp/people.csv','w').write('name,age,city\nAhmed,30,Cairo\nSara,25,Giza\nOmar,41,Cairo\n')
    with pg.expect_file_chooser() as fc: pg.click('#dh-imp')
    fc.value.set_files('/tmp/people.csv'); pg.wait_for_selector('[data-myopen]')
    ok('csv imported', 'people' in pg.locator('#dh-my').inner_text())
    pg.click('[data-myopen]'); pg.wait_for_selector('[data-sub=editor]',timeout=15000); pg.click('[data-sub=editor]'); pg.wait_for_selector('#sq-run'); pg.wait_for_timeout(300)
    pg.fill('#sq-ed','SELECT city, COUNT(*) n, AVG(age) FROM people GROUP BY city'); pg.click('#sq-run'); pg.wait_for_selector('#sq-out table')
    ok('imported csv queryable in SQL Studio', pg.locator('#sq-out tbody tr').count()==2, pg.locator('#sq-out').inner_text())
    pg.screenshot(path=SH+'/11_data.png')
    pg.click('.nav a[data-v=data]'); pg.screenshot(path=SH+'/11b_data.png')
    # notebook
    pg.click('.nav a[data-v=nb]'); pg.wait_for_selector('#nb-copy'); pg.screenshot(path=SH+'/12_notebook.png')
    # settings + backup
    pg.click('.nav a[data-v=home]'); pg.click('[data-v=settings]'); pg.wait_for_selector('#bk-status')
    pg.click('[data-act=pickfolder]'); pg.wait_for_timeout(800)
    files=pg.evaluate("Object.keys(window.__mockStore.files)")
    ok('choosing folder triggers a backup file', len(files)==1, files)
    pg.fill('#s-token','ghp_TESTTOKEN'); pg.click('[data-act=savetoken]'); pg.wait_for_timeout(200)
    ok('token saved, hidden', 'saved' in pg.locator('#tok-status').inner_text().lower() and pg.input_value('#s-token')=='')
    pg.screenshot(path=SH+'/13_settings.png')
    bk=pg.evaluate("Object.values(window.__mockStore.files)[0]")
    ok('token not in backup', 'ghp_TESTTOKEN' not in bk)
    ok('backup contains edited step', 'My edited step' in bk and 'Custom step X' in bk)
    # restore: change progress after the backup, then restore the backup and see it revert
    pg.click('[data-act=back]'); pg.locator('[data-act=area][data-v=linux]').first.click(); pg.wait_for_selector('.mod'); pg.locator('.mod .mh').first.click(); pg.locator('.step .cb').first.click(); pg.wait_for_selector('.step.done')
    pg.click('[data-act=back]'); pg.click('[data-v=settings]'); pg.click('[data-act=restorelist]'); pg.wait_for_selector('[data-rf]'); pg.locator('[data-rf]').first.click(); pg.wait_for_timeout(800)
    pg.locator('[data-act=area][data-v=linux]').first.click() if pg.locator('[data-act=area][data-v=linux]').count() else (pg.click('[data-act=back]'), pg.locator('[data-act=area][data-v=linux]').first.click())
    pg.wait_for_selector('.mod'); pg.locator('.mod .mh').first.click()
    ok('restore from backup file reverts later change', pg.locator('.step.done').count()==0, pg.locator('.step.done').count())
    pg.click('[data-act=back]')
    # persistence across reload
    pg.reload(); pg.wait_for_selector('.card'); pg.locator('[data-act=area][data-v=sql]').first.click(); pg.wait_for_selector('.mod'); pg.locator('.mod .mh').first.click()
    ok('progress+edits survive reload', pg.locator('text=My edited step').count()==1 and pg.locator('.step.done').count()>=1)
    # content pack import (signed) + tampered
    import subprocess
    subprocess.run(['node','tools/pack.mjs','sign','packs/sql-cheatsheet-v1.json','/tmp/demo.datalabpack'],check=True,cwd='/downloads/app')
    raw=json.load(open('/tmp/demo.datalabpack')); raw['pack']=raw['pack'].replace('sql-fc-1','sql-fc-9'); json.dump(raw,open('/tmp/bad.datalabpack','w'))
    pg.click('.nav a[data-v=home]'); pg.click('[data-v=settings]'); pg.wait_for_selector('[data-act=importpack]')
    with pg.expect_file_chooser() as fc: pg.click('[data-act=importpack]')
    fc.value.set_files('/tmp/bad.datalabpack'); pg.wait_for_timeout(600)
    ok('tampered pack rejected in UI', 'Signature' in pg.locator('#toast').inner_text(), pg.locator('#toast').inner_text())
    with pg.expect_file_chooser() as fc: pg.click('[data-act=importpack]')
    fc.value.set_files('/tmp/demo.datalabpack'); pg.wait_for_timeout(800)
    pg.click('.nav a[data-v=home]'); pg.click('[data-v=settings]'); pg.wait_for_selector('#pk-list')
    ok('signed pack installed', 'SQL cheat sheet' in pg.locator('#pk-list').inner_text())
    pg.click('[data-act=library]'); pg.wait_for_selector('.sheetm details'); ok('library shows cheat sheet and cards', pg.locator('.sheetm details').count()==9)
    pg.screenshot(path=SH+'/16_library.png'); pg.keyboard.press('Escape'); pg.evaluate("document.querySelector('.sheetm').remove()")
    # wipe + restore from backup
    pg.evaluate("indexedDB.deleteDatabase('datalab')"); 
    # arabic
    pg.goto('http://127.0.0.1:8099/index.html'); pg.wait_for_selector('.card')
    pg.click('[data-v=settings]'); pg.click('#s-lang span[data-v=ar]'); pg.wait_for_timeout(300)
    ok('arabic rtl', pg.evaluate("document.documentElement.dir")=='rtl')
    pg.screenshot(path=SH+'/14_settings_ar.png')
    pg.click('[data-act=back]'); pg.wait_for_timeout(200); pg.screenshot(path=SH+'/15_home_ar.png')
    b.close()
print('ERRORS:',errs[:10])
print('RESULT',sum(1 for _,c in res if c),'/',len(res))
