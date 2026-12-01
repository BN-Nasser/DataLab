D = {}; G = {}
def T(k, s): D[k] = s
T('mysql.intro.2', """Create a table with a key that numbers itself.

```
CREATE TABLE students (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL,
  score INT DEFAULT 0
) ENGINE=InnoDB;
```

| Piece | Meaning |
|---|---|
| `AUTO_INCREMENT` | MySQL gives the next number (1, 2, 3) |
| `PRIMARY KEY` | unique, never empty, identifies the row |
| `NOT NULL` | a value is required |
| `ENGINE=InnoDB` | the storage engine with transactions and foreign keys (the default) |

**What does this mean?** Insert without the id: `INSERT INTO students (name) VALUES ('Omar')`. MySQL fills id and score. In DataLab this pane is a MySQL compatibility mode (SIMULATED), so ENGINE is accepted but does nothing.""")
T('mysql.select.1', """`SELECT` chooses columns, `ORDER BY` sorts, `LIMIT` cuts.

```
SELECT name AS student, score
FROM students
ORDER BY score DESC
LIMIT 3;
```

| Piece | Meaning |
|---|---|
| `AS student` | an alias: a new name for the column in the result |
| `DESC` | biggest first (`ASC` is the default) |
| `LIMIT 3` | only the first 3 rows |

**What does this mean?** This is the top 3 students by score. Without ORDER BY the row order is not guaranteed.""")
T('mysql.select.2', """`WHERE` keeps only rows that pass a test.

| Test | Example |
|---|---|
| AND / OR | `score > 50 AND city = 'Cairo'` |
| IN | `city IN ('Cairo','Giza')` |
| BETWEEN | `score BETWEEN 50 AND 80` (both ends included) |
| LIKE | `name LIKE 'O%'` (`%` any text, `_` one character) |

**What does this mean?** Use parentheses when mixing AND and OR: `AND` is evaluated first. In MySQL, LIKE ignores letter case by default.""")
T('mysql.select.3', """NULL means "unknown", not zero and not empty text.

```
SELECT * FROM students WHERE phone IS NULL;
SELECT name, IFNULL(phone, 'none') FROM students;
```

| Test | Result |
|---|---|
| `phone = NULL` | never true (wrong) |
| `phone IS NULL` | correct |
| `IFNULL(phone, 'none')` | replaces NULL with 'none' |

**What does this mean?** Any comparison with NULL gives unknown, so use IS NULL. Arithmetic with NULL gives NULL: `5 + NULL` is NULL.""")
T('mysql.funcs.1', """Text functions.

| Function | Example | Result |
|---|---|---|
| `CONCAT(a, b)` | `CONCAT('Om','ar')` | Omar |
| `UPPER(s)` | `UPPER('omar')` | OMAR |
| `SUBSTRING(s, 1, 3)` | `SUBSTRING('database', 1, 4)` | data |
| `LENGTH(s)` | `LENGTH('Omar')` | 4 |
| `TRIM(s)` | `TRIM('  hi ')` | hi |

**What does this mean?** String positions start at 1, not 0. `CONCAT` returns NULL if any part is NULL.""")
T('mysql.funcs.2', """Date functions.

| Function | Gives |
|---|---|
| `YEAR(d)`, `MONTH(d)` | the part of the date |
| `DATEDIFF(a, b)` | days from b to a |
| `DATE_FORMAT(d, '%Y-%m')` | text in your format |

Example: `DATEDIFF('2025-03-10', '2025-03-01')` is 9. `DATE_FORMAT('2025-03-10', '%Y-%m')` is `2025-03`.

**What does this mean?** `%Y` year, `%m` month, `%d` day. Grouping by `DATE_FORMAT(d, '%Y-%m')` gives totals per month.""")
T('mysql.funcs.3', """Choose a value by a condition.

```
SELECT name,
  IF(score >= 50, 'pass', 'fail') AS result,
  CASE WHEN score >= 90 THEN 'A'
       WHEN score >= 75 THEN 'B'
       ELSE 'C' END AS grade
FROM students;
```

**What does this mean?** `IF(test, a, b)` is a two-way choice. `CASE` handles many branches and stops at the first one that is true, so order matters. `IFNULL(x, y)` replaces NULL.""")
T('mysql.agg.1', """Aggregates turn many rows into one value; `GROUP BY` makes one value per group.

```
SELECT city, COUNT(*) AS n, AVG(score) AS avg_score
FROM students
GROUP BY city;
```

| Function | Gives |
|---|---|
| COUNT(*) | number of rows |
| SUM(x), AVG(x) | total, average (NULLs are ignored) |
| MIN(x), MAX(x) | smallest, largest |

**What does this mean?** Every column in SELECT must be either inside an aggregate or in GROUP BY. The result has one row per city.""")
G['mysql.agg.1'] = [dict(type='table', title='GROUP BY city', cols=['city','n','avg_score'], rows=[['Cairo','3','80'],['Giza','2','70']], caption='Five students become two rows, one per city.')]
T('mysql.agg.2', """`HAVING` filters **groups**; `WHERE` filters **rows** before grouping.

```
SELECT city, COUNT(*) AS n,
       GROUP_CONCAT(name ORDER BY name SEPARATOR ', ') AS names
FROM students
GROUP BY city
HAVING COUNT(*) >= 2;
```

**What does this mean?** First rows are grouped, then groups with fewer than 2 members are removed. `GROUP_CONCAT` joins the names of each group into one text, for example `Ali, Omar`.""")
T('mysql.join.1', """`INNER JOIN` combines rows from two tables that match on a key. Rows without a match are dropped.

```
SELECT c.name, o.total
FROM customers c
INNER JOIN orders o ON o.customer_id = c.id;
```

**What does this mean?** `c` and `o` are short table aliases. The `ON` line says which column links the tables. A customer with two orders appears twice.""")
G['mysql.join.1'] = [dict(type='compare', left=dict(title='customers', lines=['1 Omar','2 Sara','3 Ali']), right=dict(title='orders (customer_id)', lines=['1','1','2']), caption='Omar twice, Sara once, Ali has no order so INNER JOIN drops him.')]
T('mysql.join.2', """`LEFT JOIN` keeps **every** row of the left table; where there is no match the right columns are NULL.

```
SELECT c.name
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id
WHERE o.id IS NULL;
```

**What does this mean?** This finds customers who never ordered. The trick is the `IS NULL` test on a column of the right table.""")
T('mysql.sub.1', """A **subquery** is a query inside a query.

| Kind | Example |
|---|---|
| IN | `WHERE id IN (SELECT customer_id FROM orders)` |
| EXISTS | `WHERE EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id)` |
| scalar | `WHERE score > (SELECT AVG(score) FROM students)` |

**What does this mean?** A scalar subquery returns one value. EXISTS only asks "is there at least one row?" and is usually fast.""")
T('mysql.sub.2', """A **CTE** (`WITH`) gives a name to a query so you can use it like a table (MySQL 8 and later).

```
WITH totals AS (
  SELECT customer_id, SUM(total) AS spent
  FROM orders GROUP BY customer_id
)
SELECT c.name, t.spent
FROM customers c JOIN totals t ON t.customer_id = c.id;
```

**What does this mean?** Read it top to bottom: first compute `totals`, then use it. It is easier to read than a nested subquery.""")
T('mysql.sub.3', """Window functions compute across rows **without** collapsing them.

```
SELECT name, score,
  ROW_NUMBER() OVER (ORDER BY score DESC) AS rn,
  RANK()       OVER (ORDER BY score DESC) AS rk
FROM students;
```

| score | ROW_NUMBER | RANK |
|---|---|---|
| 90 | 1 | 1 |
| 80 | 2 | 2 |
| 80 | 3 | 2 |
| 70 | 4 | 4 |

**What does this mean?** ROW_NUMBER always counts 1, 2, 3. RANK gives ties the same number and skips the next. `PARTITION BY city` restarts the numbering per city.""")
T('mysql.dml.1', """Change data.

```
INSERT INTO students (name, score) VALUES ('Omar', 90);
UPDATE students SET score = score + 5 WHERE id = 1;
DELETE FROM students WHERE id = 1;
```

**What does this mean?** Always include `WHERE` in UPDATE and DELETE, or **every row** changes. A good habit: write the matching SELECT first and check the rows.""")
T('mysql.dml.2', """Insert, or update if the key already exists.

```
INSERT INTO stock (sku, qty) VALUES ('A1', 5)
ON DUPLICATE KEY UPDATE qty = qty + VALUES(qty);
```

| Command | If the key exists |
|---|---|
| `ON DUPLICATE KEY UPDATE` | updates the listed columns |
| `REPLACE INTO` | deletes the old row and inserts a new one |

**What does this mean?** Prefer ON DUPLICATE KEY UPDATE: REPLACE deletes first, so columns you did not list are reset and foreign keys may complain.""")
T('mysql.ddl.1', """Change a table's structure.

```
ALTER TABLE students ADD COLUMN email VARCHAR(100);
ALTER TABLE students MODIFY score INT NOT NULL DEFAULT 0;
ALTER TABLE students ADD CONSTRAINT uq_email UNIQUE (email);
ALTER TABLE students DROP COLUMN email;
```

**What does this mean?** Constraints (`NOT NULL`, `UNIQUE`, `CHECK`, `DEFAULT`) make the database refuse bad data. On a large table ALTER can be slow, so plan it.""")
T('mysql.ddl.2', """A **foreign key** makes a column point to a row of another table.

```
CREATE TABLE orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  customer_id INT NOT NULL,
  FOREIGN KEY (customer_id) REFERENCES customers(id)
);
```

**Normalization**: store each fact once. Instead of repeating the customer's name in every order, keep it in `customers` and refer to its id.

**What does this mean?** The foreign key blocks an order for a customer that does not exist, and `ON DELETE` rules decide what happens when a customer is deleted.""")
G['mysql.ddl.2'] = [dict(type='compare', left=dict(title='customers', lines=['id (PK)','name']), right=dict(title='orders', lines=['id (PK)','customer_id (FK)','total']), caption='orders.customer_id points to customers.id.')]
T('mysql.index.1', """An **index** lets MySQL jump to rows instead of reading the whole table.

```
CREATE INDEX idx_city ON students (city);
SHOW INDEX FROM students;
EXPLAIN SELECT * FROM students WHERE city = 'Cairo';
```

**What does this mean?** Index columns you filter, join or sort by. Each index makes writes a little slower and uses space, so do not index everything. A function on the column (`WHERE UPPER(city) = ...`) usually prevents the index from being used.""")
T('mysql.tx.1', """A **transaction** groups statements: all happen or none.

```
START TRANSACTION;
UPDATE accounts SET balance = balance - 100 WHERE id = 1;
UPDATE accounts SET balance = balance + 100 WHERE id = 2;
COMMIT;      -- or ROLLBACK to undo both
```

A **view** is a saved query used like a table: `CREATE VIEW top AS SELECT ...`.

**What does this mean?** If the second update fails, ROLLBACK returns the first one too, so money is never lost. InnoDB supports transactions; a view stores no data, only the query.""")
