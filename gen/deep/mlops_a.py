D = {}; G = {}
D['mlops.serve.1'] = """A model service has two routes.

```
from fastapi import FastAPI
from pydantic import BaseModel
app = FastAPI()

class Item(BaseModel):
    x: float

@app.get("/health")
def health(): return {"ok": True}

@app.post("/predict")
def predict(item: Item): return {"y": item.x * 2}
```

**What does this mean?** `/health` tells the platform the service is alive. `/predict` takes validated input and returns the model output. Pydantic rejects bad input with a clear 422 error."""
D['mlops.serve.2'] = """A Dockerfile packages the service.

```
FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt
COPY . .
CMD ["uvicorn", "main:app", "--host", "0.0.0.0"]
```

**What does this mean?** Dependencies are copied and installed first, so Docker reuses the cached install layer when only your code changes. Listen on `0.0.0.0` or the container cannot be reached."""
D['mlops.serve.3'] = """Read settings from environment variables so the same image runs in test and production.

```
import os
PORT = int(os.environ.get("PORT", "8000"))
MODEL = os.environ["MODEL_NAME"]     # missing -> KeyError at start
```

**What does this mean?** Values arrive as text, so convert them (`int`). A missing required value should stop the service at start with a clear error, not fail later in the middle of a request."""
D['mlops.ci.1'] = """A test is a small function that calls your code and asserts the result.

```
def double(x): return x * 2

def test_double():
    assert double(3) == 6
```

**What does this mean?** pytest runs every function named `test_...`. A test that fails when the code is wrong is the point. In the app your `test_` functions run in real Python (same idea as pytest)."""
D['mlops.ci.2'] = """A model-service pipeline.

**What does this mean?** If tests fail, the image is never built, so a broken version cannot be shipped by accident."""
G['mlops.ci.2'] = [dict(type='flow', nodes=['Checkout','Install','Test','Build image','Push'], hl=[2], caption='Failing tests stop the pipeline at the Test step.')]
D['mlops.mon.1'] = """Log **structured** JSON, one line per event, so tools can search it.

```
{"event": "predict", "ms": 42, "status": 200}
```

Track latency with **percentiles**: p95 means 95 percent of requests were faster.

| Requests (ms) | 40, 42, 45, 48, 900 |
|---|---|
| Average | 215 |
| p50 (median) | 45 |

**What does this mean?** The average hides that one request was very slow. Watch p95 and p99."""
D['mlops.mon.2'] = """**Drift**: live data stops looking like training data, so accuracy quietly drops.

Simple alarm: compare the live mean of a feature with the training mean, in units of the training standard deviation.

Example: training mean 50, std 5, live mean 62. Distance = (62 - 50) / 5 = 2.4. Above 2 is an alarm.

**What does this mean?** You may not have true labels in production, so watch the inputs and retrain when they move."""
D['mlops.ver.1'] = """Tools like DVC version data by its **hash**: same bytes, same hash. Change one byte and the hash changes.

**What does this mean?** Git stores a tiny pointer file with the hash; the big data lives in storage. For any model you can say exactly which data trained it."""
D['mlops.ver.2'] = """Record every training run: parameters in, metrics out.

| Run | learning rate | epochs | accuracy |
|---|---|---|---|
| 1 | 0.1 | 5 | 0.82 |
| 2 | 0.01 | 5 | 0.86 |
| 3 | 0.01 | 10 | 0.88 |

**What does this mean?** Tools like MLflow keep this list so you can compare runs and reproduce the best one."""
D['mlops.deploy.1'] = """Options by effort.

| Option | What you do | Good for |
|---|---|---|
| PaaS (Render, Railway, Fly.io) | push the repo or an image, get a URL | first deploy |
| VM | rent a server, install Docker, run Compose, add HTTPS | full control |
| Managed containers / Kubernetes | most power, most work | larger systems |

**What does this mean?** Always: secrets as environment variables, a health endpoint, logs, and a cost alert. This lesson is concepts only (NOT RUN)."""
D['mlops.deploy.2'] = """Cloud services bill by the hour. A month is about 730 hours.

Example: 0.02 per hour is about 14.6 per month.

**What does this mean?** Know the monthly cost before you deploy and set a spending alert. Run at least two copies (**replicas**) if downtime is costly, and remember that two copies cost twice as much."""
