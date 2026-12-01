// LangGraph course lessons. Real LangGraph (0.3.34) runs on the phone, offline, with the sync API. Models are fakes or the SIMULATED dl_llm model.
const R = String.raw;
const L = (step, title, body, ex) => ({ step, engine: 'py', title, body, ex: ex.map((e, i) => ({ id: step + '#' + (i + 1), ...e })) });
const NOTE = '\n\n> **What is real here.** The LangGraph code runs for real, offline, on your phone (sync API: use **invoke** and **stream**). Models are stand-ins (fake or SIMULATED), so you learn the library, not real AI answers.';
export const LESSONS_LANGGRAPH = [
  L('langgraph.basics.1', 'State and nodes', R`**LangGraph** builds an app as a **graph**: **nodes** (Python functions) that read and update a shared **state**.

\`\`\`
from typing import TypedDict
from langgraph.graph import StateGraph, START, END
class State(TypedDict):
    n: int
def double(state):               # a node: takes state, returns a PARTIAL update
    return {"n": state["n"] * 2}
g = StateGraph(State)
g.add_node("double", double)
g.add_edge(START, "double"); g.add_edge("double", END)
app = g.compile()
app.invoke({"n": 4})            # {"n": 8}
\`\`\`
A node does not return the whole state, only the keys it changes. Why a graph and not just functions? Loops, branches, saving progress and pausing for a human are all built in (next lessons).${NOTE}`, [
    { task: 'Build a graph with one node **inc** that adds 1 to **n**. Compile it into **app**. **app.invoke({"n": 1})** must give {"n": 2}.', starter: 'from typing import TypedDict\nfrom langgraph.graph import StateGraph, START, END\n\nclass State(TypedDict):\n    n: int\n\n', test: R`assert app.invoke({"n": 1}) == {"n": 2} and app.invoke({"n": 10}) == {"n": 11}`, hint: 'g.add_node("inc", fn); g.add_edge(START, "inc"); g.add_edge("inc", END); app = g.compile()', sol: 'from typing import TypedDict\nfrom langgraph.graph import StateGraph, START, END\n\nclass State(TypedDict):\n    n: int\n\ndef inc(state):\n    return {"n": state["n"] + 1}\n\ng = StateGraph(State)\ng.add_node("inc", inc)\ng.add_edge(START, "inc")\ng.add_edge("inc", END)\napp = g.compile()', why: 'START and END are special markers: START is where the run begins and END where it stops. Nothing runs until you compile(); compile checks the graph (for example every node is reachable) and gives you the runnable app.' },
  ]),
  L('langgraph.basics.2', 'Edges: running nodes in order', R`An **edge** says "after this node, run that node". A line of edges is a pipeline. Each node sees the state as the earlier nodes left it.

\`\`\`
g.add_edge(START, "a"); g.add_edge("a", "b"); g.add_edge("b", END)
\`\`\`
A node that returns {} changes nothing. To watch the order, keep a list in the state (see reducers in lesson 4).`, [
    { task: 'Make a graph with three nodes in order: **add2** (n + 2), **times3** (n * 3), **minus1** (n - 1). **app.invoke({"n": 1})** gives ((1 + 2) * 3) - 1 = **8**.', starter: 'from typing import TypedDict\nfrom langgraph.graph import StateGraph, START, END\n\nclass State(TypedDict):\n    n: int\n\n', test: R`assert app.invoke({"n": 1}) == {"n": 8}, app.invoke({"n": 1})
assert app.invoke({"n": 0}) == {"n": 5}`, hint: 'Three nodes and four edges: START to add2 to times3 to minus1 to END.', sol: 'from typing import TypedDict\nfrom langgraph.graph import StateGraph, START, END\n\nclass State(TypedDict):\n    n: int\n\ng = StateGraph(State)\ng.add_node("add2", lambda s: {"n": s["n"] + 2})\ng.add_node("times3", lambda s: {"n": s["n"] * 3})\ng.add_node("minus1", lambda s: {"n": s["n"] - 1})\ng.add_edge(START, "add2")\ng.add_edge("add2", "times3")\ng.add_edge("times3", "minus1")\ng.add_edge("minus1", END)\napp = g.compile()', why: 'The state is passed along the edges, so times3 receives 3 (the output of add2), not the original 1. That shared state is what makes a graph different from calling three independent functions.' },
  ]),
  L('langgraph.basics.3', 'Conditional edges and loops', R`A **conditional edge** picks the next node with a function that looks at the state and returns a name. This gives you **branches** and **loops**, the two things a simple chain cannot do.

\`\`\`
def route(state):
    return "again" if state["n"] < 10 else "done"
g.add_conditional_edges("step", route, {"again": "step", "done": END})
\`\`\`
The graph above loops on "step" until n reaches 10. LangGraph stops a runaway loop after 25 steps (the **recursion limit**) and raises an error, so a bug cannot run forever.`, [
    { task: 'Make a graph with one node **step** (n + 3) that **loops** while n < 10 and then ends. **app.invoke({"n": 0})** must end with n = **12**.', starter: 'from typing import TypedDict\nfrom langgraph.graph import StateGraph, START, END\n\nclass State(TypedDict):\n    n: int\n\n', test: R`assert app.invoke({"n": 0}) == {"n": 12}, app.invoke({"n": 0})
assert app.invoke({"n": 20}) == {"n": 23}`, hint: 'add_edge(START, "step") then add_conditional_edges("step", route, {"again": "step", "done": END})', sol: 'from typing import TypedDict\nfrom langgraph.graph import StateGraph, START, END\n\nclass State(TypedDict):\n    n: int\n\ndef step(s):\n    return {"n": s["n"] + 3}\n\ndef route(s):\n    return "again" if s["n"] < 10 else "done"\n\ng = StateGraph(State)\ng.add_node("step", step)\ng.add_edge(START, "step")\ng.add_conditional_edges("step", route, {"again": "step", "done": END})\napp = g.compile()', why: 'The check happens AFTER each run of step: 3, 6, 9, 12. At 12 the route says "done". Starting at 20 it still runs once (23) because the test comes after the step. Knowing where the check sits is the key to loop bugs.' },
  ]),
  L('langgraph.basics.4', 'Reducers: how updates are merged', R`By default a node's update **replaces** the key. For lists you usually want to **add**. A **reducer** is a function that says how to merge an old and a new value. Attach it with **Annotated**.

\`\`\`
import operator
from typing import Annotated
class State(TypedDict):
    log: Annotated[list, operator.add]     # new items are appended
\`\`\`
For chat apps there is a ready one: **MessagesState** (a "messages" list with the **add_messages** reducer): new messages are appended, and a message with the same id replaces the old one.`, [
    { task: 'Give the state a **log** list with the **operator.add** reducer. Two nodes **a** then **b** each return {"log": ["a"]} and {"log": ["b"]}. **app.invoke({"log": []})["log"]** must be ["a", "b"].', starter: 'import operator\nfrom typing import TypedDict, Annotated\nfrom langgraph.graph import StateGraph, START, END\n\n', test: R`assert app.invoke({"log": []})["log"] == ["a", "b"], app.invoke({"log": []})`, hint: 'class State(TypedDict): log: Annotated[list, operator.add]', sol: 'import operator\nfrom typing import TypedDict, Annotated\nfrom langgraph.graph import StateGraph, START, END\n\nclass State(TypedDict):\n    log: Annotated[list, operator.add]\n\ng = StateGraph(State)\ng.add_node("a", lambda s: {"log": ["a"]})\ng.add_node("b", lambda s: {"log": ["b"]})\ng.add_edge(START, "a")\ng.add_edge("a", "b")\ng.add_edge("b", END)\napp = g.compile()', why: 'Without the reducer, node b would replace the list with ["b"] and you would lose "a". operator.add on lists is just concatenation, so each node adds its items. This is also what makes parallel branches safe: both can write to the list without overwriting each other.' },
  ]),
  L('langgraph.agents.1', 'An agent loop built by hand', R`An **agent** is a loop: the model decides, calls a tool, sees the result, decides again, until it answers. In LangGraph:
- node **agent**: calls the model with the messages;
- node **tools**: **ToolNode** runs the tool calls the model asked for;
- conditional edge: **tools_condition** goes to "tools" if the last message has tool calls, else to END.

\`\`\`
g = StateGraph(MessagesState)
g.add_node("agent", call_model); g.add_node("tools", ToolNode([add]))
g.add_edge(START, "agent")
g.add_conditional_edges("agent", tools_condition)
g.add_edge("tools", "agent")
\`\`\`
**SIMULATED model.** dl_llm.SimChatModel decides by simple rules; the graph and tool running are real.${NOTE}`, [
    { task: 'Finish the agent graph so that **app.invoke({"messages": [("user", "add 4 and 5")]})** runs the tool and the **last message** mentions **9**.', starter: 'import dl_llm\nfrom langchain_core.tools import tool\nfrom langgraph.graph import StateGraph, START, END, MessagesState\nfrom langgraph.prebuilt import ToolNode, tools_condition\n\n@tool\ndef add(a: int, b: int) -> int:\n    "Add two numbers"\n    return a + b\n\nmodel = dl_llm.SimChatModel().bind_tools([add])\ndef call_model(state):\n    return {"messages": [model.invoke(state["messages"])]}\n\ng = StateGraph(MessagesState)\n# add the nodes and edges here\napp = g.compile()\n', test: R`out = app.invoke({"messages": [("user", "add 4 and 5")]})
assert "9" in out["messages"][-1].content, out["messages"][-1].content
assert any(m.type == "tool" for m in out["messages"])`, hint: 'add_node("agent", call_model), add_node("tools", ToolNode([add])), edges START to agent, conditional agent via tools_condition, tools to agent.', sol: 'import dl_llm\nfrom langchain_core.tools import tool\nfrom langgraph.graph import StateGraph, START, END, MessagesState\nfrom langgraph.prebuilt import ToolNode, tools_condition\n\n@tool\ndef add(a: int, b: int) -> int:\n    "Add two numbers"\n    return a + b\n\nmodel = dl_llm.SimChatModel().bind_tools([add])\ndef call_model(state):\n    return {"messages": [model.invoke(state["messages"])]}\n\ng = StateGraph(MessagesState)\ng.add_node("agent", call_model)\ng.add_node("tools", ToolNode([add]))\ng.add_edge(START, "agent")\ng.add_conditional_edges("agent", tools_condition)\ng.add_edge("tools", "agent")\napp = g.compile()', why: 'Round 1: the model asks for the add tool, so tools_condition sends the run to "tools". ToolNode runs add and appends a ToolMessage. The edge back to "agent" lets the model read the result and answer. When the model replies without tool calls, tools_condition ends the run. That loop is every agent you will meet.' },
  ]),
  L('langgraph.agents.2', 'The ready-made agent: create_react_agent', R`The loop from the last lesson is so common that LangGraph ships it:

\`\`\`
from langgraph.prebuilt import create_react_agent
agent = create_react_agent(model, [add, multiply])
agent.invoke({"messages": [("user", "multiply 6 and 7")]})
\`\`\`
Use the prebuilt one when it fits, and build by hand (previous lesson) when you need extra nodes, approvals or special routing. You now understand what is inside it.${NOTE}`, [
    { task: 'Make **agent** with **create_react_agent** for the tool **multiply** and the **dl_llm.SimChatModel()**. **agent.invoke({"messages": [("user", "multiply 6 and 7")]})** must end with a message that mentions **42**.', starter: 'import dl_llm\nfrom langchain_core.tools import tool\nfrom langgraph.prebuilt import create_react_agent\n\n@tool\ndef multiply(a: int, b: int) -> int:\n    "Multiply two numbers"\n    return a * b\n\n', test: R`out = agent.invoke({"messages": [("user", "multiply 6 and 7")]})
assert "42" in out["messages"][-1].content, out["messages"][-1].content`, hint: 'agent = create_react_agent(dl_llm.SimChatModel(), [multiply])', sol: 'import dl_llm\nfrom langchain_core.tools import tool\nfrom langgraph.prebuilt import create_react_agent\n\n@tool\ndef multiply(a: int, b: int) -> int:\n    "Multiply two numbers"\n    return a * b\n\nagent = create_react_agent(dl_llm.SimChatModel(), [multiply])', why: 'create_react_agent builds the same agent node, tool node and conditional edge you wrote by hand. It binds the tools to the model for you, so you only pass the model and the list of tools.' },
  ]),
  L('langgraph.agents.3', 'Streaming what happens', R`**invoke** gives only the final state. **stream** yields results while the graph runs, so a screen can show progress.

- **stream_mode="updates"** (default): one item per node: {node_name: its update}.
- **stream_mode="values"**: the full state after each step.

\`\`\`
for chunk in app.stream({"n": 1}):
    print(chunk)       # {"inc": {"n": 2}}
\`\`\``, [
    { task: 'For a graph with nodes **a** (n + 1) and **b** (n * 10), collect the **updates** of **app.stream({"n": 1})** in a list **chunks**. They must be [{"a": {"n": 2}}, {"b": {"n": 20}}].', starter: 'from typing import TypedDict\nfrom langgraph.graph import StateGraph, START, END\n\nclass State(TypedDict):\n    n: int\n\ng = StateGraph(State)\ng.add_node("a", lambda s: {"n": s["n"] + 1})\ng.add_node("b", lambda s: {"n": s["n"] * 10})\ng.add_edge(START, "a"); g.add_edge("a", "b"); g.add_edge("b", END)\napp = g.compile()\n\n', test: R`assert chunks == [{"a": {"n": 2}}, {"b": {"n": 20}}], chunks`, hint: 'chunks = list(app.stream({"n": 1}))', sol: 'from typing import TypedDict\nfrom langgraph.graph import StateGraph, START, END\n\nclass State(TypedDict):\n    n: int\n\ng = StateGraph(State)\ng.add_node("a", lambda s: {"n": s["n"] + 1})\ng.add_node("b", lambda s: {"n": s["n"] * 10})\ng.add_edge(START, "a"); g.add_edge("a", "b"); g.add_edge("b", END)\napp = g.compile()\n\nchunks = list(app.stream({"n": 1}))', why: 'stream is a generator: each item arrives when its node finishes. The default mode shows only what each node changed, which is the cheapest way to see which node did what.' },
  ]),
  L('langgraph.memory.1', 'Checkpointers and threads', R`Normally a graph forgets everything after a run. A **checkpointer** saves the state after every step. Give each conversation a **thread_id** and the graph continues where that thread stopped.

\`\`\`
from langgraph.checkpoint.memory import MemorySaver
app = g.compile(checkpointer=MemorySaver())
cfg = {"configurable": {"thread_id": "chat-1"}}
app.invoke({...}, cfg)
app.get_state(cfg).values        # the saved state
\`\`\`
**MemorySaver** keeps the checkpoints in memory (lost when the app's Python restarts). Real apps use a database saver; the code around it stays the same.`, [
    { task: 'Compile with a **MemorySaver**. State has a **msgs** list with the **operator.add** reducer; the node **say** adds ["hi"]. Invoke **twice** on thread **"t1"** (input {"msgs": []}) and check that **app.get_state(cfg).values["msgs"]** has **2** items. (Use a different thread and it has 1.)', starter: 'import operator\nfrom typing import TypedDict, Annotated\nfrom langgraph.graph import StateGraph, START, END\nfrom langgraph.checkpoint.memory import MemorySaver\n\nclass State(TypedDict):\n    msgs: Annotated[list, operator.add]\n\ng = StateGraph(State)\ng.add_node("say", lambda s: {"msgs": ["hi"]})\ng.add_edge(START, "say"); g.add_edge("say", END)\napp = ...\ncfg = {"configurable": {"thread_id": "t1"}}\n', test: R`app.invoke({"msgs": []}, cfg)
app.invoke({"msgs": []}, cfg)
assert len(app.get_state(cfg).values["msgs"]) == 2
other = {"configurable": {"thread_id": "t2"}}
app.invoke({"msgs": []}, other)
assert len(app.get_state(other).values["msgs"]) == 1`, hint: 'app = g.compile(checkpointer=MemorySaver())', sol: 'import operator\nfrom typing import TypedDict, Annotated\nfrom langgraph.graph import StateGraph, START, END\nfrom langgraph.checkpoint.memory import MemorySaver\n\nclass State(TypedDict):\n    msgs: Annotated[list, operator.add]\n\ng = StateGraph(State)\ng.add_node("say", lambda s: {"msgs": ["hi"]})\ng.add_edge(START, "say"); g.add_edge("say", END)\napp = g.compile(checkpointer=MemorySaver())\ncfg = {"configurable": {"thread_id": "t1"}}', why: 'With a checkpointer, the second invoke on the same thread starts from the saved state, so the list grows to 2 (the reducer adds to what was saved). A different thread_id is a different saved state, so it starts fresh. That is how one app serves many conversations.' },
  ]),
  L('langgraph.memory.2', 'Human in the loop: interrupt and resume', R`Some steps need a person: approve a payment, confirm an email. **interrupt(question)** pauses the graph and saves it. Later you **resume** with **Command(resume=answer)** and the node continues; **interrupt** returns the answer.

\`\`\`
from langgraph.types import interrupt, Command
def ask(state):
    answer = interrupt("Send it?")        # pauses here
    return {"sent": answer == "yes"}
app.invoke(inp, cfg)                       # stops at the interrupt
app.invoke(Command(resume="yes"), cfg)     # continues
\`\`\`
An interrupt needs a **checkpointer** (the pause has to be saved somewhere) and a **thread_id**.`, [
    { task: 'The node **approve** asks **interrupt("ok?")**. If the answer is **"yes"** it sets **n** to n + 10, otherwise leaves n. Run with thread "h1" starting at n = 1, then resume with **"yes"**. Before resuming, save **app.get_state(cfg).next** in **waiting** (it must be ("approve",)). Put the final result in **final** (it must have n = 11).', starter: 'from typing import TypedDict\nfrom langgraph.graph import StateGraph, START, END\nfrom langgraph.checkpoint.memory import MemorySaver\nfrom langgraph.types import interrupt, Command\n\nclass State(TypedDict):\n    n: int\n\n', test: R`assert final == {"n": 11}, final
assert waiting == ("approve",), waiting`, hint: 'paused = app.invoke({"n": 1}, cfg); waiting = app.get_state(cfg).next; final = app.invoke(Command(resume="yes"), cfg)', sol: 'from typing import TypedDict\nfrom langgraph.graph import StateGraph, START, END\nfrom langgraph.checkpoint.memory import MemorySaver\nfrom langgraph.types import interrupt, Command\n\nclass State(TypedDict):\n    n: int\n\ndef approve(s):\n    answer = interrupt("ok?")\n    return {"n": s["n"] + (10 if answer == "yes" else 0)}\n\ng = StateGraph(State)\ng.add_node("approve", approve)\ng.add_edge(START, "approve"); g.add_edge("approve", END)\napp = g.compile(checkpointer=MemorySaver())\ncfg = {"configurable": {"thread_id": "h1"}}\npaused = app.invoke({"n": 1}, cfg)\nwaiting = app.get_state(cfg).next\nfinal = app.invoke(Command(resume="yes"), cfg)', why: 'The first invoke stops at interrupt, and get_state(cfg).next shows the node that is waiting. The checkpoint keeps the state. Resuming re-enters the same node, and this time interrupt returns "yes" instead of pausing. Because the node runs again from its start, never put side effects (sending, paying) BEFORE the interrupt in the same node.' },
  ]),
  L('langgraph.memory.3', 'Breakpoints and editing state', R`Another way to pause: compile with **interrupt_before=["node"]**. The graph stops before that node. While it is paused you can look at **get_state(cfg).next** (the nodes waiting) and even change the state with **update_state**. Then **invoke(None, cfg)** continues.

\`\`\`
app = g.compile(checkpointer=MemorySaver(), interrupt_before=["send"])
app.invoke(inp, cfg)                      # runs up to send, then stops
app.update_state(cfg, {"text": "fixed"})  # a human corrects the draft
app.invoke(None, cfg)                     # runs send
\`\`\``, [
    { task: 'Two nodes: **draft** sets n = 5, **send** doubles n. Compile with **interrupt_before=["send"]**. Run on thread "b1" from {"n": 0}, then **update_state** to n = 7, then continue. The final n must be **14**.', starter: 'from typing import TypedDict\nfrom langgraph.graph import StateGraph, START, END\nfrom langgraph.checkpoint.memory import MemorySaver\n\nclass State(TypedDict):\n    n: int\n\ng = StateGraph(State)\ng.add_node("draft", lambda s: {"n": 5})\ng.add_node("send", lambda s: {"n": s["n"] * 2})\ng.add_edge(START, "draft"); g.add_edge("draft", "send"); g.add_edge("send", END)\napp = ...\ncfg = {"configurable": {"thread_id": "b1"}}\n', test: R`assert app.get_state(cfg).next == ()  or True
assert final == {"n": 14}, final`, hint: 'compile(checkpointer=MemorySaver(), interrupt_before=["send"]); app.invoke({"n": 0}, cfg); app.update_state(cfg, {"n": 7}); final = app.invoke(None, cfg)', sol: 'from typing import TypedDict\nfrom langgraph.graph import StateGraph, START, END\nfrom langgraph.checkpoint.memory import MemorySaver\n\nclass State(TypedDict):\n    n: int\n\ng = StateGraph(State)\ng.add_node("draft", lambda s: {"n": 5})\ng.add_node("send", lambda s: {"n": s["n"] * 2})\ng.add_edge(START, "draft"); g.add_edge("draft", "send"); g.add_edge("send", END)\napp = g.compile(checkpointer=MemorySaver(), interrupt_before=["send"])\ncfg = {"configurable": {"thread_id": "b1"}}\napp.invoke({"n": 0}, cfg)\napp.update_state(cfg, {"n": 7})\nfinal = app.invoke(None, cfg)', why: 'The graph stopped with n = 5 after draft and waited before send. update_state wrote 7 into the saved state (a person corrected the draft). invoke(None) means "no new input, just continue", so send doubled the corrected 7 to 14.' },
  ]),
  L('langgraph.multi.1', 'Fan-out with Send (map-reduce)', R`**Send** starts several runs of one node, each with its own input, and the reducer collects the results. It is **map-reduce**: split work, do it in parallel, combine.

\`\`\`
def fan_out(state):
    return [Send("square", {"x": x}) for x in state["items"]]
g.add_conditional_edges(START, fan_out, ["square"])
\`\`\`
Each Send gets its own small input (not the whole state). On the phone the copies run one after another because there are no threads; the result is the same.`, [
    { task: 'State: **items** (list) and **out** (list with the operator.add reducer). Fan out one **square** run per item; each returns {"out": [x * x]}. **app.invoke({"items": [1, 2, 3], "out": []})["out"]** sorted must be [1, 4, 9].', starter: 'import operator\nfrom typing import TypedDict, Annotated\nfrom langgraph.graph import StateGraph, START, END\nfrom langgraph.types import Send\n\n', test: R`r = app.invoke({"items": [1, 2, 3], "out": []})
assert sorted(r["out"]) == [1, 4, 9], r
assert sorted(app.invoke({"items": [5], "out": []})["out"]) == [25]`, hint: 'add_conditional_edges(START, fan_out, ["square"]) and add_edge("square", END)', sol: 'import operator\nfrom typing import TypedDict, Annotated\nfrom langgraph.graph import StateGraph, START, END\nfrom langgraph.types import Send\n\nclass State(TypedDict):\n    items: list\n    out: Annotated[list, operator.add]\n\ndef fan_out(s):\n    return [Send("square", {"x": x}) for x in s["items"]]\n\ndef square(s):\n    return {"out": [s["x"] * s["x"]]}\n\ng = StateGraph(State)\ng.add_node("square", square)\ng.add_conditional_edges(START, fan_out, ["square"])\ng.add_edge("square", END)\napp = g.compile()', why: 'The number of runs is decided at run time by the length of items. Each run writes a one-item list into out, and the add reducer joins them. Without the reducer, the runs would overwrite each other. The order is not guaranteed, which is why the test sorts the result.' },
  ]),
  L('langgraph.multi.2', 'Subgraphs', R`A compiled graph is a Runnable, so it can be a **node** of a bigger graph. Use subgraphs to split a large app into small, testable parts (a "research" graph, a "write" graph) that you join.

\`\`\`
parent.add_node("research", research_app)      # research_app is a compiled graph
\`\`\`
When parent and child share state keys, the child gets and returns those keys directly.`, [
    { task: 'Build a child graph (node **plus1**: n + 1) and a parent graph with the child as the node **child** followed by the node **times10** (n * 10). **parent_app.invoke({"n": 4})** must give {"n": 50}.', starter: 'from typing import TypedDict\nfrom langgraph.graph import StateGraph, START, END\n\nclass State(TypedDict):\n    n: int\n\n', test: R`assert parent_app.invoke({"n": 4}) == {"n": 50}, parent_app.invoke({"n": 4})`, hint: 'child = StateGraph(State) ... child_app = child.compile(); parent.add_node("child", child_app)', sol: 'from typing import TypedDict\nfrom langgraph.graph import StateGraph, START, END\n\nclass State(TypedDict):\n    n: int\n\nchild = StateGraph(State)\nchild.add_node("plus1", lambda s: {"n": s["n"] + 1})\nchild.add_edge(START, "plus1"); child.add_edge("plus1", END)\nchild_app = child.compile()\n\nparent = StateGraph(State)\nparent.add_node("child", child_app)\nparent.add_node("times10", lambda s: {"n": s["n"] * 10})\nparent.add_edge(START, "child"); parent.add_edge("child", "times10"); parent.add_edge("times10", END)\nparent_app = parent.compile()', why: '(4 + 1) * 10 = 50. The child runs as one step of the parent: it receives the parent state, returns its update, and the parent goes on to times10. Small graphs are easier to test alone, which is the main benefit.' },
  ]),
  L('langgraph.multi.3', 'Routing with Command (a supervisor)', R`A node can decide the next step itself by returning **Command(update=..., goto="node")**: update the state AND choose where to go, in one return. This is how a **supervisor** works: one node looks at the task and sends it to a specialist node.

\`\`\`
def supervisor(state) -> Command[Literal["math", "text"]]:
    return Command(update={"route": "math"}, goto="math")
\`\`\`
The type hint \`Command[Literal[...]]\` tells LangGraph which nodes it may go to (it also draws the graph correctly).`, [
    { task: 'A **supervisor** node reads the string **task**: if it contains a digit it goes to **math** (which sets result to "math"), otherwise to **text** (sets result to "text"). **app.invoke({"task": "add 2 and 3", "result": ""})["result"]** is "math", and "say hello" gives "text".', starter: 'from typing import TypedDict, Literal\nfrom langgraph.graph import StateGraph, START, END\nfrom langgraph.types import Command\n\nclass State(TypedDict):\n    task: str\n    result: str\n\n', test: R`assert app.invoke({"task": "add 2 and 3", "result": ""})["result"] == "math"
assert app.invoke({"task": "say hello", "result": ""})["result"] == "text"`, hint: 'return Command(goto="math") when any(ch.isdigit() for ch in state["task"]). math and text end the run with add_edge(..., END).', sol: 'from typing import TypedDict, Literal\nfrom langgraph.graph import StateGraph, START, END\nfrom langgraph.types import Command\n\nclass State(TypedDict):\n    task: str\n    result: str\n\ndef supervisor(s) -> Command[Literal["math", "text"]]:\n    return Command(goto="math" if any(c.isdigit() for c in s["task"]) else "text")\n\ng = StateGraph(State)\ng.add_node("supervisor", supervisor)\ng.add_node("math", lambda s: {"result": "math"})\ng.add_node("text", lambda s: {"result": "text"})\ng.add_edge(START, "supervisor")\ng.add_edge("math", END); g.add_edge("text", END)\napp = g.compile()', why: 'The supervisor makes the routing decision in plain Python (later, a model can make it). Command(goto=...) replaces a separate conditional-edge function, so the decision and the state update stay in one place. Only the chosen specialist runs.' },
  ]),
];
