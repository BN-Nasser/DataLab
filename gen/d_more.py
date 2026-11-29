from d_rag import P, PY
SQLX = []
def S(*a): SQLX.append(a)

P('pydata.pandas.4','merge and join','''`merge` joins two DataFrames on a shared column, like SQL JOIN. `how="left"` keeps every row of the left table; unmatched rows get NaN.

```
a.merge(b, on="id", how="left")
```''',[
('`a` has customers and `b` has totals (customer 3 has no total). Make `m` by merging **a** with **b** on `id`, keeping every customer.','import pandas as pd\na = pd.DataFrame({"id": [1, 2, 3], "name": ["Sara", "Omar", "Lina"]})\nb = pd.DataFrame({"id": [1, 2], "total": [50.0, 20.0]})\nm = None\n','assert list(m.columns)==["id","name","total"]\nassert len(m)==3\nassert m.loc[m.id==3,"total"].isna().all()\nassert m.loc[m.id==1,"total"].iloc[0]==50.0','m = a.merge(b, on="id", how="left")','m = a.merge(b, on="id", how="left")'),
('Now make `t`: the same merge but replace the missing total with 0 (use `fillna`).','import pandas as pd\na = pd.DataFrame({"id": [1, 2, 3], "name": ["Sara", "Omar", "Lina"]})\nb = pd.DataFrame({"id": [1, 2], "total": [50.0, 20.0]})\nt = None\n','assert len(t)==3 and t.total.isna().sum()==0\nassert t.loc[t.id==3,"total"].iloc[0]==0','a.merge(b, on="id", how="left").fillna({"total": 0})','t = a.merge(b, on="id", how="left").fillna({"total": 0})')],
'merge و join','الـ merge بيربط DataFrames على عمود مشترك زي SQL JOIN. how="left" بيحتفظ بكل صفوف الجدول الشمال، والصفوف اللي ملهاش مقابل بتاخد NaN.',['a فيها عملاء و b فيها إجماليات (العميل 3 ملوش إجمالي). اعمل m بدمج a مع b على id مع الاحتفاظ بكل العملاء.','اعمل t: نفس الدمج بس استبدل الإجمالي الناقص بـ 0 (استخدم fillna).'])

P('pydata.pandas.6','Dates and time series','''Turn text into real dates with `pd.to_datetime`. Then `.dt.month`, `.dt.year`, `.dt.day_name()` give parts, and `groupby` summarises by them.''',[
('Convert the `date` column to real dates, then make `monthly`: total `amount` per month number (a Series indexed by month 1..12).','import pandas as pd\ndf = pd.DataFrame({"date": ["2026-01-05", "2026-01-20", "2026-02-03"], "amount": [10, 20, 5]})\nmonthly = None\n','assert str(df["date"].dtype).startswith("datetime64")\nassert monthly.to_dict()=={1:30,2:5}','df["date"] = pd.to_datetime(df["date"]); monthly = df.groupby(df["date"].dt.month)["amount"].sum()','df["date"] = pd.to_datetime(df["date"])\nmonthly = df.groupby(df["date"].dt.month)["amount"].sum()')],
'التواريخ والسلاسل الزمنية','حوّل النص لتواريخ حقيقية بـ pd.to_datetime. وبعدين .dt.month و .dt.year و .dt.day_name() بتديك أجزاء، و groupby بتلخّص بيها.',['حوّل عمود date لتواريخ حقيقية، وبعدين اعمل monthly: إجمالي amount لكل رقم شهر (Series فهرسها الشهر).'])

