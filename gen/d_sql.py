from d_more import SQLX
def S(step,title,body,exs,at,ab,ax): SQLX.append((step,title,body,exs,at,ab,ax))
R='Retail_Training.db'; H='HR_Training.db'

S('sql.select.5','Expressions in SELECT','You can compute new columns: arithmetic, `||` to join text, and `AS` to name the result.\n\n```sql\nSELECT product_name, unit_price - unit_cost AS margin FROM products;\n```',[
('Return **product_name** and **margin** (unit_price minus unit_cost, rounded to 2 decimals) for the 5 products with the highest margin. Order by margin descending, then product_name.','SELECT product_name, ROUND(unit_price - unit_cost, 2) AS margin FROM products ORDER BY margin DESC, product_name LIMIT 5;','ROUND(a - b, 2) AS margin, then ORDER BY margin DESC.'),
('Return **label**: customer_name joined with city as `Name (City)` for the first 5 customers by customer_id.',"SELECT customer_name || ' (' || city || ')' AS label FROM customers ORDER BY customer_id LIMIT 5;","Use || to join text pieces.")],
'تعبيرات في SELECT','تقدر تحسب أعمدة جديدة: حساب، و || لدمج النصوص، و AS لتسمية الناتج.',['رجّع product_name و margin (unit_price ناقص unit_cost مقرّب لرقمين) لأعلى 5 منتجات هامش. رتّب بالهامش تنازلي وبعدين product_name.','رجّع label: customer_name مدموج مع city بالشكل "الاسم (المدينة)" لأول 5 عملاء بترتيب customer_id.'])

S('sql.filter.6','NULL logic','NULL means unknown. `= NULL` is never true; use `IS NULL` / `IS NOT NULL`. Any comparison with NULL gives NULL, which WHERE treats as false. The training data has no NULLs, so the exercises make some first (each run starts from a fresh copy).',[
('First run `UPDATE orders SET shipping_city = NULL WHERE order_id <= 3;`. Then count the orders whose **shipping_city** IS NULL. Return **n**.','UPDATE orders SET shipping_city = NULL WHERE order_id <= 3; SELECT COUNT(*) AS n FROM orders WHERE shipping_city IS NULL;','After the UPDATE: WHERE shipping_city IS NULL'),
("Same UPDATE first. Then count orders whose shipping_city is NOT 'Cairo', including the NULL ones. Return **n**.","UPDATE orders SET shipping_city = NULL WHERE order_id <= 3; SELECT COUNT(*) AS n FROM orders WHERE shipping_city IS NULL OR shipping_city <> 'Cairo';",'<> skips NULL rows, so add OR shipping_city IS NULL.')],
'منطق NULL','الـ NULL معناه مجهول. = NULL عمرها ما بتبقى صح، استخدم IS NULL / IS NOT NULL. أي مقارنة مع NULL بتدّي NULL، والـ WHERE بيعتبرها false. داتا التدريب مفيهاش NULL فالتمارين بتعمل شوية الأول (كل تشغيل بيبدأ من نسخة جديدة).',['نفّذ الأول UPDATE orders SET shipping_city = NULL WHERE order_id <= 3; وبعدين عدّ الطلبات اللي shipping_city فيها NULL. رجّع n.','نفس الـ UPDATE الأول. وبعدين عدّ الطلبات اللي shipping_city فيها مش Cairo بما فيها الـ NULL. رجّع n.'])

S('sql.functions.3','Date and time functions',"SQLite stores dates as text `YYYY-MM-DD`. Use `strftime('%Y', d)` for the year, `strftime('%m', d)` for the month, and `date()`/`julianday()` for maths.",[
("Orders per year: **year, n**, ordered by year. Use strftime on order_date.","SELECT strftime('%Y', order_date) AS year, COUNT(*) AS n FROM orders GROUP BY year ORDER BY year;","strftime('%Y', order_date) AS year"),
("Customers who signed up in 2026: return **n**.","SELECT COUNT(*) AS n FROM customers WHERE strftime('%Y', signup_date) = '2026';","Compare the strftime result with the text '2026'.")],
'دوال التاريخ والوقت',"SQLite بيخزّن التواريخ كنص YYYY-MM-DD. استخدم strftime('%Y', d) للسنة و strftime('%m', d) للشهر.",['الطلبات لكل سنة: year و n مرتبة بالسنة. استخدم strftime على order_date.','العملاء اللي سجّلوا في 2026: رجّع n.'])

S('sql.functions.5','COALESCE and NULLIF','`COALESCE(a, b)` returns the first non-NULL value. `NULLIF(a, b)` returns NULL when a equals b (handy to avoid divide by zero).',[
("Return **order_id** and **city** where city is `COALESCE(shipping_city, 'Unknown')` for the first 5 orders by order_id.","SELECT order_id, COALESCE(shipping_city, 'Unknown') AS city FROM orders ORDER BY order_id LIMIT 5;","COALESCE(shipping_city, 'Unknown') AS city")],
'COALESCE و NULLIF','COALESCE(a, b) بترجّع أول قيمة مش NULL. و NULLIF(a, b) بترجّع NULL لما a تساوي b (مفيدة لتفادي القسمة على صفر).',["رجّع order_id و city حيث city = COALESCE(shipping_city, 'Unknown') لأول 5 طلبات بترتيب order_id."])

