D = {}; G = {}
D['rag.intro.1'] = """**RAG** (Retrieval-Augmented Generation) lets a language model answer from *your* documents. The model alone does not know your files; RAG finds the relevant pieces and hands them to the model.

| Step | What happens |
|---|---|
| Upload | the user sends a file |
| Chunk | the text is cut into small pieces |
| Embed | each piece becomes a vector (numbers that capture meaning) |
| Store | vectors go into a vector database |
| Ask | the question is embedded and the closest chunks are found |
| Answer | the model writes an answer using only those chunks |

**What does this mean?** Retrieval first, generation second. The answer can cite its source chunk."""
G['rag.intro.1'] = [dict(type='flow', nodes=['Upload','Chunk','Embed','Vector DB','Search','LLM answer'], hl=[3,4], caption='The full RAG path, from file to answer.')]
D['rag.intro.2'] = """The full stack needs a computer, not the phone.

- **Python 3.10+** runs the app.
- **conda** keeps this project's packages separate from others.
- **VS Code** is the editor.

```
conda create -n rag python=3.10
conda activate rag
pip install -r requirements.txt
```

**What does this mean?** One environment per project avoids version clashes."""
D['rag.intro.3'] = """Layers keep a RAG app clean.

| Layer | Job |
|---|---|
| routes | HTTP endpoints, receive requests |
| controllers | the logic |
| models | data shapes |
| stores | LLM, vector DB and storage providers |

**What does this mean?** A route never talks to the database directly; it calls a controller. You can swap a provider without touching the routes."""
G['rag.intro.3'] = [dict(type='stack', layers=['routes (HTTP)','controllers (logic)','models (data shapes)','stores (LLM, vector DB, files)'], hl=[], caption='Each layer calls only the one below it.')]
D['rag.api.1'] = """FastAPI turns a function into an endpoint.

```
from fastapi import FastAPI
app = FastAPI()

@app.get("/health")
def health():
    return {"status": "ok"}
```

**What does this mean?** `@app.get("/health")` says: when someone requests `GET /health`, run this function and send its returned dictionary as JSON. Run with `uvicorn main:app --reload`."""
D['rag.api.2'] = """Settings live in a `.env` file, not in code.

```
OPENAI_API_KEY=your-key
APP_NAME=mini-rag
```

```
from pydantic_settings import BaseSettings
class Settings(BaseSettings):
    APP_NAME: str
    class Config: env_file = ".env"
```

**What does this mean?** The same code runs on your laptop and on a server with different values. Never commit `.env`; add it to `.gitignore`."""
D['rag.api.3'] = """Files arrive with `UploadFile` on a POST route.

```
from fastapi import UploadFile
@app.post("/upload")
async def upload(file: UploadFile):
    data = await file.read()
    return {"name": file.filename, "bytes": len(data)}
```

**What does this mean?** Check the type (pdf or txt) and the size before saving, and give the file a safe generated name."""
D['rag.api.4'] = """A model cannot take a whole book, so text is cut into **chunks** with a small **overlap**.

Example: chunk size 100, overlap 20. Chunk 1 is characters 0 to 100, chunk 2 is 80 to 180.

**What does this mean?** The overlap keeps a sentence that falls on a boundary visible in both chunks. Too small a chunk loses context; too large a chunk blurs the match."""
G['rag.api.4'] = [dict(type='table', title='Chunk size 100, overlap 20', cols=['Chunk','Characters'], rows=[['1','0 to 100'],['2','80 to 180'],['3','160 to 260']], caption='Each chunk repeats the last 20 characters of the one before.')]
D['rag.mongo.1'] = """**docker-compose** starts MongoDB for you.

```
services:
  mongo:
    image: mongo:7
    ports: ["27017:27017"]
    volumes: [mongodata:/data/db]
volumes:
  mongodata:
```

**What does this mean?** MongoDB stores documents (JSON-like records) such as projects and chunks. The volume keeps the data after the container stops."""
D['rag.mongo.2'] = """MongoDB does not force a schema, but your app should.

```
from pydantic import BaseModel
class Chunk(BaseModel):
    project_id: str
    text: str
    order: int
```

**What does this mean?** Pydantic rejects a document with a missing or wrong-typed field before it reaches the database."""
D['rag.mongo.3'] = """Without an index, Mongo reads every document to answer a query.

```
await db.chunks.create_index([("project_id", 1)])
```

**What does this mean?** An index is like a book's index: it jumps to the right place. Index the fields you filter by. Each index slows writes a little, so add only the useful ones."""
D['rag.mongo.4'] = """Clean and dedupe before storing.

| Step | Example |
|---|---|
| clean | collapse repeated spaces and blank lines |
| dedupe | drop a chunk whose text equals one already seen |

```
text = " ".join(text.split())
if text in seen: continue
seen.add(text)
```

**What does this mean?** Duplicates waste storage and crowd the search results with the same answer."""
D['rag.mongo.5'] = """Checkpoint 1: the API can create a project, accept a file of an allowed type, chunk it and store the chunks.

**What does this mean?** Test the flow end to end now (upload, then read chunks back). Finding a bug here is much cheaper than after embeddings are added."""
D['rag.llm.1'] = """A **factory** returns the right provider by name.

```
def get_llm(name):
    if name == "openai": return OpenAILLM()
    if name == "ollama": return OllamaLLM()
    raise ValueError(name)
```

**What does this mean?** The rest of the app calls `get_llm(settings.LLM)` and uses `.generate(prompt)`. Changing provider is a setting, not a code change."""
D['rag.llm.2'] = """A **vector database** stores vectors with ids and returns the closest ones to a query vector.

| Provider | Note |
|---|---|
| Qdrant | dedicated, simple to run in Docker |
| pgvector | vectors inside Postgres |

**What does this mean?** Use a factory here too, so Qdrant or pgvector can be swapped by a setting."""
D['rag.llm.3'] = """Search by meaning: turn text into a **vector** (an **embedding**) and compare vectors.

The usual comparison is **cosine similarity**: 1 means the same direction (same meaning), 0 unrelated.

Example: "dog" and "puppy" are close; "dog" and "invoice" are far.

**What does this mean?** The question is embedded with the same model as the chunks, and the top-k nearest chunks are returned."""
G['rag.llm.3'] = [dict(type='table', title='Cosine similarity (example numbers)', cols=['Pair','Score'], rows=[['dog / puppy','0.89'],['dog / cat','0.71'],['dog / invoice','0.08']], caption='Higher means closer in meaning.')]
D['rag.llm.4'] = """The **A** in RAG: put the retrieved chunks into the prompt.

```
Answer only from the context. If it is not there, say you do not know.

Context:
{chunk 1}
{chunk 2}

Question: {question}
```

**What does this mean?** Telling the model to use only the context and to admit when it is missing reduces made-up answers. Show the sources to the user."""
D['rag.llm.5'] = """Run the whole flow once and fix the common issues.

| Symptom | Check |
|---|---|
| authentication error | API key missing in `.env` |
| empty search results | were chunks embedded and stored? same embedding model? |
| answer ignores context | the prompt, and the chunk text |
| slow | embed in batches |

**What does this mean?** Debug by stage: upload, chunk, embed, search, answer. Print what each stage returns."""
D['rag.llm.6'] = """**Ollama** runs open models on your own computer.

```
ollama pull llama3.2
ollama run llama3.2
```

**What does this mean?** It is free and private, and it works offline, but it needs a computer with enough memory; speed depends on your hardware. It exposes a local HTTP address your app can call through the LLM factory."""
D['rag.pg.1'] = """**pgvector** adds a `vector` column to Postgres.

```
CREATE EXTENSION vector;
CREATE TABLE chunks (id serial, text text, embedding vector(768));
SELECT text FROM chunks ORDER BY embedding <=> $1 LIMIT 5;
```

**What does this mean?** `<=>` is cosine distance, so the smallest values are the best matches. Your chunks and vectors live in one familiar database."""
D['rag.pg.2'] = """**SQLAlchemy** maps Python classes to tables. **Alembic** keeps a versioned history of schema changes.

```
alembic init migrations
alembic revision --autogenerate -m "add chunks"
alembic upgrade head
```

**What does this mean?** Never edit the production schema by hand. Each change is a migration you can review, apply and, if needed, undo."""
D['rag.pg.3'] = """Slow jobs, such as embedding a large file, must not block the web request.

**Celery** workers run them in the background. **Redis** is the queue that carries messages between the API and the workers.

**What does this mean?** The API answers at once ("job accepted"), and a worker processes the file. The client checks the job status later."""
G['rag.pg.3'] = [dict(type='flow', nodes=['API','Redis queue','Celery worker','Database'], hl=[2], caption='The API only queues the job.')]
D['rag.prod.1'] = """**Prometheus** pulls metrics from your service on a schedule (a **scrape**).

```
scrape_configs:
  - job_name: rag
    static_configs: [{ targets: ["api:8000"] }]
```

**What does this mean?** Expose a `/metrics` route with counters (requests, errors) and timings. Prometheus stores them; you view them in Grafana."""
D['rag.prod.2'] = """**Nginx** sits in front of your app as a **reverse proxy**: it accepts requests on port 80 or 443 and forwards them.

```
location / { proxy_pass http://api:8000; }
```

**What does this mean?** Nginx handles TLS, compression and static files. Your app stays on a private port and is not exposed directly."""
D['rag.own.1'] = """Arabic has many spellings of the same word: with or without diacritics (tashkeel), the stretch letter (tatweel), and letter forms such as alef variants.

**What does this mean?** **Normalize** text before embedding and searching: remove diacritics and tatweel, unify alef forms. Then build a small test set of Arabic questions and the chunk each should find."""
D['rag.own.2'] = """How do you know search works? Build a small test set: questions with the id of the chunk that should answer them.

**Hit rate at k** = the share of questions whose right chunk appears in the top k results.

Example: 8 of 10 questions find their chunk in the top 3, so hit rate at 3 is 0.8.

**What does this mean?** Change one thing (chunk size, model), re-run, and keep the change only if the number goes up."""
D['rag.own.3'] = """Package the project for your portfolio.

- One-line pitch, then what it does.
- An architecture diagram.
- How to run it (copy-paste commands).
- A screenshot or short demo and the evaluation result.
- A `.gitignore` with no keys or data.

**What does this mean?** A reader decides in a minute. Make the first screen of the README answer: what is it, why is it useful, how do I try it."""
