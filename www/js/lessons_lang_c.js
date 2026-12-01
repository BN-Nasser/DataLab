// LangSmith course lessons. LangSmith is a cloud product for tracing and evaluating LLM apps. Here the tracing code is REAL (the langsmith library runs offline) but traces are kept LOCALLY by dl_llm.LocalLangSmith; the cloud itself is NOT RUN (needs an account, a key and internet).
const R = String.raw;
const L = (step, title, body, ex) => ({ step, engine: 'py', title, body, ex: ex.map((e, i) => ({ id: step + '#' + (i + 1), ...e })) });
const NOTE = '\n\n> **What is real here.** The langsmith library and its @traceable decorator run for real on your phone. The traces are stored in memory by a local stand-in (dl_llm.LocalLangSmith), not sent to the LangSmith cloud. The cloud website, datasets stored online and the online experiment screens are **NOT RUN** here: they need an account and internet.';
export const LESSONS_LANGSMITH = [
  L('langsmith.trace.1', 'What LangSmith is, and your first trace', R`An AI app is hard to debug: the same input can give different outputs, and a bug may hide in the 3rd step of 7. **LangSmith** records every step of a run (inputs, outputs, errors, time) as a **trace** so you can look inside.

The unit is a **run**: one step with a name, a type (chain, llm, tool), inputs, outputs and timing. Runs nest: a chain run contains its model and tool runs.

\`\`\`
from langsmith import traceable, tracing_context
import dl_llm
ls = dl_llm.LocalLangSmith()          # local stand-in for the cloud client
@traceable(name="shout", client=ls)
def shout(text): return text.upper()
with tracing_context(enabled=True):
    shout("hi")
ls.show()
\`\`\`${NOTE}`, [
    { task: 'Trace a function **add_one(x)** (name **"add_one"**, client **ls**) and call it once with 4 inside **tracing_context(enabled=True)**. **ls.runs()** must hold one run named add_one with outputs {"output": 5}.', starter: 'import dl_llm\nfrom langsmith import traceable, tracing_context\n\nls = dl_llm.LocalLangSmith()\n\n', test: R`runs = ls.runs()
assert len(runs) == 1 and runs[0]["name"] == "add_one", runs
assert runs[0]["outputs"] == {"output": 5} and runs[0]["inputs"]["x"] == 4`, hint: '@traceable(name="add_one", client=ls) above the def, then call inside the with block.', sol: 'import dl_llm\nfrom langsmith import traceable, tracing_context\n\nls = dl_llm.LocalLangSmith()\n\n@traceable(name="add_one", client=ls)\ndef add_one(x):\n    return x + 1\n\nwith tracing_context(enabled=True):\n    add_one(4)', why: '@traceable wraps the function: before the call it records the inputs, after the call the outputs and the time, and it sends them to the client. Tracing is only active inside tracing_context(enabled=True) (or when the environment variable is set), so by default your code runs untouched.' },
  ]),
  L('langsmith.trace.2', 'Nested runs: reading a trace tree', R`When a traced function calls another traced function, the second run becomes a **child** of the first. The result is a **tree**: this is what you read in LangSmith to see which step was slow or failed.

\`\`\`
@traceable(name="pipeline", client=ls)
def pipeline(x): return step(x) + 1
@traceable(name="step", run_type="tool", client=ls)
def step(x): return x * 2
\`\`\`
Each run has a **parent_run_id**: empty for the top run, the parent's id for children. \`ls.show()\` prints the tree.`, [
    { task: 'Make traced functions **pipeline** (calls **clean** then **count**), **clean** (strips and lowercases) and **count** (returns the word count). Run **pipeline("  Hello  World ")** with tracing on. The top run must be "pipeline" with **two child runs** named clean and count.', starter: 'import dl_llm\nfrom langsmith import traceable, tracing_context\n\nls = dl_llm.LocalLangSmith()\n\n', test: R`top = [r for r in ls.runs() if not r.get("parent_run_id")]
assert len(top) == 1 and top[0]["name"] == "pipeline"
kids = [c["name"] for c in ls.children(top[0])]
assert sorted(kids) == ["clean", "count"], kids
assert result == 2`, hint: 'Give every function @traceable(name=..., client=ls). pipeline calls clean(text) and count(cleaned).', sol: 'import dl_llm\nfrom langsmith import traceable, tracing_context\n\nls = dl_llm.LocalLangSmith()\n\n@traceable(name="clean", client=ls)\ndef clean(t):\n    return t.strip().lower()\n\n@traceable(name="count", client=ls)\ndef count(t):\n    return len(t.split())\n\n@traceable(name="pipeline", client=ls)\ndef pipeline(t):\n    return count(clean(t))\n\nwith tracing_context(enabled=True):\n    result = pipeline("  Hello  World ")', why: 'A traced function called while another traced function is running automatically gets the caller as its parent. You did not pass any ids: the library keeps track of "the current run" for you. In a real app this tree shows exactly where time and errors are.' },
  ]),
  L('langsmith.trace.3', 'Tracing a LangChain chain', R`You do not need @traceable for LangChain: every chain step already reports to the callback system, and LangSmith listens to it. Offline you can read the same data with **collect_runs()**:

\`\`\`
from langchain_core.tracers.context import collect_runs
with collect_runs() as cb:
    chain.invoke({"x": "hi"})
run = cb.traced_runs[0]
run.name, [c.name for c in run.child_runs]
\`\`\`
The top run is the whole chain (RunnableSequence); its children are the prompt, the model and the parser, each with inputs, outputs and times.${NOTE}`, [
    { task: 'Run the given chain inside **collect_runs()**. Put the top run in **run**, and the list of its child run names in **names**. They must be ["PromptTemplate", "FakeListChatModel", "StrOutputParser"].', starter: 'from langchain_core.prompts import PromptTemplate\nfrom langchain_core.language_models.fake_chat_models import FakeListChatModel\nfrom langchain_core.output_parsers import StrOutputParser\nfrom langchain_core.tracers.context import collect_runs\n\nchain = PromptTemplate.from_template("Say {x}") | FakeListChatModel(responses=["hello"]) | StrOutputParser()\n\n', test: R`assert run.name == "RunnableSequence"
assert names == ["PromptTemplate", "FakeListChatModel", "StrOutputParser"], names
assert run.outputs == {"output": "hello"}, run.outputs`, hint: 'with collect_runs() as cb: chain.invoke(...); run = cb.traced_runs[0]; names = [c.name for c in run.child_runs]', sol: 'from langchain_core.prompts import PromptTemplate\nfrom langchain_core.language_models.fake_chat_models import FakeListChatModel\nfrom langchain_core.output_parsers import StrOutputParser\nfrom langchain_core.tracers.context import collect_runs\n\nchain = PromptTemplate.from_template("Say {x}") | FakeListChatModel(responses=["hello"]) | StrOutputParser()\n\nwith collect_runs() as cb:\n    chain.invoke({"x": "hi"})\nrun = cb.traced_runs[0]\nnames = [c.name for c in run.child_runs]', why: 'collect_runs installs a tracer for the duration of the with block and keeps the finished top-level runs in cb.traced_runs. Each pipe step is a child run in order, so you can see exactly what the prompt produced and what the model returned.' },
  ]),
  L('langsmith.trace.4', 'Errors, tags and metadata', R`A good trace answers "what went wrong and for whom". Two helpers:
- **tags**: short labels for filtering ("prod", "v2").
- **metadata**: a dict of facts (user id, model name, version).

\`\`\`
@traceable(name="risky", tags=["v2"], metadata={"user": "sara"}, client=ls)
\`\`\`
If the function raises, the run records the **error** text and the exception still reaches your code. A trace should never hide a bug.`, [
    { task: 'Trace **risky(x)** (name "risky", tags ["demo"], metadata {"user": "sara"}, client ls) that raises **ValueError("bad input")**. Catch the error in your code. The run must have an **error** that mentions "bad input", and tags ["demo"].', starter: 'import dl_llm\nfrom langsmith import traceable, tracing_context\n\nls = dl_llm.LocalLangSmith()\n\n', test: R`r = ls.runs()[0]
assert "bad input" in str(r.get("error")), r.get("error")
assert r.get("tags") == ["demo"], r.get("tags")
assert (r.get("extra") or {}).get("metadata", {}).get("user") == "sara"`, hint: '@traceable(name="risky", tags=["demo"], metadata={"user": "sara"}, client=ls); wrap the call in try/except ValueError.', sol: 'import dl_llm\nfrom langsmith import traceable, tracing_context\n\nls = dl_llm.LocalLangSmith()\n\n@traceable(name="risky", tags=["demo"], metadata={"user": "sara"}, client=ls)\ndef risky(x):\n    raise ValueError("bad input")\n\nwith tracing_context(enabled=True):\n    try:\n        risky(1)\n    except ValueError:\n        pass', why: 'The decorator records the exception text on the run and then re-raises, so your own error handling still works. Tags and metadata ride along with the run, which is how you later filter "all failed runs of user sara in v2".' },
  ]),
  L('langsmith.eval.1', 'Datasets and examples', R`Tracing shows what happened. **Evaluation** shows whether it is good. You need a **dataset**: a list of **examples**, each with inputs and the expected (reference) output.

\`\`\`
dataset = [
    {"inputs": {"q": "2+2"}, "outputs": {"a": "4"}},
    {"inputs": {"q": "3+3"}, "outputs": {"a": "6"}},
]
\`\`\`
In LangSmith the dataset lives online and can grow from real traces. Here it is a plain Python list, which is all the evaluation logic needs. (The online datasets screen is **NOT RUN** in DataLab.)

Good datasets are small, varied, and include the hard and edge cases, not only the easy ones.`, [
    { task: 'Write **make_dataset(pairs)** that takes a list of (question, answer) tuples and returns a list of dicts like {"inputs": {"q": question}, "outputs": {"a": answer}}.', starter: 'def make_dataset(pairs):\n    ...\n', test: R`d = make_dataset([("2+2", "4"), ("3+3", "6")])
assert d == [{"inputs": {"q": "2+2"}, "outputs": {"a": "4"}}, {"inputs": {"q": "3+3"}, "outputs": {"a": "6"}}], d
assert make_dataset([]) == []`, hint: 'A list comprehension over the pairs.', sol: 'def make_dataset(pairs):\n    return [{"inputs": {"q": q}, "outputs": {"a": a}} for q, a in pairs]', why: 'Keeping inputs and reference outputs in separate dicts mirrors how LangSmith stores examples, so evaluator code you write here works on real datasets later.' },
  ]),
  L('langsmith.eval.2', 'Writing evaluators', R`An **evaluator** is a function that scores one answer. It gets the example (with the reference) and the model's output and returns a **score** (a number, often 0 or 1) with a **key** (the metric name).

\`\`\`
def exact_match(output, reference):
    return {"key": "exact_match", "score": int(output.strip().lower() == reference.strip().lower())}
\`\`\`
Cheap evaluators first: exact match, contains, length limits, valid JSON. They are fast, free and never "in a bad mood". Use a model as a judge only for what rules cannot check.`, [
    { task: 'Write **contains(output, reference)** returning {"key": "contains", "score": 1} if the reference text appears in the output (ignore upper/lower case), else score 0.', starter: 'def contains(output, reference):\n    ...\n', test: R`assert contains("The answer is 4.", "4") == {"key": "contains", "score": 1}
assert contains("It is FOUR", "four")["score"] == 1
assert contains("no idea", "4") == {"key": "contains", "score": 0}`, hint: 'reference.lower() in output.lower(), turned into 1 or 0 with int().', sol: 'def contains(output, reference):\n    return {"key": "contains", "score": int(reference.lower() in output.lower())}', why: 'Lowercasing both sides removes a false failure caused only by capital letters. int(True) is 1, so the boolean becomes the 0/1 score LangSmith expects.' },
  ]),
  L('langsmith.eval.3', 'Running an experiment', R`An **experiment** = run your app on every example of a dataset, score each answer with evaluators, and look at the average. Change the prompt or model, run again, compare. That is how you know a change helped.

\`\`\`
def run_experiment(app, dataset, evaluator):
    scores = []
    for ex in dataset:
        out = app(ex["inputs"]["q"])
        scores.append(evaluator(out, ex["outputs"]["a"])["score"])
    return sum(scores) / len(scores)
\`\`\`
In the LangSmith cloud, \`evaluate(...)\` does this for you and shows the table online (**NOT RUN** here). The logic is the same as this loop.`, [
    { task: 'Write **run_experiment(app, dataset, evaluator)** returning the **average score** (0 to 1). Return **0.0** for an empty dataset.', starter: 'def run_experiment(app, dataset, evaluator):\n    ...\n', test: R`ds = [{"inputs": {"q": "a"}, "outputs": {"a": "A"}}, {"inputs": {"q": "b"}, "outputs": {"a": "B"}}, {"inputs": {"q": "c"}, "outputs": {"a": "C"}}, {"inputs": {"q": "d"}, "outputs": {"a": "D"}}]
ev = lambda out, ref: {"key": "k", "score": int(out == ref)}
assert run_experiment(lambda q: q.upper(), ds, ev) == 1.0
assert run_experiment(lambda q: "A" if q == "a" else "?", ds, ev) == 0.25
assert run_experiment(lambda q: q, [], ev) == 0.0`, hint: 'Collect scores in a list, then sum(scores) / len(scores), with a guard for an empty list.', sol: 'def run_experiment(app, dataset, evaluator):\n    scores = []\n    for ex in dataset:\n        out = app(ex["inputs"]["q"])\n        scores.append(evaluator(out, ex["outputs"]["a"])["score"])\n    return sum(scores) / len(scores) if scores else 0.0', why: 'The same app and the same dataset give a number you can compare run to run. The guard for an empty dataset avoids a ZeroDivisionError. Always change one thing at a time between experiments, or you will not know what made the score move.' },
  ]),
  L('langsmith.eval.4', 'Latency and cost from traces', R`Traces also give **numbers**: how long each run took, how many tokens a model used. Reading them from run data lets you answer "which step is the slowest?".

With the local client, each run has **start_time** and **end_time** (datetimes). Duration in milliseconds is \`(end - start).total_seconds() * 1000\`.

A common report: the slowest child run of a trace, and the total time. Put it in your tests so a slow change is caught early.`, [
    { task: 'Write **slowest(runs)**: given a list of dicts with **"name"**, **"start_time"** and **"end_time"** (datetimes), return the **name of the run with the longest duration**, or **None** for an empty list.', starter: 'def slowest(runs):\n    ...\n', test: R`from datetime import datetime, timedelta
t = datetime(2000, 1, 1)
runs = [{"name": "a", "start_time": t, "end_time": t + timedelta(milliseconds=5)}, {"name": "b", "start_time": t, "end_time": t + timedelta(milliseconds=50)}, {"name": "c", "start_time": t, "end_time": t + timedelta(milliseconds=7)}]
assert slowest(runs) == "b"
assert slowest([]) is None`, hint: 'max(runs, key=lambda r: r["end_time"] - r["start_time"])["name"]', sol: 'def slowest(runs):\n    if not runs:\n        return None\n    return max(runs, key=lambda r: r["end_time"] - r["start_time"])["name"]', why: 'Subtracting two datetimes gives a timedelta, which compares directly, so max can pick the biggest. The empty check comes first because max of an empty list raises an error.' },
  ]),
  L('langsmith.cloud.1', 'Connecting to the real LangSmith (not run here)', R`To send traces to the real cloud you need a free account, an **API key** and internet. Then you set environment variables and your existing code is traced with no other change:

\`\`\`
LANGSMITH_TRACING=true
LANGSMITH_API_KEY=<your key>
LANGSMITH_PROJECT=my-app
\`\`\`
**NOT RUN in DataLab.** The phone lab never sends a trace to the cloud and never asks for your LangSmith key. Practice the code here, then do the cloud step on a computer.

Safety rules: never paste a key into code you share, never commit it to Git, read it from the environment.`, [
    { task: 'Write **langsmith_env(api_key, project)** returning a dict with **"LANGSMITH_TRACING": "true"**, **"LANGSMITH_API_KEY"** and **"LANGSMITH_PROJECT"**. If api_key is empty, raise **ValueError("missing key")**.', starter: 'def langsmith_env(api_key, project):\n    ...\n', test: R`e = langsmith_env("k", "p")
assert e == {"LANGSMITH_TRACING": "true", "LANGSMITH_API_KEY": "k", "LANGSMITH_PROJECT": "p"}, e
try: langsmith_env("", "p"); assert False
except ValueError as x: assert "missing key" in str(x)`, hint: 'Check the key first and raise; then return the dict.', sol: 'def langsmith_env(api_key, project):\n    if not api_key:\n        raise ValueError("missing key")\n    return {"LANGSMITH_TRACING": "true", "LANGSMITH_API_KEY": api_key, "LANGSMITH_PROJECT": project}', why: 'Failing early with a clear message is better than tracing silently going nowhere. The function only builds the settings; it does not print or store the key, which keeps the secret out of logs.' },
  ]),
];
