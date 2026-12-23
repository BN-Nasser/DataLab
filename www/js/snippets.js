// Code snippets for Free mode (Python files tab). Plain text, inserted at the end of the current file.
export const SNIPPETS = [
  ['Read a CSV with pandas', 'import pandas as pd\n\ndf = pd.read_csv("data.csv")\nprint(df.head())\nprint(df.describe())\n'],
  ['Group and aggregate', 'import pandas as pd\n\ndf = pd.DataFrame({"city": ["A", "B", "A", "B"], "sales": [10, 20, 30, 40]})\nprint(df.groupby("city")["sales"].agg(["sum", "mean"]))\n'],
  ['Plot a chart', 'import matplotlib.pyplot as plt\n\nx = list(range(10))\nplt.plot(x, [i * i for i in x])\nplt.title("Squares")\nplt.show()\n'],
  ['Read and write JSON', 'import json\n\ndata = {"name": "DataLab", "tags": ["sql", "python"]}\nwith open("out.json", "w") as f:\n    json.dump(data, f, indent=2)\nprint(json.load(open("out.json")))\n'],
  ['Read YAML', 'import yaml  # in the terminal: pip install pyyaml (works offline in the full build)\n\ncfg = yaml.safe_load("name: demo\\nitems: [1, 2, 3]\\n")\nprint(cfg)\n'],
  ['SQLite in memory', 'import sqlite3\n\ncon = sqlite3.connect(":memory:")\ncon.execute("create table t(a int, b text)")\ncon.executemany("insert into t values (?, ?)", [(1, "x"), (2, "y")])\nprint(con.execute("select * from t").fetchall())\n'],
  ['Class with dataclass', 'from dataclasses import dataclass\n\n@dataclass\nclass Point:\n    x: float\n    y: float\n\n    def dist(self):\n        return (self.x ** 2 + self.y ** 2) ** 0.5\n\nprint(Point(3, 4).dist())\n'],
  ['Command line arguments', 'import sys\n\nprint("args:", sys.argv[1:])  # run in the Terminal: python script.py a b\n'],
  ['scikit-learn model', 'import numpy as np\nfrom sklearn.linear_model import LinearRegression\n\nX = np.arange(10).reshape(-1, 1)\ny = 2 * np.arange(10) + 1\nm = LinearRegression().fit(X, y)\nprint(m.coef_, m.intercept_, m.predict([[20]]))\n'],
  ['Try / except / finally', 'try:\n    value = int("abc")\nexcept ValueError as e:\n    print("bad number:", e)\nfinally:\n    print("done")\n'],
  ['Read a text file by lines', 'with open("notes.txt") as f:\n    for i, line in enumerate(f, 1):\n        print(i, line.rstrip())\n'],
  ['Unit test with assert', 'def add(a, b):\n    return a + b\n\nassert add(2, 3) == 5\nassert add(-1, 1) == 0\nprint("all tests passed")\n'],
];
