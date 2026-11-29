// SQL lessons on REAL SQLite (sql.js) with the Retail training database. Each exercise is checked by comparing your result with the reference query.
const L = (step, title, body, ex) => ({ step, engine: 'sql', title, body, ex: ex.map((e, i) => ({ id: step + '#' + (i + 1), db: 'Retail_Training.db', ...e })) });
export const LESSONS_SQL = [
  L('sql.foundations.5', 'Your first SELECT on the Retail data', `A **query** asks a table for rows. \`SELECT\` picks columns, \`FROM\` picks the table, \`LIMIT\` caps the rows.

\`\`\`sql
SELECT customer_name, city FROM customers LIMIT 5;
\`\`\`
Tables: customers, orders, order_items, products, categories, payments.`, [
    { task: 'Return **customer_id, customer_name, city** for the first 10 customers.', solution: 'SELECT customer_id, customer_name, city FROM customers LIMIT 10;', hint: 'SELECT ... FROM customers LIMIT 10' },
    { task: 'Return **product_name** and **unit_price** for the first 5 products.', solution: 'SELECT product_name, unit_price FROM products LIMIT 5;', hint: 'FROM products' },
  ]),
  L('sql.select.1', 'Choosing columns and aliases', `\`AS\` renames a column in the result: \`SELECT unit_price AS price FROM products\`. Aliases make results readable.`, [
    { task: 'From **products**, return **product_name AS name** and **unit_price AS price** for the first 5 rows.', solution: 'SELECT product_name AS name, unit_price AS price FROM products LIMIT 5;', hint: 'AS name, AS price' },
    { task: 'From **customers**, return **customer_name AS customer** and **city** for the first 8 rows.', solution: 'SELECT customer_name AS customer, city FROM customers LIMIT 8;', hint: 'customer_name AS customer' },
  ]),
  L('sql.select.2', 'DISTINCT', `\`DISTINCT\` removes duplicate rows from the result.

\`\`\`sql
SELECT DISTINCT city FROM customers;
\`\`\``, [
    { task: 'List each **city** in customers once.', solution: 'SELECT DISTINCT city FROM customers;', hint: 'SELECT DISTINCT city' },
    { task: 'List each distinct **status** in orders.', solution: 'SELECT DISTINCT status FROM orders;', hint: 'FROM orders' },
  ]),
  L('sql.select.3', 'ORDER BY (ASC, DESC, multiple columns)', `\`ORDER BY col DESC\` sorts high to low. Add a second column to break ties.

\`\`\`sql
SELECT product_name, unit_price FROM products ORDER BY unit_price DESC;
\`\`\``, [
    { task: 'Return **product_name, unit_price** of the 5 most expensive products.', solution: 'SELECT product_name, unit_price FROM products ORDER BY unit_price DESC LIMIT 5;', hint: 'ORDER BY unit_price DESC LIMIT 5' },
    { task: 'Return **customer_name, city** sorted by **city** then **customer_name**, first 10 rows.', solution: 'SELECT customer_name, city FROM customers ORDER BY city, customer_name LIMIT 10;', hint: 'ORDER BY city, customer_name' },
  ]),
  L('sql.select.4', 'LIMIT and OFFSET', `\`OFFSET\` skips rows: page 2 of 10 rows is \`LIMIT 10 OFFSET 10\`. Always combine with ORDER BY so pages are stable.`, [
    { task: 'Return **customer_id, customer_name** for customers ordered by customer_id, rows 11 to 20 (page 2).', solution: 'SELECT customer_id, customer_name FROM customers ORDER BY customer_id LIMIT 10 OFFSET 10;', hint: 'LIMIT 10 OFFSET 10' },
  ]),
  L('sql.filter.1', 'WHERE with comparison operators', `\`WHERE\` keeps rows that match: \`=  <>  <  <=  >  >=\`. Text goes in single quotes.

\`\`\`sql
SELECT * FROM products WHERE unit_price > 100;
\`\`\``, [
    { task: 'Return **product_name, unit_price** for products with **unit_price > 100**.', solution: 'SELECT product_name, unit_price FROM products WHERE unit_price > 100;', hint: 'WHERE unit_price > 100' },
    { task: 'Return **customer_name** for customers in the city **Cairo**.', solution: "SELECT customer_name FROM customers WHERE city = 'Cairo';", hint: "WHERE city = 'Cairo'" },
  ]),
  L('sql.filter.2', 'AND, OR, NOT and precedence', `\`AND\` binds tighter than \`OR\`. Use parentheses when you mix them.

\`\`\`sql
WHERE (city = 'Cairo' OR city = 'Giza') AND segment = 'Retail'
\`\`\``, [
    { task: 'Return **order_id, status** for orders with status **Cancelled** or **Returned**.', solution: "SELECT order_id, status FROM orders WHERE status = 'Cancelled' OR status = 'Returned';", hint: "WHERE status = 'Cancelled' OR status = 'Returned'" },
    { task: 'Return **product_name, unit_price** for products with **unit_price between 50 and 100** using AND (>= and <=).', solution: 'SELECT product_name, unit_price FROM products WHERE unit_price >= 50 AND unit_price <= 100;', hint: 'unit_price >= 50 AND unit_price <= 100' },
  ]),
  L('sql.filter.3', 'IN and NOT IN', `\`IN (...)\` is a short form of several ORs: \`WHERE city IN ('Cairo','Giza')\`.`, [
    { task: "Return **customer_name, city** for customers in **Cairo, Giza or Alexandria**.", solution: "SELECT customer_name, city FROM customers WHERE city IN ('Cairo','Giza','Alexandria');", hint: "WHERE city IN ('Cairo','Giza','Alexandria')" },
  ]),
  L('sql.filter.4', 'BETWEEN', `\`BETWEEN a AND b\` is inclusive on both ends.`, [
    { task: 'Return **product_name, unit_price** where **unit_price BETWEEN 100 AND 300**.', solution: 'SELECT product_name, unit_price FROM products WHERE unit_price BETWEEN 100 AND 300;', hint: 'BETWEEN 100 AND 300' },
  ]),
  L('sql.filter.5', 'LIKE and wildcards', `\`%\` matches any text, \`_\` matches one character. \`LIKE 'A%'\` = starts with A.`, [
    { task: "Return **customer_name** where the name **starts with A**.", solution: "SELECT customer_name FROM customers WHERE customer_name LIKE 'A%';", hint: "LIKE 'A%'" },
    { task: "Return **product_name** where the name **contains** the text **Pro**.", solution: "SELECT product_name FROM products WHERE product_name LIKE '%Pro%';", hint: "LIKE '%Pro%'" },
  ]),
  L('sql.agg.1', 'COUNT, SUM, AVG, MIN, MAX', `Aggregates turn many rows into one.

\`\`\`sql
SELECT COUNT(*) AS n, AVG(unit_price) AS avg_price FROM products;
\`\`\``, [
    { task: 'Count the customers. Name the column **n**.', solution: 'SELECT COUNT(*) AS n FROM customers;', hint: 'COUNT(*) AS n' },
    { task: 'Return the **MIN** and **MAX** unit_price from products as **lo** and **hi**.', solution: 'SELECT MIN(unit_price) AS lo, MAX(unit_price) AS hi FROM products;', hint: 'MIN(unit_price) AS lo, MAX(unit_price) AS hi' },
  ]),
  L('sql.agg.2', 'GROUP BY', `\`GROUP BY\` makes one result row per group.

\`\`\`sql
SELECT city, COUNT(*) AS n FROM customers GROUP BY city;
\`\`\``, [
    { task: 'Count orders per **status**. Columns: **status, n**.', solution: 'SELECT status, COUNT(*) AS n FROM orders GROUP BY status;', hint: 'GROUP BY status' },
    { task: 'Average **unit_price** per **category_id** in products, as **avg_price**.', solution: 'SELECT category_id, AVG(unit_price) AS avg_price FROM products GROUP BY category_id;', hint: 'GROUP BY category_id' },
  ]),
  L('sql.agg.3', 'HAVING vs WHERE', `\`WHERE\` filters rows **before** grouping. \`HAVING\` filters groups **after**.

\`\`\`sql
SELECT city, COUNT(*) n FROM customers GROUP BY city HAVING COUNT(*) > 20;
\`\`\``, [
    { task: 'Cities with **more than 30 customers**. Columns: **city, n**.', solution: 'SELECT city, COUNT(*) AS n FROM customers GROUP BY city HAVING COUNT(*) > 30;', hint: 'HAVING COUNT(*) > 30' },
  ]),
  L('sql.joins.1', 'INNER JOIN and join keys', `A **join** matches rows from two tables on a key. INNER JOIN keeps only matches.

\`\`\`sql
SELECT o.order_id, c.customer_name
FROM orders o JOIN customers c ON c.customer_id = o.customer_id;
\`\`\``, [
    { task: 'Return **order_id** and **customer_name** by joining orders to customers (first 10 by order_id).', solution: 'SELECT o.order_id, c.customer_name FROM orders o JOIN customers c ON c.customer_id = o.customer_id ORDER BY o.order_id LIMIT 10;', hint: 'JOIN customers c ON c.customer_id = o.customer_id' },
    { task: 'Return **product_name** and its category **category_name** (join products to categories). Order by product_name, first 10.', solution: 'SELECT p.product_name, c.category_name FROM products p JOIN categories c ON c.category_id = p.category_id ORDER BY p.product_name LIMIT 10;', hint: 'categories c ON c.category_id = p.category_id' },
  ]),
  L('sql.joins.2', 'LEFT JOIN and RIGHT JOIN', `LEFT JOIN keeps **all** rows from the left table, with NULL where there is no match. Use it to find "customers with no orders".

\`\`\`sql
SELECT c.customer_id FROM customers c LEFT JOIN orders o ON o.customer_id = c.customer_id WHERE o.order_id IS NULL;
\`\`\``, [
    { task: 'Return **customer_id** of customers who have **no orders** (LEFT JOIN and IS NULL).', solution: 'SELECT c.customer_id FROM customers c LEFT JOIN orders o ON o.customer_id = c.customer_id WHERE o.order_id IS NULL;', hint: 'WHERE o.order_id IS NULL' },
  ]),
  L('sql.functions.1', 'String functions (UPPER, SUBSTR, REPLACE, ||)', `SQLite string tools: \`UPPER\`, \`LOWER\`, \`LENGTH\`, \`SUBSTR(text, start, len)\`, \`REPLACE\`, and \`||\` to join text.`, [
    { task: 'Return **UPPER(customer_name) AS name** for the first 5 customers ordered by customer_id.', solution: 'SELECT UPPER(customer_name) AS name FROM customers ORDER BY customer_id LIMIT 5;', hint: 'UPPER(customer_name)' },
    { task: "Return **customer_name || ' - ' || city AS label** for the first 5 customers ordered by customer_id.", solution: "SELECT customer_name || ' - ' || city AS label FROM customers ORDER BY customer_id LIMIT 5;", hint: "customer_name || ' - ' || city" },
  ]),
  L('sql.functions.2', 'Numeric functions (ROUND, ABS, modulo)', `\`ROUND(x, 2)\` rounds to 2 decimals. \`ABS\` removes the sign. \`%\` is modulo.`, [
    { task: 'Return **product_name** and **ROUND(unit_price * 1.14, 2) AS with_tax** for the first 5 products ordered by product_id.', solution: 'SELECT product_name, ROUND(unit_price * 1.14, 2) AS with_tax FROM products ORDER BY product_id LIMIT 5;', hint: 'ROUND(unit_price * 1.14, 2)' },
  ]),
  L('sql.functions.4', 'CASE expressions', `\`CASE WHEN ... THEN ... ELSE ... END\` is SQL's if/else.

\`\`\`sql
SELECT product_name, CASE WHEN unit_price > 500 THEN 'premium' ELSE 'standard' END AS tier FROM products;
\`\`\``, [
    { task: "Return **product_name** and **tier** where tier is **'premium'** if unit_price > 500 else **'standard'**. Order by product_id, first 10.", solution: "SELECT product_name, CASE WHEN unit_price > 500 THEN 'premium' ELSE 'standard' END AS tier FROM products ORDER BY product_id LIMIT 10;", hint: 'CASE WHEN unit_price > 500 THEN ... ELSE ... END AS tier' },
  ]),
  L('sql.subq.1', 'Scalar subqueries', `A subquery in parentheses can return one value, which you compare against.

\`\`\`sql
SELECT product_name FROM products WHERE unit_price > (SELECT AVG(unit_price) FROM products);
\`\`\``, [
    { task: 'Return **product_name, unit_price** of products priced **above the average** unit_price.', solution: 'SELECT product_name, unit_price FROM products WHERE unit_price > (SELECT AVG(unit_price) FROM products);', hint: 'WHERE unit_price > (SELECT AVG(unit_price) FROM products)' },
  ]),
  L('sql.subq.2', 'IN and EXISTS subqueries', `\`IN (SELECT ...)\` tests membership in a result list. \`EXISTS\` tests whether any row matches.`, [
    { task: 'Return **customer_id, customer_name** of customers who have **at least one order** (use IN with a subquery on orders).', solution: 'SELECT customer_id, customer_name FROM customers WHERE customer_id IN (SELECT customer_id FROM orders);', hint: 'WHERE customer_id IN (SELECT customer_id FROM orders)' },
  ]),
  L('sql.cte.1', 'WITH clause basics', `A **CTE** gives a name to a subquery so the main query reads top to bottom.

\`\`\`sql
WITH big AS (SELECT * FROM products WHERE unit_price > 500)
SELECT COUNT(*) FROM big;
\`\`\``, [
    { task: 'With a CTE named **big** (products with unit_price > 500), return **COUNT(*) AS n** from it.', solution: 'WITH big AS (SELECT * FROM products WHERE unit_price > 500) SELECT COUNT(*) AS n FROM big;', hint: 'WITH big AS (...) SELECT COUNT(*) AS n FROM big' },
  ]),
  L('sql.window.1', 'OVER, PARTITION BY, ORDER BY', `A **window function** computes across related rows without collapsing them.

\`\`\`sql
SELECT product_name, unit_price, AVG(unit_price) OVER (PARTITION BY category_id) AS cat_avg FROM products;
\`\`\``, [
    { task: 'Return **product_id, category_id, unit_price** and **AVG(unit_price) OVER (PARTITION BY category_id) AS cat_avg**, ordered by product_id, first 10.', solution: 'SELECT product_id, category_id, unit_price, AVG(unit_price) OVER (PARTITION BY category_id) AS cat_avg FROM products ORDER BY product_id LIMIT 10;', hint: 'AVG(unit_price) OVER (PARTITION BY category_id) AS cat_avg' },
  ]),
  L('sql.window.2', 'ROW_NUMBER, RANK, DENSE_RANK', `\`ROW_NUMBER()\` numbers rows 1,2,3 in the window order. \`RANK\` leaves gaps after ties, \`DENSE_RANK\` does not.`, [
    { task: 'Return **product_name, unit_price** and **ROW_NUMBER() OVER (ORDER BY unit_price DESC) AS rn** for the 5 most expensive products.', solution: 'SELECT product_name, unit_price, rn FROM (SELECT product_name, unit_price, ROW_NUMBER() OVER (ORDER BY unit_price DESC) AS rn FROM products) WHERE rn <= 5 ORDER BY rn;', hint: 'Wrap the window query in a subquery and filter rn <= 5' },
  ]),
];