P('pydata.pandas.7','Reading CSV, Excel, SQL','''`pd.read_csv` reads a file or any file-like text (`io.StringIO` here, no file needed). `pd.read_sql_query` runs SQL on a database connection. Excel uses `pd.read_excel` the same way (needs a file, not run here).''',[
('Read the CSV text into a DataFrame `df`.','import io\nimport pandas as pd\ntext = "city,sales\\nCairo,10\\nGiza,7\\n"\ndf = None\n','assert list(df.columns)==["city","sales"]\nassert df.sales.sum()==17','pd.read_csv(io.StringIO(text))','df = pd.read_csv(io.StringIO(text))'),
('A SQLite database `con` is ready with table `sales`. Read all rows where `sales` is above 8 into `big` using `pd.read_sql_query`.','import sqlite3\nimport pandas as pd\ncon = sqlite3.connect(":memory:")\ncon.execute("CREATE TABLE sales(city TEXT, sales INTEGER)")\ncon.executemany("INSERT INTO sales VALUES (?, ?)", [("Cairo", 10), ("Giza", 7), ("Luxor", 12)])\nbig = None\n','assert list(big.city)==["Cairo","Luxor"] or sorted(big.city)==["Cairo","Luxor"]','pd.read_sql_query("SELECT * FROM sales WHERE sales > 8", con)','big = pd.read_sql_query("SELECT * FROM sales WHERE sales > 8", con)')],
'قراءة CSV و Excel و SQL','pd.read_csv بتقرا ملف أو أي نص شبه ملف (io.StringIO هنا، من غير ملف فعلي). pd.read_sql_query بتشغّل SQL على اتصال قاعدة بيانات. و Excel بنفس الطريقة بـ pd.read_excel (محتاج ملف، مش بيتنفذ هنا).',['اقرا نص الـ CSV في DataFrame اسمه df.','قاعدة SQLite اسمها con جاهزة فيها جدول sales. اقرا كل الصفوف اللي sales فيها أعلى من 8 في big بـ pd.read_sql_query.'])

# SQL interview bank: (step, title, body, [(task, solution, hint)], ar_t, ar_b, [ar tasks])
S('freelance.interview.1','SQL interview bank','''Classic interview questions, on the Retail database. Tables: customers, orders, order_items, products, categories, payments. Your result is compared with the reference result (real SQLite).''',[
('Second-highest **unit_price** among products. Return one column named **price**.','SELECT MAX(unit_price) AS price FROM products WHERE unit_price < (SELECT MAX(unit_price) FROM products);','Use MAX with a subquery that finds the overall MAX.'),
('Customers who never placed an order: **customer_id, customer_name**, ordered by customer_id.','SELECT customer_id, customer_name FROM customers WHERE customer_id NOT IN (SELECT customer_id FROM orders WHERE customer_id IS NOT NULL) ORDER BY customer_id;','NOT IN (SELECT customer_id FROM orders) or LEFT JOIN ... IS NULL.'),
('Cities with more than 5 customers: **city, n** (the count), ordered by n descending then city.','SELECT city, COUNT(*) AS n FROM customers GROUP BY city HAVING COUNT(*) > 5 ORDER BY n DESC, city;','GROUP BY city, then HAVING on the count (WHERE cannot filter aggregates).'),
('The most expensive product in each category: **category_id, product_name, unit_price**, ordered by category_id. (Window function ROW_NUMBER.)','SELECT category_id, product_name, unit_price FROM (SELECT category_id, product_name, unit_price, ROW_NUMBER() OVER (PARTITION BY category_id ORDER BY unit_price DESC, product_id) AS rn FROM products) WHERE rn = 1 ORDER BY category_id;','ROW_NUMBER() OVER (PARTITION BY category_id ORDER BY unit_price DESC) then keep rn = 1.')],
'بنك أسئلة SQL','أسئلة مقابلات كلاسيكية على قاعدة Retail. الجداول: customers و orders و order_items و products و categories و payments. نتيجتك بتتقارن بالنتيجة المرجعية (SQLite حقيقي).',['ثاني أعلى unit_price بين المنتجات. رجّع عمود واحد اسمه price.','العملاء اللي عمرهم ما عملوا طلب: customer_id و customer_name، مرتبين بـ customer_id.','المدن اللي فيها أكتر من 5 عملاء: city و n (العدد)، مرتبة بـ n تنازلي وبعدين city.','أغلى منتج في كل فئة: category_id و product_name و unit_price مرتبين بـ category_id. (دالة النافذة ROW_NUMBER.)'])

# pandas lessons: the solution is the whole starter with the answer line filled in
import re as _re
for _i, _l in enumerate(PY):
    if _l[0].startswith('pydata.pandas.'):
        _exs = []
        for (task, starter, test, hint, sol) in _l[3]:
            var = sol.split('=')[0].strip().split('\n')[-1].strip() if '=' in sol else None
            if sol.count('\n') == 0:
                full = _re.sub(r'(?m)^' + var + r' = None$', lambda m: sol, starter)
            else:
                full = _re.sub(r'(?m)^(monthly) = None$', '', starter).rstrip('\n') + '\n' + sol + '\n'
                full = full.replace('\n\n' + sol, '\n' + sol)
            _exs.append((task, starter, test, hint, full))
        PY[_i] = _l[:3] + (_exs,) + _l[4:]
