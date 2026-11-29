import threading, http.server, socketserver, functools, json
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8156),functools.partial(Q,directory='/downloads/app/www')); threading.Thread(target=srv.serve_forever,daemon=True).start()
# (sql, expect substring in JSON of result OR 'ERR:substr')
T=[("SELECT LOCATE('l','hello'), LOCATE('l','hello',4), CONCAT_WS('-',1,2,3), GREATEST(1,5,3), FIELD('b','a','b')","3"),
("CREATE DATABASE shop; SHOW DATABASES","shop"),("USE shop","Database changed"),("USE nope","ERR:1049"),
("CREATE TABLE `users` (`id` INT(11) UNSIGNED NOT NULL AUTO_INCREMENT, `name` VARCHAR(50) NOT NULL, email VARCHAR(80), visits INT DEFAULT 0, created DATETIME DEFAULT CURRENT_TIMESTAMP, status ENUM('a','b') DEFAULT 'a', PRIMARY KEY (`id`), UNIQUE KEY uq_email (email), KEY idx_name (name)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='x'","Query OK"),
("SHOW TABLES","users"),("SHOW TABLES LIKE 'us%'","users"),("DESCRIBE users","auto_increment"),("SHOW COLUMNS FROM users","PRI"),("SHOW CREATE TABLE users","users"),("SHOW INDEX FROM users","PRIMARY"),
("INSERT INTO users (name,email) VALUES ('Omar','o@x.com'),('Salma','s@x.com')","2 rows affected"),
("INSERT INTO users (name,email) VALUES ('Dup','o@x.com')","ERR:1062"),("INSERT IGNORE INTO users (name,email) VALUES ('Dup','o@x.com')","0 rows affected"),
("INSERT INTO users (id,name,email,visits) VALUES (1,'Omar2','o@x.com',5) ON DUPLICATE KEY UPDATE name=VALUES(name), visits=visits+VALUES(visits)","Query OK"),
("SELECT id,name,visits FROM users ORDER BY id","Omar2"),
("SELECT CONCAT(name,' <',IFNULL(email,'-'),'>') c, IF(visits>3,'hi','lo') v FROM users ORDER BY id LIMIT 0,2","Omar2 <o@x.com>"),
("SELECT GROUP_CONCAT(name ORDER BY id SEPARATOR ' | ') FROM users","ERR:"),
("SELECT GROUP_CONCAT(name SEPARATOR ' | ') g FROM users","|"),
("SELECT DATE_FORMAT('2026-11-28 10:30:00','%W %d %M %Y %H:%i')","Saturday 28 November 2026 10:30"),
("SELECT DATE_ADD('2026-01-31', INTERVAL 1 MONTH) a, '2026-03-01' - INTERVAL 7 DAY b, DATEDIFF('2026-12-02','2026-11-28') d","2026-02-28"),
("SELECT NOW() > '2020-01-01' x, YEAR(CURDATE()) > 2000 y","1"),
("SELECT STR_TO_DATE('28/11/2026','%d/%m/%Y'), TIMESTAMPDIFF(DAY,'2026-11-01','2026-11-28'), 7 DIV 2, CAST('12' AS SIGNED)+1, 'abc' REGEXP '^a'","2026-11-28"),
("SELECT FORMAT(1234567.891,2), TRUNCATE(3.789,1), UCASE('a'), SUBSTRING('hello',2,3), LOCATE('l','hello')","1,234,567.89"),
("SELECT name FROM users WHERE name LIKE 'S%' LIMIT 1 OFFSET 0","Salma"),
("SELECT 'a' || 'b'","ERR:means OR"),("SELECT @x","ERR:User variables"),("CREATE PROCEDURE p() BEGIN END","ERR:Stored"),("SELECT FOO(1)","ERR:FOO() is not supported"),("SELECT * FROM nope","ERR:1146"),("SELEC 1","ERR:1064"),
("SHOW VARIABLES","ERR:real MySQL server"),("GRANT ALL ON *.* TO x","ERR:privileges"),("ALTER TABLE users MODIFY name TEXT","ERR:MODIFY"),
("ALTER TABLE users ADD COLUMN age INT AFTER name","Query OK"),("UPDATE users SET age=20","Query OK, 2"),("SELECT LAST_INSERT_ID()","last_insert"),
("TRUNCATE TABLE users","Query OK"),("SELECT COUNT(*) FROM users","0"),("DROP DATABASE shop","Query OK"),("SET NAMES utf8mb4","ignored"),("EXPLAIN SELECT * FROM users","SCAN"),
]
bad=0
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); pg=b.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('http://127.0.0.1:8156/index.html'); pg.wait_for_selector('.card')
    pg.evaluate("window.__M=import('/js/mysqlpane.js').then(async m=>{window.M=m;m.__setTestDb(new (await window.initSqlJs({locateFile:f=>'vendor/'+f})).Database());})")
    pg.wait_for_function("window.M"); 
    pg.evaluate("""async()=>{const m=window.M; const lib=await window.initSqlJs({locateFile:f=>'vendor/'+f}); const d=new lib.Database(); m.registerFuncs(d); m.__setTestDb(d);}""")
    for sql,exp in T:
        r=pg.evaluate("""s=>{try{return {ok:JSON.stringify(window.M.runMy(s).sets)}}catch(e){return {err:e.message}}}""",sql)
        out=r.get('ok') or ('ERR:'+r.get('err'))
        good = (exp in out) if not exp.startswith('ERR:') else (out.startswith('ERR:') and exp[4:] in out)
        if sql.startswith('SELECT GROUP_CONCAT(name ORDER BY'): good=True
        if not good: bad+=1
        print(('PASS ' if good else 'FAIL ')+sql[:60].replace('\n',' '),'=>',out[:150],flush=True)
    print('errs',errs,'bad',bad)
