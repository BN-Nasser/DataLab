D = {}; G = {}
def T(k, s): D[k] = s
T('sql.foundations.1', """A **relational database** stores data in tables that are linked by keys, and you ask questions with SQL.

| Idea | Meaning |
|---|---|
| Table | one kind of thing (customers) |
| Row | one item (one customer) |
| Column | one property (name) |
| Key | a column that identifies or links rows |

**What does this mean?** Store each fact once and link it. SQL then lets you filter, join and total the data without writing loops.""")
T('sql.foundations.2', """| Term | Example |
|---|---|
| Table | `customers` |
| Row | `1, Omar, Cairo` |
| Column | `city` |
| Primary key | `id`: unique, never empty |
| Foreign key | `orders.customer_id` points to `customers.id` |

**What does this mean?** The primary key names a row; a foreign key is how another table refers to it.""")
G['sql.foundations.2'] = [dict(type='table', title='customers', cols=['id (PK)','name','city'], rows=[['1','Omar','Cairo'],['2','Sara','Giza']], caption='Each row has a unique id.')]
T('sql.foundations.3', """A **schema** lists tables, columns, types and keys. An **ER diagram** draws tables as boxes and relations as lines.

| Line | Meaning |
|---|---|
| one to many | one customer has many orders |
| many to many | students and courses, through a middle table |

**What does this mean?** Before writing a query, read the schema: which table has the column you need, and which key joins it to the next table.""")
G['sql.foundations.3'] = [dict(type='flow', nodes=['customers','orders','order_items','products'], hl=[], caption='Each arrow is a one-to-many link through a foreign key.')]
T('sql.foundations.4', """SQL Studio in DataLab.

| Part | Use |
|---|---|
| editor | type a query |
| Run | executes it on real SQLite |
| results | the rows, or the error message |
| schema browser | tables and columns |

**What does this mean?** Read the error message: it names the problem and often the column. Run the query in small pieces when it grows.""")
T('sql.select.6', """Write SQL so a person can read it.

```
SELECT name, city      -- columns, one idea per line
FROM customers
WHERE city = 'Cairo'   -- a short comment
ORDER BY name;
```

| Habit | Why |
|---|---|
| keywords in capitals | easy to scan |
| one clause per line | easy to change |
| `--` comments | explain why, not what |

**What does this mean?** The database ignores layout; people do not.""")
T('sql.joins.7', """A join that "multiplies rows" usually joins on a key that is not unique.

Example: 3 orders and each order has 2 payments. Joining orders to payments gives 6 rows, and `SUM(orders.total)` counts each order twice.

| Check | Command |
|---|---|
| rows before and after | `SELECT COUNT(*)` on each |
| is the key unique? | `GROUP BY key HAVING COUNT(*) > 1` |

**What does this mean?** Fix it by aggregating one side first (a subquery or CTE), then joining the result.""")
T('sql.dml.5', """`RETURNING` gives back the changed rows in the same statement (PostgreSQL; SQLite 3.35 and later).

```
INSERT INTO students (name) VALUES ('Omar') RETURNING id;
UPDATE students SET score = 90 WHERE id = 1 RETURNING *;
```

**What does this mean?** You get the new id or the final values without a second query. MySQL has no RETURNING.""")
T('sql.ddl.4', """Normal forms remove repeated data.

| Form | Rule | Fix |
|---|---|---|
| 1NF | one value per cell, no lists | split `"a,b,c"` into rows |
| 2NF | every column depends on the whole key | move partial data to its own table |
| 3NF | columns depend only on the key, not on each other | move `city` out if it follows `zip` |

**What does this mean?** Each fact is stored once, so a change is made in one place.""")
T('sql.ddl.6', """Design a schema for your own project.

1. List the things (nouns): student, course, enrollment.
2. For each, list its properties; choose a primary key.
3. Draw the links; many-to-many needs a middle table.
4. Add constraints: NOT NULL, UNIQUE, foreign keys.
5. Insert sample rows and write the queries you will need. If a query is hard, the design may need a change.

**What does this mean?** Design for the questions you will ask.""")
T('sql.perf.1', """An **index** is a sorted list of one column's values with pointers to the rows, like a book index.

| Without index | With index |
|---|---|
| read every row | jump to the matching rows |

```
CREATE INDEX idx_orders_customer ON orders (customer_id);
```

**What does this mean?** It helps WHERE, JOIN and ORDER BY on big tables. It costs space and slows writes, and it does little on tiny tables or when most rows match.""")
T('sql.perf.4', """Rewrite a slow query.

1. Measure: `EXPLAIN QUERY PLAN` (SQLite) or `EXPLAIN` (others).
2. Filter early; select only needed columns.
3. Make conditions use the index (no function on the column).
4. Replace a correlated subquery with a join or window.
5. Measure again.

**What does this mean?** Change one thing at a time and compare. The result must stay identical.""")
T('sql.perf.5', """Common anti-patterns.

| Pattern | Problem | Better |
|---|---|---|
| `SELECT *` | reads unneeded columns | list columns |
| `WHERE UPPER(name) = 'X'` | function blocks the index | compare the raw column |
| `LIKE '%word'` | leading wildcard cannot use an index | `LIKE 'word%'` |
| `OR` across columns | hard to index | `UNION` of two queries |
| many tiny queries in a loop | round trips | one query with a join |

**What does this mean?** Most slowness comes from a few of these habits.""")
T('sql.tx.1', """**ACID** describes a safe transaction.

| Letter | Meaning |
|---|---|
| Atomicity | all steps happen or none |
| Consistency | rules (constraints) always hold |
| Isolation | concurrent transactions do not see each other's half-done work |
| Durability | once committed, it survives a crash |

**What does this mean?** A bank transfer is the classic case: debit and credit succeed together or not at all.""")
G['sql.tx.1'] = [dict(type='table', title='ACID', cols=['Letter','Promise'], rows=[['A','all or nothing'],['C','rules hold'],['I','no half-done reads'],['D','survives a crash']], caption='The four promises of a transaction.')]
T('sql.tx.3', """**Isolation levels** trade safety for speed.

| Anomaly | Meaning |
|---|---|
| dirty read | you read data that was not committed |
| non-repeatable read | the same row changes between two reads |
| phantom | new rows appear between two reads |

| Level | Prevents |
|---|---|
| READ COMMITTED | dirty reads |
| REPEATABLE READ | and non-repeatable reads |
| SERIALIZABLE | all of them |

**What does this mean?** Stronger levels are safer but can be slower or cause retries. PostgreSQL's default is READ COMMITTED; MySQL InnoDB's is REPEATABLE READ.""")
T('sql.tx.4', """A **lock** stops two transactions from changing the same row at once. A **deadlock** is when each waits for the other.

Example: A locks row 1 and wants row 2; B locks row 2 and wants row 1. The database stops one with an error.

**What does this mean?** Keep transactions short, touch rows in the same order, and retry after a deadlock error.""")
T('sql.views.3', """Functions and procedures store logic in the database.

| | Function | Procedure |
|---|---|---|
| Returns | a value, usable in SELECT | nothing required, called with CALL |
| Typical use | calculate | do a task |

**What does this mean?** Syntax differs: PostgreSQL uses `CREATE FUNCTION ... $$ ... $$`, MySQL uses `CREATE PROCEDURE ... BEGIN ... END`. SQLite has none. Keep business logic in one place only.""")
T('sql.views.4', """A **materialized view** stores the result of a query on disk (PostgreSQL).

```
CREATE MATERIALIZED VIEW daily_sales AS
SELECT date_trunc('day', created_at) d, SUM(total) FROM orders GROUP BY 1;
REFRESH MATERIALIZED VIEW daily_sales;
```

**What does this mean?** Reading it is fast, but the data is as old as the last REFRESH. A normal view always runs the query again.""")
T('sql.dialects.2', """The same task in three dialects: top 5 customers.

| Dialect | Query end |
|---|---|
| SQLite | `ORDER BY total DESC LIMIT 5` |
| MySQL | `ORDER BY total DESC LIMIT 5` |
| PostgreSQL | `ORDER BY total DESC LIMIT 5` (or `FETCH FIRST 5 ROWS ONLY`) |

**What does this mean?** The core SELECT, JOIN and GROUP BY are the same. Differences are in dates, strings, upsert and extras.""")
T('sql.dialects.3', """| Task | SQLite | MySQL | PostgreSQL |
|---|---|---|---|
| today | `date('now')` | `CURDATE()` | `CURRENT_DATE` |
| join text | `a \\|\\| b` | `CONCAT(a, b)` | `a \\|\\| b` |
| month | `strftime('%Y-%m', d)` | `DATE_FORMAT(d, '%Y-%m')` | `to_char(d, 'YYYY-MM')` |
| limit | `LIMIT n` | `LIMIT n` | `LIMIT n` |

**What does this mean?** When moving a query, check dates and strings first.""")
T('sql.dialects.4', """Plan decision: take the PostgreSQL part of your course only.

**What does this mean?** The new MySQL and PostgreSQL courses cover the dialect details. In this generic SQL course focus on the standard SQL shared by all of them.""")
T('sql.pg.1', """PostgreSQL types beyond the basics.

```
tags text[]              -- array
meta jsonb               -- JSON, indexable
SELECT meta->>'city' FROM users;
SELECT * FROM posts WHERE 'sql' = ANY(tags);
```

**What does this mean?** `->>` returns text, `->` returns JSON. Use arrays and JSONB for flexible data; keep core facts in normal columns.""")
T('sql.pg.3', """Full-text search finds words by meaning of the language, not by pattern.

```
SELECT title FROM docs
WHERE to_tsvector('english', body) @@ to_tsquery('english', 'index & query');
```

**What does this mean?** The text is reduced to word roots (running becomes run), so "indexes" matches "index". Add a GIN index on the tsvector for speed.""")
T('sql.pg.4', """**pgvector** stores embeddings and finds the nearest ones.

```
CREATE EXTENSION vector;
CREATE TABLE chunks (id serial, text text, embedding vector(3));
SELECT text FROM chunks ORDER BY embedding <=> '[0.1,0.2,0.3]' LIMIT 3;
```

**What does this mean?** `<=>` is cosine distance: the smaller, the closer in meaning. This is the search step of the mini-RAG project. Needs the extension on a server (NOT RUN in the app).""")
T('sql.pg.5', """`psql` meta commands (they start with a backslash).

| Command | Does |
|---|---|
| `\\l` | list databases |
| `\\c name` | connect to a database |
| `\\dt` | list tables |
| `\\d table` | describe a table |
| `\\q` | quit |

**What does this mean?** They are psql features, not SQL, so they only work inside psql.""")
T('sql.py.1', """The `sqlite3` module is built into Python.

```
import sqlite3
con = sqlite3.connect("app.db")
cur = con.execute("SELECT name FROM students WHERE score > ?", (50,))
print(cur.fetchall())
con.commit(); con.close()
```

**What does this mean?** Use `?` placeholders for values, never string formatting: that prevents SQL injection.""")
T('sql.py.3', """pandas reads and writes SQL.

```
import pandas as pd
df = pd.read_sql("SELECT * FROM students", con)
df.to_sql("students_copy", con, if_exists="replace", index=False)
```

**What does this mean?** `read_sql` returns a DataFrame; `to_sql` saves one as a table. Do heavy filtering in SQL first, and analysis in pandas after.""")
T('sql.py.4', """SQLAlchemy is a toolkit that works with many databases.

```
from sqlalchemy import create_engine, text
engine = create_engine("sqlite:///app.db")
with engine.connect() as con:
    rows = con.execute(text("SELECT * FROM students WHERE score > :s"), {"s": 50})
```

**What does this mean?** Change the URL to switch from SQLite to PostgreSQL. Named parameters (`:s`) are safe. The ORM maps classes to tables.""")
T('sql.py.5', """`psycopg` (sync) and `asyncpg` (async) are the PostgreSQL drivers for Python.

```
import psycopg
with psycopg.connect("postgresql://user:pw@host/db") as con:
    rows = con.execute("SELECT * FROM students WHERE id = %s", (1,)).fetchall()
```

**What does this mean?** Placeholders differ by driver (`%s` here, `$1` in asyncpg). Keep the password in an environment variable. NOT RUN in the app.""")
T('sql.analytics.4', """Practice 20 exercises from the SQL Academy.

**What does this mean?** Do them in order. For each one: write the query, run it, compare with the expected result, and if it is wrong, find the first row that differs. Re-do the ones you needed hints for the next day.""")
T('sql.analytics.5', """Interview questions follow patterns.

| Pattern | Example |
|---|---|
| top N per group | best product per category (window `ROW_NUMBER`) |
| missing rows | customers without orders (`LEFT JOIN ... IS NULL`) |
| duplicates | `GROUP BY ... HAVING COUNT(*) > 1` |
| running total | `SUM(x) OVER (ORDER BY d)` |
| second highest | `DENSE_RANK() = 2` |

**What does this mean?** Say your plan before typing: tables, join keys, grouping.""")
T('sql.analytics.6', """Debug a broken query.

1. Read the error message.
2. Run the query in parts: the FROM and JOINs first, then add WHERE, then GROUP BY.
3. Check row counts at each step.
4. Common causes: missing GROUP BY column, a quote mismatch, a wrong join key, NULL in a comparison, a WHERE that should be HAVING.

**What does this mean?** Never guess: find the step where the result first goes wrong.""")
T('sql.sqlite.2', """SQLite is flexible about types: a column has a **type affinity**, not a strict type.

| Topic | Note |
|---|---|
| dates | stored as text (`'2025-03-10'`), real number or integer; use `date()`, `strftime()` |
| types | INTEGER, REAL, TEXT, BLOB |
| `PRAGMA table_info(t)` | lists columns |
| `PRAGMA foreign_keys = ON` | turns on foreign key checks (off by default) |

**What does this mean?** Because SQLite does not force types, add CHECK constraints or use `STRICT` tables when you want strictness. This pane is REAL SQLite.""")
