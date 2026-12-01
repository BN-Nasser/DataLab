D = {}; G = {}
def T(k, s): D[k] = s
T('pgsql.diff.2', """Three PostgreSQL habits.

| Need | PostgreSQL | MySQL |
|---|---|---|
| case-insensitive match | `name ILIKE 'o%'` | `LIKE` (already case-insensitive) |
| skip rows | `LIMIT 10 OFFSET 20` | the same |
| get changed rows back | `INSERT ... RETURNING id` | not available |

```
INSERT INTO students (name) VALUES ('Omar') RETURNING id;
```

**What does this mean?** In PostgreSQL, LIKE is case-sensitive, so use ILIKE. RETURNING gives the new id in the same statement, with no second query. This pane is REAL PostgreSQL (PGlite).""")
T('pgsql.diff.3', """Dates in PostgreSQL.

| Task | Query |
|---|---|
| now plus 7 days | `now() + INTERVAL '7 days'` |
| cut to the month | `date_trunc('month', d)` |
| format as text | `to_char(d, 'YYYY-MM')` |
| days between | `d2 - d1` (a number of days for dates) |

**What does this mean?** MySQL uses `DATE_FORMAT` and `DATEDIFF`; PostgreSQL uses `to_char` and subtraction. `date_trunc` keeps a date and is handy for grouping by month.""")
T('pgsql.diff.4', """Upsert in PostgreSQL.

```
INSERT INTO stock (sku, qty) VALUES ('A1', 5)
ON CONFLICT (sku) DO UPDATE SET qty = stock.qty + EXCLUDED.qty;
```

| MySQL | PostgreSQL |
|---|---|
| `ON DUPLICATE KEY UPDATE` | `ON CONFLICT (key) DO UPDATE` |
| `VALUES(qty)` | `EXCLUDED.qty` |

**What does this mean?** `EXCLUDED` is the row you tried to insert. `DO NOTHING` skips the conflicting row.""")
T('pgsql.types.1', """PostgreSQL has real array and JSON types.

```
CREATE TABLE posts (id serial, tags text[], meta jsonb);
INSERT INTO posts (tags, meta) VALUES (ARRAY['sql','pg'], '{"views": 10}');
SELECT * FROM posts WHERE 'sql' = ANY(tags);
SELECT meta->>'views' FROM posts;
```

| Operator | Gives |
|---|---|
| `->` | a JSON value |
| `->>` | a text value |
| `@>` | contains |

**What does this mean?** Use `jsonb` (binary, indexable) rather than `json`. Do not put everything into JSON: normal columns are easier to query and check.""")
T('pgsql.types.2', """Three useful extras.

| Feature | Example | Does |
|---|---|---|
| `generate_series` | `generate_series(1, 5)` | makes rows 1 to 5 |
| `DISTINCT ON` | `SELECT DISTINCT ON (city) ...` | first row per city |
| `FILTER` | `COUNT(*) FILTER (WHERE score > 50)` | aggregate on some rows only |

```
SELECT DISTINCT ON (city) city, name, score
FROM students ORDER BY city, score DESC;
```

**What does this mean?** That query gives the best student of each city. `generate_series` over dates builds a calendar to join against, so empty days still appear.""")
T('pgsql.sql.1', """CTEs and window functions work as in MySQL 8, with extras.

```
WITH ranked AS (
  SELECT name, city, score,
         RANK() OVER (PARTITION BY city ORDER BY score DESC) AS rk
  FROM students
)
SELECT * FROM ranked WHERE rk = 1;
```

**What does this mean?** The window assigns a rank inside each city, and the outer query keeps rank 1. PostgreSQL also supports recursive CTEs (`WITH RECURSIVE`) for trees such as categories and managers.""")
T('pgsql.idx.1', """Create an index and ask PostgreSQL how it runs a query.

```
CREATE INDEX idx_city ON students (city);
EXPLAIN ANALYZE SELECT * FROM students WHERE city = 'Cairo';
```

| Plan line | Meaning |
|---|---|
| Seq Scan | reads the whole table |
| Index Scan | jumps through the index |

**What does this mean?** `EXPLAIN` shows the plan; `ANALYZE` also runs it and shows real times. On a tiny table PostgreSQL may still choose Seq Scan because it is cheaper.""")
T('pgsql.tx.1', """In PostgreSQL even **DDL** (CREATE, ALTER, DROP) is transactional.

```
BEGIN;
ALTER TABLE students ADD COLUMN email text;
-- something looks wrong
ROLLBACK;        -- the column is gone again
```

**What does this mean?** You can try a schema change and undo it. In MySQL, DDL commits immediately and cannot be rolled back.""")
T('pgsql.func.1', """A function stores logic in the database.

```
CREATE FUNCTION grade(score int) RETURNS text AS $$
  SELECT CASE WHEN score >= 50 THEN 'pass' ELSE 'fail' END;
$$ LANGUAGE sql;

SELECT name, grade(score) FROM students;
```

**What does this mean?** `$$ ... $$` wraps the body. `LANGUAGE sql` is a simple query; `LANGUAGE plpgsql` adds variables, IF and loops. Keep functions small and well named.""")
