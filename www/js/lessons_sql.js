// SQL lessons on REAL SQLite (sql.js) with the Retail training database. Each exercise is checked by comparing your result with the reference query.
const L = (step, title, body, ex) => ({ step, engine: 'sql', title, body, ex: ex.map((e, i) => ({ id: step + '#' + (i + 1), db: 'Retail_Training.db', ...e })) });
export const LESSONS_SQL = [
  L('sql.foundations.5', 'Your first SELECT on the Retail data', `A **query** asks a table for rows. \`SELECT\` picks columns, \`FROM\` picks the table, \`LIMIT\` caps the rows.

\`\`\`sql
SELECT customer_name, city FROM customers LIMIT 5;
\`\`\`
Tables: customers, orders, order_items, products, categories, payments.`, [
    { why: "SELECT lists exactly the columns asked for, FROM names the table, and LIMIT 10 caps the output at ten rows.", task: 'Return **customer_id, customer_name, city** for the first 10 customers.', solution: 'SELECT customer_id, customer_name, city FROM customers LIMIT 10;', hint: 'SELECT ... FROM customers LIMIT 10' },
    { why: "Same pattern on products: two named columns, one table, and LIMIT 5 keeps only the first five rows.", task: 'Return **product_name** and **unit_price** for the first 5 products.', solution: 'SELECT product_name, unit_price FROM products LIMIT 5;', hint: 'FROM products' },
  ]),
  L('sql.select.1', 'Choosing columns and aliases', `\`AS\` renames a column in the result: \`SELECT unit_price AS price FROM products\`. Aliases make results readable.`, [
    { why: "AS renames each output column, so the result header shows name and price while the stored table is unchanged.", task: 'From **products**, return **product_name AS name** and **unit_price AS price** for the first 5 rows.', solution: 'SELECT product_name AS name, unit_price AS price FROM products LIMIT 5;', hint: 'AS name, AS price' },
    { why: "AS renames customer_name to customer in the result; city keeps its own name because the task does not rename it.", task: 'From **customers**, return **customer_name AS customer** and **city** for the first 8 rows.', solution: 'SELECT customer_name AS customer, city FROM customers LIMIT 8;', hint: 'customer_name AS customer' },
  ]),
  L('sql.select.2', 'DISTINCT', `\`DISTINCT\` removes duplicate rows from the result.

\`\`\`sql
SELECT DISTINCT city FROM customers;
\`\`\``, [
    { why: "DISTINCT collapses duplicate values, so each city appears once no matter how many customers live there.", task: 'List each **city** in customers once.', solution: 'SELECT DISTINCT city FROM customers;', hint: 'SELECT DISTINCT city' },
    { why: "DISTINCT works on any column: here it returns one row per status value in orders.", task: 'List each distinct **status** in orders.', solution: 'SELECT DISTINCT status FROM orders;', hint: 'FROM orders' },
  ]),
  L('sql.select.3', 'ORDER BY (ASC, DESC, multiple columns)', `\`ORDER BY col DESC\` sorts high to low. Add a second column to break ties.

\`\`\`sql
SELECT product_name, unit_price FROM products ORDER BY unit_price DESC;
\`\`\``, [
    { why: "ORDER BY unit_price DESC puts the highest price first, so LIMIT 5 keeps exactly the five most expensive products.", task: 'Return **product_name, unit_price** of the 5 most expensive products.', solution: 'SELECT product_name, unit_price FROM products ORDER BY unit_price DESC LIMIT 5;', hint: 'ORDER BY unit_price DESC LIMIT 5' },
    { why: "Two sort keys: rows are ordered by city first, and rows tied on the same city fall back to customer_name.", task: 'Return **customer_name, city** sorted by **city** then **customer_name**, first 10 rows.', solution: 'SELECT customer_name, city FROM customers ORDER BY city, customer_name LIMIT 10;', hint: 'ORDER BY city, customer_name' },
  ]),
  L('sql.select.4', 'LIMIT and OFFSET', `\`OFFSET\` skips rows: page 2 of 10 rows is \`LIMIT 10 OFFSET 10\`. Always combine with ORDER BY so pages are stable.`, [
    { why: "ORDER BY customer_id makes the row order stable, OFFSET 10 skips the first page of ten, and LIMIT 10 returns rows 11 to 20.", task: 'Return **customer_id, customer_name** for customers ordered by customer_id, rows 11 to 20 (page 2).', solution: 'SELECT customer_id, customer_name FROM customers ORDER BY customer_id LIMIT 10 OFFSET 10;', hint: 'LIMIT 10 OFFSET 10' },
  ]),
  L('sql.filter.1', 'WHERE with comparison operators', `\`WHERE\` keeps rows that match: \`=  <>  <  <=  >  >=\`. Text goes in single quotes.

\`\`\`sql
SELECT * FROM products WHERE unit_price > 100;
\`\`\``, [
    { why: "WHERE unit_price > 100 tests every row and keeps only those above 100; filtering happens before SELECT picks the columns.", task: 'Return **product_name, unit_price** for products with **unit_price > 100**.', solution: 'SELECT product_name, unit_price FROM products WHERE unit_price > 100;', hint: 'WHERE unit_price > 100' },
    { why: "Text values compare with single quotes: city = 'Cairo' matches that exact string.", task: 'Return **customer_name** for customers in the city **Cairo**.', solution: "SELECT customer_name FROM customers WHERE city = 'Cairo';", hint: "WHERE city = 'Cairo'" },
  ]),
  L('sql.filter.2', 'AND, OR, NOT and precedence', `\`AND\` binds tighter than \`OR\`. Use parentheses when you mix them.

\`\`\`sql
WHERE (city = 'Cairo' OR city = 'Giza') AND segment = 'Retail'
\`\`\``, [
    { why: "OR keeps a row when either side is true, so both Cancelled and Returned orders pass the filter.", task: 'Return **order_id, status** for orders with status **Cancelled** or **Returned**.', solution: "SELECT order_id, status FROM orders WHERE status = 'Cancelled' OR status = 'Returned';", hint: "WHERE status = 'Cancelled' OR status = 'Returned'" },
    { why: "unit_price >= 50 AND unit_price <= 100 keeps the boundary prices 50 and 100, because AND requires both sides to be true.", task: 'Return **product_name, unit_price** for products with **unit_price between 50 and 100** using AND (>= and <=).', solution: 'SELECT product_name, unit_price FROM products WHERE unit_price >= 50 AND unit_price <= 100;', hint: 'unit_price >= 50 AND unit_price <= 100' },
  ]),
  L('sql.filter.3', 'IN and NOT IN', `\`IN (...)\` is a short form of several ORs: \`WHERE city IN ('Cairo','Giza')\`.`, [
    { why: "IN (...) tests the value against the whole list at once, which is shorter and clearer than writing three OR conditions.", task: "Return **customer_name, city** for customers in **Cairo, Giza or Alexandria**.", solution: "SELECT customer_name, city FROM customers WHERE city IN ('Cairo','Giza','Alexandria');", hint: "WHERE city IN ('Cairo','Giza','Alexandria')" },
  ]),
  L('sql.filter.4', 'BETWEEN', `\`BETWEEN a AND b\` is inclusive on both ends.`, [
    { why: "BETWEEN 100 AND 300 is inclusive on both ends, so it means unit_price >= 100 AND unit_price <= 300 in one readable test.", task: 'Return **product_name, unit_price** where **unit_price BETWEEN 100 AND 300**.', solution: 'SELECT product_name, unit_price FROM products WHERE unit_price BETWEEN 100 AND 300;', hint: 'BETWEEN 100 AND 300' },
  ]),
  L('sql.filter.5', 'LIKE and wildcards', `\`%\` matches any text, \`_\` matches one character. \`LIKE 'A%'\` = starts with A.`, [
    { why: "In LIKE 'A%' the % stands for any text (even nothing), so only names starting with A match.", task: "Return **customer_name** where the name **starts with A**.", solution: "SELECT customer_name FROM customers WHERE customer_name LIKE 'A%';", hint: "LIKE 'A%'" },
    { why: "With a wildcard on both sides, '%Pro%' matches Pro anywhere in the name: start, middle or end.", task: "Return **product_name** where the name **contains** the text **Pro**.", solution: "SELECT product_name FROM products WHERE product_name LIKE '%Pro%';", hint: "LIKE '%Pro%'" },
  ]),
  L('sql.agg.1', 'COUNT, SUM, AVG, MIN, MAX', `Aggregates turn many rows into one.

\`\`\`sql
SELECT COUNT(*) AS n, AVG(unit_price) AS avg_price FROM products;
\`\`\``, [
    { why: "COUNT(*) counts rows in the table, and AS n gives the single result column its name.", task: 'Count the customers. Name the column **n**.', solution: 'SELECT COUNT(*) AS n FROM customers;', hint: 'COUNT(*) AS n' },
    { why: "MIN and MAX scan unit_price once and return the two extremes, aliased lo and hi so the result is readable.", task: 'Return the **MIN** and **MAX** unit_price from products as **lo** and **hi**.', solution: 'SELECT MIN(unit_price) AS lo, MAX(unit_price) AS hi FROM products;', hint: 'MIN(unit_price) AS lo, MAX(unit_price) AS hi' },
  ]),
  L('sql.agg.2', 'GROUP BY', `\`GROUP BY\` makes one result row per group.

\`\`\`sql
SELECT city, COUNT(*) AS n FROM customers GROUP BY city;
\`\`\``, [
    { why: "GROUP BY status puts rows into one bucket per status value, and COUNT(*) counts rows inside each bucket.", task: 'Count orders per **status**. Columns: **status, n**.', solution: 'SELECT status, COUNT(*) AS n FROM orders GROUP BY status;', hint: 'GROUP BY status' },
    { why: "Grouping by category_id makes AVG compute one average per category instead of a single overall average.", task: 'Average **unit_price** per **category_id** in products, as **avg_price**.', solution: 'SELECT category_id, AVG(unit_price) AS avg_price FROM products GROUP BY category_id;', hint: 'GROUP BY category_id' },
  ]),
  L('sql.agg.3', 'HAVING vs WHERE', `\`WHERE\` filters rows **before** grouping. \`HAVING\` filters groups **after**.

\`\`\`sql
SELECT city, COUNT(*) n FROM customers GROUP BY city HAVING COUNT(*) > 20;
\`\`\``, [
    { why: "WHERE filters rows before grouping, but a condition on COUNT(*) can only run after groups exist, which is what HAVING is for.", task: 'Cities with **more than 30 customers**. Columns: **city, n**.', solution: 'SELECT city, COUNT(*) AS n FROM customers GROUP BY city HAVING COUNT(*) > 30;', hint: 'HAVING COUNT(*) > 30' },
  ]),
  L('sql.joins.1', 'INNER JOIN and join keys', `A **join** matches rows from two tables on a key. INNER JOIN keeps only matches.

\`\`\`sql
SELECT o.order_id, c.customer_name
FROM orders o JOIN customers c ON c.customer_id = o.customer_id;
\`\`\``, [
    { why: "JOIN ... ON c.customer_id = o.customer_id pairs every order with the customer who placed it; the short aliases o and c just keep the query readable.", task: 'Return **order_id** and **customer_name** by joining orders to customers (first 10 by order_id).', solution: 'SELECT o.order_id, c.customer_name FROM orders o JOIN customers c ON c.customer_id = o.customer_id ORDER BY o.order_id LIMIT 10;', hint: 'JOIN customers c ON c.customer_id = o.customer_id' },
    { why: "Joining products to categories on category_id places the matching category_name next to each product.", task: 'Return **product_name** and its category **category_name** (join products to categories). Order by product_name, first 10.', solution: 'SELECT p.product_name, c.category_name FROM products p JOIN categories c ON c.category_id = p.category_id ORDER BY p.product_name LIMIT 10;', hint: 'categories c ON c.category_id = p.category_id' },
  ]),
  L('sql.joins.2', 'LEFT JOIN and RIGHT JOIN', `LEFT JOIN keeps **all** rows from the left table, with NULL where there is no match. Use it to find "customers with no orders".

\`\`\`sql
SELECT c.customer_id FROM customers c LEFT JOIN orders o ON o.customer_id = c.customer_id WHERE o.order_id IS NULL;
\`\`\``, [
    { why: "LEFT JOIN keeps customers even when no order matches, leaving the o.* columns NULL; WHERE o.order_id IS NULL then keeps exactly those orderless customers.", task: 'Return **customer_id** of customers who have **no orders** (LEFT JOIN and IS NULL).', solution: 'SELECT c.customer_id FROM customers c LEFT JOIN orders o ON o.customer_id = c.customer_id WHERE o.order_id IS NULL;', hint: 'WHERE o.order_id IS NULL' },
  ]),
  L('sql.functions.1', 'String functions (UPPER, SUBSTR, REPLACE, ||)', `SQLite string tools: \`UPPER\`, \`LOWER\`, \`LENGTH\`, \`SUBSTR(text, start, len)\`, \`REPLACE\`, and \`||\` to join text.`, [
    { why: "UPPER converts the name for display only; the data stored in the table is not changed.", task: 'Return **UPPER(customer_name) AS name** for the first 5 customers ordered by customer_id.', solution: 'SELECT UPPER(customer_name) AS name FROM customers ORDER BY customer_id LIMIT 5;', hint: 'UPPER(customer_name)' },
    { why: "|| concatenates text values, and the literal ' - ' becomes a separator, so each row reads name - city.", task: "Return **customer_name || ' - ' || city AS label** for the first 5 customers ordered by customer_id.", solution: "SELECT customer_name || ' - ' || city AS label FROM customers ORDER BY customer_id LIMIT 5;", hint: "customer_name || ' - ' || city" },
  ]),
  L('sql.functions.2', 'Numeric functions (ROUND, ABS, modulo)', `\`ROUND(x, 2)\` rounds to 2 decimals. \`ABS\` removes the sign. \`%\` is modulo.`, [
    { why: "unit_price * 1.14 adds 14 percent, and ROUND(..., 2) keeps two decimal places, the convention for money.", task: 'Return **product_name** and **ROUND(unit_price * 1.14, 2) AS with_tax** for the first 5 products ordered by product_id.', solution: 'SELECT product_name, ROUND(unit_price * 1.14, 2) AS with_tax FROM products ORDER BY product_id LIMIT 5;', hint: 'ROUND(unit_price * 1.14, 2)' },
  ]),
  L('sql.functions.4', 'CASE expressions', `\`CASE WHEN ... THEN ... ELSE ... END\` is SQL's if/else.

\`\`\`sql
SELECT product_name, CASE WHEN unit_price > 500 THEN 'premium' ELSE 'standard' END AS tier FROM products;
\`\`\``, [
    { why: "CASE evaluates its WHEN for every row and returns 'premium' or 'standard' as a new computed column named tier.", task: "Return **product_name** and **tier** where tier is **'premium'** if unit_price > 500 else **'standard'**. Order by product_id, first 10.", solution: "SELECT product_name, CASE WHEN unit_price > 500 THEN 'premium' ELSE 'standard' END AS tier FROM products ORDER BY product_id LIMIT 10;", hint: 'CASE WHEN unit_price > 500 THEN ... ELSE ... END AS tier' },
  ]),
  L('sql.subq.1', 'Scalar subqueries', `A subquery in parentheses can return one value, which you compare against.

\`\`\`sql
SELECT product_name FROM products WHERE unit_price > (SELECT AVG(unit_price) FROM products);
\`\`\``, [
    { why: "The inner SELECT computes one number, the average price, and the outer WHERE compares every product against it.", task: 'Return **product_name, unit_price** of products priced **above the average** unit_price.', solution: 'SELECT product_name, unit_price FROM products WHERE unit_price > (SELECT AVG(unit_price) FROM products);', hint: 'WHERE unit_price > (SELECT AVG(unit_price) FROM products)' },
  ]),
  L('sql.subq.2', 'IN and EXISTS subqueries', `\`IN (SELECT ...)\` tests membership in a result list. \`EXISTS\` tests whether any row matches.`, [
    { why: "The subquery returns every customer_id that appears in orders, and IN keeps only customers on that list.", task: 'Return **customer_id, customer_name** of customers who have **at least one order** (use IN with a subquery on orders).', solution: 'SELECT customer_id, customer_name FROM customers WHERE customer_id IN (SELECT customer_id FROM orders);', hint: 'WHERE customer_id IN (SELECT customer_id FROM orders)' },
  ]),
  L('sql.cte.1', 'WITH clause basics', `A **CTE** gives a name to a subquery so the main query reads top to bottom.

\`\`\`sql
WITH big AS (SELECT * FROM products WHERE unit_price > 500)
SELECT COUNT(*) FROM big;
\`\`\``, [
    { why: "WITH names the filtered products once as big, so the main query reads like a plain query over a table.", task: 'With a CTE named **big** (products with unit_price > 500), return **COUNT(*) AS n** from it.', solution: 'WITH big AS (SELECT * FROM products WHERE unit_price > 500) SELECT COUNT(*) AS n FROM big;', hint: 'WITH big AS (...) SELECT COUNT(*) AS n FROM big' },
  ]),
  L('sql.window.1', 'OVER, PARTITION BY, ORDER BY', `A **window function** computes across related rows without collapsing them.

\`\`\`sql
SELECT product_name, unit_price, AVG(unit_price) OVER (PARTITION BY category_id) AS cat_avg FROM products;
\`\`\``, [
    { why: "AVG(...) OVER (PARTITION BY category_id) computes the per-category average without collapsing rows, so each product keeps its own row next to its category average.", task: 'Return **product_id, category_id, unit_price** and **AVG(unit_price) OVER (PARTITION BY category_id) AS cat_avg**, ordered by product_id, first 10.', solution: 'SELECT product_id, category_id, unit_price, AVG(unit_price) OVER (PARTITION BY category_id) AS cat_avg FROM products ORDER BY product_id LIMIT 10;', hint: 'AVG(unit_price) OVER (PARTITION BY category_id) AS cat_avg' },
  ]),
  L('sql.window.2', 'ROW_NUMBER, RANK, DENSE_RANK', `\`ROW_NUMBER()\` numbers rows 1,2,3 in the window order. \`RANK\` leaves gaps after ties, \`DENSE_RANK\` does not.`, [
    { why: "ROW_NUMBER() numbers rows 1, 2, 3... by descending price inside OVER; the outer query is needed because a window function cannot be filtered directly in WHERE.", task: 'Return **product_name, unit_price** and **ROW_NUMBER() OVER (ORDER BY unit_price DESC) AS rn** for the 5 most expensive products.', solution: 'SELECT product_name, unit_price, rn FROM (SELECT product_name, unit_price, ROW_NUMBER() OVER (ORDER BY unit_price DESC) AS rn FROM products) WHERE rn <= 5 ORDER BY rn;', hint: 'Wrap the window query in a subquery and filter rn <= 5' },
  ]),
];

