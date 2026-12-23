import sqlite3,sys
sys.path.insert(0,'/downloads/app/gen')
import d_gap4
from d_more import SQLX
bad=0
for s in SQLX:
    if s[0] not in [x[0] for x in __import__('d_gap4').SQLX if True] : pass
for s in SQLX:
    if not s[0] in ('sql.foundations.1','sql.foundations.2','sql.foundations.3','sql.foundations.4','sql.select.6','sql.joins.3','sql.joins.7','sql.ddl.4','sql.ddl.5','sql.ddl.6','sql.perf.1','sql.perf.4','sql.perf.5','sql.tx.1','sql.views.2','sql.analytics.1','sql.analytics.2','sql.analytics.3','sql.analytics.6'): continue
    for ex in s[3]:
        db={'HR':'HR_Training.db'}.get(ex[3] if len(ex)>3 else '', 'Retail_Training.db')
        src=sqlite3.connect('file:/downloads/app/www/data/'+db+'?mode=ro',uri=True); c=sqlite3.connect(':memory:'); src.backup(c); src.close()
        buf='';res=None
        try:
            for line in ex[1].replace(';',';\n').split('\n'):
                buf+=line+'\n'
                if sqlite3.complete_statement(buf):
                    cur=c.execute(buf); 
                    if cur.description: res=cur.fetchall()
                    buf=''
            print(s[0],'->',str(res)[:90])
            if not res: print('  NO ROWS'); bad+=1
        except Exception as e: print('ERR',s[0],e); bad+=1
print('bad',bad)
