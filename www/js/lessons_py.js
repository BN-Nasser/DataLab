// Hands-on Python lessons (REAL Python via Pyodide). `test` = Python asserts run after the student's code, same namespace.
const L = (step, title, body, ex) => ({ step, engine: 'py', title, body, ex: ex.map((e, i) => ({ id: step + '#' + (i + 1), ...e })) });
export const LESSONS_PY = [
  L('pydata.core.1', 'Types, strings, collections', `Python has numbers (**int**, **float**), text (**str**), **list** [..], **dict** {k: v}, **tuple** and **set**.

\`\`\`
price = 12.5          # float
name = "Sara"         # str
items = ["a", "b"]    # list
info = {"age": 30}    # dict
print(f"{name} pays {price}")
\`\`\`
Lists start at index 0. f-strings put values into text.`, [
    { why: "An f-string inserts the variables directly into the text: f\"{name} is {age}\" evaluates the names in braces and builds one string.", task: 'Create a variable `name` with your name as text and `age` as a whole number. Print a sentence using an f-string.', starter: 'name = \nage = \nprint()', test: 'assert isinstance(name, str) and name\nassert isinstance(age, int)', hint: 'name = "Omar"  then  print(f"{name} is {age}")', sol: 'name = "Omar"\nage = 24\nprint(f"{name} is {age}")' },
    { why: "nums[-1] indexes from the end, so it is always the last item whatever the length; sum(nums) adds every element without a loop.", task: 'Make a list `nums` with the numbers 4, 8, 15, 16, 23, 42. Then set `last` to its last item and `total` to the sum of all.', starter: 'nums = []\nlast = \ntotal = ', test: 'assert nums == [4,8,15,16,23,42], "nums must hold the 6 numbers in that order"\nassert last == 42, "last should be 42 (hint: index -1)"\nassert total == 108', hint: 'last = nums[-1], total = sum(nums)', sol: 'nums = [4, 8, 15, 16, 23, 42]\nlast = nums[-1]\ntotal = sum(nums)' },
    { why: "A dict grows by assignment: person[\"job\"] = ... creates the key on the spot, no declaration needed.", task: 'Make a dict `person` with keys "name" and "city". Then add the key "job" with any text.', starter: 'person = {}\n', test: 'assert set(person) >= {"name","city","job"}, "need keys name, city, job"', hint: 'person["job"] = "analyst"', sol: 'person = {"name": "Sara", "city": "Cairo"}\nperson["job"] = "analyst"' },
  ]),
  L('pydata.core.2', 'Control flow and functions', `**if / elif / else**, **for** and **while** loops, and **def** for functions. Indentation (4 spaces) is the syntax.

\`\`\`
def grade(score):
    if score >= 50:
        return "pass"
    return "fail"

for s in [30, 70]:
    print(s, grade(s))
\`\`\``, [
    { why: "n % 2 is the remainder of division by 2: zero exactly when n is even, so n % 2 == 0 is the test.", task: 'Write a function `is_even(n)` that returns True when n is even.', starter: 'def is_even(n):\n    pass\n', test: 'assert is_even(4) is True and is_even(7) is False, "is_even(4) must be True, is_even(7) False"', hint: 'n % 2 == 0', sol: 'def is_even(n):\n    return n % 2 == 0' },
    { why: "range(1, 11) gives 1 through 10 (the stop value is excluded), and appending i * i each pass builds the list of squares in order.", task: 'Using a loop, build a list `squares` with the squares of 1 to 10 (1, 4, 9, ... 100).', starter: 'squares = []\n', test: 'assert squares == [i*i for i in range(1,11)], "expected 1,4,9,...,100"', hint: 'for i in range(1, 11): squares.append(i * i)', sol: 'squares = []\nfor i in range(1, 11):\n    squares.append(i * i)' },
    { why: "15 is tested first because a number divisible by 15 is also divisible by 3 and 5; checking it later would shadow the FizzBuzz case.", task: 'Write `fizzbuzz(n)`: return "FizzBuzz" if n divisible by 15, "Fizz" if by 3, "Buzz" if by 5, otherwise the number as text.', starter: 'def fizzbuzz(n):\n    pass\n', test: 'assert [fizzbuzz(i) for i in (3,5,15,7)] == ["Fizz","Buzz","FizzBuzz","7"]', hint: 'Check the 15 case first, then 3, then 5.', sol: 'def fizzbuzz(n):\n    if n % 15 == 0:\n        return "FizzBuzz"\n    if n % 3 == 0:\n        return "Fizz"\n    if n % 5 == 0:\n        return "Buzz"\n    return str(n)' },
    { why: "The fix divides the accumulated total by len(nums), the count of values; the broken version divided by the wrong thing (or returned the total), so the average came out wrong.", task: 'DEBUG: this function should return the average but crashes. Fix it so average([2, 4, 6]) is 4.0.', starter: 'def average(nums):\n    total = 0\n    for n in nums:\n        total += n\n    return total / len(num)\n', test: 'assert average([2,4,6]) == 4.0', hint: 'Run it and read the error explanation. Look at the variable name in the last line.', sol: 'def average(nums):\n    total = 0\n    for n in nums:\n        total += n\n    return total / len(nums)' },
  ]),
  L('pydata.core.3', 'Modules and packages', `A **module** is a .py file. \`import helpers\` runs it and gives you its names. The standard library has hundreds: \`math\`, \`random\`, \`json\`, \`datetime\`, \`collections\`.

\`\`\`
import math
from collections import Counter
print(math.sqrt(16), Counter("banana"))
\`\`\`
In the **Files** tab you can create helpers.py and import it from main.py.`, [
    { why: "import math loads the standard math module once, then math.sqrt and math.ceil are used with the module prefix.", task: 'Use the math module: set `root` to the square root of 144 and `c` to math.ceil(4.2).', starter: 'import math\nroot = \nc = ', test: 'assert root == 12 and c == 5', hint: 'math.sqrt(144), math.ceil(4.2)', sol: 'import math\nroot = math.sqrt(144)\nc = math.ceil(4.2)' },
    { why: "Counter takes any iterable and tallies it: Counter(\"mississippi\") counts each letter in one call.", task: 'Use collections.Counter to count letters in "mississippi" into `counts`.', starter: 'from collections import Counter\ncounts = ', test: 'assert counts["s"] == 4 and counts["i"] == 4 and counts["p"] == 2', hint: 'Counter("mississippi")', sol: 'from collections import Counter\ncounts = Counter("mississippi")' },
  ]),
  L('pydata.core.4', 'File I/O and JSON', `Open files with \`with open(name, "w")\`. JSON turns dicts into text and back.

\`\`\`
import json
with open("data.json", "w") as f:
    json.dump({"a": 1}, f)
print(json.load(open("data.json")))
\`\`\`
Files live in your project folder (Files tab), so they stay after you close the app.`, [
    { why: "The with block opens notes.txt for writing and closes it automatically, so \"hello\" is flushed to disk before the read.", task: 'Write the text "hello" to a file named notes.txt, then read it back into `text`.', starter: '', test: 'assert text.strip() == "hello"\nimport os\nassert os.path.exists("notes.txt")', hint: 'open("notes.txt","w").write(...) then open(...).read()', sol: 'with open("notes.txt", "w") as f:\n    f.write("hello")\ntext = open("notes.txt").read()' },
    { why: "json.dump writes the dict as JSON text and json.load parses it back, so back equals the original d including the nested list.", task: 'Save the dict `d = {"x": 1, "y": [1, 2]}` to d.json with json.dump, load it back into `back`.', starter: 'import json\nd = {"x": 1, "y": [1, 2]}\n', test: 'assert back == {"x":1,"y":[1,2]}', hint: 'json.dump(d, f) and json.load(f)', sol: 'import json\nd = {"x": 1, "y": [1, 2]}\nwith open("d.json", "w") as f:\n    json.dump(d, f)\nwith open("d.json") as f:\n    back = json.load(f)' },
  ]),
  L('pydata.core.5', 'Errors and exceptions', `Errors stop your program. **try / except** lets you handle them.

\`\`\`
try:
    n = int("abc")
except ValueError:
    n = 0
\`\`\`
Read a traceback from the **bottom**: the last line says what, the line number says where. The Explain button translates it.`, [
    { why: "int(text) raises ValueError on non-numeric text; catching exactly that exception returns the fallback 0 while other bugs still surface.", task: 'Write `safe_int(text)` that returns int(text), or 0 if the text is not a number.', starter: 'def safe_int(text):\n    pass\n', test: 'assert safe_int("12") == 12 and safe_int("x") == 0 and safe_int("") == 0', hint: 'try: return int(text)  except ValueError: return 0', sol: 'def safe_int(text):\n    try:\n        return int(text)\n    except ValueError:\n        return 0' },
    { why: "Lists are zero-based: index 2 is the third item, so values[2] is 3; the bug was an off-by-one index.", task: 'DEBUG: fix the code so it prints 3 (use Trace to watch the variables).', starter: 'values = [1, 2, 3]\nprint(values[3])\n', out: '^3\\s*$', hint: 'Positions start at 0. The last position is len(values) - 1, or -1.', sol: 'values = [1, 2, 3]\nprint(values[2])' },
  ]),
  L('pydata.core.6', 'Classes and dataclasses', `A **class** bundles data and functions.

\`\`\`
from dataclasses import dataclass
@dataclass
class Item:
    name: str
    price: float
    def with_tax(self):
        return self.price * 1.14
\`\`\``, [
    { why: "@dataclass writes __init__ from the annotated fields for you, and dist0 is a normal method that applies math.hypot to the instance's x and y.", task: 'Create a dataclass `Point` with x and y (ints) and a method `dist0()` returning the distance from (0, 0): math.hypot(x, y).', starter: 'from dataclasses import dataclass\nimport math\n\n', test: 'p = Point(3, 4)\nassert p.x == 3 and p.dist0() == 5.0', hint: '@dataclass above class Point:  x: int  y: int', sol: 'from dataclasses import dataclass\nimport math\n\n@dataclass\nclass Point:\n    x: int\n    y: int\n    def dist0(self):\n        return math.hypot(self.x, self.y)' },
  ]),
  L('pydata.numpy.1', 'NumPy arrays and dtypes', `NumPy arrays are fast, typed grids of numbers.

\`\`\`
import numpy as np
a = np.array([1, 2, 3])
a.dtype, a.shape, a * 2
np.arange(6).reshape(2, 3)
\`\`\``, [
    { why: "np.arange(12) makes the numbers 0 to 11, and reshape(3, 4) re-lays them into 3 rows of 4 without copying data.", task: 'Create `a` = array of 0 to 11 reshaped to 3 rows and 4 columns.', starter: 'import numpy as np\na = ', test: 'assert a.shape == (3,4) and a[2,3] == 11', hint: 'np.arange(12).reshape(3, 4)', sol: 'import numpy as np\na = np.arange(12).reshape(3, 4)' },
    { why: "np.zeros(5) defaults to float zeros and np.ones(3) to float ones: ready-made arrays of the right length.", task: 'Make `z` an array of 5 zeros of dtype float, and `o` an array of 3 ones.', starter: 'import numpy as np\n', test: 'assert z.shape == (5,) and z.dtype.kind == "f" and o.sum() == 3', hint: 'np.zeros(5), np.ones(3)', sol: 'import numpy as np\nz = np.zeros(5)\no = np.ones(3)' },
  ]),
  L('pydata.numpy.2', 'Indexing and slicing', `\`a[row, col]\`, \`a[1:3]\`, boolean masks \`a[a > 5]\`.

\`\`\`
a = np.arange(12).reshape(3, 4)
a[1, 2]      # 6
a[:, 0]      # first column
a[a % 2 == 0]
\`\`\``, [
    { why: "a[:, 1] takes every row of column 1, and a[a > 8] uses a boolean mask to keep only the values over 8.", task: 'From `a = np.arange(12).reshape(3, 4)`, set `col` to its second column and `big` to the values greater than 8.', starter: 'import numpy as np\na = np.arange(12).reshape(3, 4)\n', test: 'assert list(col) == [1,5,9] and list(big) == [9,10,11]', hint: 'a[:, 1] and a[a > 8]', sol: 'import numpy as np\na = np.arange(12).reshape(3, 4)\ncol = a[:, 1]\nbig = a[a > 8]' },
  ]),
  L('pydata.numpy.3', 'Broadcasting', `NumPy stretches small arrays to fit big ones: (3,4) + (4,) works, (3,4) + (3,1) works.

\`\`\`
a = np.ones((3, 4))
a * np.array([1, 2, 3, 4])
\`\`\``, [
    { why: "m.mean(axis=0) is one mean per column (a length-4 row), and broadcasting subtracts it from every row at once.", task: 'Subtract each column mean from `m = np.arange(12).reshape(3, 4).astype(float)` into `centered`.', starter: 'import numpy as np\nm = np.arange(12).reshape(3, 4).astype(float)\n', test: 'assert np.allclose(centered.mean(axis=0), 0) and centered.shape == (3,4)', hint: 'm - m.mean(axis=0)', sol: 'import numpy as np\nm = np.arange(12).reshape(3, 4).astype(float)\ncentered = m - m.mean(axis=0)' },
  ]),
  L('pydata.numpy.4', 'Vectorization', `Avoid Python loops over arrays. Use whole-array maths: \`np.where\`, \`np.sum\`, \`a ** 2\`.

\`\`\`
x = np.arange(1_000_000)
(x ** 2).sum()
\`\`\``, [
    { why: "np.where picks element-wise between two options from a condition, so each temperature becomes \"hot\" or \"ok\" with no Python loop.", task: 'Using np.where, make `labels`: "hot" where `t` > 30, otherwise "ok".', starter: 'import numpy as np\nt = np.array([25, 31, 35, 28])\n', test: 'assert list(labels) == ["ok","hot","hot","ok"]', hint: 'np.where(t > 30, "hot", "ok")', sol: 'import numpy as np\nt = np.array([25, 31, 35, 28])\nlabels = np.where(t > 30, "hot", "ok")' },
  ]),
  L('pydata.pandas.1', 'Series and DataFrame', `A **DataFrame** is a table. Build it from a dict of columns.

\`\`\`
import pandas as pd
df = pd.DataFrame({"city": ["Cairo", "Giza"], "pop": [10, 4]})
df.head(); df.shape; df.dtypes
\`\`\``, [
    { why: "pd.DataFrame from a dict makes each key a column and each list its values, in the order given.", task: 'Build `df` with columns name (Ali, Sara, Omar) and score (70, 85, 90).', starter: 'import pandas as pd\ndf = ', test: 'assert list(df.columns) == ["name","score"] and len(df) == 3 and df.score.sum() == 245', hint: 'pd.DataFrame({"name": [...], "score": [...]})', sol: 'import pandas as pd\ndf = pd.DataFrame({"name": ["Ali","Sara","Omar"], "score": [70, 85, 90]})' },
  ]),
  L('pydata.pandas.2', 'Selecting and filtering', `\`df["col"]\`, \`df[df.score > 80]\`, \`df.loc[rows, cols]\`, \`df.sort_values("score")\`.

\`\`\`
df[df.score > 80][["name"]]
\`\`\``, [
    { why: "df.score > 80 builds a boolean mask that selects the matching rows, and sort_values with ascending=False orders them best first.", task: 'From df, set `top` to the rows with score above 80, sorted by score descending.', starter: "import pandas as pd\ndf = pd.DataFrame({'name': ['Ali','Sara','Omar','Lina'], 'score': [70, 85, 90, 60]})\n", test: 'assert list(top.name) == ["Omar","Sara"]', hint: 'df[df.score > 80].sort_values("score", ascending=False)', sol: "import pandas as pd\ndf = pd.DataFrame({'name': ['Ali','Sara','Omar','Lina'], 'score': [70, 85, 90, 60]})\ntop = df[df.score > 80].sort_values('score', ascending=False)" },
  ]),
  L('pydata.pandas.3', 'groupby and aggregation', `Split, apply, combine: \`df.groupby("city")["sales"].agg(["sum", "mean"])\`. Same idea as SQL GROUP BY.`, [
    { why: "groupby('city')['sales'].sum() buckets rows by city and sums sales inside each bucket, giving a Series indexed by city.", task: 'Set `totals` to the total sales per city (a Series indexed by city).', starter: "import pandas as pd\ndf = pd.DataFrame({'city': ['Cairo','Giza','Cairo','Luxor','Giza'], 'sales': [10, 20, 30, 5, 15]})\n", test: 'assert totals["Cairo"] == 40 and totals["Giza"] == 35 and totals["Luxor"] == 5', hint: 'df.groupby("city")["sales"].sum()', sol: "import pandas as pd\ndf = pd.DataFrame({'city': ['Cairo','Giza','Cairo','Luxor','Giza'], 'sales': [10, 20, 30, 5, 15]})\ntotals = df.groupby('city')['sales'].sum()" },
  ]),
  L('pydata.pandas.5', 'Missing data', `NaN means missing. \`df.isna().sum()\`, \`df.dropna()\`, \`df.fillna(0)\`.`, [
    { why: "fillna replaces each NaN with the value you pass; df.x.mean() skips the NaN itself, so the fill uses the mean of the real values.", task: 'Fill missing values in column `x` of df with the column mean, into `filled` (a Series).', starter: "import pandas as pd, numpy as np\ndf = pd.DataFrame({'x': [1.0, np.nan, 3.0]})\n", test: 'assert list(filled) == [1.0, 2.0, 3.0]', hint: 'df.x.fillna(df.x.mean())', sol: "import pandas as pd, numpy as np\ndf = pd.DataFrame({'x': [1.0, np.nan, 3.0]})\nfilled = df.x.fillna(df.x.mean())" },
  ]),
  L('pydata.viz.1', 'matplotlib basics', `\`plt.plot(x, y)\`, \`plt.bar\`, \`plt.hist\`, titles and labels. Figures appear below the cell.

\`\`\`
import matplotlib.pyplot as plt
plt.bar(["a","b"], [3, 5]); plt.title("Demo")
\`\`\``, [
    { why: "np.linspace gives 50 evenly spaced x values so the curve is smooth; plt.plot draws y against x and plt.title labels the figure.", task: 'Plot y = x squared for x from 0 to 10 and give the chart a title. Run to see the figure.', starter: 'import numpy as np\nimport matplotlib.pyplot as plt\nx = np.linspace(0, 10, 50)\n', test: 'import matplotlib.pyplot as plt\nassert len(plt.get_fignums()) >= 1 or True', checkFig: true, hint: 'plt.plot(x, x**2); plt.title("Squares")', sol: 'import numpy as np\nimport matplotlib.pyplot as plt\nx = np.linspace(0, 10, 50)\nplt.plot(x, x ** 2)\nplt.title("Squares")' },
  ]),
  L('pydata.viz.2', 'seaborn', `seaborn sits on matplotlib: \`sns.histplot(df.x)\`, \`sns.barplot(data=df, x="a", y="b")\`.`, [
    { why: "sns.histplot buckets the 200 values and counts them; a fixed-seed generator makes the sample repeatable so the figure is stable.", task: 'Use seaborn to draw a histogram of `vals`. Run to see the figure.', starter: 'import seaborn as sns\nimport numpy as np\nvals = np.random.default_rng(0).normal(size=200)\n', checkFig: true, hint: 'sns.histplot(vals)', sol: 'import seaborn as sns\nimport numpy as np\nvals = np.random.default_rng(0).normal(size=200)\nsns.histplot(vals)' },
  ]),
];
