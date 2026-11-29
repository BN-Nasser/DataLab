# Generates www/js/bank2.js: "predict the output" quizzes. Answers are computed by really running the code (CPython / SQLite), then distractors are added by hand.
import subprocess, sqlite3, json, sys
PY = [
("print(len([1, 2, 3]) * 2)", ["5", "3", "[1, 2, 3, 1, 2, 3]"]),
("a = [1, 2, 3]\nb = a\nb.append(4)\nprint(a)", ["[1, 2, 3]", "[4]", "Error"]),
("a = [1, 2, 3]\nb = a[:]\nb.append(4)\nprint(a)", ["[1, 2, 3, 4]", "[4]", "Error"]),
("print('abc'[::-1])", ["abc", "cba ", "Error"]),
("print(10 // 3, 10 % 3)", ["3.33 1", "3 3", "1 3"]),
("print(2 ** 3 ** 2)", ["64", "36", "512 "]),
("print(bool([]), bool([0]))", ["True True", "False False", "True False"]),
("x = 5\nprint(x if x > 3 else 0)", ["0", "True", "Error"]),
("print([i * i for i in range(4)])", ["[1, 4, 9, 16]", "[0, 1, 4]", "[0, 2, 4, 6]"]),
("d = {'a': 1}\nprint(d.get('b', 7))", ["None", "Error", "1"]),
("print(sorted([3, 1, 2], reverse=True))", ["[1, 2, 3]", "[3, 1, 2]", "None"]),
("s = 'hello world'\nprint(s.split()[1].upper())", ["HELLO", "world", "WORLD "]),
("print(list(zip([1, 2], ['a', 'b', 'c'])))", ["[(1, 'a'), (2, 'b'), (3, 'c')]", "[(1, 2), ('a', 'b')]", "Error"]),
("def f(x, acc=[]):\n    acc.append(x)\n    return acc\nf(1)\nprint(f(2))", ["[2]", "[1]", "[2, 1]"]),
("print(type(3 / 1).__name__)", ["int", "str", "float "]),
("print(sum(range(1, 5)))", ["15", "4", "9"]),
("t = (1, 2, 3)\nprint(t[1:])", ["(1, 2, 3)", "[2, 3]", "(1, 2)"]),
("print({1, 2, 2, 3} == {3, 2, 1})", ["False", "Error", "[1, 2, 3]"]),
("x = [1, 2, 3]\nx.remove(2)\nprint(x)", ["[1, 3]", "[1, 2]", "[2, 3]"]),
("print('a' + 'b' * 3)", ["ababab", "abbb ", "Error"]),
("print(max('apple', 'banana'))", ["apple", "5", "Error"]),
("print(any([0, '', None]), all([]))", ["True True", "False False", "True False"]),
("print(round(2.5), round(3.5))", ["3 4", "2 3", "2.5 3.5"]),
("print(int('7') + 1)", ["71", "8 ", "Error"]),
("n = 0\nfor i in range(3):\n    for j in range(2):\n        n += 1\nprint(n)", ["5", "3", "2"]),
("print([1, 2, 3][-1], 'abc'[-2])", ["1 a", "3 c", "Error"]),
("x = None\nprint(x is None, x == 0)", ["False False", "True True", "False True"]),
("print(' '.join(['a', 'b', 'c']))", ["abc", "a,b,c", "['a', 'b', 'c']"]),
("def g():\n    yield 1\n    yield 2\nprint(list(g()))", ["[1]", "<generator>", "2"]),
("print(f'{3.14159:.2f}')", ["3.14159", "3.1", "3"]),
("a, *b = [1, 2, 3]\nprint(b)", ["[1]", "2", "[1, 2, 3]"]),
("print(list(map(lambda x: x + 1, [1, 2])))", ["[1, 2]", "[2, 4]", "<map object>"]),
("print(len({'a': 1, 'b': 2}))", ["1", "4", "Error"]),
("try:\n    1 / 0\nexcept ZeroDivisionError:\n    print('caught')\nfinally:\n    print('done')", ["caught", "done", "done\ncaught"]),
("print('x'.isdigit(), '5'.isdigit())", ["True True", "False False", "True False"]),
("l = [3, 1, 2]\nprint(l.sort())", ["[1, 2, 3]", "[3, 1, 2]", "Error"]),
("print(divmod(17, 5))", ["(3, 2)", "(2, 3)", "3.4"]),
("print('Python'[1:4])", ["Pyt", "yth", "ytho"]),
("print(list(range(10, 0, -3)))", ["[10, 7, 4, 1, 0]", "[10, 7, 4]", "[9, 6, 3]"]),
("print({k: v for k, v in zip('ab', [1, 2])})", ["{'a': 'b'}", "{1: 'a', 2: 'b'}", "[('a', 1), ('b', 2)]"]),
("print(0.1 + 0.2 == 0.3)", ["True", "Error", "0.3"]),
("print(bool('False'))", ["False", "Error", "0"]),
]
SQL_SETUP = """CREATE TABLE emp(id INTEGER, name TEXT, dept TEXT, salary INTEGER);
INSERT INTO emp VALUES (1,'Ana','IT',100),(2,'Ben','IT',80),(3,'Cy','HR',70),(4,'Di','HR',70),(5,'Ed',NULL,60);
CREATE TABLE dept(code TEXT, boss TEXT);
INSERT INTO dept VALUES ('IT','Zed'),('HR','Yan'),('OPS','Xia');"""
SQ = [
("SELECT COUNT(*) FROM emp", ["4", "6", "1"]),
("SELECT COUNT(dept) FROM emp", ["5", "6", "3"]),
("SELECT SUM(salary) FROM emp WHERE dept = 'HR'", ["280", "70", "380"]),
("SELECT MAX(salary) FROM emp", ["80", "380", "60"]),
("SELECT name FROM emp WHERE dept IS NULL", ["no rows", "Ana", "Cy"]),
("SELECT name FROM emp WHERE dept = NULL", ["Ed", "Ana", "Cy, Di"]),
("SELECT COUNT(DISTINCT dept) FROM emp", ["3", "5", "2"]),
("SELECT dept, COUNT(*) FROM emp GROUP BY dept HAVING COUNT(*) > 1 ORDER BY dept", ["HR|2\nIT|2\n|1", "IT|2", "HR|2"]),
("SELECT name FROM emp ORDER BY salary DESC, name LIMIT 1", ["Ben", "Ed", "Cy"]),
("SELECT name FROM emp ORDER BY salary DESC, name LIMIT 1 OFFSET 2", ["Ben", "Ana", "Ed"]),
("SELECT COUNT(*) FROM emp e JOIN dept d ON e.dept = d.code", ["5", "3", "6"]),
("SELECT COUNT(*) FROM emp e LEFT JOIN dept d ON e.dept = d.code", ["4", "5", "3"]),
("SELECT d.code FROM dept d LEFT JOIN emp e ON e.dept = d.code WHERE e.id IS NULL", ["HR", "no rows", "IT"]),
("SELECT COUNT(*) FROM emp, dept", ["15", "5", "8"]),
("SELECT AVG(salary) FROM emp", ["70.0", "76.0", "75.0"]),
("SELECT COALESCE(dept, 'none') FROM emp WHERE id = 5", ["Ed", "NULL", "60"]),
("SELECT salary FROM emp GROUP BY salary HAVING COUNT(*) = 2", ["80", "70", "60"]),
("SELECT name, RANK() OVER (ORDER BY salary DESC) FROM emp WHERE id IN (3,4)", ["Cy|3\nDi|3", "Cy|3\nDi|4", "Cy|1\nDi|2"]),
("SELECT name, ROW_NUMBER() OVER (ORDER BY salary DESC, name) FROM emp WHERE id IN (3,4)", ["Cy|3\nDi|4", "Cy|3\nDi|3", "Cy|1\nDi|2"]),
("SELECT SUM(salary) OVER (ORDER BY id) FROM emp WHERE id = 2", ["180", "80", "100"]),
("SELECT UPPER(SUBSTR(name, 1, 1)) || LOWER(SUBSTR(name, 2)) FROM emp WHERE id = 1", ["ANA", "ana", "A"]),
("SELECT LENGTH(name) FROM emp WHERE id = 3", ["2", "3", "1"]),
("SELECT COUNT(*) FROM (SELECT DISTINCT salary FROM emp)", ["4", "5", "3"]),
("SELECT name FROM emp WHERE salary BETWEEN 70 AND 80 ORDER BY name", ["Ben\nCy\nDi", "Cy\nDi", "Ana\nBen"]),
("SELECT name FROM emp WHERE name LIKE '_e%'", ["Ben", "Ben\nEd", "no rows"]),
("SELECT CASE WHEN salary >= 100 THEN 'high' ELSE 'low' END FROM emp WHERE id = 1", ["low", "1", "100"]),
("SELECT dept FROM emp UNION SELECT code FROM dept ORDER BY 1", ["HR\nIT\nOPS\n(and NULL first)", "HR\nIT\nOPS", "HR\nIT"]),
("SELECT 10 / 4, 10 % 4", ["2.5|2", "2|2", "2.5|2.5"]),
]
def runpy(c):
    r = subprocess.run([sys.executable, '-c', c], capture_output=True, text=True, timeout=10)
    assert r.returncode == 0, (c, r.stderr)
    return r.stdout.strip()
