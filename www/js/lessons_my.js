// MySQL course lessons. Engine 'my' = MySQL compatibility mode (SQLite behind the scenes): SIMULATED, never a real MySQL server.
// Every exercise carries its own setup script in MySQL syntax; the learner's SQL and the solution run on identical fresh databases.
const SHOP = `CREATE TABLE customers (id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(40) NOT NULL, city VARCHAR(30), age INT);
INSERT INTO customers (name, city, age) VALUES ('Omar','Cairo',28),('Salma','Giza',34),('Youssef','Cairo',41),('Mona','Alexandria',NULL),('Hana','Giza',23);
CREATE TABLE products (id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(40), price DECIMAL(8,2), category VARCHAR(20));
INSERT INTO products (name, price, category) VALUES ('Laptop',900.00,'tech'),('Mouse',15.50,'tech'),('Desk',250.00,'home'),('Lamp',40.00,'home'),('Notebook',3.25,'office');
CREATE TABLE orders (id INT AUTO_INCREMENT PRIMARY KEY, customer_id INT, product_id INT, qty INT, ordered_on DATE);
INSERT INTO orders (customer_id, product_id, qty, ordered_on) VALUES (1,1,1,'2025-01-10'),(1,2,2,'2025-01-12'),(2,3,1,'2025-02-01'),(3,2,5,'2025-02-15'),(3,5,10,'2025-03-03'),(5,4,2,'2025-03-20');`;
const EMPTY = '';
const L = (step, title, body, ex) => ({ step, engine: 'my', title, body, ex: ex.map((e, i) => ({ id: step + '#' + (i + 1), setup: SHOP, ...e })) });
export const LESSONS_MY = [
  L('mysql.intro.1', 'Databases, tables and MySQL data types', `MySQL stores data in **tables**. A table has **columns** (each with a type) and **rows** (the records). The tables for these exercises: \`customers\`, \`products\`, \`orders\`.

| Type | Stores | Example |
|---|---|---|
| \`INT\` | whole numbers | 42 |
| \`DECIMAL(8,2)\` | exact money-style numbers | 900.00 |
| \`VARCHAR(40)\` | text up to 40 characters | 'Omar' |
| \`DATE\` | a calendar day | '2025-01-10' |

**What does this mean?** \`DECIMAL(8,2)\` means 8 digits in total, 2 after the point, so 999999.99 is the largest. Use DECIMAL for money, never a float.

MySQL-only commands that show you what is there: \`SHOW TABLES;\` lists tables, \`DESCRIBE customers;\` lists the columns and their types.

> SIMULATED: this runs in a MySQL compatibility mode on SQLite, not on a real MySQL server.`, [
    { task: 'List the tables of this database with the MySQL command **SHOW TABLES**.', solution: 'SHOW TABLES;', hint: 'Two words, then a semicolon.', why: 'SHOW TABLES is the MySQL command that lists every table in the current database. It is not standard SQL, so other databases use a different command.' },
    { task: 'Show the columns of the **products** table with **DESCRIBE**.', solution: 'DESCRIBE products;', hint: 'DESCRIBE then the table name.', why: 'DESCRIBE prints one row per column with its type and key information. It is a quick way to learn a table before querying it.' },
  ]),
  L('mysql.intro.2', 'Creating tables: AUTO_INCREMENT, PRIMARY KEY, ENGINE', `\`CREATE TABLE\` defines the columns. Three MySQL habits to learn early:

\`\`\`sql
CREATE TABLE students (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL,
  score INT DEFAULT 0
) ENGINE=InnoDB;
\`\`\`

- \`AUTO_INCREMENT\` gives each new row the next number for you.
- \`PRIMARY KEY\` makes the column the unique identity of the row.
- \`NOT NULL\` refuses a missing value, \`DEFAULT 0\` fills one in when you leave it out.
- \`ENGINE=InnoDB\` is the storage engine. InnoDB supports transactions and foreign keys and is the default.

**What does this mean?** After \`INSERT INTO students (name) VALUES ('Omar')\` the row gets id 1 and score 0 without you writing them.`, [
    { setup: EMPTY, task: 'Create a table **teams** with an auto-increment primary key **id** and a **name** VARCHAR(30) that cannot be NULL. Then insert two teams named **Red** and **Blue**, and select all rows.', solution: "CREATE TABLE teams (id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(30) NOT NULL);\nINSERT INTO teams (name) VALUES ('Red'),('Blue');\nSELECT * FROM teams;", hint: 'CREATE TABLE, INSERT with two value groups, then SELECT.', why: 'AUTO_INCREMENT fills id with 1 and 2, so the inserts only name the name column. The final SELECT returns both rows with their generated ids.' },
    { setup: EMPTY, task: 'Create **notes(id auto-increment primary key, body VARCHAR(100), pinned INT DEFAULT 0)**, insert one note with body **hello** only, and select **id, body, pinned**.', solution: "CREATE TABLE notes (id INT AUTO_INCREMENT PRIMARY KEY, body VARCHAR(100), pinned INT DEFAULT 0);\nINSERT INTO notes (body) VALUES ('hello');\nSELECT id, body, pinned FROM notes;", hint: 'Leave pinned out of the INSERT.', why: 'pinned was not given, so its DEFAULT 0 is used. The row comes back as 1, hello, 0.' },
  ]),
  L('mysql.select.1', 'SELECT, aliases, ORDER BY and LIMIT', `\`SELECT\` chooses columns, \`FROM\` the table. \`AS\` renames a result column, \`ORDER BY\` sorts (\`DESC\` for high to low) and \`LIMIT n\` keeps the first n rows.

\`\`\`sql
SELECT name, price * 2 AS double_price
FROM products ORDER BY price DESC LIMIT 3;
\`\`\`

**What does this mean?** The database sorts all products by price from high to low, keeps three, and shows the price doubled under a new column name.`, [
    { task: 'Return **name** and **price** of the 3 most expensive products, highest first.', solution: 'SELECT name, price FROM products ORDER BY price DESC LIMIT 3;', ordered: true, hint: 'ORDER BY price DESC LIMIT 3', why: 'Sorting happens before LIMIT, so LIMIT 3 keeps the three highest prices: Laptop, Desk, Lamp.' },
    { task: 'Return each customer **name** as **customer** and **city** as **town**, ordered by name.', solution: 'SELECT name AS customer, city AS town FROM customers ORDER BY name;', ordered: true, hint: 'AS renames columns.', why: 'AS only changes the label in the result. ORDER BY name sorts alphabetically.' },
  ]),
  L('mysql.select.2', 'WHERE, AND / OR, IN, BETWEEN and LIKE', `\`WHERE\` keeps the rows where a condition is true.

| Tool | Example | Meaning |
|---|---|---|
| comparison | \`price > 20\` | greater than |
| \`AND\` / \`OR\` | \`city='Giza' AND age<30\` | both / either |
| \`IN\` | \`city IN ('Cairo','Giza')\` | one of a list |
| \`BETWEEN\` | \`price BETWEEN 10 AND 100\` | inclusive range |
| \`LIKE\` | \`name LIKE 'M%'\` | starts with M (% = any text) |

**What does this mean?** \`name LIKE '%a'\` means any name that ends with the letter a.`, [
    { task: 'Return the **name** of customers who live in **Cairo** or **Giza**.', solution: "SELECT name FROM customers WHERE city IN ('Cairo','Giza');", hint: 'IN (...) with two cities.', why: 'IN is a short way to write city = Cairo OR city = Giza. Mona (Alexandria) is left out.' },
    { task: 'Return **name** and **price** of products priced **between 10 and 300** (inclusive).', solution: 'SELECT name, price FROM products WHERE price BETWEEN 10 AND 300;', hint: 'BETWEEN 10 AND 300', why: 'BETWEEN includes both ends, so Mouse (15.5), Desk (250) and Lamp (40) match while Laptop and Notebook do not.' },
    { task: 'Return the **name** of every customer whose name **starts with the letter S**.', solution: "SELECT name FROM customers WHERE name LIKE 'S%';", hint: "LIKE 'S%'", why: "The % after S matches any ending, so only Salma starts with S." },
  ]),
  L('mysql.select.3', 'NULL: IS NULL and IFNULL', `**NULL** means "unknown", not zero and not empty text. Comparing with \`=\` never works on NULL. Use \`IS NULL\` / \`IS NOT NULL\`. \`IFNULL(x, 0)\` gives a fallback value.

\`\`\`sql
SELECT name, IFNULL(age, 0) FROM customers;
\`\`\`

**What does this mean?** Mona has no age stored, so \`age = NULL\` finds nobody but \`age IS NULL\` finds her.`, [
    { task: 'Return the **name** of customers whose **age is missing** (NULL).', solution: 'SELECT name FROM customers WHERE age IS NULL;', hint: 'IS NULL, not = NULL', why: 'NULL is not equal to anything, even itself, so the test must be IS NULL. Only Mona matches.' },
    { task: 'Return **name** and the age with missing ages shown as **-1**, column named **age_or_minus1**.', solution: 'SELECT name, IFNULL(age, -1) AS age_or_minus1 FROM customers;', hint: 'IFNULL(age, -1) AS ...', why: 'IFNULL returns its first argument unless it is NULL, then the second. Mona shows -1, all others keep their age.' },
  ]),
  L('mysql.funcs.1', 'String functions: CONCAT, UPPER, SUBSTRING', `MySQL joins text with **CONCAT(a, b, ...)** (the standard \`||\` is not the default). Other common ones: \`UPPER\`, \`LOWER\`, \`LENGTH\`, \`SUBSTRING(text, start, length)\` (start counts from 1), \`REPLACE\`, \`TRIM\`.

\`\`\`sql
SELECT CONCAT(name, ' from ', city) FROM customers;
\`\`\`

**What does this mean?** Omar and Cairo become the one text "Omar from Cairo".`, [
    { task: "Return one column **label** like **Omar (Cairo)** built from name and city.", solution: "SELECT CONCAT(name, ' (', city, ')') AS label FROM customers WHERE city IS NOT NULL;", hint: 'CONCAT(name, " (", city, ")")', why: 'CONCAT glues its arguments in order. A NULL anywhere makes the whole result NULL, so rows without a city are filtered out first.' },
    { task: 'Return the **first 3 letters** of each product name in capitals, column **code**.', solution: 'SELECT UPPER(SUBSTRING(name, 1, 3)) AS code FROM products;', hint: 'UPPER(SUBSTRING(name,1,3))', why: 'SUBSTRING(name, 1, 3) takes 3 characters starting at position 1. UPPER then capitalises them: LAP, MOU, DES, LAM, NOT.' },
  ]),
  L('mysql.funcs.2', 'Date functions: YEAR, MONTH, DATEDIFF, DATE_FORMAT', `Dates are stored as \`YYYY-MM-DD\`. Useful functions: \`YEAR(d)\`, \`MONTH(d)\`, \`DAY(d)\`, \`DATEDIFF(a, b)\` (days between), \`DATE_FORMAT(d, '%Y/%m')\`.

\`\`\`sql
SELECT id, MONTH(ordered_on) FROM orders;
\`\`\`

**What does this mean?** Format codes: %Y four-digit year, %m two-digit month, %d day.`, [
    { task: 'Return the **id** of orders placed in **February 2025** (use MONTH and YEAR).', solution: 'SELECT id FROM orders WHERE YEAR(ordered_on) = 2025 AND MONTH(ordered_on) = 2;', hint: 'YEAR(...) = 2025 AND MONTH(...) = 2', why: 'YEAR and MONTH pull the parts out of the date so you can filter on them. Orders 3 and 4 are in February.' },
    { task: "Return **id** and the order month formatted as **2025/01** in a column **ym**.", solution: "SELECT id, DATE_FORMAT(ordered_on, '%Y/%m') AS ym FROM orders;", hint: "DATE_FORMAT(ordered_on, '%Y/%m')", why: '%Y and %m are format codes replaced by the year and the month, with the slash kept as written.' },
  ]),
  L('mysql.funcs.3', 'IF, CASE and IFNULL', `\`IF(condition, a, b)\` is MySQL's short if/else. \`CASE\` handles more than two outcomes and is standard SQL.

\`\`\`sql
SELECT name,
  CASE WHEN price >= 100 THEN 'high' WHEN price >= 10 THEN 'mid' ELSE 'low' END AS band
FROM products;
\`\`\`

**What does this mean?** WHEN branches are tested top to bottom; the first true one wins.`, [
    { task: "Return **name** and a column **tier**: **'expensive'** when price is 100 or more, otherwise **'cheap'**, using IF.", solution: "SELECT name, IF(price >= 100, 'expensive', 'cheap') AS tier FROM products;", hint: 'IF(price >= 100, ..., ...)', why: 'IF returns the second argument when the condition is true and the third when it is not. Laptop and Desk are expensive.' },
    { task: "Return **name** and **band**: 'high' for price at least 100, 'mid' for at least 10, else 'low' (use CASE).", solution: "SELECT name, CASE WHEN price >= 100 THEN 'high' WHEN price >= 10 THEN 'mid' ELSE 'low' END AS band FROM products;", hint: 'Order the WHEN lines from the largest limit down.', why: 'CASE stops at the first matching WHEN. Because the 100 test comes first, a price of 250 is high and never reaches the mid test.' },
  ]),
  L('mysql.agg.1', 'COUNT, SUM, AVG and GROUP BY', `Aggregate functions shrink many rows to one value: \`COUNT\`, \`SUM\`, \`AVG\`, \`MIN\`, \`MAX\`. With \`GROUP BY\` you get one result per group.

\`\`\`sql
SELECT category, COUNT(*) AS n, AVG(price) AS avg_price
FROM products GROUP BY category;
\`\`\`

**What does this mean?** The rows are split by category; each category then gets its own count and average.

\`COUNT(*)\` counts rows. \`COUNT(age)\` counts only rows where age is not NULL.`, [
    { task: 'Return each **city** and the number of customers in it as **n** (skip customers without a city).', solution: 'SELECT city, COUNT(*) AS n FROM customers WHERE city IS NOT NULL GROUP BY city;', hint: 'GROUP BY city', why: 'GROUP BY city makes one group per city and COUNT(*) counts the rows inside each: Cairo 2, Giza 2, Alexandria 1.' },
    { task: 'Return each **category** with the **total price** of its products as **total**.', solution: 'SELECT category, SUM(price) AS total FROM products GROUP BY category;', hint: 'SUM(price) with GROUP BY category', why: 'SUM adds the prices inside each category group: tech 915.5, home 290, office 3.25.' },
  ]),
  L('mysql.agg.2', 'HAVING and GROUP_CONCAT', `\`WHERE\` filters rows **before** grouping. \`HAVING\` filters groups **after** aggregation.

\`\`\`sql
SELECT customer_id, SUM(qty) AS items
FROM orders GROUP BY customer_id HAVING SUM(qty) > 5;
\`\`\`

MySQL also has \`GROUP_CONCAT(col)\`: it joins the values of a group into one text, e.g. all product names of a category.

**What does this mean?** HAVING SUM(qty) > 5 keeps only customers whose total quantity is above 5.`, [
    { task: 'Return **customer_id** and total quantity **items** for customers whose total quantity is **more than 5**.', solution: 'SELECT customer_id, SUM(qty) AS items FROM orders GROUP BY customer_id HAVING SUM(qty) > 5;', hint: 'HAVING works on the SUM, not WHERE.', why: 'The sums are 3 (customer 1), 1, 15 (customer 3) and 2. HAVING keeps only the group with 15.' },
    { task: 'Return each **category** and a text **names** listing its product names (GROUP_CONCAT).', solution: 'SELECT category, GROUP_CONCAT(name) AS names FROM products GROUP BY category;', hint: 'GROUP_CONCAT(name)', why: 'GROUP_CONCAT collapses the names of each group into one comma-separated text value.' },
  ]),
  L('mysql.join.1', 'INNER JOIN', `A **join** puts rows of two tables side by side where a condition matches. \`INNER JOIN\` keeps only rows that match in both tables.

\`\`\`sql
SELECT c.name, o.qty
FROM orders o
INNER JOIN customers c ON c.id = o.customer_id;
\`\`\`

**What does this mean?** \`o\` and \`c\` are short names (aliases). \`ON\` says which columns must be equal: the order's customer_id must equal the customer's id.`, [
    { task: 'Return the customer **name** and product **name** (as **product**) for every order.', solution: 'SELECT c.name, p.name AS product FROM orders o JOIN customers c ON c.id = o.customer_id JOIN products p ON p.id = o.product_id;', hint: 'Join orders to customers AND to products.', why: 'Each order row points to one customer and one product by id. Two JOINs follow both pointers so each order shows both names.' },
    { task: 'Return each customer **name** with the total quantity **items** they ordered (customers with orders only).', solution: 'SELECT c.name, SUM(o.qty) AS items FROM customers c JOIN orders o ON o.customer_id = c.id GROUP BY c.name;', hint: 'JOIN then GROUP BY c.name', why: 'The join attaches each order to its customer, then GROUP BY adds up the quantities per name.' },
  ]),
  L('mysql.join.2', 'LEFT JOIN and finding missing rows', `\`LEFT JOIN\` keeps **all** rows of the left table, with NULLs where the right side has no match.

\`\`\`sql
SELECT c.name, o.id
FROM customers c LEFT JOIN orders o ON o.customer_id = c.id;
\`\`\`

To find rows with **no match**, test the right side for NULL:

\`\`\`sql
... WHERE o.id IS NULL
\`\`\`

**What does this mean?** Mona never ordered, so her order columns are NULL after a LEFT JOIN.`, [
    { task: 'Return the **name** of customers who have **never placed an order**.', solution: 'SELECT c.name FROM customers c LEFT JOIN orders o ON o.customer_id = c.id WHERE o.id IS NULL;', hint: 'LEFT JOIN then WHERE o.id IS NULL', why: 'LEFT JOIN keeps every customer. Where no order matched, o.id is NULL, so filtering on that finds Mona.' },
    { task: 'Return every product **name** with how many orders mention it as **orders_count** (0 when none).', solution: 'SELECT p.name, COUNT(o.id) AS orders_count FROM products p LEFT JOIN orders o ON o.product_id = p.id GROUP BY p.name;', hint: 'COUNT(o.id) ignores NULLs.', why: 'Counting o.id skips the NULL rows made by the LEFT JOIN, so unordered products get 0 instead of 1.' },
  ]),
  L('mysql.sub.1', 'Subqueries: IN, EXISTS and scalar', `A **subquery** is a SELECT inside another query.

\`\`\`sql
SELECT name FROM products
WHERE price > (SELECT AVG(price) FROM products);
\`\`\`

The inner query runs first and returns one value (the average). \`IN (SELECT ...)\` tests against a list.

**What does this mean?** "Products that cost more than the average product."`, [
    { task: 'Return the **name** of products priced **above the average price**.', solution: 'SELECT name FROM products WHERE price > (SELECT AVG(price) FROM products);', hint: 'Put the AVG query in parentheses.', why: 'The average is 241.75. Only Laptop (900) and Desk (250) are above it.' },
    { task: 'Return the **name** of customers who have ordered **product 2** (use IN with a subquery).', solution: 'SELECT name FROM customers WHERE id IN (SELECT customer_id FROM orders WHERE product_id = 2);', hint: 'IN (SELECT customer_id FROM orders WHERE ...)', why: 'The inner query lists customer ids that bought product 2 (1 and 3). IN keeps customers whose id is in that list.' },
  ]),
  L('mysql.sub.2', 'WITH (CTE) in MySQL 8', `A **CTE** gives a query a name so the main query reads step by step.

\`\`\`sql
WITH totals AS (
  SELECT customer_id, SUM(qty) AS items FROM orders GROUP BY customer_id
)
SELECT * FROM totals WHERE items > 2;
\`\`\`

**What does this mean?** First build the table "totals", then query it like any other table. CTEs need MySQL 8 or later.`, [
    { task: 'Using a CTE named **t** of total quantity per customer_id (column **items**), return the rows with **items >= 3**.', solution: 'WITH t AS (SELECT customer_id, SUM(qty) AS items FROM orders GROUP BY customer_id) SELECT customer_id, items FROM t WHERE items >= 3;', hint: 'WITH t AS (...) SELECT ... FROM t WHERE ...', why: 'The CTE computes per-customer totals once; the outer query filters those totals: customer 1 has 3 and customer 3 has 15.' },
    { task: 'With a CTE **spend** computing **qty * price** per order line (as **amount**, with the order **id**), return the **id** of the order with the largest amount.', solution: 'WITH spend AS (SELECT o.id, o.qty * p.price AS amount FROM orders o JOIN products p ON p.id = o.product_id) SELECT id FROM spend ORDER BY amount DESC LIMIT 1;', hint: 'ORDER BY amount DESC LIMIT 1', why: 'Order 1 is one Laptop at 900, larger than any other line, so its id is returned.' },
  ]),
  L('mysql.sub.3', 'Window functions: ROW_NUMBER and RANK', `A **window function** adds a calculation across related rows without collapsing them.

\`\`\`sql
SELECT name, price,
  ROW_NUMBER() OVER (ORDER BY price DESC) AS rn
FROM products;
\`\`\`

\`PARTITION BY\` restarts the numbering for each group. \`RANK()\` gives equal values the same number.

**What does this mean?** Unlike GROUP BY, every product row stays; each just gets a rank number next to it.`, [
    { task: 'Return **name**, **price** and **rn**: the position by price from highest (1) to lowest.', solution: 'SELECT name, price, ROW_NUMBER() OVER (ORDER BY price DESC) AS rn FROM products;', hint: 'ROW_NUMBER() OVER (ORDER BY price DESC)', why: 'The OVER clause defines the order used for numbering. Laptop gets 1, Desk 2, Lamp 3, and so on.' },
    { task: 'Return **category**, **name**, **price** and **rn** where rn restarts at 1 inside each category (most expensive first).', solution: 'SELECT category, name, price, ROW_NUMBER() OVER (PARTITION BY category ORDER BY price DESC) AS rn FROM products;', hint: 'PARTITION BY category', why: 'PARTITION BY splits the rows into category groups and numbers each group separately.' },
  ]),
  L('mysql.dml.1', 'INSERT, UPDATE and DELETE', `\`INSERT\` adds rows, \`UPDATE\` changes them, \`DELETE\` removes them. **Always** add \`WHERE\` to UPDATE and DELETE or every row is changed.

\`\`\`sql
UPDATE products SET price = price * 1.1 WHERE category = 'tech';
DELETE FROM customers WHERE id = 4;
\`\`\`

**What does this mean?** Run the same condition as a SELECT first to see which rows will be touched.`, [
    { task: "Insert a customer **Nour** from **Cairo** aged **30**, then select **name, city, age** of that customer.", solution: "INSERT INTO customers (name, city, age) VALUES ('Nour','Cairo',30);\nSELECT name, city, age FROM customers WHERE name = 'Nour';", hint: 'INSERT then SELECT WHERE name=...', why: 'INSERT adds one row; the id is generated by AUTO_INCREMENT. The SELECT proves it is stored.' },
    { task: 'Increase the price of every **home** product by **10** and select **name, price** of the home products.', solution: "UPDATE products SET price = price + 10 WHERE category = 'home';\nSELECT name, price FROM products WHERE category = 'home';", hint: 'UPDATE ... WHERE category = ...', why: 'The WHERE limits the change to Desk and Lamp. Without it every product price would change.' },
  ]),
  L('mysql.dml.2', 'ON DUPLICATE KEY UPDATE and REPLACE', `MySQL's way to "insert or update": if the new row clashes with a PRIMARY KEY or UNIQUE value, update instead.

\`\`\`sql
INSERT INTO stock (item, qty) VALUES ('pen', 5)
ON DUPLICATE KEY UPDATE qty = qty + 5;
\`\`\`

**What does this mean?** If a row for 'pen' already exists its qty grows by 5; otherwise a new row is inserted. (\`REPLACE INTO\` deletes the old row and inserts a new one.)`, [
    { setup: "CREATE TABLE stock (item VARCHAR(20) PRIMARY KEY, qty INT);\nINSERT INTO stock VALUES ('pen', 10);", task: "Add **5** to **pen** (it exists) and add a new item **cup** with qty **3** using INSERT ... ON DUPLICATE KEY UPDATE for both, then select all rows.", solution: "INSERT INTO stock (item, qty) VALUES ('pen', 5) ON DUPLICATE KEY UPDATE qty = qty + 5;\nINSERT INTO stock (item, qty) VALUES ('cup', 3) ON DUPLICATE KEY UPDATE qty = qty + 3;\nSELECT * FROM stock;", hint: 'Two INSERTs, each with ON DUPLICATE KEY UPDATE.', why: "The pen insert clashes with the primary key so it updates qty to 15. The cup insert has no clash so a new row is added." },
    { setup: "CREATE TABLE stock (item VARCHAR(20) PRIMARY KEY, qty INT);\nINSERT INTO stock VALUES ('pen', 10);", task: "Use **REPLACE INTO** to set **pen** to qty **99**, then select all rows.", solution: "REPLACE INTO stock (item, qty) VALUES ('pen', 99);\nSELECT * FROM stock;", hint: 'REPLACE INTO ... VALUES', why: 'REPLACE removes the existing pen row and inserts the new one, so the table ends with pen 99.' },
  ]),
  L('mysql.ddl.1', 'ALTER TABLE and constraints', `\`ALTER TABLE\` changes a table that already exists.

\`\`\`sql
ALTER TABLE customers ADD COLUMN email VARCHAR(60);
\`\`\`

Constraints keep data valid: \`NOT NULL\`, \`UNIQUE\`, \`DEFAULT\`, \`CHECK\` (enforced from MySQL 8.0.16).

**What does this mean?** New columns start as NULL for old rows unless you give a DEFAULT.`, [
    { task: 'Add a column **vip** INT DEFAULT 0 to **customers**, then select **name, vip**.', solution: 'ALTER TABLE customers ADD COLUMN vip INT DEFAULT 0;\nSELECT name, vip FROM customers;', hint: 'ALTER TABLE ... ADD COLUMN', why: 'ADD COLUMN extends the table. Existing rows get the DEFAULT 0 so every customer shows vip 0.' },
    { setup: 'CREATE TABLE tags (id INT AUTO_INCREMENT PRIMARY KEY, label VARCHAR(20) UNIQUE NOT NULL);', task: "Insert the label **sql** once and select all rows from **tags**.", solution: "INSERT INTO tags (label) VALUES ('sql');\nSELECT * FROM tags;", hint: 'One INSERT then SELECT.', why: 'UNIQUE NOT NULL means the label must exist and cannot repeat, so a second insert of sql would be rejected.' },
  ]),
  L('mysql.ddl.2', 'Foreign keys and normalization', `A **foreign key** makes a column point to a row in another table and blocks values that do not exist there.

\`\`\`sql
CREATE TABLE orders2 (
  id INT PRIMARY KEY,
  customer_id INT,
  FOREIGN KEY (customer_id) REFERENCES customers(id)
);
\`\`\`

**Normalization** means each fact is stored once: customers in one table, orders in another, linked by id, so a changed city is fixed in one place.

**What does this mean?** An order for customer 99 is refused when customer 99 does not exist.`, [
    { setup: 'CREATE TABLE authors (id INT PRIMARY KEY, name VARCHAR(30));\nINSERT INTO authors VALUES (1,\'Ali\'),(2,\'Dina\');', task: 'Create **books(id INT PRIMARY KEY, title VARCHAR(40), author_id INT)** with a foreign key to authors(id), insert a book **Intro** for author **2**, then return the book **title** with the author **name** via a join.', solution: "CREATE TABLE books (id INT PRIMARY KEY, title VARCHAR(40), author_id INT, FOREIGN KEY (author_id) REFERENCES authors(id));\nINSERT INTO books VALUES (1,'Intro',2);\nSELECT b.title, a.name FROM books b JOIN authors a ON a.id = b.author_id;", hint: 'FOREIGN KEY (author_id) REFERENCES authors(id)', why: 'The foreign key ties books to authors. The join follows it back to show Intro with Dina.' },
    { task: 'Return how many **customers** are in each city as **n**, then think why city lives in customers and not in orders. (Query only: count per city, skip NULL cities.)', solution: 'SELECT city, COUNT(*) AS n FROM customers WHERE city IS NOT NULL GROUP BY city;', hint: 'GROUP BY city', why: 'City describes the customer, so it is stored once in customers. Putting it in orders would repeat it for every order and let copies disagree.' },
  ]),
  L('mysql.index.1', 'Indexes: CREATE INDEX and SHOW INDEX', `An **index** is a sorted shortcut so the database does not read the whole table.

\`\`\`sql
CREATE INDEX idx_city ON customers (city);
SHOW INDEX FROM customers;
\`\`\`

Index columns you filter, join or sort on. Each index makes writes slightly slower and uses space.

**What does this mean?** Like a book index: find "Cairo" quickly instead of reading every page.

> SIMULATED: this mode runs on SQLite, so EXPLAIN output and speed differ from a real MySQL server. The index syntax is what you practise here.`, [
    { task: 'Create an index named **idx_city** on **customers(city)** and then select **name** of customers in **Giza**.', solution: "CREATE INDEX idx_city ON customers (city);\nSELECT name FROM customers WHERE city = 'Giza';", hint: 'CREATE INDEX name ON table (column)', why: 'The index speeds up lookups by city; the SELECT result is the same with or without it.' },
    { task: 'Create a **UNIQUE** index **idx_email** on a new column: first add column **email** VARCHAR(60) to customers, then create the unique index on it, then select **name** from customers.', solution: 'ALTER TABLE customers ADD COLUMN email VARCHAR(60);\nCREATE UNIQUE INDEX idx_email ON customers (email);\nSELECT name FROM customers;', hint: 'ALTER TABLE then CREATE UNIQUE INDEX', why: 'A unique index also enforces that no two rows share the same email (NULLs are allowed).' },
  ]),
  L('mysql.tx.1', 'Transactions and views', `A **transaction** groups statements so they all succeed or none do.

\`\`\`sql
START TRANSACTION;
UPDATE products SET price = 0 WHERE id = 1;
ROLLBACK;   -- undo (COMMIT keeps it)
\`\`\`

A **view** is a saved query you can read like a table: \`CREATE VIEW v AS SELECT ...\`.

**What does this mean?** ROLLBACK undoes everything since START TRANSACTION. A view stores the query, not a copy of the data.`, [
    { task: 'Create a view **cheap_products** with the **name** of products priced **under 20**, then select everything from the view.', solution: 'CREATE VIEW cheap_products AS SELECT name FROM products WHERE price < 20;\nSELECT * FROM cheap_products;', hint: 'CREATE VIEW ... AS SELECT ...', why: 'The view holds the query. Reading it runs that query: Mouse and Notebook.' },
    { task: 'Start a transaction, set every product price to **0**, **roll back**, then select **name, price** of all products (the original prices must remain).', solution: 'START TRANSACTION;\nUPDATE products SET price = 0;\nROLLBACK;\nSELECT name, price FROM products;', hint: 'START TRANSACTION; ... ROLLBACK;', why: 'ROLLBACK discards the update, so the final SELECT still shows the original prices.' },
  ]),
];
