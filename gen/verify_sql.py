import sqlite3,sys,shutil
sys.path.insert(0,'/downloads/app/gen')
import d_sql
from d_more import SQLX
bad=0
for s in SQLX:
    for ex in s[3]:
        db={'HR':'HR_Training.db'}.get(ex[3] if len(ex)>3 else '', 'Retail_Training.db')
        src=sqlite3.connect('file:/downloads/app/www/data/'+db+'?mode=ro',uri=True); c=sqlite3.connect(':memory:'); src.backup(c); src.close()
        try:
            cur=None
            for st in [x for x in ex[1].split(';') if x.strip()]: cur=c.execute(st)
            if cur is None or not cur.description: print('NO RESULT',s[0]); bad+=1
        except Exception as e: print('ERR',s[0],e); bad+=1
print('sql solutions checked, bad =',bad)