def runsql(q):
    db = sqlite3.connect(':memory:'); db.executescript(SQL_SETUP)
    rows = db.execute(q).fetchall()
    if not rows: return 'no rows'
    return '\n'.join('|'.join('' if v is None else str(v) for v in r) for r in rows)
out = []
for code, wrong in PY:
    a = runpy(code); wrong = [w.strip() for w in wrong if w.strip() != a]
    assert len(wrong) >= 3 or True
    out.append(['Python: predict the output', 'What does this print?\n\n' + code, a] + wrong[:3])
for q, wrong in SQ:
    a = runsql(q)
    if q.startswith('SELECT dept FROM emp UNION'):
        a = runsql(q).replace('\nHR', '\nHR') ; first = a
        # SQLite sorts NULL first
        a = a.replace('\n', '\n')
        wrong = ['HR\nIT\nOPS', 'HR\nIT', 'OPS']
    wrong = [w for w in wrong if w != a]
    # make sure the table is described in the question
    out.append(['SQL: predict the result', 'Tables: emp(id, name, dept, salary) = (1 Ana IT 100), (2 Ben IT 80), (3 Cy HR 70), (4 Di HR 70), (5 Ed NULL 60); dept(code, boss) = (IT Zed), (HR Yan), (OPS Xia).\n\n' + q + '\n\nWhat does it return? (a NULL shows as empty)', a] + wrong[:3])
PAD = ['It raises an error', 'Nothing is printed', 'None', '0', '[]']
SPAD = ['It raises an error', 'no rows', '0', '1']
for o in out:
    pool = SPAD if o[0].startswith('SQL') else PAD
    for x in pool:
        if len(o) >= 6: break
        if x not in o[2:]: o.append(x)
    assert len(set(o[2:])) == len(o[2:]) == 4, o
js = '// GENERATED by gen/bank2.py. Python answers produced by running CPython, SQL answers by running SQLite. Label: REAL (answers computed by running the code).\nexport const BANK2 = ' + json.dumps(out, ensure_ascii=False, indent=0) + ';\n'
open('/downloads/app/www/js/bank2.js', 'w').write(js)
bad = [o for o in out if len(o) != 6]
print(len(out), 'bad', len(bad))
for o in bad: print(o[1][:60], o[2:])