S('sql.functions.6','Casting and type affinity','`CAST(x AS type)` converts a value. SQLite uses flexible types, so integer division truncates: `7 / 2` is 3 but `7 / 2.0` is 3.5.',[
('Return **ratio**: `CAST(SUM(stock_qty) AS REAL) / COUNT(*)` rounded to 2 decimals over all products.','SELECT ROUND(CAST(SUM(stock_qty) AS REAL) / COUNT(*), 2) AS ratio FROM products;','CAST(SUM(stock_qty) AS REAL)')],
'التحويل ونوع البيانات','CAST(x AS type) بتحوّل القيمة. SQLite أنواعه مرنة فالقسمة الصحيحة بتقصّ: 7 / 2 تساوي 3 بس 7 / 2.0 تساوي 3.5.',['رجّع ratio: CAST(SUM(stock_qty) AS REAL) / COUNT(*) مقرّب لرقمين على كل المنتجات.'])

S('sql.agg.4','COUNT(*) vs COUNT(col) vs COUNT(DISTINCT)','`COUNT(*)` counts rows. `COUNT(col)` skips NULLs. `COUNT(DISTINCT col)` counts unique non-NULL values.',[
('Return three numbers from orders: **all_rows** (COUNT(*)), **with_city** (COUNT(shipping_city)) and **cities** (COUNT(DISTINCT shipping_city)).','SELECT COUNT(*) AS all_rows, COUNT(shipping_city) AS with_city, COUNT(DISTINCT shipping_city) AS cities FROM orders;','Three aggregates in one SELECT.')],
'COUNT(*) و COUNT(col) و COUNT(DISTINCT)','COUNT(*) بتعدّ الصفوف. COUNT(col) بتتخطى الـ NULL. COUNT(DISTINCT col) بتعدّ القيم الفريدة غير الـ NULL.',['رجّع تلات أرقام من orders: all_rows (COUNT(*)) و with_city (COUNT(shipping_city)) و cities (COUNT(DISTINCT shipping_city)).'])

S('sql.agg.5','Conditional aggregation with CASE','Put CASE inside an aggregate to count or sum only some rows, giving several numbers in one pass.',[
('One row: **delivered** and **cancelled**, the number of orders with those statuses.',"SELECT SUM(CASE WHEN status = 'Delivered' THEN 1 ELSE 0 END) AS delivered, SUM(CASE WHEN status = 'Cancelled' THEN 1 ELSE 0 END) AS cancelled FROM orders;","SUM(CASE WHEN status = 'Delivered' THEN 1 ELSE 0 END)")],
'تجميع شرطي بـ CASE','حط CASE جوه دالة تجميع عشان تعدّ أو تجمّع صفوف معينة بس، وتاخد كذا رقم في مرور واحد.',['صف واحد: delivered و cancelled، عدد الطلبات بالحالتين دول.'])

S('sql.agg.6','GROUP BY with multiple columns','Group by two columns to get one row per combination.',[
('Orders per **sales_channel** and **status**: **sales_channel, status, n**, ordered by sales_channel, status. Only rows where sales_channel is not NULL.','SELECT sales_channel, status, COUNT(*) AS n FROM orders WHERE sales_channel IS NOT NULL GROUP BY sales_channel, status ORDER BY sales_channel, status;','GROUP BY sales_channel, status')],
'GROUP BY بأكتر من عمود','اجمّع بعمودين عشان تاخد صف لكل توليفة.',['الطلبات لكل sales_channel و status: sales_channel و status و n، مرتبة. الصفوف اللي sales_channel فيها مش NULL بس.'])

S('sql.joins.4','CROSS JOIN and self joins','A **CROSS JOIN** pairs every row with every row. A **self join** joins a table to itself using two aliases.',[
('Employees with their manager: **employee, manager** (first names), only employees that have a manager, ordered by employee_id, first 5.','SELECT e.first_name AS employee, m.first_name AS manager FROM employees e JOIN employees m ON e.manager_id = m.employee_id ORDER BY e.employee_id LIMIT 5;','JOIN employees m ON e.manager_id = m.employee_id','HR'),
('How many (category, channel) combinations exist if every category pairs with every distinct sales_channel? Return **n**.','SELECT COUNT(*) AS n FROM categories CROSS JOIN (SELECT DISTINCT sales_channel FROM orders WHERE sales_channel IS NOT NULL);','CROSS JOIN with a DISTINCT subquery.')],
'CROSS JOIN و self join','الـ CROSS JOIN بيزوّج كل صف بكل صف. والـ self join بيربط الجدول بنفسه بإسمين مستعارين.',['الموظفين مع مديرهم: employee و manager (الأسماء الأولى)، اللي ليهم مدير بس، مرتبين بـ employee_id، أول 5.','كام توليفة (فئة، قناة) موجودة لو كل فئة اتزوّجت بكل sales_channel مميزة؟ رجّع n.'])