export const LESSONS_SQLITE = [
  L('sql.sqlite.1', 'SQLite in one page: what is different', `SQLite is the small database inside your phone apps (and inside this one). It is a single file, no server. Compared with MySQL and PostgreSQL:

| Topic | SQLite |
|---|---|
| Server | none, a library reading one file |
| Types | flexible: a column's type is a hint (\`typeof(x)\` shows what is really stored) |
| Auto numbers | \`INTEGER PRIMARY KEY\` (optionally \`AUTOINCREMENT\`) |
| Join text | \`a || b\` |
| Missing features | no \`RIGHT/FULL JOIN\` in old versions, limited \`ALTER TABLE\`, no stored procedures |
| Great for | apps, tests, small tools, learning SQL |

**What does this mean?** The same SELECT, WHERE, JOIN and GROUP BY you learned work here too. The differences are mostly in types, functions and administration.`, [
    { why: "typeof reports the storage class SQLite really used for each value: integer, real, text and null.", task: "Return one row with **typeof(1)**, **typeof(1.5)**, **typeof('a')** and **typeof(NULL)** as columns **a, b, c, d**.", solution: "SELECT typeof(1) AS a, typeof(1.5) AS b, typeof('a') AS c, typeof(NULL) AS d;", hint: 'typeof(value) AS name' },
    { why: "|| joins text in SQLite, so the two columns become one label per customer.", task: "Return **customer_name || ' - ' || city** as **label** for the first 5 customers by customer_id.", solution: "SELECT customer_name || ' - ' || city AS label FROM customers ORDER BY customer_id LIMIT 5;", hint: "Use || between the pieces.", },
  ]),
  L('sql.sqlite.2', 'Dates, types and PRAGMA in SQLite', `SQLite has no real DATE type. Dates are text such as \`2025-01-31\` and you use functions:

- \`date('2025-01-31', '+1 month')\` adds time.
- \`strftime('%Y', d)\` gets a part (%Y year, %m month, %d day).
- \`julianday(a) - julianday(b)\` gives days between.

\`PRAGMA table_info(customers);\` lists a table's columns, the SQLite version of MySQL's DESCRIBE.

**What does this mean?** Because dates are text, keep them in the \`YYYY-MM-DD\` form so they sort and compare correctly.`, [
    { why: "strftime('%Y', ...) returns the year part as text, which is then grouped and counted.", task: "Return each signup **year** (from signup_date with strftime) and the number of customers **n**, ordered by year.", solution: "SELECT strftime('%Y', signup_date) AS year, COUNT(*) AS n FROM customers GROUP BY year ORDER BY year;", hint: "GROUP BY the strftime result." },
    { why: "PRAGMA table_info is SQLite's own command to list a table's columns, one row per column.", task: "List the columns of the **products** table with the PRAGMA command **table_info**.", solution: "PRAGMA table_info(products);", hint: "PRAGMA table_info(table_name);" },
  ]),
];
