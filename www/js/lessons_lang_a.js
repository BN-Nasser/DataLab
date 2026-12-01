// LangChain course lessons. Real LangChain (langchain-core 0.3.45) runs on the phone, offline. The "models" are fakes or the SIMULATED dl_llm model: there is no real AI and no internet.
const R = String.raw;
const L = (step, title, body, ex) => ({ step, engine: 'py', title, body, ex: ex.map((e, i) => ({ id: step + '#' + (i + 1), ...e })) });
const NOTE = '\n\n> **What is real here.** The LangChain code you write runs for real, offline, on your phone. The language model is a stand-in (a fake model that returns text you choose, or the built-in SIMULATED model). So you learn the real library, but you do not get real AI answers. A real provider can be plugged in later from Settings.';
export const LESSONS_LANGCHAIN = [
  L('langchain.start.1', 'What LangChain is', R`**LangChain** is a library that connects the pieces of an AI app: a **model**, a **prompt**, a **parser**, **tools**, **memory** and **retrieval**. Every piece is a **Runnable**: it has the same methods (**invoke**, **batch**, **stream**), so any piece can be joined to any other.

Why it matters: models change every month, but your app logic (prompt, parse, call a tool, retrieve) stays. LangChain keeps those parts separate so you can swap a model in one line.

\`\`\`
from langchain_core.language_models.fake_chat_models import FakeListChatModel
model = FakeListChatModel(responses=["Hello!"])
print(model.invoke("Hi").content)
\`\`\`
**FakeListChatModel** answers with the next text from the list. It is how we test chains with no key and no internet.${NOTE}`, [
    { task: 'Create a **FakeListChatModel** that answers **"Paris"**. Call **invoke** with the text **"Capital of France?"** and store the reply text (a string) in **answer**.', starter: 'from langchain_core.language_models.fake_chat_models import FakeListChatModel\n\n', test: R`assert answer == "Paris", answer`, hint: 'reply = model.invoke("..."); the text is reply.content.', sol: 'from langchain_core.language_models.fake_chat_models import FakeListChatModel\n\nmodel = FakeListChatModel(responses=["Paris"])\nanswer = model.invoke("Capital of France?").content', why: 'invoke returns a message object, not a plain string. The text is in its .content attribute. That is why every chain later ends with a parser: it turns the message into the plain value you want.' },
  ]),
  L('langchain.start.2', 'Messages and roles', R`Chat models take a list of **messages**. Each has a **role**:
- **SystemMessage**: rules for the model ("answer in one line").
- **HumanMessage**: what the user says.
- **AIMessage**: what the model said (the reply, and old replies in a conversation).
- **ToolMessage**: the result of a tool (later lessons).

A plain string passed to invoke is turned into one HumanMessage.

\`\`\`
from langchain_core.messages import SystemMessage, HumanMessage
msgs = [SystemMessage("Be brief"), HumanMessage("What is SQL?")]
\`\`\``, [
    { task: 'Build a list **msgs** with a **SystemMessage** "You are terse" and a **HumanMessage** "hi". Call a FakeListChatModel (responses ["yo"]) with it and store the reply in **reply**.', starter: 'from langchain_core.messages import SystemMessage, HumanMessage\nfrom langchain_core.language_models.fake_chat_models import FakeListChatModel\n\n', test: R`from langchain_core.messages import AIMessage
assert [type(m).__name__ for m in msgs] == ["SystemMessage", "HumanMessage"]
assert isinstance(reply, AIMessage) and reply.content == "yo"`, hint: 'model.invoke(msgs) returns an AIMessage.', sol: 'from langchain_core.messages import SystemMessage, HumanMessage\nfrom langchain_core.language_models.fake_chat_models import FakeListChatModel\n\nmsgs = [SystemMessage("You are terse"), HumanMessage("hi")]\nreply = FakeListChatModel(responses=["yo"]).invoke(msgs)', why: 'The model reads the list in order. The reply is itself a message (AIMessage), so you can append it to the list and call the model again, which is exactly how a conversation works.' },
  ]),
  L('langchain.start.3', 'Prompt templates', R`A **prompt template** is a string with holes. You fill the holes later, so the same prompt works for many inputs.

\`\`\`
from langchain_core.prompts import PromptTemplate, ChatPromptTemplate
p = PromptTemplate.from_template("Explain {topic} in one line.")
p.format(topic="SQL")            # plain string
chat = ChatPromptTemplate.from_messages([("system", "You are {role}"), ("human", "{q}")])
chat.invoke({"role": "a tutor", "q": "Hi"})   # a prompt value with 2 messages
\`\`\`
A missing variable raises an error immediately, which is much better than a silent wrong prompt.`, [
    { task: 'Make a **PromptTemplate** with the text **"Explain {topic} in one line."** in **p**, and put the formatted text for topic SQL in **text**.', starter: 'from langchain_core.prompts import PromptTemplate\n\n', test: R`assert text == "Explain SQL in one line.", text`, hint: 'p = PromptTemplate.from_template(...); text = p.format(topic="SQL")', sol: 'from langchain_core.prompts import PromptTemplate\n\np = PromptTemplate.from_template("Explain {topic} in one line.")\ntext = p.format(topic="SQL")', why: 'from_template finds the {topic} hole by itself, and format fills it. Keeping the template separate from the data is what lets you test and reuse prompts.' },
    { task: 'Make a **ChatPromptTemplate** with a system message **"You are {role}"** and a human message **"{q}"**. Put the list of messages for role "a tutor" and q "Hi" in **msgs** (use invoke(...).to_messages()).', starter: 'from langchain_core.prompts import ChatPromptTemplate\n\n', test: R`assert len(msgs) == 2
assert msgs[0].content == "You are a tutor" and msgs[1].content == "Hi"
assert msgs[0].type == "system" and msgs[1].type == "human"`, hint: 'ChatPromptTemplate.from_messages([("system", ...), ("human", ...)])', sol: 'from langchain_core.prompts import ChatPromptTemplate\n\nchat = ChatPromptTemplate.from_messages([("system", "You are {role}"), ("human", "{q}")])\nmsgs = chat.invoke({"role": "a tutor", "q": "Hi"}).to_messages()', why: 'A chat prompt is a list of message templates. Calling invoke with a dict fills every hole and gives a prompt value; to_messages() turns it into the real message list a chat model accepts.' },
  ]),
  L('langchain.start.4', 'Output parsers', R`Models return messages. An **output parser** turns the message into the value your code needs.
- **StrOutputParser**: message to plain string.
- **CommaSeparatedListOutputParser**: "a, b, c" to ["a", "b", "c"].
- **JsonOutputParser**: JSON text to a dict.

A parser is a Runnable too, so it goes at the end of a chain with the pipe: \`prompt | model | parser\` (next module).`, [
    { task: 'Use **StrOutputParser** to turn the **AIMessage("ok")** into the string **s**.', starter: 'from langchain_core.messages import AIMessage\nfrom langchain_core.output_parsers import StrOutputParser\n\n', test: R`assert s == "ok" and isinstance(s, str)`, hint: 'StrOutputParser().invoke(message)', sol: 'from langchain_core.messages import AIMessage\nfrom langchain_core.output_parsers import StrOutputParser\n\ns = StrOutputParser().invoke(AIMessage("ok"))', why: 'The parser is a Runnable, so you call it with invoke like everything else. It reads message.content and returns it as a plain string.' },
    { task: 'A fake model answers **"red, green, blue"**. Use **CommaSeparatedListOutputParser** to get the list **colors**.', starter: 'from langchain_core.language_models.fake_chat_models import FakeListChatModel\nfrom langchain_core.output_parsers import CommaSeparatedListOutputParser\n\n', test: R`assert colors == ["red", "green", "blue"], colors`, hint: 'parser.invoke(model.invoke("colors?"))', sol: 'from langchain_core.language_models.fake_chat_models import FakeListChatModel\nfrom langchain_core.output_parsers import CommaSeparatedListOutputParser\n\nmodel = FakeListChatModel(responses=["red, green, blue"])\ncolors = CommaSeparatedListOutputParser().invoke(model.invoke("colors?"))', why: 'Models only produce text. The parser splits on commas and trims spaces, so the rest of your code gets a real Python list instead of a string it has to cut apart itself.' },
  ]),
  L('langchain.lcel.1', 'The pipe operator (LCEL)', R`**LCEL** (LangChain Expression Language) joins Runnables with the pipe **|**, like a Linux pipe.

\`\`\`
chain = prompt | model | parser
chain.invoke({"topic": "SQL"})
\`\`\`
The output of each step is the input of the next: the dict fills the prompt, the prompt value goes to the model, the message goes to the parser. The result is itself a Runnable, so a chain can be a step in a bigger chain.${NOTE}`, [
    { task: 'Build **chain = prompt | model | parser** with the prompt **"Say {word}"**, a FakeListChatModel (responses ["Done"]) and **StrOutputParser**. Put **chain.invoke({"word": "hi"})** in **out**.', starter: 'from langchain_core.prompts import PromptTemplate\nfrom langchain_core.language_models.fake_chat_models import FakeListChatModel\nfrom langchain_core.output_parsers import StrOutputParser\n\n', test: R`assert out == "Done", out
assert hasattr(chain, "invoke") and hasattr(chain, "batch")`, hint: 'chain = PromptTemplate.from_template("Say {word}") | FakeListChatModel(responses=["Done"]) | StrOutputParser()', sol: 'from langchain_core.prompts import PromptTemplate\nfrom langchain_core.language_models.fake_chat_models import FakeListChatModel\nfrom langchain_core.output_parsers import StrOutputParser\n\nchain = PromptTemplate.from_template("Say {word}") | FakeListChatModel(responses=["Done"]) | StrOutputParser()\nout = chain.invoke({"word": "hi"})', why: 'Each | creates a RunnableSequence that passes one output to the next input. The dict fills the template, the template becomes messages, the model returns an AIMessage and the parser makes it a string. Because the whole chain is again a Runnable, you can call invoke, batch or stream on it.' },
  ]),
  L('langchain.lcel.2', 'RunnableLambda and RunnablePassthrough', R`Your own Python function can be a step: wrap it in **RunnableLambda**. **RunnablePassthrough** sends its input on unchanged (handy to keep the original value next to a computed one).

\`\`\`
from langchain_core.runnables import RunnableLambda
shout = RunnableLambda(lambda s: s.upper())
(StrOutputParser() | shout).invoke(AIMessage("hi"))   # "HI"
\`\`\`
A plain function placed next to a Runnable with | is wrapped automatically, but writing RunnableLambda makes the intent clear.`, [
    { task: 'Make **chain** that takes a number, adds 1 with a RunnableLambda, then doubles it with another. **chain.invoke(3)** must give **8**.', starter: 'from langchain_core.runnables import RunnableLambda\n\n', test: R`assert chain.invoke(3) == 8 and chain.invoke(0) == 2`, hint: 'RunnableLambda(lambda x: x + 1) | RunnableLambda(lambda x: x * 2)', sol: 'from langchain_core.runnables import RunnableLambda\n\nchain = RunnableLambda(lambda x: x + 1) | RunnableLambda(lambda x: x * 2)', why: '(3 + 1) * 2 = 8. The order of the pipe is the order of the work. Any plain function can join a chain, so you can add cleaning or logging steps without special code.' },
  ]),
  L('langchain.lcel.3', 'Parallel and branching', R`**RunnableParallel** runs several Runnables on the same input and returns a dict. (On the phone they run one after another, because Python in the app has no threads; the result is the same.)

\`\`\`
from langchain_core.runnables import RunnableParallel, RunnablePassthrough
RunnableParallel(original=RunnablePassthrough(), size=RunnableLambda(len)).invoke("abc")
# {"original": "abc", "size": 3}
\`\`\`
**RunnableBranch** chooses a route: pairs of (condition, runnable) and a default last.`, [
    { task: 'Make **chain** that takes a string and returns a dict with **"upper"** (the string in upper case) and **"n"** (its length). **chain.invoke("abc")** gives {"upper": "ABC", "n": 3}.', starter: 'from langchain_core.runnables import RunnableParallel, RunnableLambda\n\n', test: R`assert chain.invoke("abc") == {"upper": "ABC", "n": 3}`, hint: 'RunnableParallel(upper=RunnableLambda(...), n=RunnableLambda(len))', sol: 'from langchain_core.runnables import RunnableParallel, RunnableLambda\n\nchain = RunnableParallel(upper=RunnableLambda(lambda s: s.upper()), n=RunnableLambda(len))', why: 'Each keyword becomes a key in the output dict, and every branch receives the same input. This is how a RAG chain feeds both the question and the retrieved context into one prompt.' },
    { task: 'Make **route** with **RunnableBranch**: if the number is above 0 return **"positive"**, otherwise **"not positive"**.', starter: 'from langchain_core.runnables import RunnableBranch\n\n', test: R`assert route.invoke(5) == "positive" and route.invoke(-2) == "not positive" and route.invoke(0) == "not positive"`, hint: 'RunnableBranch((lambda x: x > 0, lambda x: "positive"), lambda x: "not positive")', sol: 'from langchain_core.runnables import RunnableBranch\n\nroute = RunnableBranch((lambda x: x > 0, lambda x: "positive"), lambda x: "not positive")', why: 'RunnableBranch tests the conditions in order and runs the first match. The last argument has no condition, so it is the default when nothing matched. Always give a default, or an unmatched input has nowhere to go.' },
  ]),
  L('langchain.lcel.4', 'Batch and stream', R`Every Runnable also has:
- **batch([inputs])**: run many inputs, get a list back (same order).
- **stream(input)**: yield the answer in pieces as they are made. A real model sends words as it thinks; a fake model sends the whole text.

\`\`\`
chain.batch([{"x": 1}, {"x": 2}])
for piece in chain.stream({"x": 1}):
    print(piece, end="")
\`\`\`
You wrote the chain once; batch and stream come for free.`, [
    { task: 'With a chain using a FakeListChatModel (responses ["A", "B", "C"]) and StrOutputParser (no prompt, text input), call **batch** on **["q1", "q2", "q3"]** and put the result in **out**.', starter: 'from langchain_core.language_models.fake_chat_models import FakeListChatModel\nfrom langchain_core.output_parsers import StrOutputParser\n\n', test: R`assert out == ["A", "B", "C"], out`, hint: 'chain = FakeListChatModel(responses=[...]) | StrOutputParser(); out = chain.batch([...])', sol: 'from langchain_core.language_models.fake_chat_models import FakeListChatModel\nfrom langchain_core.output_parsers import StrOutputParser\n\nchain = FakeListChatModel(responses=["A", "B", "C"]) | StrOutputParser()\nout = chain.batch(["q1", "q2", "q3"])', why: 'batch calls the chain once per input and keeps the order, so output i belongs to input i. The fake model hands out its responses in turn, which makes the order visible in the test.' },
  ]),
  L('langchain.lcel.5', 'Retries and fallbacks', R`Real systems fail: a model is busy, a key is out of quota. Two tools:
- **with_retry(stop_after_attempt=3)**: try again.
- **with_fallbacks([other])**: if this fails, use the other Runnable.

This is the same idea DataLab uses for your API keys: try key 1, then key 2, then the offline model.

\`\`\`
safe = main.with_fallbacks([backup])
\`\`\``, [
    { task: 'Make **safe**: a Runnable that **fails** with ZeroDivisionError (use RunnableLambda(lambda x: 1 / 0)) with a **fallback** RunnableLambda that returns **"backup"**. **safe.invoke(1)** must give "backup".', starter: 'from langchain_core.runnables import RunnableLambda\n\n', test: R`assert safe.invoke(1) == "backup"`, hint: 'RunnableLambda(lambda x: 1 / 0).with_fallbacks([RunnableLambda(lambda x: "backup")])', sol: 'from langchain_core.runnables import RunnableLambda\n\nsafe = RunnableLambda(lambda x: 1 / 0).with_fallbacks([RunnableLambda(lambda x: "backup")])', why: 'The first Runnable raises, so LangChain runs the fallbacks in order and returns the first one that works. The caller never sees the error. If every fallback fails, the last error is raised.' },
  ]),
  L('langchain.tools.1', 'Structured output with Pydantic', R`Often you want a **typed object**, not text. Describe it with a **Pydantic** class and call **with_structured_output**. LangChain asks the model for that shape and parses the answer.

\`\`\`
from pydantic import BaseModel
class Person(BaseModel):
    name: str
    age: int
structured = model.with_structured_output(Person)
structured.invoke("Person named Ali age 30")   # Person(name="Ali", age=30)
\`\`\`
**SIMULATED.** Here the model is dl_llm.SimChatModel, a small rule engine that picks the values out of your text. A real model would understand much more free text; the LangChain code is the same.${NOTE}`, [
    { task: 'Define **class Person(BaseModel)** with **name: str** and **age: int**. Use **dl_llm.SimChatModel().with_structured_output(Person)** on the text **"Person named Ali age 30"** and store the result in **p**.', starter: 'import dl_llm\nfrom pydantic import BaseModel\n\n', test: R`assert isinstance(p, Person) and p.name == "Ali" and p.age == 30, p`, hint: 'structured = dl_llm.SimChatModel().with_structured_output(Person); p = structured.invoke(text)', sol: 'import dl_llm\nfrom pydantic import BaseModel\n\nclass Person(BaseModel):\n    name: str\n    age: int\n\nstructured = dl_llm.SimChatModel().with_structured_output(Person)\np = structured.invoke("Person named Ali age 30")', why: 'with_structured_output turns your class into a tool schema, asks the model to "call" it, and validates the result with Pydantic. You get a real Person object with a number in age, not a string, so the rest of your program can trust it.' },
  ]),
  L('langchain.tools.2', 'Defining tools', R`A **tool** is a Python function a model may ask you to run. The **@tool** decorator reads the function name, the **docstring** and the **type hints** and builds the schema the model sees.

\`\`\`
from langchain_core.tools import tool
@tool
def multiply(a: int, b: int) -> int:
    "Multiply two numbers"
    return a * b
multiply.invoke({"a": 3, "b": 4})   # 12
\`\`\`
The docstring is the description the model reads to decide when to use the tool, so write it for the model.`, [
    { task: 'Write a tool **add_tax(price: float, rate: float) -> float** with a docstring. It returns price * (1 + rate). Check: **add_tax.invoke({"price": 100, "rate": 0.2})** is 120.', starter: 'from langchain_core.tools import tool\n\n', test: R`assert add_tax.name == "add_tax"
assert abs(add_tax.invoke({"price": 100, "rate": 0.2}) - 120) < 1e-9
assert set(add_tax.args) == {"price", "rate"}
assert add_tax.description`, hint: 'Decorate with @tool and add a docstring line right under def.', sol: 'from langchain_core.tools import tool\n\n@tool\ndef add_tax(price: float, rate: float) -> float:\n    "Add tax to a price"\n    return price * (1 + rate)', why: 'The tool object keeps the function name, the typed arguments (.args) and the docstring (.description). Those three things are exactly what a model gets to decide when and how to call it. A tool without a docstring is invisible to a model.' },
  ]),
  L('langchain.tools.3', 'Tool calling', R`A model cannot run code. With **bind_tools** you tell it which tools exist; it answers with a **tool call** (a name and arguments). **You** run the tool and send back a **ToolMessage**.

\`\`\`
model = dl_llm.SimChatModel().bind_tools([multiply])
ai = model.invoke("multiply 6 and 7")
ai.tool_calls      # [{"name": "multiply", "args": {"a": 6, "b": 7}, "id": ...}]
\`\`\`
The loop is: model asks, you run, you answer with the result, model writes the final text. LangGraph automates this loop (next course).

**SIMULATED.** The SimChatModel picks the tool by matching words and takes the numbers from your text.${NOTE}`, [
    { task: 'Bind your **multiply** tool to **dl_llm.SimChatModel()**, ask **"multiply 6 and 7"**, and put the first tool call in **call**. Then run the tool with the call arguments and put the number in **result**.', starter: 'import dl_llm\nfrom langchain_core.tools import tool\n\n@tool\ndef multiply(a: int, b: int) -> int:\n    "Multiply two numbers"\n    return a * b\n\n', test: R`assert call["name"] == "multiply" and call["args"] == {"a": 6, "b": 7}, call
assert result == 42`, hint: 'ai = model.invoke(...); call = ai.tool_calls[0]; result = multiply.invoke(call["args"])', sol: 'import dl_llm\nfrom langchain_core.tools import tool\n\n@tool\ndef multiply(a: int, b: int) -> int:\n    "Multiply two numbers"\n    return a * b\n\nmodel = dl_llm.SimChatModel().bind_tools([multiply])\nai = model.invoke("multiply 6 and 7")\ncall = ai.tool_calls[0]\nresult = multiply.invoke(call["args"])', why: 'The model only names the tool and the arguments. Your code is the one that executes it. That is the safety design of tool calling: the model never runs anything itself, so you decide what is allowed.' },
  ]),
  L('langchain.rag.1', 'Documents and chunking', R`**RAG** (retrieval-augmented generation) = find the right text first, then let the model answer from it. Step one is cutting long text into **chunks** small enough to search.

A **Document** has **page_content** (text) and **metadata** (a dict: source, page...). Chunks usually **overlap** a little so a sentence cut at the edge is not lost.

\`\`\`
from langchain_core.documents import Document
Document(page_content="Cairo is on the Nile.", metadata={"source": "geo.txt"})
\`\`\`
LangChain has ready splitters in a separate package. Here you write the idea yourself in plain Python, which is the best way to understand it.`, [
    { task: 'Write **chunk(text, size, overlap)** that returns a list of strings: each up to **size** characters, and each new chunk starts **size - overlap** characters after the previous one. Stop when a chunk reaches the end of the text.', starter: 'def chunk(text, size, overlap):\n    ...\n', test: R`assert chunk("abcdefghij", 4, 1) == ["abcd", "defg", "ghij"], chunk("abcdefghij", 4, 1)
assert chunk("abc", 10, 2) == ["abc"]
assert chunk("", 5, 1) == []
assert all(len(c) <= 4 for c in chunk("x" * 50, 4, 1))`, hint: 'step = size - overlap; for start in range(0, len(text), step): take text[start:start+size]; stop after the chunk that reaches len(text).', sol: 'def chunk(text, size, overlap):\n    out = []\n    step = size - overlap\n    for start in range(0, len(text), step):\n        out.append(text[start:start + size])\n        if start + size >= len(text):\n            break\n    return out', why: 'Moving by size - overlap makes neighbouring chunks share a few characters. The break stops us from adding a last tiny chunk that is already fully inside the previous one. Choosing size and overlap is the main tuning knob of a RAG system.' },
  ]),
  L('langchain.rag.2', 'Embeddings and a vector store', R`An **embedding** turns text into a list of numbers so that similar texts get similar numbers. A **vector store** keeps documents with their vectors and finds the closest ones to a question: **similarity_search(query, k)**.

Real embeddings come from a model. For offline learning, DataLab gives you **dl_llm.embed(text)**, a simple word-based vector: texts that share words are close. It is not meaning-aware (SIMULATED), but the LangChain code around it is real.

\`\`\`
from langchain_core.embeddings import Embeddings
class WordEmbeddings(Embeddings):
    def embed_documents(self, texts): return [dl_llm.embed(t) for t in texts]
    def embed_query(self, text): return dl_llm.embed(text)
\`\`\`${NOTE}`, [
    { task: 'Write **class WordEmbeddings(Embeddings)** with embed_documents and embed_query (use dl_llm.embed). Build an **InMemoryVectorStore** from it, add the 3 documents given, and put the text of the best match for **"Which river is in Cairo?"** in **best**.', starter: 'import dl_llm\nfrom langchain_core.embeddings import Embeddings\nfrom langchain_core.vectorstores import InMemoryVectorStore\nfrom langchain_core.documents import Document\n\ndocs = [Document(page_content="Cairo is on the Nile river."), Document(page_content="Python is a programming language."), Document(page_content="SQL queries databases.")]\n\n', test: R`assert "Nile" in best, best`, hint: 'store = InMemoryVectorStore(WordEmbeddings()); store.add_documents(docs); store.similarity_search(q, k=1)[0].page_content', sol: 'import dl_llm\nfrom langchain_core.embeddings import Embeddings\nfrom langchain_core.vectorstores import InMemoryVectorStore\nfrom langchain_core.documents import Document\n\ndocs = [Document(page_content="Cairo is on the Nile river."), Document(page_content="Python is a programming language."), Document(page_content="SQL queries databases.")]\n\nclass WordEmbeddings(Embeddings):\n    def embed_documents(self, texts):\n        return [dl_llm.embed(t) for t in texts]\n    def embed_query(self, text):\n        return dl_llm.embed(text)\n\nstore = InMemoryVectorStore(WordEmbeddings())\nstore.add_documents(docs)\nbest = store.similarity_search("Which river is in Cairo?", k=1)[0].page_content', why: 'The store embeds every document once and the question at search time, then returns the documents whose vectors are closest. Here "river" and "Cairo" appear in the first document, so it wins. A real embedding model would also match different words with the same meaning.' },
  ]),
  L('langchain.rag.3', 'A RAG chain', R`Put it together: **retrieve**, **format the context**, **prompt**, **model**, **parse**.

\`\`\`
retriever = store.as_retriever(search_kwargs={"k": 1})
chain = ({"context": retriever | format_docs, "question": RunnablePassthrough()}
         | prompt | model | StrOutputParser())
\`\`\`
The dict at the start is a RunnableParallel: the question goes to the retriever and, unchanged, to the prompt.

**SIMULATED.** dl_llm.SimChatModel answers by picking the sentence of the "Context:" that best matches the question. A real model would write a fuller answer, but the chain is the same.${NOTE}`, [
    { task: 'Complete the RAG chain. Fill in **chain** so that **chain.invoke("Which river is in Cairo?")** returns a text that mentions the **Nile**.', starter: 'import dl_llm\nfrom langchain_core.embeddings import Embeddings\nfrom langchain_core.vectorstores import InMemoryVectorStore\nfrom langchain_core.documents import Document\nfrom langchain_core.prompts import ChatPromptTemplate\nfrom langchain_core.output_parsers import StrOutputParser\nfrom langchain_core.runnables import RunnablePassthrough\n\nclass WordEmbeddings(Embeddings):\n    def embed_documents(self, texts): return [dl_llm.embed(t) for t in texts]\n    def embed_query(self, text): return dl_llm.embed(text)\n\nstore = InMemoryVectorStore(WordEmbeddings())\nstore.add_documents([Document(page_content="Cairo is on the Nile river."), Document(page_content="Python is a programming language."), Document(page_content="SQL queries databases.")])\nretriever = store.as_retriever(search_kwargs={"k": 1})\nformat_docs = lambda docs: "\\n".join(d.page_content for d in docs)\nprompt = ChatPromptTemplate.from_messages([("system", "Answer using Context: {context}"), ("human", "{question}")])\nmodel = dl_llm.SimChatModel()\n\nchain = ...\n', test: R`out = chain.invoke("Which river is in Cairo?")
assert "Nile" in out, out
assert "programming" not in out`, hint: '{"context": retriever | format_docs, "question": RunnablePassthrough()} | prompt | model | StrOutputParser()', sol: 'import dl_llm\nfrom langchain_core.embeddings import Embeddings\nfrom langchain_core.vectorstores import InMemoryVectorStore\nfrom langchain_core.documents import Document\nfrom langchain_core.prompts import ChatPromptTemplate\nfrom langchain_core.output_parsers import StrOutputParser\nfrom langchain_core.runnables import RunnablePassthrough\n\nclass WordEmbeddings(Embeddings):\n    def embed_documents(self, texts): return [dl_llm.embed(t) for t in texts]\n    def embed_query(self, text): return dl_llm.embed(text)\n\nstore = InMemoryVectorStore(WordEmbeddings())\nstore.add_documents([Document(page_content="Cairo is on the Nile river."), Document(page_content="Python is a programming language."), Document(page_content="SQL queries databases.")])\nretriever = store.as_retriever(search_kwargs={"k": 1})\nformat_docs = lambda docs: "\\n".join(d.page_content for d in docs)\nprompt = ChatPromptTemplate.from_messages([("system", "Answer using Context: {context}"), ("human", "{question}")])\nmodel = dl_llm.SimChatModel()\n\nchain = {"context": retriever | format_docs, "question": RunnablePassthrough()} | prompt | model | StrOutputParser()', why: 'The dict at the front runs two things on the same question: the retriever finds the best chunk (then format_docs makes it text) and RunnablePassthrough keeps the question. The prompt gets both as "context" and "question". The model is told to answer from the context, which is what keeps RAG answers grounded in your documents.' },
  ]),
  L('langchain.mem.1', 'Chat history', R`A model remembers nothing between calls. **Memory** means you send the earlier messages again. **RunnableWithMessageHistory** does this for you: it loads the messages for a **session id**, adds them to the prompt, calls the chain and saves the new messages.

\`\`\`
store = {}
def get_history(sid): return store.setdefault(sid, InMemoryChatMessageHistory())
chat = RunnableWithMessageHistory(chain, get_history, input_messages_key="q", history_messages_key="history")
chat.invoke({"q": "Hi"}, config={"configurable": {"session_id": "a"}})
\`\`\`
Different session ids keep different conversations apart.`, [
    { task: 'Wrap the chain in **RunnableWithMessageHistory** (put it in **chat**). After two calls in session **"a"**, **store["a"].messages** must hold 4 messages (2 human, 2 AI).', starter: 'from langchain_core.prompts import ChatPromptTemplate\nfrom langchain_core.language_models.fake_chat_models import FakeListChatModel\nfrom langchain_core.chat_history import InMemoryChatMessageHistory\nfrom langchain_core.runnables.history import RunnableWithMessageHistory\n\nprompt = ChatPromptTemplate.from_messages([("system", "Be nice"), ("placeholder", "{history}"), ("human", "{q}")])\nchain = prompt | FakeListChatModel(responses=["r1", "r2"])\nstore = {}\ndef get_history(sid):\n    return store.setdefault(sid, InMemoryChatMessageHistory())\n\nchat = ...\ncfg = {"configurable": {"session_id": "a"}}\nchat.invoke({"q": "Hi"}, config=cfg)\nchat.invoke({"q": "Again"}, config=cfg)\n', test: R`m = store["a"].messages
assert [x.type for x in m] == ["human", "ai", "human", "ai"], [x.type for x in m]
assert m[0].content == "Hi" and m[3].content == "r2"`, hint: 'RunnableWithMessageHistory(chain, get_history, input_messages_key="q", history_messages_key="history")', sol: 'from langchain_core.prompts import ChatPromptTemplate\nfrom langchain_core.language_models.fake_chat_models import FakeListChatModel\nfrom langchain_core.chat_history import InMemoryChatMessageHistory\nfrom langchain_core.runnables.history import RunnableWithMessageHistory\n\nprompt = ChatPromptTemplate.from_messages([("system", "Be nice"), ("placeholder", "{history}"), ("human", "{q}")])\nchain = prompt | FakeListChatModel(responses=["r1", "r2"])\nstore = {}\ndef get_history(sid):\n    return store.setdefault(sid, InMemoryChatMessageHistory())\n\nchat = RunnableWithMessageHistory(chain, get_history, input_messages_key="q", history_messages_key="history")\ncfg = {"configurable": {"session_id": "a"}}\nchat.invoke({"q": "Hi"}, config=cfg)\nchat.invoke({"q": "Again"}, config=cfg)', why: 'The wrapper does three things around every call: load the saved messages into the "history" placeholder, run the chain, then save the new human and AI messages. The session id picks which history list is used, so many users can share one chain.' },
  ]),
  L('langchain.mem.2', 'Callbacks: watching a chain run', R`A **callback handler** is an object with methods like **on_chain_start**, **on_llm_start**, **on_tool_start**, **on_chain_end**. Pass it in **config={"callbacks": [handler]}** and it is called as the chain runs. Logging, counting tokens and tracing all use this.

\`\`\`
from langchain_core.callbacks import BaseCallbackHandler
class Counter(BaseCallbackHandler):
    def __init__(self): self.llm_calls = 0
    def on_llm_start(self, serialized, prompts, **kw): self.llm_calls += 1
\`\`\``, [
    { task: 'Write a handler class **Counter** (BaseCallbackHandler) with **llm_calls** starting at 0 that adds 1 in **on_llm_start**. Run a chain with a FakeListChatModel twice, with the handler in the config, and check **h.llm_calls == 2**.', starter: 'from langchain_core.callbacks import BaseCallbackHandler\nfrom langchain_core.language_models.fake_chat_models import FakeListChatModel\nfrom langchain_core.output_parsers import StrOutputParser\n\nchain = FakeListChatModel(responses=["a", "b"]) | StrOutputParser()\n\n', test: R`assert h.llm_calls == 2, h.llm_calls`, hint: 'h = Counter(); chain.invoke("x", config={"callbacks": [h]})', sol: 'from langchain_core.callbacks import BaseCallbackHandler\nfrom langchain_core.language_models.fake_chat_models import FakeListChatModel\nfrom langchain_core.output_parsers import StrOutputParser\n\nchain = FakeListChatModel(responses=["a", "b"]) | StrOutputParser()\n\nclass Counter(BaseCallbackHandler):\n    def __init__(self):\n        self.llm_calls = 0\n    def on_llm_start(self, serialized, prompts, **kw):\n        self.llm_calls += 1\n\nh = Counter()\nchain.invoke("x", config={"callbacks": [h]})\nchain.invoke("y", config={"callbacks": [h]})', why: 'The config travels with the call down through every step of the chain, so the handler hears about each model call without you changing the chain. LangSmith tracing (third course) is built on this same hook.' },
  ]),
  L('langchain.real.1', 'Swapping in a real model', R`Your chain does not care which model sits inside it. DataLab gives you one function for that: **dl_llm.get_chat_model()**.

- With **no key** in Settings: it is the offline **SIMULATED** model.
- With **free keys** in Settings (Gemini first, then Groq, with automatic rotation if a key fails): it calls the real provider. **NOT RUN** until you add a key.

In your own project the idea is the same: write \`def make_model(): ...\` in one place, so changing provider is a one-line edit.

\`\`\`
model = dl_llm.get_chat_model()
chain = prompt | model | StrOutputParser()
\`\`\`
Remember: a real model needs internet and uses your free quota. Everything in this course runs without it.${NOTE}`, [
    { task: 'Build **chain = prompt | dl_llm.get_chat_model() | StrOutputParser()** with the prompt **"Say hello to {name}"** and put **chain.invoke({"name": "Sara"})** in **out**. With no key it is the SIMULATED model, so the test only checks that you got a non-empty string.', starter: 'import dl_llm\nfrom langchain_core.prompts import PromptTemplate\nfrom langchain_core.output_parsers import StrOutputParser\n\n', test: R`assert isinstance(out, str) and len(out) > 0, out`, hint: 'PromptTemplate.from_template("Say hello to {name}") | dl_llm.get_chat_model() | StrOutputParser()', sol: 'import dl_llm\nfrom langchain_core.prompts import PromptTemplate\nfrom langchain_core.output_parsers import StrOutputParser\n\nchain = PromptTemplate.from_template("Say hello to {name}") | dl_llm.get_chat_model() | StrOutputParser()\nout = chain.invoke({"name": "Sara"})', why: 'Only one line knows which model is used. The rest of the chain is identical for the simulated model, Gemini or Groq, which is the whole promise of LangChain: change the part, keep the program.' },
  ]),
];