S('sql.joins.5','LEFT JOIN pitfalls','A LEFT JOIN keeps unmatched left rows with NULLs on the right. Putting a right-table filter in WHERE turns it back into an inner join; put it in ON instead.',[
('For every customer with customer_id <= 5 return **customer_id** and **n**: the number of their Delivered orders (0 if none). Order by customer_id.',"SELECT c.customer_id, COUNT(o.order_id) AS n FROM customers c LEFT JOIN orders o ON o.customer_id = c.customer_id AND o.status = 'Delivered' WHERE c.customer_id <= 5 GROUP BY c.customer_id ORDER BY c.customer_id;","Put the status test in ON, and count o.order_id (not *).")],
'مطبّات الـ LEFT JOIN','الـ LEFT JOIN بيحتفظ بصفوف الشمال اللي ملهاش مقابل مع NULL على اليمين. لو حطيت فلتر الجدول اليمين في WHERE بيرجع inner join، حطه في ON.',['لكل عميل customer_id <= 5 رجّع customer_id و n: عدد طلباته Delivered (0 لو مفيش). رتّب بـ customer_id.'])

S('sql.joins.6','Joining three or more tables','Chain JOINs: each ON links the new table to one already in the query.',[
('Revenue by category: **category_name, revenue** = SUM(quantity * unit_price) from order_items, rounded to 2. Join order_items, products, categories. Order by revenue descending, top 3.','SELECT c.category_name, ROUND(SUM(oi.quantity * oi.unit_price), 2) AS revenue FROM order_items oi JOIN products p ON p.product_id = oi.product_id JOIN categories c ON c.category_id = p.category_id GROUP BY c.category_name ORDER BY revenue DESC LIMIT 3;','order_items -> products -> categories.')],
'ربط 3 جداول أو أكتر','سلسل الـ JOINs: كل ON بيربط الجدول الجديد بجدول موجود في الاستعلام.',['الإيراد لكل فئة: category_name و revenue = SUM(quantity * unit_price) مقرّب لرقمين. اربط order_items و products و categories. رتّب بالإيراد تنازلي، أعلى 3.'])

S('sql.subq.3','Correlated subqueries','A **correlated** subquery refers to the outer row, so it runs once per row.',[
('Products priced above the average price **of their own category**: **product_id**, ordered by product_id, first 10.','SELECT product_id FROM products p WHERE unit_price > (SELECT AVG(unit_price) FROM products WHERE category_id = p.category_id) ORDER BY product_id LIMIT 10;','Inner query filters on category_id = p.category_id.')],
'Subqueries مترابطة','الـ subquery المترابط بيشير لصف الاستعلام الخارجي فبيتنفذ مرة لكل صف.',['المنتجات اللي سعرها أعلى من متوسط سعر فئتها هي: product_id مرتبة، أول 10.'])

S('sql.subq.4','Subqueries in FROM','A subquery in FROM acts as a temporary table. Give it an alias.',[
('Average of the per-customer order counts: **avg_orders** rounded to 2. First count orders per customer in a subquery, then average.','SELECT ROUND(AVG(n), 2) AS avg_orders FROM (SELECT COUNT(*) AS n FROM orders GROUP BY customer_id);','AVG over a derived table of COUNT(*) per customer.')],
'Subqueries في FROM','الـ subquery في FROM بيشتغل كجدول مؤقت. اديله اسم مستعار.',['متوسط عدد طلبات العميل: avg_orders مقرّب لرقمين. عدّ الطلبات لكل عميل في subquery الأول وبعدين خد المتوسط.'])

S('sql.subq.5','UNION, UNION ALL','`UNION` stacks results and removes duplicates; `UNION ALL` keeps them. Column counts must match.',[
('One column **city**: all cities from customers and all shipping cities from orders, no duplicates, no NULL, sorted.','SELECT city FROM customers WHERE city IS NOT NULL UNION SELECT shipping_city FROM orders WHERE shipping_city IS NOT NULL ORDER BY city;','UNION removes duplicates by itself.')],
'UNION و UNION ALL','UNION بيرصّ النتايج وبيشيل المكرر؛ UNION ALL بيحتفظ بيه. عدد الأعمدة لازم يتطابق.',['عمود واحد city: كل المدن من customers وكل shipping_city من orders، من غير تكرار ولا NULL، مرتبة.'])

