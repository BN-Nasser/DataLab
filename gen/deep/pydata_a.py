D = {}; G = {}
D['pydata.env.1'] = """Termux is a Linux terminal for Android. The DataLab setup script installs Python and the data libraries there, then you start **JupyterLab**, a notebook that opens in your phone's browser.

Steps: run the setup script once at home with internet, start JupyterLab, open the address it prints.

**What does this mean?** After the one-time setup the notebook works offline. If the install stops, run the script again; it continues where it stopped."""
D['pydata.env.2'] = """A notebook is made of **cells**. A *code* cell runs Python and shows the result under it. A *markdown* cell holds formatted notes.

| Shortcut | Does |
|---|---|
| `Shift+Enter` | run the cell and go to the next |
| `Esc` then `A` / `B` | add a cell above / below |
| `Esc` then `D D` | delete the cell |
| `Esc` then `M` / `Y` | markdown / code cell |

**What does this mean?** Cells share one memory, so run them top to bottom. If results look odd, restart the kernel and run all cells."""
D['pydata.env.3'] = """The charts self-test draws a small matplotlib chart to prove plotting works.

```
import matplotlib.pyplot as plt
plt.plot([1, 2, 3], [2, 4, 8])
plt.title("Self-test")
plt.show()
```

**What does this mean?** If a chart appears, the plotting stack is installed correctly. If not, re-run the setup script and read its last message."""
D['pydata.core.1'] = """Python's basic types and collections.

| Type | Example | Notes |
|---|---|---|
| `int`, `float` | `3`, `2.5` | numbers |
| `str` | `"hello"` | text, immutable |
| `bool` | `True` | true or false |
| `list` | `[1, 2, 3]` | ordered, changeable |
| `tuple` | `(1, 2)` | ordered, fixed |
| `dict` | `{"a": 1}` | key to value |
| `set` | `{1, 2}` | unique values |

```
name = "Omar"
print(name.upper(), len(name))     # OMAR 4
scores = [90, 75]
scores.append(60)
```

**What does this mean?** Square brackets index a list (`scores[0]` is 90), and a dict is read by key (`d["a"]`)."""
D['pydata.core.2'] = """Control flow decides what runs. Functions package code for reuse.

```
def grade(score):
    if score >= 50:
        return "pass"
    return "fail"

for s in [70, 30]:
    print(grade(s))
```

| Piece | Meaning |
|---|---|
| `if / elif / else` | choose a branch |
| `for x in items` | repeat for each item |
| `while cond` | repeat while true |
| `def f(a): return a` | define a function |

**What does this mean?** Indentation (4 spaces) shows which lines belong to the block. A function returns a value with `return`."""
D['pydata.core.3'] = """A **module** is a `.py` file you can import. A **package** is a folder of modules.

```
import math
from pathlib import Path
print(math.sqrt(16))        # 4.0
```

**What does this mean?** `import x` loads module `x`; `from x import y` brings one name. Use the standard library first, and install others with `pip`."""
D['pydata.core.4'] = """Read and write files with `with`, which closes the file for you. JSON is a text format for structured data.

```
import json
with open("data.json") as f:
    data = json.load(f)
with open("out.txt", "w") as f:
    f.write("hello")
```

**What does this mean?** Mode `"r"` reads, `"w"` overwrites, `"a"` appends. `json.load` turns JSON into dicts and lists; `json.dump` does the reverse."""
D['pydata.core.5'] = """Errors stop a program. `try / except` lets you handle them.

```
try:
    n = int("abc")
except ValueError:
    n = 0
finally:
    print("done")
```

**What does this mean?** Catch the specific error you expect, not everything. Read the traceback from the bottom: the last line names the error, the lines above show where it happened."""
D['pydata.core.6'] = """A **class** bundles data and functions. A `dataclass` writes the boring parts for you.

```
from dataclasses import dataclass

@dataclass
class Student:
    name: str
    score: int = 0

s = Student("Omar", 90)
print(s.name)        # Omar
```

**What does this mean?** `Student("Omar", 90)` creates an object with fields `name` and `score`. Use classes when data and behaviour belong together."""
D['pydata.core.7'] = """A **virtual environment** is a private folder of packages for one project, so projects do not clash.

```
python -m venv .venv
source .venv/bin/activate
pip install pandas
pip freeze > requirements.txt
```

**What does this mean?** Activate the environment before installing. `requirements.txt` lets anyone recreate the same setup with `pip install -r requirements.txt`."""
D['pydata.numpy.1'] = """A NumPy **array** holds numbers of one type in a compact block, much faster than a list.

```
import numpy as np
a = np.array([1, 2, 3])
print(a.dtype, a.shape)     # int64 (3,)
b = np.zeros((2, 3))        # 2 rows, 3 columns
```

| Term | Meaning |
|---|---|
| `shape` | size in each dimension |
| `dtype` | type of every element |
| `ndim` | number of dimensions |

**What does this mean?** `(2, 3)` is 2 rows and 3 columns."""
G['pydata.numpy.1'] = [dict(type='table', title='np.array([[1,2,3],[4,5,6]]) has shape (2, 3)', cols=['col 0','col 1','col 2'], rows=[['1','2','3'],['4','5','6']], caption='Two rows (axis 0) and three columns (axis 1).')]
D['pydata.numpy.2'] = """Indexing picks elements; slicing picks ranges.

```
a = np.array([10, 20, 30, 40, 50])
a[1]        # 20
a[1:4]      # [20 30 40]
a[a > 25]   # [30 40 50]   (boolean mask)
m = np.array([[1,2,3],[4,5,6]])
m[1, 2]     # 6  (row 1, column 2)
m[:, 0]     # [1 4] (first column)
```

**What does this mean?** `a[1:4]` starts at 1 and stops before 4. A boolean mask keeps only the elements where the test is true."""
D['pydata.numpy.3'] = """**Broadcasting** lets NumPy combine arrays of different shapes by stretching the smaller one.

```
a = np.array([[1, 2, 3], [4, 5, 6]])
a + 10                 # adds 10 to every element
a + np.array([1, 0, 1])   # adds the row to each row
```

**What does this mean?** A single number is stretched to the whole array. A row of 3 is repeated for each of the 2 rows. Shapes must match from the right or be 1."""
G['pydata.numpy.3'] = [dict(type='compare', left=dict(title='a  (2 x 3)', lines=['1 2 3','4 5 6']), right=dict(title='a + [1, 0, 1]', lines=['2 2 4','5 5 7','the row is repeated']), caption='The row [1, 0, 1] is stretched over both rows.')]
D['pydata.numpy.4'] = """**Vectorization** means doing an operation on a whole array at once instead of a Python loop.

```
a = np.arange(1_000_000)
slow = [x * 2 for x in a]    # Python loop
fast = a * 2                 # one NumPy call
```

**What does this mean?** The loop runs in Python; the array operation runs in fast compiled code. Prefer `np.sum`, `np.mean`, `a * 2` and boolean masks over loops."""
D['pydata.pandas.1'] = """pandas has two main objects: a **Series** (one column) and a **DataFrame** (a table).

```
import pandas as pd
df = pd.DataFrame({"name": ["Omar", "Salma"], "score": [90, 75]})
df.head(); df.info(); df.describe()
```

| Method | Shows |
|---|---|
| `head()` | first rows |
| `info()` | columns, types, missing values |
| `describe()` | count, mean, min, max of numbers |

**What does this mean?** Each column is a Series; the leftmost numbers are the **index** labelling rows."""
D['pydata.pandas.2'] = """Select columns and filter rows.

```
df["score"]               # one column (Series)
df[["name", "score"]]     # several columns
df[df["score"] > 80]      # rows where score is above 80
df.loc[0, "name"]         # by label
df.iloc[0, 1]             # by position
```

**What does this mean?** A comparison gives True/False for every row, and putting that inside `df[...]` keeps the True rows. Combine tests with `&` and `|` and put each in parentheses."""
D['pydata.pandas.3'] = """`groupby` splits rows into groups, applies a function to each, and combines the results. It is the pandas version of SQL `GROUP BY`.

```
df.groupby("city")["score"].mean()
df.groupby("city").agg(n=("score", "count"), avg=("score", "mean"))
```

**What does this mean?** Split by city, then compute the count and mean for each city. The result has one row per city."""
G['pydata.pandas.3'] = [dict(type='flow', nodes=['Table','split by city','apply mean','one row per city'], hl=[1,2], caption='groupby: split, apply, combine.')]
D['pydata.pandas.4'] = """`merge` joins two DataFrames on a shared column, like a SQL JOIN.

```
pd.merge(orders, customers, left_on="customer_id", right_on="id", how="left")
```

| `how` | Keeps |
|---|---|
| `inner` | only matching rows |
| `left` | all rows of the left table |
| `outer` | all rows of both |

**What does this mean?** `left` keeps every order even if the customer is missing, filling NaN."""
D['pydata.pandas.5'] = """Missing values appear as `NaN`.

```
df.isna().sum()            # missing count per column
df.dropna()                # remove rows with any missing value
df["age"].fillna(df["age"].median())
```

**What does this mean?** Count the missing values first, then decide: remove the rows, fill with a sensible value (median, 0, "unknown"), or leave them. Write down what you chose."""
D['pydata.pandas.6'] = """Turn text into dates with `pd.to_datetime`, then use the `.dt` helpers.

```
df["date"] = pd.to_datetime(df["date"])
df["month"] = df["date"].dt.month
df.set_index("date").resample("M")["sales"].sum()
```

**What does this mean?** Real dates let you sort, extract the year or month, and `resample` to totals per month."""
D['pydata.pandas.7'] = """Load data from common sources.

```
pd.read_csv("data.csv")
pd.read_excel("data.xlsx")
pd.read_sql("SELECT * FROM customers", conn)
df.to_csv("out.csv", index=False)
```

**What does this mean?** Always check `df.head()` and `df.info()` right after loading. Options such as `sep=";"` or `encoding="utf-8"` fix common file problems."""
D['pydata.viz.1'] = """matplotlib draws charts.

```
import matplotlib.pyplot as plt
plt.bar(["A", "B"], [3, 5])
plt.title("Sales")
plt.xlabel("Shop"); plt.ylabel("Units")
plt.show()
```

| Chart | Use for |
|---|---|
| line | change over time |
| bar | compare categories |
| scatter | relation of two numbers |
| histogram | distribution of one number |

**What does this mean?** Always add a title and axis labels so the chart explains itself."""
D['pydata.viz.2'] = """seaborn makes good-looking statistical charts from a DataFrame in one line.

```
import seaborn as sns
sns.histplot(data=df, x="score")
sns.boxplot(data=df, x="city", y="score")
```

**What does this mean?** You name the DataFrame and the columns; seaborn handles colours and grouping. It draws on top of matplotlib, so `plt.title(...)` still works."""
D['pydata.viz.3'] = """plotly makes **interactive** charts (hover, zoom). It is optional here.

```
import plotly.express as px
px.bar(df, x="city", y="score").show()
```

**What does this mean?** Use it when you want to explore; use matplotlib or seaborn for simple static images."""
D['pydata.viz.4'] = """Arabic text in charts needs two helpers because matplotlib does not join Arabic letters by default.

```
import arabic_reshaper
from bidi.algorithm import get_display
label = get_display(arabic_reshaper.reshape("المبيعات"))
plt.title(label)
```

**What does this mean?** `reshape` joins the letters, `get_display` fixes the right-to-left order. Also choose a font that has Arabic glyphs."""
D['pydata.eda.1'] = """Start the EDA project by picking a dataset from the Data Hub. A good first dataset has a few hundred rows, some missing values, and a question you can ask.

**What does this mean?** Write the question first ("Which city spends most?"), then choose columns that can answer it."""
D['pydata.eda.2'] = """Clean, then explore.

1. `df.info()` and `df.describe()` for the big picture.
2. Fix types (dates, numbers stored as text).
3. Handle missing values and duplicates.
4. Look at distributions and group comparisons with charts.

**What does this mean?** Each step should answer a small question and be written in the notebook so the work is repeatable."""
D['pydata.eda.3'] = """A notebook tells a story: a title, the question, short markdown between code cells, charts with titles, and a **conclusion** with the answer and the next steps.

**What does this mean?** Someone who only reads the markdown should understand your findings."""
D['pydata.eda.4'] = """Publish the notebook on GitHub: `git init`, `.gitignore` (no data you may not share, no secrets), commit, push. Add a README with the question, the answer, and a chart image.

**What does this mean?** It becomes a portfolio piece anyone can open in the browser."""
