D = {}
D['sql.foundations.5'] = """A query is a question you ask a table. Read it in the order SQL runs it: `FROM` picks the table, then `SELECT` picks which columns to show, then `LIMIT` cuts the output.

```sql
SELECT customer_id, customer_name, city
FROM customers
LIMIT 10;
```

**Why LIMIT matters.** Real tables hold millions of rows. When you explore an unknown table, always add `LIMIT` so you see a sample instead of flooding the screen. **Common mistake:** `LIMIT` without `ORDER BY` returns "some" rows, and which ones is not guaranteed. For a fixed sample, sort first.

**Check yourself.** If the table has 5 rows and you write `LIMIT 10`, you get 5 rows and no error."""
D['sql.select.1'] = """`AS` gives a column a new name in the result only. The stored table is not changed.

```sql
SELECT product_name AS name, unit_price AS price FROM products;
```

**When you need it.** Computed columns have ugly default names like `unit_price - unit_cost`; an alias makes them readable and lets other tools (or your own `ORDER BY`) refer to them. Use a short, lowercase, one-word alias. If the alias contains a space, put it in double quotes, but avoiding spaces is better.

**Common mistake:** you cannot use a SELECT alias inside `WHERE` in standard SQL, because WHERE runs before SELECT. Repeat the expression there instead."""
D['sql.select.2'] = """`DISTINCT` removes duplicate rows from the result, after the columns are chosen. It looks at the whole row, not one column.

```sql
SELECT DISTINCT city FROM customers;          -- one row per city
SELECT DISTINCT city, segment FROM customers; -- one row per (city, segment) pair
```

**Use it to explore.** `DISTINCT status` tells you which status values exist in a table before you filter on them. **Common mistake:** adding `DISTINCT` to hide duplicates caused by a wrong join. Fix the join instead; `DISTINCT` then hides a real bug.

**Check yourself.** `SELECT DISTINCT city` returns each city once, but `COUNT(DISTINCT city)` returns how many cities there are."""
D['sql.select.3'] = """`ORDER BY` sorts the result. `ASC` (smallest first) is the default; `DESC` is largest first. With several columns, the later ones only break ties of the earlier ones.

```sql
SELECT customer_name, city FROM customers ORDER BY city, customer_name;
```

Here rows are grouped by city A to Z, and inside each city the names are A to Z. **Combine with LIMIT** for "top N": `ORDER BY unit_price DESC LIMIT 5` is the five most expensive.

**Common mistakes.** Forgetting `DESC` and getting the cheapest instead of the dearest. Sorting text that holds numbers: `'10'` sorts before `'9'` as text, so store numbers as numbers."""
D['sql.select.4'] = """`LIMIT n` keeps the first n rows; `OFFSET k` skips k rows first. Together they make pages.

```sql
-- page 3 with 10 rows per page: skip 20, take 10
SELECT customer_id, customer_name FROM customers
ORDER BY customer_id LIMIT 10 OFFSET 20;
```

The formula is `OFFSET = (page - 1) * page_size`. **Always use ORDER BY with it.** Without a fixed order the database may return rows in a different order each time, so pages can repeat or skip rows. **Limit of OFFSET:** very large offsets get slow because the database still walks the skipped rows; big systems use "keyset" paging (`WHERE id > last_seen_id`) instead."""
D['sql.select.5'] = """In SELECT you can compute values, not only copy columns: arithmetic (`+ - * /`), text joining with `||`, functions, and `AS` to name the result.

```sql
SELECT product_name, unit_price - unit_cost AS margin FROM products;
SELECT customer_name || ' (' || city || ')' AS label FROM customers;
```

Computation runs per row, so the table is never changed. **Mind NULL:** any arithmetic with NULL gives NULL, and `||` with NULL gives NULL. **Mind integer division:** `7 / 2` is `3` in SQLite; write `7 / 2.0` to get `3.5`. Round money with `ROUND(x, 2)`."""
D['sql.filter.1'] = """`WHERE` keeps only the rows for which a condition is true. It runs before `SELECT`, so it decides which rows exist for everything after it.

| Operator | Meaning |
|---|---|
| `=` | equal (one equals sign in SQL) |
| `<>` or `!=` | not equal |
| `<` `<=` `>` `>=` | comparisons |

```sql
SELECT * FROM products WHERE unit_price > 100;
SELECT customer_name FROM customers WHERE city = 'Cairo';
```

**Text uses single quotes**, numbers do not. Text comparison with `=` is exact: `'cairo'` is not `'Cairo'` in every database, so keep the case consistent. **Common mistake:** writing `==` (not SQL) or using double quotes for text (those mean column names)."""
D['sql.filter.2'] = """`AND` needs both conditions true, `OR` needs at least one, `NOT` flips a condition. **`AND` is evaluated before `OR`**, like multiplication before addition.

```sql
-- without parentheses this means: Cairo, OR (Giza AND Retail)
WHERE city = 'Cairo' OR city = 'Giza' AND segment = 'Retail'
-- what you usually mean:
WHERE (city = 'Cairo' OR city = 'Giza') AND segment = 'Retail'
```

**Rule:** whenever you mix `AND` and `OR`, add parentheses, even if you think the default is right. It makes the query readable and safe. **Check yourself:** `WHERE status = 'Cancelled' OR status = 'Returned'` keeps both kinds; with `AND` it would return nothing, because one row has only one status."""
D['sql.filter.3'] = """`IN (a, b, c)` is a short way to write several `OR` equality tests on the same column. `NOT IN` is the opposite.

```sql
WHERE city IN ('Cairo', 'Giza', 'Alexandria')
-- same as: city = 'Cairo' OR city = 'Giza' OR city = 'Alexandria'
```

`IN` also accepts a subquery (`IN (SELECT ...)`, covered later). **Trap:** `NOT IN` with a list that contains `NULL` returns no rows at all, because comparing with NULL is never true. If the list can contain NULL, filter it out or use `NOT EXISTS`."""
D['sql.filter.4'] = """`BETWEEN a AND b` is a short form of `x >= a AND x <= b`. Both ends are **included**.

```sql
WHERE unit_price BETWEEN 100 AND 300   -- 100 and 300 both pass
```

It works for numbers, text and dates. **Dates warning:** `order_date BETWEEN '2024-01-01' AND '2024-12-31'` misses rows with a time part on the last day (`2024-12-31 14:00`). For timestamps use `>= start AND < next_day` instead. Write the smaller value first; `BETWEEN 300 AND 100` returns nothing."""
D['sql.filter.5'] = """`LIKE` matches text against a pattern with two wildcards: `%` is any number of characters (also none), `_` is exactly one character.

| Pattern | Matches |
|---|---|
| `'A%'` | starts with A |
| `'%son'` | ends with son |
| `'%Pro%'` | contains Pro |
| `'_a%'` | second letter is a |

**Case:** in SQLite `LIKE` ignores case for plain English letters; in PostgreSQL use `ILIKE` for that. **Speed:** a pattern that starts with `%` cannot use a normal index, so it scans the table. To search for a literal `%`, escape it with `ESCAPE`."""
D['sql.filter.6'] = """`NULL` means "unknown or missing", not zero and not an empty string. Any comparison with NULL, even `NULL = NULL`, gives NULL (unknown), and `WHERE` keeps only rows where the condition is true, so NULL rows disappear.

```sql
WHERE shipping_city = NULL     -- never true, returns nothing
WHERE shipping_city IS NULL    -- correct
WHERE shipping_city IS NOT NULL
```

**The classic bug:** `shipping_city <> 'Cairo'` silently drops rows where shipping_city is NULL. If you want them, write `shipping_city <> 'Cairo' OR shipping_city IS NULL`. This three-valued logic (true, false, unknown) is the source of many wrong reports."""
D['sql.functions.1'] = """Text functions transform values per row.

| Function | Result |
|---|---|
| `UPPER(x)` / `LOWER(x)` | change case |
| `LENGTH(x)` | number of characters |
| `SUBSTR(x, start, len)` | part of the text, **start counts from 1** |
| `REPLACE(x, old, new)` | replace every occurrence |
| `x \\|\\| y` | join text |

```sql
SELECT UPPER(customer_name), SUBSTR(customer_name, 1, 3) FROM customers;
```

**Mind NULL:** any of these returns NULL if an input is NULL; use `COALESCE(x, '')` first when you want to keep going."""
D['sql.functions.2'] = """`ROUND(x, n)` rounds to n decimals (`ROUND(2.345, 2)` is `2.35`; with no n it rounds to a whole number). `ABS(x)` removes the sign. `x % y` is the remainder, so `x % 2 = 0` tests for even numbers.

```sql
SELECT product_name, ROUND(unit_price * 1.14, 2) AS with_tax FROM products;
```

**Money tip:** round only at the end of a calculation, not in the middle, to avoid drift. **Remember:** integer division truncates, so cast or use a decimal when you need a fraction."""
D['sql.functions.3'] = """SQLite has no real date type: dates are text like `2026-01-05`, which sort correctly as text. Use functions to take them apart.

```sql
strftime('%Y', order_date)   -- year   -> '2026'
strftime('%m', order_date)   -- month  -> '01'
strftime('%Y-%m', order_date)-- year-month, handy for grouping
date('now'), julianday(b) - julianday(a)  -- today, days between
```

`GROUP BY strftime('%Y-%m', order_date)` gives monthly totals. **Other databases** use different names: PostgreSQL has `to_char` and `date_trunc`, MySQL has `DATE_FORMAT`. The idea is the same."""
D['sql.functions.4'] = """`CASE` is SQL's if/else. It checks the `WHEN` conditions top to bottom and returns the first match; `ELSE` is the fallback (NULL if you leave it out).

```sql
SELECT product_name,
       CASE WHEN unit_price > 500 THEN 'premium'
            WHEN unit_price > 100 THEN 'mid'
            ELSE 'standard' END AS tier
FROM products;
```

Use it to create categories, to bucket numbers and, inside `SUM`/`COUNT`, to count only some rows (next chapters). Order the WHENs from most specific to least, because the first true one wins."""
D['sql.functions.5'] = """`COALESCE(a, b, c)` returns the first value that is not NULL, so it supplies a default for missing data. `NULLIF(a, b)` returns NULL when a equals b, otherwise a.

```sql
SELECT COALESCE(shipping_city, 'Unknown') FROM orders;
SELECT total / NULLIF(count, 0) FROM stats;  -- avoids division by zero
```

The second trick is common: dividing by NULL gives NULL instead of an error, so a zero denominator becomes a harmless NULL."""
D['sql.functions.6'] = """`CAST(x AS type)` converts a value: `CAST('42' AS INTEGER)`, `CAST(7 AS REAL)`. SQLite is flexible with types ("type affinity"): a column can hold any type, but the declared type guides conversion.

**Integer division** is the classic surprise: `7 / 2` is `3`. Make one side a decimal (`7 / 2.0`) or cast (`CAST(7 AS REAL) / 2`) to get `3.5`. Averages with `AVG` already return a decimal, but a hand-made ratio of two counts does not.

**Strictness differs:** PostgreSQL refuses to compare text with numbers without a cast; SQLite quietly tries. Do not rely on that."""
D['sql.agg.1'] = """An aggregate function reads many rows and returns one value.

| Function | Meaning |
|---|---|
| `COUNT(*)` | number of rows |
| `SUM(x)` | total |
| `AVG(x)` | average |
| `MIN(x)` / `MAX(x)` | smallest / largest |

```sql
SELECT COUNT(*) AS n, AVG(unit_price) AS avg_price, MAX(unit_price) AS top FROM products;
```

Aggregates **ignore NULL** values (except `COUNT(*)`). Without `GROUP BY` the whole table becomes one row. You cannot mix an aggregate with a plain column unless the column is in `GROUP BY`."""
D['sql.agg.2'] = """`GROUP BY` splits the rows into groups by the value of one or more columns, then each aggregate runs once per group.

```sql
SELECT city, COUNT(*) AS n, AVG(total) AS avg_total
FROM customers GROUP BY city;
```

**Rule:** every column in SELECT must either be in `GROUP BY` or inside an aggregate. Think "one result row per group". Order of work: `FROM`, `WHERE` (rows), `GROUP BY`, aggregates, `HAVING` (groups), `SELECT`, `ORDER BY`, `LIMIT`."""
D['sql.agg.3'] = """`WHERE` filters rows before grouping. `HAVING` filters groups after the aggregate is computed, so it can use `COUNT`, `SUM` and so on.

```sql
SELECT city, COUNT(*) AS n
FROM customers
WHERE segment = 'Retail'      -- row filter, before grouping
GROUP BY city
HAVING COUNT(*) > 30;         -- group filter, after counting
```

Put a condition in `WHERE` whenever it does not need an aggregate: it removes rows early and the query is faster."""
D['sql.agg.4'] = """The three COUNT forms answer different questions.

| Form | Counts |
|---|---|
| `COUNT(*)` | all rows |
| `COUNT(col)` | rows where col is not NULL |
| `COUNT(DISTINCT col)` | different non-NULL values |

On 100 orders where 90 have a shipping city spread over 12 cities, the three give 100, 90 and 12. Use the difference between the first two to measure missing data."""
D['sql.agg.5'] = """Put `CASE` inside an aggregate to count or sum only the rows that match, so one pass produces several numbers.

```sql
SELECT
  SUM(CASE WHEN status = 'Delivered' THEN 1 ELSE 0 END) AS delivered,
  SUM(CASE WHEN status = 'Cancelled' THEN 1 ELSE 0 END) AS cancelled
FROM orders;
```

This is how pivot-style reports are written in plain SQL. It also scales: add a column per status without scanning the table again."""
D['sql.agg.6'] = """Group by two columns to get one row per **combination** of their values.

```sql
SELECT sales_channel, status, COUNT(*) AS n
FROM orders
GROUP BY sales_channel, status
ORDER BY sales_channel, status;
```

If channel has 3 values and status 4, you get up to 12 rows. Rows with NULL form their own group, so filter them with `WHERE ... IS NOT NULL` when you do not want a NULL group."""
D['sql.joins.1'] = """A join combines rows of two tables where a key matches. `INNER JOIN` keeps only rows that have a partner on both sides.

```sql
SELECT o.order_id, c.customer_name
FROM orders o
JOIN customers c ON c.customer_id = o.customer_id;
```

`o` and `c` are table aliases to keep the query short. **The ON clause is the heart:** it states which column in one table equals which in the other (usually a foreign key to a primary key). Forget it and you get a cartesian product (every row times every row)."""
D['sql.joins.2'] = """`LEFT JOIN` keeps **every** row from the left table. Where the right table has no match, its columns are NULL. That makes it the tool for "who has nothing".

```sql
SELECT c.customer_id
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.customer_id
WHERE o.order_id IS NULL;      -- customers with no orders
```

`RIGHT JOIN` is the mirror image; you can always swap the table order and use LEFT. In SQLite, RIGHT and FULL joins exist only in newer versions."""
D['sql.joins.3'] = """A `FULL OUTER JOIN` keeps unmatched rows from both sides. When it is not available, build it from two pieces and `UNION ALL`: a LEFT JOIN, plus the rows of the right table that have no match on the left.

```sql
SELECT ... FROM a LEFT JOIN b ON ...
UNION ALL
SELECT ... FROM b LEFT JOIN a ON ... WHERE a.id IS NULL;
```

Use it for reconciliation: "which records exist in system A but not B, and the reverse". The `WHERE a.id IS NULL` in the second half stops matched rows from appearing twice."""
D['sql.joins.4'] = """A **cross join** pairs every row of one table with every row of the other; with 3 and 4 rows you get 12. It is useful to generate combinations (every category with every channel). A **self join** joins a table to itself using two different aliases, for example an employee and their manager in the same table.

```sql
SELECT e.first_name AS employee, m.first_name AS manager
FROM employees e JOIN employees m ON e.manager_id = m.employee_id;
```

The aliases are mandatory in a self join, otherwise the database cannot tell the two copies apart."""
D['sql.joins.5'] = """A `LEFT JOIN` keeps unmatched left rows. But a filter on the right table in `WHERE` removes those rows again, because the right columns are NULL and NULL fails the test; the query becomes an inner join.

```sql
-- keeps customers without delivered orders:
LEFT JOIN orders o ON o.customer_id = c.customer_id AND o.status = 'Delivered'
-- loses them:
LEFT JOIN orders o ON o.customer_id = c.customer_id WHERE o.status = 'Delivered'
```

**Rule:** conditions about the right table belong in `ON`; conditions about the left table belong in `WHERE`."""
D['sql.joins.6'] = """To join three or more tables, chain `JOIN`s. Each `ON` connects the new table to one already in the query, following the foreign keys.

```sql
SELECT c.category_name, SUM(oi.quantity * oi.unit_price) AS revenue
FROM order_items oi
JOIN products p   ON p.product_id = oi.product_id
JOIN categories c ON c.category_id = p.category_id
GROUP BY c.category_name;
```

**Habit:** draw the path first (order_items to products to categories), then write one JOIN per arrow. Watch the row count after each join; unexpected growth means a key is not unique."""
D['sql.subq.1'] = """A scalar subquery returns exactly one value, so you can use it like a number in a comparison.

```sql
SELECT product_name, unit_price
FROM products
WHERE unit_price > (SELECT AVG(unit_price) FROM products);
```

The inner query runs once and the outer compares each row against that value. If the subquery returns more than one row or column, you get an error (or, in SQLite, only the first value), so make sure it is truly one value."""
D['sql.subq.2'] = """`IN (subquery)` checks whether a value is in the list the subquery returns. `EXISTS (subquery)` checks only whether the subquery returns any row, and it stops at the first.

```sql
SELECT customer_name FROM customers
WHERE customer_id IN (SELECT customer_id FROM orders);

SELECT customer_name FROM customers c
WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id);
```

Prefer `NOT EXISTS` over `NOT IN` when the inner column may contain NULL, because `NOT IN` then returns nothing."""
D['sql.subq.3'] = """A correlated subquery refers to a column of the outer query, so it is evaluated once for each outer row.

```sql
SELECT product_id FROM products p
WHERE unit_price > (SELECT AVG(unit_price) FROM products
                    WHERE category_id = p.category_id);
```

Read it as: for each product, take the average of its own category and compare. It is easy to read but can be slow on big tables; often a join with a grouped subquery or a window function does the same faster."""
D['sql.subq.4'] = """A subquery in `FROM` works as a temporary table. It must have an alias. Use it when you need to aggregate first, then aggregate or filter the result.

```sql
SELECT AVG(n) FROM (
  SELECT customer_id, COUNT(*) AS n FROM orders GROUP BY customer_id
) AS per_customer;
```

Step 1 counts orders per customer, step 2 averages those counts: a two-level aggregation that one query level cannot do. A CTE (`WITH`) expresses the same idea in a more readable way."""
D['sql.subq.5'] = """`UNION` stacks the rows of two queries and removes duplicates; `UNION ALL` keeps duplicates and is faster. Both queries must return the same number of columns with compatible types; column names come from the first query.

```sql
SELECT city FROM customers
UNION
SELECT shipping_city FROM orders;
```

Use `UNION ALL` when duplicates are impossible or wanted, and `UNION` when you need a distinct list. `ORDER BY` goes once, at the very end."""
D['sql.subq.6'] = """`INTERSECT` keeps the rows that appear in both results. `EXCEPT` keeps rows from the first result that are not in the second (this is "minus").

```sql
SELECT customer_id FROM orders
EXCEPT
SELECT o.customer_id FROM orders o JOIN payments p ON p.order_id = o.order_id;
```

The example lists customers who ordered but never paid. Like `UNION`, both sides need the same columns, and the comparison treats NULL as equal to NULL."""
D['sql.cte.1'] = """A CTE (common table expression) names a subquery with `WITH` so the main query reads top to bottom.

```sql
WITH big AS (
  SELECT * FROM products WHERE unit_price > 500
)
SELECT COUNT(*) AS n FROM big;
```

`big` exists only for this one statement. Use CTEs to break a long query into named steps, to reuse the same subquery twice, and to make code reviewable. Think of each CTE as a step with a clear name."""
D['sql.cte.2'] = """Several CTEs are separated by commas after one `WITH`; a later CTE may use an earlier one.

```sql
WITH per_cust AS (SELECT customer_id, COUNT(*) AS n FROM orders GROUP BY customer_id),
     top AS (SELECT * FROM per_cust WHERE n >= 5)
SELECT COUNT(*) FROM top;
```

This is a pipeline: count per customer, keep the frequent ones, count them. Name each step by what it contains, not by how it is built."""
D['sql.cte.3'] = """Three ways to name a reusable piece of a query:

| Tool | Lives | Best for |
|---|---|---|
| Subquery | inside one place of one statement | a quick one-off value or list |
| CTE (`WITH`) | one statement | readability, reuse inside the statement |
| View | saved in the database | reuse across many queries and users |

A view is also a security tool (expose some columns only). A CTE is not stored anywhere, so it costs nothing to leave behind."""
D['sql.cte.4'] = """A recursive CTE has an **anchor** (the starting row), a recursive step that refers to the CTE itself, and a stop condition. It repeats until the step returns no new rows.

```sql
WITH RECURSIVE n(x) AS (
  SELECT 1                         -- anchor
  UNION ALL
  SELECT x + 1 FROM n WHERE x < 10 -- step with stop
)
SELECT x * x FROM n;
```

**Always include the stop condition**, or the query never ends. Recursion is used to generate sequences (calendars) and to walk hierarchies."""
D['sql.cte.5'] = """To walk an org chart, start from the top manager (anchor) and repeatedly add people whose manager is already in the result.

```sql
WITH RECURSIVE t(id) AS (
  SELECT employee_id FROM employees WHERE manager_id = 1
  UNION ALL
  SELECT e.employee_id FROM employees e JOIN t ON e.manager_id = t.id
)
SELECT COUNT(*) FROM t;
```

Each round finds the next level of reports, so the query returns everyone below employee 1, directly or indirectly. The same pattern handles folders, categories and bills of materials."""
D['sql.window.1'] = """A window function computes a value across a set of related rows **without collapsing them** into one, unlike `GROUP BY`. `OVER (...)` defines the window.

```sql
SELECT product_name, unit_price,
       AVG(unit_price) OVER (PARTITION BY category_id) AS cat_avg
FROM products;
```

`PARTITION BY` splits rows into groups (like GROUP BY but rows stay), and `ORDER BY` inside `OVER` sets the order within each group. Every row keeps its own data next to the group result, so you can compare a row with its group."""
D['sql.window.2'] = """Ranking functions number rows inside a window.

| Function | On ties (1st, 1st, ...) |
|---|---|
| `ROW_NUMBER()` | 1, 2, 3 (always unique) |
| `RANK()` | 1, 1, 3 (gap after ties) |
| `DENSE_RANK()` | 1, 1, 2 (no gap) |

```sql
SELECT product_name, ROW_NUMBER() OVER (ORDER BY unit_price DESC) AS rn FROM products;
```

To filter on the rank you must wrap the query (subquery or CTE), because window functions cannot be used directly in `WHERE`."""
D['sql.window.3'] = """`LAG(x)` reads the value from the previous row of the window, `LEAD(x)` from the next one. The first (or last) row has no neighbour, so you get NULL unless you pass a default: `LAG(x, 1, 0)`.

```sql
SELECT order_date, LAG(order_date) OVER (ORDER BY order_date) AS prev_date FROM orders;
```

Use them for change over time: difference from the previous month, days since the last order, growth percent."""
D['sql.window.4'] = """`SUM(x) OVER (ORDER BY ...)` is a running total: every row adds its value to all earlier rows in the order. Add `PARTITION BY` to restart the total per group.

```sql
SELECT payment_id, amount,
       SUM(amount) OVER (ORDER BY payment_id) AS running
FROM payments;
```

A moving average uses a frame (next chapter), for example the last 3 rows. Running totals are the base of cumulative revenue charts."""
D['sql.window.5'] = """A frame limits which rows of the partition the function sees for the current row.

```sql
AVG(amount) OVER (ORDER BY payment_id
                  ROWS BETWEEN 1 PRECEDING AND CURRENT ROW)
```

This averages the current row and the one before it. Other bounds: `UNBOUNDED PRECEDING` (from the start), `n FOLLOWING`. With `ORDER BY` and no frame, the default is "from the start to the current row", which is why running totals work."""
D['sql.window.6'] = """`NTILE(n)` splits the ordered rows into n groups of (nearly) equal size and numbers them 1 to n. With 4 it gives quartiles; with 100, percentiles.

```sql
SELECT product_name, NTILE(4) OVER (ORDER BY unit_price) AS quartile FROM products;
```

If the rows do not divide evenly the first groups get one extra row. Use it to label customers as top 25 percent, or to compare groups of equal size."""
D['sql.window.7'] = """"Top N per group" is a frequent interview and reporting task. Number the rows inside each group, then keep the first N.

```sql
SELECT * FROM (
  SELECT category_id, product_name, unit_price,
         ROW_NUMBER() OVER (PARTITION BY category_id ORDER BY unit_price DESC) AS rn
  FROM products
) WHERE rn <= 2;
```

Use `RANK` instead of `ROW_NUMBER` if ties should all be kept. Add a second sort key to make the result deterministic."""
D['sql.dml.1'] = """`INSERT INTO table (columns) VALUES (...)` adds a row. Name the columns, so the statement keeps working if the table gets a new column. Columns you leave out get their default (or NULL, or an automatic id).

```sql
INSERT INTO categories (category_name) VALUES ('Toys');
INSERT INTO t (a, b) VALUES (1, 'x'), (2, 'y');   -- several rows
```

In this app every run starts from a fresh copy of the database, so nothing you insert here is permanent. In PostgreSQL, add `RETURNING id` to get the new id back."""
D['sql.dml.2'] = """`UPDATE table SET col = value WHERE ...` changes existing rows. **Without WHERE it changes every row.**

```sql
UPDATE products SET unit_price = unit_price * 1.10 WHERE category_id = 1;
```

**Safe habit:** first run the same `WHERE` in a `SELECT` and check how many rows match, then run the UPDATE. In real systems do it inside a transaction so you can `ROLLBACK` if the count surprises you."""
D['sql.dml.3'] = """`DELETE FROM table WHERE ...` removes rows. Without `WHERE` it removes all rows (SQLite has no `TRUNCATE`). A delete can fail if other tables still point to the row through a foreign key, so delete the child rows first, or define `ON DELETE CASCADE`.

```sql
DELETE FROM order_items WHERE order_id IN (SELECT order_id FROM orders WHERE status = 'Cancelled');
DELETE FROM orders WHERE status = 'Cancelled';
```

Deleted rows cannot be recovered without a backup, so count first."""
D['sql.dml.4'] = """An upsert inserts a row, or updates it if the key already exists, in one statement and without a race between "check" and "insert".

```sql
INSERT INTO categories (category_id, category_name) VALUES (1, 'Renamed')
ON CONFLICT(category_id) DO UPDATE SET category_name = excluded.category_name;
```

`excluded` is the row you tried to insert. PostgreSQL uses the same syntax; MySQL uses `ON DUPLICATE KEY UPDATE`."""
D['sql.dml.6'] = """Before an `UPDATE` or `DELETE`, run its `WHERE` as a `SELECT` and look at the count and a few rows. Only then change data.

```sql
SELECT COUNT(*) FROM products WHERE stock_qty = 0;   -- how many would be deleted?
-- then, inside a transaction:
DELETE FROM products WHERE stock_qty = 0;
```

If the count is far from what you expected, stop: the condition is wrong. In production add a backup, a transaction and a second pair of eyes for destructive changes."""
D['sql.ddl.1'] = """`CREATE TABLE` defines the columns, their types and rules.

```sql
CREATE TABLE notes (
  id   INTEGER PRIMARY KEY,
  body TEXT NOT NULL
);
```

SQLite types: `INTEGER`, `REAL`, `TEXT`, `BLOB`. `PRIMARY KEY` identifies each row (and auto-numbers `INTEGER` keys); `NOT NULL` forbids missing values. Choose the narrowest sensible type and add constraints now, because cleaning bad data later is much harder."""
D['sql.ddl.2'] = """`ALTER TABLE t ADD COLUMN c type` adds a column to an existing table; old rows get NULL (or the default). `DROP TABLE t` deletes the table and all its data; `DROP TABLE IF EXISTS t` avoids an error when it is missing.

```sql
ALTER TABLE categories ADD COLUMN tag TEXT;
```

SQLite supports only a few ALTER forms; for bigger changes you create a new table, copy the rows and rename. **Be careful with DROP:** it is immediate and permanent."""
D['sql.ddl.3'] = """Constraints let the database reject bad data.

| Constraint | Rule |
|---|---|
| `PRIMARY KEY` | unique, identifies the row |
| `FOREIGN KEY` | value must exist in another table |
| `UNIQUE` | no duplicates |
| `NOT NULL` | value required |
| `CHECK (cond)` | custom rule, e.g. `qty >= 0` |

A violated constraint makes the statement fail with an error, which is what you want: bad data never enters. Put rules in the schema, not only in the application."""
D['sql.ddl.5'] = """Design a schema in four steps.

1. List the **things**: customer, product, order.
2. Give each table a primary key.
3. One-to-many relations become a foreign key on the "many" side (`orders.customer_id`).
4. Many-to-many relations need a link table (`order_items` links orders and products) holding both keys.

Do not store the same fact twice (that is normalization): the customer's city lives in one place. Draw the boxes and arrows on paper before writing SQL."""
D['sql.perf.2'] = """An index is a sorted structure the database searches instead of scanning the whole table. A **composite index** covers several columns, in order.

```sql
CREATE INDEX idx_o ON orders (customer_id, order_date);
```

It helps queries that filter on `customer_id`, or on `customer_id` and `order_date`, but not on `order_date` alone (the **leftmost-column rule**). Indexes speed reads but slow writes and use space, so index what you actually filter and join on."""
D['sql.perf.3'] = """`EXPLAIN QUERY PLAN` shows how SQLite will run a query, without running it.

```sql
EXPLAIN QUERY PLAN SELECT * FROM orders WHERE customer_id = 5;
```

`SCAN orders` means it reads every row. `SEARCH orders USING INDEX idx_c (customer_id=?)` means it jumps to the matching rows. Check the plan before and after you create an index to prove it helps. PostgreSQL has `EXPLAIN` and `EXPLAIN ANALYZE` for the same purpose."""
D['sql.tx.2'] = """A transaction groups statements into one all-or-nothing unit. `BEGIN` starts it, `COMMIT` makes the changes permanent, `ROLLBACK` throws them away.

```sql
BEGIN;
UPDATE accounts SET balance = balance - 100 WHERE id = 1;
UPDATE accounts SET balance = balance + 100 WHERE id = 2;
COMMIT;    -- or ROLLBACK; if anything looked wrong
```

Without a transaction a crash between the two updates would lose 100. This is atomicity, the A in ACID."""
D['sql.views.1'] = """A view is a saved query that you use like a table.

```sql
CREATE VIEW v_cust_orders AS
SELECT customer_id, COUNT(*) AS n FROM orders GROUP BY customer_id;
SELECT n FROM v_cust_orders WHERE customer_id = 1;
```

It stores the query, not the data (a normal view always shows current data). Use views to hide complexity, to give reports a stable name and to expose only some columns. PostgreSQL adds materialized views that store the result."""
D['sql.views.2'] = """A trigger runs SQL automatically when a row is inserted, updated or deleted. Inside it, `NEW` is the new row and `OLD` the old one.

```sql
CREATE TRIGGER t_ins AFTER INSERT ON categories
BEGIN
  INSERT INTO log(msg) VALUES ('added ' || NEW.category_name);
END;
```

Typical uses: audit logs, keeping a counter in sync, enforcing a rule. **Caution:** triggers are invisible to the person writing the INSERT, so overuse makes systems hard to understand."""
D['sql.dialects.1'] = """SQL is a standard, but every database adds its own details.

| | SQLite | PostgreSQL | MySQL |
|---|---|---|---|
| Types | flexible | strict, rich (jsonb, arrays) | strict |
| Text join | `\\|\\|` | `\\|\\|` | `CONCAT()` |
| Insert id back | `last_insert_rowid()` | `RETURNING id` | `LAST_INSERT_ID()` |
| Dates | text functions | `to_char`, `date_trunc` | `DATE_FORMAT` |

Learn the standard core first (it covers about 90 percent), then look up the dialect when you change database."""
D['sql.pg.2'] = """`jsonb` stores JSON in a binary form you can query and index.

| Operator | Result |
|---|---|
| `data -> 'key'` | the value as JSON |
| `data ->> 'key'` | the value as text |
| `data @> '{"a":1}'` | true if data contains that JSON |

```sql
SELECT * FROM docs WHERE data @> '{"lang":"ar"}';
CREATE INDEX idx_docs_data ON docs USING GIN (data);
```

A GIN index makes containment searches fast. Use jsonb for flexible attributes, but keep important, frequently filtered fields as real columns."""
D['sql.py.2'] = """**SQL injection:** if you paste user text into a query string, the user can change the query. With `... WHERE name = 'x' OR '1'='1'` they match every row, and worse statements are possible.

```python
# unsafe
conn.execute("SELECT * FROM users WHERE name = '" + name + "'")
# safe: the driver sends the value separately
conn.execute("SELECT * FROM users WHERE name = ?", (name,))
```

Placeholders (`?` in sqlite3, `%s` in psycopg) make the value pure data. **Always** use them. You cannot use placeholders for table or column names; validate those against a fixed list."""
D['sql.analytics.1'] = """A **cohort** is a group of customers who started in the same period (for example first order in March). **Retention** asks how many of them come back in later periods.

Step 1: find each customer's first month with `MIN(order_date)` grouped by customer. Step 2: count customers per first month. Step 3 (retention): join back to orders and count distinct customers per later month.

```sql
SELECT cohort, COUNT(*) FROM (
  SELECT customer_id, strftime('%Y-%m', MIN(order_date)) AS cohort FROM orders GROUP BY customer_id
) GROUP BY cohort;
```"""
D['sql.analytics.2'] = """A **funnel** counts how many entities pass each stage: registered, ordered, paid. **Conversion** is the next stage divided by the previous one.

```sql
SELECT COUNT(*) AS placed,
       SUM(CASE WHEN EXISTS (SELECT 1 FROM payments p WHERE p.order_id = o.order_id) THEN 1 ELSE 0 END) AS paid
FROM orders o;
```

Use `COUNT(DISTINCT customer_id)` when one customer can appear many times, and `100.0 *` (a decimal) to avoid integer division when you compute a percent."""
D['sql.analytics.3'] = """Two interview classics.

**Top N per group:** `ROW_NUMBER() OVER (PARTITION BY g ORDER BY x DESC)`, then keep `rn <= N`.

**Gaps and islands** (runs of consecutive numbers): subtract a row number from the value. Inside one run both increase by 1, so the difference is constant and identifies the run.

```sql
SELECT MIN(id) AS start_id, MAX(id) AS end_id FROM (
  SELECT id, id - ROW_NUMBER() OVER (ORDER BY id) AS grp FROM t
) GROUP BY grp;
```"""