S('sql.subq.6','INTERSECT and EXCEPT','`INTERSECT` keeps rows in both results; `EXCEPT` keeps rows in the first but not the second.',[
('Customer IDs that have orders but no payments row on any of their orders: **customer_id**, sorted. (Use EXCEPT.)','SELECT customer_id FROM orders EXCEPT SELECT o.customer_id FROM orders o JOIN payments p ON p.order_id = o.order_id ORDER BY customer_id;','First set minus second set.')],
'INTERSECT و EXCEPT','INTERSECT بيحتفظ بالصفوف الموجودة في الاتنين؛ EXCEPT بيحتفظ باللي في الأولى ومش في التانية.',['أرقام العملاء اللي ليهم طلبات بس مفيش ولا صف دفع على أي طلب ليهم: customer_id مرتبة. (استخدم EXCEPT.)'])

S('sql.cte.2','Chaining several CTEs','Separate CTEs with commas; a later one can use an earlier one.',[
('Using two CTEs, **per_cust** (orders per customer) then **top** (customers with 5 or more orders), return **n**: how many customers are in top.','WITH per_cust AS (SELECT customer_id, COUNT(*) AS n FROM orders GROUP BY customer_id), top AS (SELECT * FROM per_cust WHERE n >= 5) SELECT COUNT(*) AS n FROM top;','WITH a AS (...), b AS (SELECT ... FROM a) SELECT ...')],
'ربط عدة CTEs','افصل الـ CTEs بفاصلة؛ والتانية تقدر تستخدم الأولى.',['باستخدام CTEs اتنين: per_cust (طلبات كل عميل) وبعدين top (العملاء اللي عندهم 5 طلبات أو أكتر)، رجّع n: كام عميل في top.'])

S('sql.cte.3','CTE vs subquery vs view','All three name a reusable piece of query. A CTE lives for one statement, a subquery is inline, a view is saved in the database.',[
('Create a temporary view **v_big** of products with unit_price over 1000, then return **n**, its row count. (You can run several statements; the last one is checked.)','CREATE TEMP VIEW v_big AS SELECT * FROM products WHERE unit_price > 1000; SELECT COUNT(*) AS n FROM v_big;','CREATE TEMP VIEW name AS SELECT ...; then SELECT.')],
'CTE مقابل subquery مقابل view','التلاتة بتسمّي جزء استعلام قابل لإعادة الاستخدام. الـ CTE لجملة واحدة، والـ subquery جوه الجملة، والـ view محفوظ في القاعدة.',['اعمل temporary view اسمه v_big للمنتجات اللي سعرها فوق 1000، وبعدين رجّع n عدد صفوفه. (تقدر تشغّل كذا جملة والأخيرة هي اللي بتتفحص.)'])

S('sql.cte.4','Recursive CTE: counting','A recursive CTE has a starting row (anchor) and a step that refers to itself, until a stop condition.\n\n```sql\nWITH RECURSIVE n(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM n WHERE x < 5) SELECT x FROM n;\n```',[
('Return **x** from 1 to 10 where x is the **square** of the counter (1, 4, 9, ...). Use a recursive CTE.','WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 10) SELECT i * i AS x FROM n;','Count i from 1 to 10 and select i * i.')],
'Recursive CTE: العدّ','الـ recursive CTE ليه صف بداية (anchor) وخطوة بتشير لنفسها لحد شرط التوقف.',['رجّع x من 1 لـ 10 حيث x هو مربع العدّاد (1 و 4 و 9 ...). استخدم recursive CTE.'])

S('sql.cte.5','Recursive CTE: org chart','Walk a hierarchy: start from the top manager, then repeatedly add people whose manager is already in the result.',[
('In the HR database, return **n**: the number of employees below (directly or indirectly) employee 1, not counting employee 1 itself.','WITH RECURSIVE t(id) AS (SELECT employee_id FROM employees WHERE manager_id = 1 UNION ALL SELECT e.employee_id FROM employees e JOIN t ON e.manager_id = t.id) SELECT COUNT(*) AS n FROM t;','Anchor: manager_id = 1. Step: join employees to t on manager_id = t.id.','HR')],
'Recursive CTE: الهيكل التنظيمي','امشِ في الهرم: ابدأ من المدير الأعلى وبعدين ضيف باستمرار الناس اللي مديرهم موجود بالفعل في النتيجة.',['في قاعدة HR رجّع n: عدد الموظفين تحت الموظف 1 (مباشرة أو غير مباشرة) من غير الموظف 1 نفسه.'])

S('sql.window.3','LAG and LEAD','`LAG(x)` reads the previous row in the window; `LEAD(x)` the next one.',[
("For customer 1's orders, return **order_id, order_date, prev_date** (the previous order date, NULL for the first), ordered by order_date then order_id.","SELECT order_id, order_date, LAG(order_date) OVER (ORDER BY order_date, order_id) AS prev_date FROM orders WHERE customer_id = 1 ORDER BY order_date, order_id;","LAG(order_date) OVER (ORDER BY order_date, order_id)")],
'LAG و LEAD','LAG(x) بتقرا الصف السابق في النافذة؛ و LEAD(x) الصف التالي.',['لطلبات العميل 1 رجّع order_id و order_date و prev_date (تاريخ الطلب السابق، NULL للأول) مرتبة بـ order_date وبعدين order_id.'])

