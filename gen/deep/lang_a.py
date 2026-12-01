D = {}; G = {}
D['langchain.start.2'] = """Chat models take a list of **messages**. Each has a **role**.

| Message | Role |
|---|---|
| SystemMessage | rules for the model ("answer in one line") |
| HumanMessage | what the user says |
| AIMessage | what the model said, including old replies |
| ToolMessage | the result of a tool the model asked for |

```
from langchain_core.messages import SystemMessage, HumanMessage
msgs = [SystemMessage("Answer in one line."), HumanMessage("What is RAG?")]
reply = model.invoke(msgs)      # an AIMessage
print(reply.content)
```

**What does this mean?** A conversation is just this list, oldest first. The model sees all of it each time."""
D['langchain.start.3'] = """A **prompt template** is a string with holes that you fill later.

```
from langchain_core.prompts import PromptTemplate, ChatPromptTemplate
p = PromptTemplate.from_template("Explain {topic} in one line.")
p.format(topic="vectors")        # "Explain vectors in one line."

chat = ChatPromptTemplate.from_messages([("system", "You are {role}."), ("human", "{q}")])
chat.invoke({"role": "a tutor", "q": "What is a chunk?"})
```

**What does this mean?** The same prompt works for many inputs. A missing variable raises an error, which is good: you find the bug early."""
D['langchain.start.4'] = """Models return messages. An **output parser** turns the message into the value your code needs.

| Parser | Turns | Into |
|---|---|---|
| StrOutputParser | message | plain string |
| CommaSeparatedListOutputParser | "a, b, c" | ["a", "b", "c"] |
| JsonOutputParser | JSON text | dict |

**What does this mean?** A parser is the last step of a chain: `prompt | model | parser`. Your code then receives a ready Python value instead of a message."""
G['langchain.start.4'] = [dict(type='flow', nodes=['prompt','model','AIMessage','parser','Python value'], hl=[3], caption='The parser converts the model message into data.')]
D['langchain.lcel.2'] = """Your own function can be a step: wrap it in **RunnableLambda**. **RunnablePassthrough** sends its input on unchanged.

```
from langchain_core.runnables import RunnableLambda, RunnablePassthrough
shout = RunnableLambda(lambda s: s.upper())
shout.invoke("hi")                                   # "HI"
both = {"orig": RunnablePassthrough(), "up": shout}  # dict of runnables
```

**What does this mean?** Passthrough keeps the original value next to a computed one, so a later step can use both."""
D['langchain.lcel.3'] = """**RunnableParallel** runs several Runnables on the same input and returns a dict.

```
from langchain_core.runnables import RunnableParallel
both = RunnableParallel(upper=lambda s: s.upper(), size=len)
both.invoke("abc")      # {"upper": "ABC", "size": 3}
```

**What does this mean?** On the phone they run one after another, because Python in the app has no threads; the result is the same."""
G['langchain.lcel.3'] = [dict(type='flow', nodes=['input','upper','size','dict result'], hl=[], caption='Both branches get the same input; results are combined into a dict.')]
D['langchain.lcel.4'] = """Every Runnable also has **batch** and **stream**.

| Method | Does |
|---|---|
| `batch([a, b, c])` | many inputs, a list back in the same order |
| `stream(x)` | yields the answer in pieces as they are made |

```
chain.batch([{"x": 1}, {"x": 2}])
for piece in chain.stream({"x": 1}): print(piece, end="")
```

**What does this mean?** A real model sends words as it thinks, which makes an app feel fast. A fake model sends the whole text at once."""
D['langchain.lcel.5'] = """Real systems fail: a model is busy, a key is out of quota.

| Tool | Does |
|---|---|
| `with_retry(stop_after_attempt=3)` | try again |
| `with_fallbacks([other])` | if this fails, use the other Runnable |

**What does this mean?** It is the same idea DataLab uses for your API keys: try key 1, then key 2, then the next provider, and the offline model last."""
G['langchain.lcel.5'] = [dict(type='flow', nodes=['primary','fails','fallback','answer'], hl=[2], caption='A fallback takes over when the first Runnable raises an error.')]
D['langchain.tools.2'] = """A **tool** is a Python function a model may ask you to run. The `@tool` decorator reads the name, the **docstring** and the **type hints** to build the schema the model sees.

```
from langchain_core.tools import tool

@tool
def multiply(a: int, b: int) -> int:
    \"\"\"Multiply two integers.\"\"\"
    return a * b

multiply.invoke({"a": 6, "b": 7})    # 42
```

**What does this mean?** The docstring is how the model decides when to use the tool, so write it clearly. The model only *asks*; your code runs the function."""
D['langchain.rag.1'] = """**RAG** = find the right text first, then let the model answer from it. Step one is cutting long text into **chunks** small enough to search.

A **Document** has `page_content` (the text) and `metadata` (a dict: source, page).

| Setting | Effect |
|---|---|
| chunk_size | how long each piece is |
| chunk_overlap | how much neighbouring chunks share |

**What does this mean?** Overlap keeps a sentence that sits on a boundary visible in both chunks. Metadata lets you show the source of an answer."""
D['langchain.mem.1'] = """A model remembers nothing between calls. **Memory** means you send the earlier messages again. **RunnableWithMessageHistory** does this for you.

| Step | What it does |
|---|---|
| load | gets the messages for a **session id** |
| prompt | adds them to the prompt |
| call | runs the chain |
| save | stores the new messages |

**What does this mean?** Two session ids give two separate conversations. Long histories cost more, so trim old messages."""
G['langchain.mem.1'] = [dict(type='flow', nodes=['session id','load history','chain','save reply'], hl=[1,3], caption='History is loaded before the call and saved after it.')]
D['langchain.mem.2'] = """A **callback handler** has methods like `on_chain_start`, `on_llm_start`, `on_tool_start`, `on_chain_end`. Pass it in `config={"callbacks": [handler]}` and it is called as the chain runs.

**What does this mean?** Logging, counting tokens and tracing all use this hook. You watch a chain without changing it."""
D['langgraph.basics.2'] = """An **edge** says "after this node, run that node". A line of edges is a pipeline.

```
g.add_edge(START, "a"); g.add_edge("a", "b"); g.add_edge("b", END)
```

**What does this mean?** Each node sees the state as the earlier nodes left it. A node that returns `{}` changes nothing."""
G['langgraph.basics.2'] = [dict(type='flow', nodes=['START','a','b','END'], hl=[], caption='A pipeline made of edges.')]
D['langgraph.basics.3'] = """A **conditional edge** picks the next node with a function that reads the state and returns a name. This gives **branches** and **loops**, which a simple chain cannot do.

```
def route(state):
    return "again" if state["n"] < 10 else "done"
g.add_conditional_edges("count", route, {"again": "count", "done": END})
```

**What does this mean?** While `n` is below 10 the graph goes back to `count`; then it ends. Always make sure a loop can stop."""
G['langgraph.basics.3'] = [dict(type='flow', nodes=['count','route?','again: count','done: END'], hl=[1], caption='The route function chooses the next node.')]
D['langgraph.basics.4'] = """By default a node's update **replaces** the key. For lists you usually want to **add**. A **reducer** says how to merge an old and a new value, attached with `Annotated`.

```
import operator
from typing import Annotated
class State(TypedDict):
    log: Annotated[list, operator.add]
```

| Update | Without reducer | With operator.add |
|---|---|---|
| old ["a"], new ["b"] | ["b"] | ["a", "b"] |

**What does this mean?** The reducer turns "replace" into "append"."""
D['langgraph.agents.2'] = """The tool loop (model, tool, model) is so common that LangGraph ships it.

```
from langgraph.prebuilt import create_react_agent
agent = create_react_agent(model, [add, multiply])
agent.invoke({"messages": [("user", "multiply 6 and 7")]})
```

**What does this mean?** The model decides which tool to call, the graph runs it and gives the result back, until the model answers. Use the prebuilt agent first; build your own graph when you need control."""
G['langgraph.agents.2'] = [dict(type='flow', nodes=['user','model','tool call?','run tool','answer'], hl=[2], caption='The loop repeats until the model stops asking for tools.')]
D['langgraph.agents.3'] = """`invoke` gives only the final state. `stream` yields results while the graph runs, so a screen can show progress.

| stream_mode | Each item |
|---|---|
| "updates" (default) | {node_name: its update} |
| "values" | the full state after each step |

**What does this mean?** Use updates to show which step is running, values to redraw the whole state."""
D['langgraph.memory.1'] = """Normally a graph forgets everything after a run. A **checkpointer** saves the state after every step. Give each conversation a **thread_id** and the graph continues where that thread stopped.

```
from langgraph.checkpoint.memory import MemorySaver
app = g.compile(checkpointer=MemorySaver())
cfg = {"configurable": {"thread_id": "sara"}}
app.invoke({"messages": [("user", "I am Sara")]}, cfg)
app.invoke({"messages": [("user", "Who am I?")]}, cfg)
```

**What does this mean?** The same thread_id continues the conversation; a new one starts fresh. MemorySaver lives in memory only and is lost when the app closes."""
D['langgraph.memory.2'] = """Some steps need a person: approve a payment, confirm an email. `interrupt(question)` pauses the graph and saves it. Later you **resume** with `Command(resume=answer)`.

```
from langgraph.types import interrupt, Command
def approve(state):
    ok = interrupt("Send the email?")
    return {"approved": ok}
app.invoke(Command(resume=True), cfg)
```

**What does this mean?** `interrupt` returns the answer when the graph is resumed. It needs a checkpointer so the paused state is saved."""
G['langgraph.memory.2'] = [dict(type='flow', nodes=['node runs','interrupt','saved, waiting','person resumes','node continues'], hl=[1,3], caption='A person answers between the pause and the resume.')]
D['langgraph.memory.3'] = """Another way to pause: compile with `interrupt_before=["node"]`. The graph stops before that node.

| While paused | Use |
|---|---|
| see what runs next | `get_state(cfg).next` |
| change the state | `update_state(cfg, {...})` |
| continue | `invoke(None, cfg)` |

**What does this mean?** You can inspect and correct the state before the risky step runs."""
D['langgraph.multi.1'] = """**Send** starts several runs of one node, each with its own input, and the reducer collects the results. It is **map-reduce**: split work, do it in parallel, combine.

```
def fan_out(state):
    return [Send("square", {"x": x}) for x in state["items"]]
```

Example: items [1, 2, 3] start three runs of `square`; a list reducer collects [1, 4, 9].

**What does this mean?** The number of runs is decided at run time, from the data."""
G['langgraph.multi.1'] = [dict(type='flow', nodes=['items [1,2,3]','square x3','collect [1,4,9]'], hl=[1], caption='Fan-out then combine.')]
D['langgraph.multi.2'] = """A compiled graph is a Runnable, so it can be a **node** of a bigger graph.

```
parent.add_node("research", research_app)
```

**What does this mean?** Split a large app into small, testable parts (a "research" graph, a "write" graph) and join them. Test each part alone first."""
D['langgraph.multi.3'] = """A node can decide the next step itself by returning `Command(update=..., goto="node")`: update the state and choose where to go in one return.

```
def supervisor(state):
    task = state["task"]
    return Command(update={"seen": True}, goto="math" if "+" in task else "text")
```

**What does this mean?** This is how a **supervisor** works: one node reads the task and sends it to a specialist node."""
G['langgraph.multi.3'] = [dict(type='flow', nodes=['task','supervisor','math or text specialist','answer'], hl=[1], caption='The supervisor routes with goto.')]
D['langsmith.trace.2'] = """When a traced function calls another traced function, the second run becomes a **child** of the first. The result is a **tree**.

```
@traceable(name="pipeline", client=ls)
def pipeline(q): return answer(retrieve(q))
```

| Run | Time |
|---|---|
| pipeline | 900 ms |
| retrieve (child) | 120 ms |
| answer (child) | 770 ms |

**What does this mean?** Read the tree to see which child is slow or failed. Here `answer` takes most of the time."""
G['langsmith.trace.2'] = [dict(type='stack', layers=['pipeline 900 ms','retrieve 120 ms','answer 770 ms'], hl=[2], caption='Children appear inside their parent run.')]
D['langsmith.trace.4'] = """A good trace answers "what went wrong and for whom".

| Helper | Use |
|---|---|
| tags | short labels for filtering ("prod", "v2") |
| metadata | a dict of facts (user id, model name, version) |

```
@traceable(name="risky", tags=["v2"], metadata={"user": "sara"}, client=ls)
```

**What does this mean?** If the function raises an error, the run records it, so you can filter failed runs of version v2 for one user."""
D['langsmith.eval.1'] = """Tracing shows what happened. **Evaluation** shows whether it is good. You need a **dataset**: a list of **examples**, each with inputs and the expected output.

```
dataset = [
  {"inputs": {"q": "2+2"}, "outputs": {"a": "4"}},
  {"inputs": {"q": "3+3"}, "outputs": {"a": "6"}},
]
```

**What does this mean?** Start with 10 to 20 realistic examples, including hard ones. A small honest dataset beats a large careless one."""
D['langsmith.eval.2'] = """An **evaluator** scores one answer. It gets the reference and the model output and returns a **score** (often 0 or 1) with a **key** (the metric name).

```
def exact_match(output, reference):
    return {"key": "exact", "score": int(output == reference)}
```

| Output | Reference | Score |
|---|---|---|
| "4" | "4" | 1 |
| "five" | "5" | 0 |

**What does this mean?** Exact match is strict. Other evaluators check keywords, format or length."""
D['langsmith.eval.3'] = """An **experiment** = run your app on every example, score each answer, and look at the average. Change the prompt or model, run again, compare.

| Version | Average score |
|---|---|
| prompt A | 0.70 |
| prompt B | 0.85 |

**What does this mean?** The numbers tell you whether a change helped, instead of guessing."""
G['langsmith.eval.3'] = [dict(type='flow', nodes=['dataset','run app','evaluator','average score'], hl=[3], caption='Run, score, average, compare.')]
D['langsmith.eval.4'] = """Traces also give **numbers**: how long each run took, how many tokens a model used.

With the local client, each run has `start_time` and `end_time`. Duration in milliseconds = (end - start) in seconds x 1000.

Example: start 10:00:00.000, end 10:00:00.450 gives 450 ms.

**What does this mean?** Sort runs by duration to find the slowest step; sum tokens to estimate cost."""
D['langsmith.cloud.1'] = """To send traces to the real cloud you need a free account, an **API key** and internet. Then you set environment variables and your existing code is traced with no other change.

```
LANGSMITH_TRACING=true
LANGSMITH_API_KEY=<your key>
LANGSMITH_PROJECT=my-app
```

**What does this mean?** NOT RUN in the app: it needs your key and internet. Keep the key in the environment, never in the code or in Git."""