S('sql.window.4','Running totals and moving averages','`SUM(x) OVER (ORDER BY ...)` gives a running total.',[
('For the first 5 payments by payment_id, return **payment_id, amount, running** (running total of amount by payment_id), rounded to 2.','SELECT payment_id, amount, ROUND(SUM(amount) OVER (ORDER BY payment_id), 2) AS running FROM (SELECT payment_id, amount FROM payments ORDER BY payment_id LIMIT 5) ORDER BY payment_id;','SUM(amount) OVER (ORDER BY payment_id)')],
'المجاميع المتراكمة','SUM(x) OVER (ORDER BY ...) بتدّي مجموع متراكم.',['لأول 5 دفعات بـ payment_id رجّع payment_id و amount و running (المجموع المتراكم للـ amount بـ payment_id) مقرّب لرقمين.'])

S('sql.window.5','Window frames','A frame limits which rows the window sees: `ROWS BETWEEN 1 PRECEDING AND CURRENT ROW` is this row and the one before.',[
('For payment_id 1..6, return **payment_id, avg2**: the average of the amount in this and the previous payment (by payment_id), rounded to 2.','SELECT payment_id, ROUND(AVG(amount) OVER (ORDER BY payment_id ROWS BETWEEN 1 PRECEDING AND CURRENT ROW), 2) AS avg2 FROM payments WHERE payment_id <= 6 ORDER BY payment_id;','AVG(amount) OVER (ORDER BY payment_id ROWS BETWEEN 1 PRECEDING AND CURRENT ROW)')],
'إطارات النافذة','الـ frame بيحدد الصفوف اللي النافذة بتشوفها: ROWS BETWEEN 1 PRECEDING AND CURRENT ROW يعني الصف ده والصف اللي قبله.',['لـ payment_id من 1 لـ 6 رجّع payment_id و avg2: متوسط amount في الدفعة دي والسابقة (بـ payment_id) مقرّب لرقمين.'])

S('sql.window.6','NTILE and percentiles','`NTILE(4)` splits ordered rows into 4 equal groups (quartiles).',[
('For products, return **quartile** (NTILE(4) over unit_price ascending, ties broken by product_id) and **n**: the number of products in each quartile. Order by quartile.','SELECT q AS quartile, COUNT(*) AS n FROM (SELECT NTILE(4) OVER (ORDER BY unit_price, product_id) AS q FROM products) GROUP BY q ORDER BY q;','NTILE in a subquery, then GROUP BY it.')],
'NTILE والـ percentiles','NTILE(4) بتقسّم الصفوف المرتبة لـ 4 مجموعات متساوية (quartiles).',['للمنتجات رجّع quartile (NTILE(4) على unit_price تصاعدي، وعند التعادل product_id) و n: عدد المنتجات في كل quartile. رتّب بـ quartile.'])

S('sql.window.7','Top N per group','ROW_NUMBER() with PARTITION BY ranks rows inside each group; keep rank <= N.',[
('The 2 most expensive products in each category: **category_id, product_name, unit_price**, ordered by category_id then price descending then product_name. First 6 rows.','SELECT category_id, product_name, unit_price FROM (SELECT category_id, product_name, unit_price, ROW_NUMBER() OVER (PARTITION BY category_id ORDER BY unit_price DESC, product_name) AS rn FROM products) WHERE rn <= 2 ORDER BY category_id, unit_price DESC, product_name LIMIT 6;','ROW_NUMBER() OVER (PARTITION BY category_id ORDER BY unit_price DESC)')],
'أعلى N لكل مجموعة','ROW_NUMBER() مع PARTITION BY بترتّب الصفوف جوه كل مجموعة؛ احتفظ بالترتيب <= N.',['أغلى منتجين في كل فئة: category_id و product_name و unit_price مرتبة بـ category_id وبعدين السعر تنازلي وبعدين product_name. أول 6 صفوف.'])

S('sql.dml.1','INSERT','`INSERT INTO t (cols) VALUES (...)` adds rows. In this app each run starts from a fresh copy of the database, so you can practise safely. End with a SELECT to see the effect.',[
("Insert a category named 'Toys' (let category_id be assigned), then return **n**: how many categories exist now.","INSERT INTO categories (category_name) VALUES ('Toys'); SELECT COUNT(*) AS n FROM categories;","INSERT INTO categories (category_name) VALUES ('Toys');")],
'INSERT','INSERT INTO t (cols) VALUES (...) بتضيف صفوف. في التطبيق كل تشغيل بيبدأ من نسخة جديدة من القاعدة فتقدر تتمرن بأمان. اختم بـ SELECT تشوف الأثر.',["ضيف فئة اسمها 'Toys' (سيب category_id تتحدد لوحدها)، وبعدين رجّع n: كام فئة موجودة دلوقتي."])

S('sql.dml.2','UPDATE with WHERE','`UPDATE t SET col = value WHERE ...`. Without WHERE it changes every row, so always test the WHERE with a SELECT first.',[
('Raise the unit_price of products in category 1 by 10 percent, then return **total**: SUM(unit_price) of category 1 rounded to 2.','UPDATE products SET unit_price = unit_price * 1.10 WHERE category_id = 1; SELECT ROUND(SUM(unit_price), 2) AS total FROM products WHERE category_id = 1;','UPDATE products SET unit_price = unit_price * 1.10 WHERE category_id = 1;')],
'UPDATE مع WHERE','UPDATE t SET col = value WHERE ... من غير WHERE بيغيّر كل الصفوف، فجرّب الـ WHERE بـ SELECT الأول.',['ارفع unit_price للمنتجات في الفئة 1 بنسبة 10 في المية، وبعدين رجّع total: SUM(unit_price) للفئة 1 مقرّب لرقمين.'])

S('sql.dml.3','DELETE','`DELETE FROM t WHERE ...` removes rows (SQLite has no TRUNCATE; DELETE without WHERE does the same).',[
("Delete the orders whose status is 'Cancelled' (their order_items first, using a subquery, to keep the data consistent), then return **n**: the remaining number of orders.","DELETE FROM order_items WHERE order_id IN (SELECT order_id FROM orders WHERE status = 'Cancelled'); DELETE FROM orders WHERE status = 'Cancelled'; SELECT COUNT(*) AS n FROM orders;","Delete children first, then the parent rows.")],
'DELETE','DELETE FROM t WHERE ... بتشيل صفوف (SQLite مفيهوش TRUNCATE؛ و DELETE من غير WHERE بتعمل نفس الشيء).',["امسح الطلبات حالتها 'Cancelled' (الأول order_items بتاعتها بـ subquery عشان الداتا تفضل متّسقة)، وبعدين رجّع n: عدد الطلبات المتبقي."])

S('sql.dml.4','UPSERT (ON CONFLICT)','`INSERT ... ON CONFLICT(key) DO UPDATE SET ...` inserts, or updates when the key already exists.',[
("Upsert into categories: id 1 with name 'Renamed'. Use ON CONFLICT(category_id) DO UPDATE SET category_name = excluded.category_name. Then return **category_name** of id 1.","INSERT INTO categories (category_id, category_name) VALUES (1, 'Renamed') ON CONFLICT(category_id) DO UPDATE SET category_name = excluded.category_name; SELECT category_name FROM categories WHERE category_id = 1;","excluded.col is the value you tried to insert.")],
'UPSERT (ON CONFLICT)','INSERT ... ON CONFLICT(key) DO UPDATE SET ... بتضيف، أو بتحدّث لو المفتاح موجود.',["اعمل upsert في categories: id 1 باسم 'Renamed'. استخدم ON CONFLICT(category_id) DO UPDATE SET category_name = excluded.category_name. وبعدين رجّع category_name للـ id 1."])

S('sql.dml.6','Safe changes: test with SELECT first','Before an UPDATE or DELETE, run the same WHERE in a SELECT and check the count. Then run the change.',[
("A teammate wants to delete products with stock_qty = 0. First return **n**, how many rows that would delete (a SELECT only).","SELECT COUNT(*) AS n FROM products WHERE stock_qty = 0;","SELECT COUNT(*) with the same WHERE.")],
'تغييرات آمنة: جرّب بـ SELECT الأول','قبل UPDATE أو DELETE شغّل نفس الـ WHERE في SELECT وراجع العدد. وبعدين نفّذ التغيير.',['زميلك عايز يمسح المنتجات اللي stock_qty فيها 0. الأول رجّع n: كام صف هيتمسح (SELECT بس).'])

S('sql.ddl.1','CREATE TABLE and data types','`CREATE TABLE name (col type constraints, ...)`. SQLite types: INTEGER, REAL, TEXT, BLOB.',[
("Create table **notes** with `id INTEGER PRIMARY KEY`, `body TEXT NOT NULL`. Insert one row with body 'hi'. Then return **n**: the row count of notes.","CREATE TABLE notes (id INTEGER PRIMARY KEY, body TEXT NOT NULL); INSERT INTO notes (body) VALUES ('hi'); SELECT COUNT(*) AS n FROM notes;","CREATE TABLE notes (id INTEGER PRIMARY KEY, body TEXT NOT NULL);")],
'CREATE TABLE وأنواع البيانات','CREATE TABLE name (col type constraints, ...). أنواع SQLite: INTEGER و REAL و TEXT و BLOB.',["اعمل جدول notes فيه id INTEGER PRIMARY KEY و body TEXT NOT NULL. ضيف صف واحد body فيه 'hi'. وبعدين رجّع n: عدد صفوف notes."])

S('sql.ddl.2','ALTER TABLE and DROP','`ALTER TABLE t ADD COLUMN ...` adds a column; `DROP TABLE t` removes a table.',[
("Add a column **tag TEXT** to categories, set tag = 'x' for category_id 1, then return **tag** of category 1.","ALTER TABLE categories ADD COLUMN tag TEXT; UPDATE categories SET tag = 'x' WHERE category_id = 1; SELECT tag FROM categories WHERE category_id = 1;","ALTER TABLE categories ADD COLUMN tag TEXT;")],
'ALTER TABLE و DROP','ALTER TABLE t ADD COLUMN ... بتضيف عمود؛ و DROP TABLE t بتشيل جدول.',["ضيف عمود tag TEXT لـ categories، اضبط tag = 'x' للفئة 1، وبعدين رجّع tag للفئة 1."])

S('sql.ddl.3','Keys and constraints','Constraints protect data: PRIMARY KEY, FOREIGN KEY, UNIQUE, CHECK, NOT NULL. A violated constraint makes the statement fail.',[
("Create table **items** with `id INTEGER PRIMARY KEY`, `qty INTEGER CHECK (qty >= 0)`. Insert one row with qty 5, then return **n**: how many rows items has.","CREATE TABLE items (id INTEGER PRIMARY KEY, qty INTEGER CHECK (qty >= 0)); INSERT INTO items (qty) VALUES (5); SELECT COUNT(*) AS n FROM items;","qty INTEGER CHECK (qty >= 0)")],
'المفاتيح والقيود','القيود بتحمي الداتا: PRIMARY KEY و FOREIGN KEY و UNIQUE و CHECK و NOT NULL. القيد المخالف بيفشّل الجملة.',['اعمل جدول items فيه id INTEGER PRIMARY KEY و qty INTEGER CHECK (qty >= 0). ضيف صف qty فيه 5، وبعدين رجّع n: عدد صفوف items.'])

S('sql.perf.2','CREATE INDEX and composite indexes','An index speeds lookups on a column. A composite index covers several columns in order.',[
("Create an index **idx_o** on orders(customer_id, order_date). Then return **n**: how many indexes named idx_o exist in sqlite_master.","CREATE INDEX idx_o ON orders (customer_id, order_date); SELECT COUNT(*) AS n FROM sqlite_master WHERE type = 'index' AND name = 'idx_o';","CREATE INDEX name ON table (col1, col2);")],
'CREATE INDEX والـ composite indexes','الـ index بيسرّع البحث على عمود. والـ composite index بيغطي كذا عمود بالترتيب.',['اعمل index اسمه idx_o على orders(customer_id, order_date). وبعدين رجّع n: كام index اسمه idx_o موجود في sqlite_master.'])

S('sql.perf.3','EXPLAIN QUERY PLAN','`EXPLAIN QUERY PLAN` shows whether SQLite scans the whole table or searches an index.',[
("Create index idx_c on orders(customer_id). Then run `EXPLAIN QUERY PLAN SELECT * FROM orders WHERE customer_id = 5;` as the last statement. The plan should say SEARCH ... USING INDEX idx_c.","CREATE INDEX idx_c ON orders (customer_id); EXPLAIN QUERY PLAN SELECT * FROM orders WHERE customer_id = 5;","Run EXPLAIN QUERY PLAN as the last statement.")],
'EXPLAIN QUERY PLAN','EXPLAIN QUERY PLAN بيوريك إذا كان SQLite بيعمل scan للجدول كله ولا بيبحث في index.',['اعمل index idx_c على orders(customer_id). وبعدين شغّل EXPLAIN QUERY PLAN على SELECT * FROM orders WHERE customer_id = 5; كآخر جملة. الخطة المفروض تقول SEARCH ... USING INDEX idx_c.'])

S('sql.tx.2','BEGIN, COMMIT, ROLLBACK','A **transaction** groups changes: COMMIT keeps them, ROLLBACK undoes them.',[
("Start a transaction, delete all rows from payments, ROLLBACK, then return **n**: the payments row count (it must be unchanged).","BEGIN; DELETE FROM payments; ROLLBACK; SELECT COUNT(*) AS n FROM payments;","BEGIN; ...changes...; ROLLBACK;")],
'BEGIN و COMMIT و ROLLBACK','الـ transaction بتجمّع التغييرات: COMMIT بيحتفظ بيها و ROLLBACK بيلغيها.',['ابدأ transaction، امسح كل صفوف payments، اعمل ROLLBACK، وبعدين رجّع n: عدد صفوف payments (لازم يفضل زي ما هو).'])

S('sql.views.1','Views','A **view** is a saved query you use like a table.',[
("Create view **v_cust_orders** with **customer_id, n** (orders per customer). Then return **n** from it for customer_id 1.","CREATE VIEW v_cust_orders AS SELECT customer_id, COUNT(*) AS n FROM orders GROUP BY customer_id; SELECT n FROM v_cust_orders WHERE customer_id = 1;","CREATE VIEW name AS SELECT ...;")],
'Views','الـ view استعلام محفوظ بتستخدمه زي الجدول.',['اعمل view اسمه v_cust_orders فيه customer_id و n (طلبات كل عميل). وبعدين رجّع n منه للعميل 1.'])

S('sql.dialects.1','SQLite vs PostgreSQL vs MySQL','Same SQL ideas, different details: SQLite has flexible types and no real DATE type; Postgres is strict and has RETURNING, arrays and JSONB; MySQL uses backticks and `LIMIT` too. Text join: `||` in SQLite and Postgres, `CONCAT()` in MySQL.',[
("In SQLite, return **greeting**: the text `Hello, ` joined with the customer_name of customer_id 1 using `||`.","SELECT 'Hello, ' || customer_name AS greeting FROM customers WHERE customer_id = 1;","'Hello, ' || customer_name")],
'الفروق بين SQLite و PostgreSQL و MySQL','نفس أفكار SQL بتفاصيل مختلفة: SQLite أنواعه مرنة ومفيهوش نوع DATE حقيقي؛ و Postgres صارم وفيه RETURNING والـ arrays و JSONB؛ و MySQL بيستخدم backticks. دمج النص: || في SQLite و Postgres، و CONCAT() في MySQL.',['في SQLite رجّع greeting: النص "Hello, " مدموج مع customer_name للعميل 1 بالعامل ||.'])

S('sql.analytics.1','Cohort and retention queries','A **cohort** groups customers by when they started (here, signup year). Then count how many of each cohort did something.',[
("For each signup year: **cohort** (year text), **customers** (how many signed up), **buyers** (how many of them placed at least one order). Order by cohort.","SELECT strftime('%Y', c.signup_date) AS cohort, COUNT(*) AS customers, SUM(CASE WHEN EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id) THEN 1 ELSE 0 END) AS buyers FROM customers c GROUP BY cohort ORDER BY cohort;","Group by strftime('%Y', signup_date); use EXISTS inside a CASE.")],
'استعلامات الـ cohort والاحتفاظ','الـ cohort بيجمّع العملاء حسب بدايتهم (هنا سنة التسجيل). وبعدين عدّ كام واحد من كل cohort عمل حاجة.',['لكل سنة تسجيل: cohort (نص السنة) و customers (كام سجّل) و buyers (كام منهم عمل طلب واحد على الأقل). رتّب بـ cohort.'])

S('sql.analytics.2','Funnel and conversion queries','A **funnel** counts how many reach each stage. Conversion = later stage / earlier stage.',[
("One row: **placed** (all orders), **paid** (orders with a payment row), **conv** (paid / placed as a percent, rounded to 1 decimal).","SELECT COUNT(*) AS placed, SUM(CASE WHEN EXISTS (SELECT 1 FROM payments p WHERE p.order_id = o.order_id) THEN 1 ELSE 0 END) AS paid, ROUND(100.0 * SUM(CASE WHEN EXISTS (SELECT 1 FROM payments p WHERE p.order_id = o.order_id) THEN 1 ELSE 0 END) / COUNT(*), 1) AS conv FROM orders o;","Use 100.0 to avoid integer division.")],
'استعلامات الـ funnel والتحويل','الـ funnel بيعدّ كام واحد وصل لكل مرحلة. التحويل = المرحلة الأحدث / المرحلة الأقدم.',['صف واحد: placed (كل الطلبات) و paid (الطلبات اللي ليها صف دفع) و conv (paid / placed كنسبة مئوية مقرّبة لرقم عشري واحد).'])

S('sql.py.2','Parameterized queries and SQL injection','Never paste user text into SQL. Use placeholders (`?`) so the driver treats the value as data only. A query built from text like `... WHERE name = \'x\' OR 1=1` returns everything.',[
("Imagine the user typed `x' OR '1'='1` as a name. Write the **unsafe** query that pastes it into `WHERE customer_name = '...'` and returns **n**, the number of customers it matches (it will match all of them).","SELECT COUNT(*) AS n FROM customers WHERE customer_name = 'x' OR '1'='1';","Paste the text between the quotes and see it change the logic.")],
'الاستعلامات المُعامَلة و SQL injection','متلصقش نص المستخدم في SQL أبداً. استخدم placeholders (?) عشان الـ driver يعامل القيمة كداتا بس. استعلام مبني من نص زي ... OR 1=1 بيرجّع كل حاجة.',["تخيّل المستخدم كتب x' OR '1'='1 كاسم. اكتب الاستعلام غير الآمن اللي بيلصقه في WHERE customer_name = '...' وبيرجّع n: عدد العملاء اللي بيطابقهم (هيطابق الكل)."])
