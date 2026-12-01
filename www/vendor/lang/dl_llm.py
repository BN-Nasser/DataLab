"""dl_llm: DataLab's offline SIMULATED language model.
No network, no key, no real AI. A small deterministic rule engine behind an OpenAI-style interface
(client.chat.completions.create / client.embeddings.create) plus a LangChain chat model (SimChatModel).
One interface: later a real provider (for example a free-tier key) can be plugged in with register_provider()."""
import re, math, json, hashlib, itertools

_W = re.compile(r"[A-Za-z0-9_']+")
_STOP = set("a an the is are was were of to in on for and or what who how why when where which do does did it its this that with as by from be at".split())
def _words(s): return [w.lower() for w in _W.findall(s or '') if w.lower() not in _STOP]
_ids = itertools.count(1)

class _O:
    def __init__(self, **k): self.__dict__.update(k)
    def __repr__(self): return 'O(' + ', '.join(f'{a}={b!r}' for a, b in self.__dict__.items()) + ')'
    def model_dump(self): return {a: (b.model_dump() if isinstance(b, _O) else [x.model_dump() if isinstance(x, _O) else x for x in b] if isinstance(b, list) else b) for a, b in self.__dict__.items()}

def _tool_name(t): return (t.get('function') or t).get('name', '')
def _tool_params(t):
    f = t.get('function') or t
    return (f.get('parameters') or {}).get('properties', {}) or {}

def decide(messages, tools=None, script=None):
    """Return ('text', str) or ('tools', [(name, args_dict)]). Deterministic rules."""
    msgs = [m if isinstance(m, dict) else {'role': getattr(m, 'type', 'user'), 'content': getattr(m, 'content', '')} for m in messages]
    last = msgs[-1] if msgs else {'role': 'user', 'content': ''}
    role = {'human': 'user', 'ai': 'assistant'}.get(last.get('role'), last.get('role'))
    text = last.get('content') or ''
    if role == 'tool':
        return 'text', f"The tool returned: {text}"
    user = next((m['content'] for m in reversed(msgs) if {'human': 'user'}.get(m.get('role'), m.get('role')) == 'user'), '')
    if tools:
        uw = set(_words(user)); nums = [float(x) if '.' in x else int(x) for x in re.findall(r'-?\d+(?:\.\d+)?', user)]
        best, bs = None, 0
        for t in tools:
            f = t.get('function') or t
            tw = set(_words(f.get('name', '').replace('_', ' '))) | set(_words(f.get('description', '')))
            s = len(uw & tw) + (2 if _tool_name(t).replace('_', ' ') in user.lower() else 0)
            if s > bs: best, bs = t, s
        if best is not None:
            args, ni = {}, 0
            for p, spec in _tool_params(best).items():
                if spec.get('type') in ('integer', 'number'):
                    if ni < len(nums): args[p] = nums[ni]; ni += 1
                else:
                    mm = re.search(r'\b(?:in|for|about|of|named|called)\s+([A-Z][\w\-]*(?: [A-Z][\w\-]*)*)', user)
                    args[p] = (mm.group(1).strip() if mm else user.strip())
            if all(p in args for p in _tool_params(best)):
                return 'tools', [(_tool_name(best), args)]
    # extractive answer from "Context:" in any message (RAG)
    ctx = ''
    for m in msgs:
        c = m.get('content') or ''
        if 'Context:' in c or 'context:' in c: ctx = c.split('ontext:', 1)[1]
    if ctx.strip():
        sents = [s.strip() for s in re.split(r'(?<=[.!?])\s+|\n+', ctx) if s.strip()]
        qw = set(_words(user))
        sc = [(len(qw & set(_words(s))), -i, s) for i, s in enumerate(sents)]
        top = max(sc) if sc else (0, 0, '')
        if top[0] > 0: return 'text', top[2]
        return 'text', "I don't know based on the given context."
    if re.search(r'\b(hi|hello|hey)\b', user.lower()): return 'text', 'Hello! I am a simulated model running offline on your phone.'
    return 'text', f"[simulated] You said: {user.strip()[:200]}"

class _Completions:
    def __init__(self, c): self._c = c
    def create(self, model='sim-1', messages=None, tools=None, temperature=0, max_tokens=None, **kw):
        c = self._c; c.calls.append({'model': model, 'messages': list(messages or []), 'tools': tools})
        if c.scripted:
            kind, val = 'text', c.scripted.pop(0)
        else: kind, val = decide(messages or [], tools)
        n = next(_ids)
        if kind == 'tools':
            tcs = [_O(id=f'call_{n}_{i}', type='function', function=_O(name=nm, arguments=json.dumps(a))) for i, (nm, a) in enumerate(val)]
            msg = _O(role='assistant', content=None, tool_calls=tcs); fin = 'tool_calls'
        else:
            msg = _O(role='assistant', content=val, tool_calls=None); fin = 'stop'
        pt = sum(len(_words(m.get('content') if isinstance(m, dict) else str(m))) for m in (messages or [])); ct = len(_words(msg.content or ''))
        return _O(id=f'sim-{n}', object='chat.completion', model=model, choices=[_O(index=0, message=msg, finish_reason=fin)],
                  usage=_O(prompt_tokens=pt, completion_tokens=ct, total_tokens=pt + ct))

def embed(text, dim=64):
    v = [0.0] * dim
    for w in _words(text):
        h = int(hashlib.md5(w.encode()).hexdigest(), 16); v[h % dim] += 1 if (h >> 8) & 1 else -1 if False else 1
    n = math.sqrt(sum(x * x for x in v)) or 1.0
    return [x / n for x in v]
class _Emb:
    def create(self, model='sim-embed', input=None, **kw):
        xs = [input] if isinstance(input, str) else list(input)
        return _O(model=model, data=[_O(index=i, embedding=embed(x)) for i, x in enumerate(xs)])

class SimOpenAI:
    """Looks like openai.OpenAI(api_key=..., base_url=...). The key is never checked and nothing leaves the phone."""
    def __init__(self, api_key='sk-sim-not-a-real-key', base_url=None, **kw):
        self.api_key, self.base_url, self.calls, self.scripted = api_key, base_url, [], []
        self.chat = _O(completions=_Completions(self)); self.embeddings = _Emb()
    def script(self, *replies): self.scripted = list(replies); return self

_PROVIDERS = {'sim': SimOpenAI}
def register_provider(name, factory): _PROVIDERS[name] = factory
def get_client(provider='sim', **kw):
    if provider not in _PROVIDERS: raise ValueError(f"No provider '{provider}' installed. Only 'sim' (SIMULATED, offline) ships in DataLab.")
    return _PROVIDERS[provider](**kw)

# ---- Real providers (OPTIONAL, NOT RUN until you add a free key in Settings) ----
# Both speak the OpenAI chat format. The key lives only on this phone (Settings) and is sent only to the provider you choose.
ENDPOINTS = {
    'gemini': ('https://generativelanguage.googleapis.com/v1beta/openai/', 'gemini-3.5-flash-lite'),
    'groq': ('https://api.groq.com/openai/v1/', 'llama-3.1-8b-instant'),
}
class ProviderError(RuntimeError):
    def __init__(self, status, msg): super().__init__(f'Provider error {status}: {msg}'); self.status = status
def _keylist(name):
    try:
        import js
        k = getattr(js.DL_KEYS, name, None) if js.DL_KEYS else None
        if k is None: return []
        if isinstance(k, str): return [k] if k else []
        k = k.to_py() if hasattr(k, 'to_py') else list(k)
        return [x for x in ([k] if isinstance(k, str) else k) if x]
    except Exception:
        return []
def _key(name):
    l = _keylist(name); return l[0] if l else ''
def _old_key(name):
    try:
        import js
        k = js.DL_KEYS
        return (getattr(k, name, None) or '') if k else ''
    except Exception:
        return ''
def _post(url, key, body):
    from js import XMLHttpRequest
    x = XMLHttpRequest.new(); x.open('POST', url, False)
    x.setRequestHeader('Content-Type', 'application/json'); x.setRequestHeader('Authorization', 'Bearer ' + key)
    try: x.send(json.dumps(body))
    except Exception as e: raise ProviderError(0, 'network error: ' + str(e)[:100])
    if x.status != 200: raise ProviderError(int(x.status), str(x.responseText)[:200])
    return json.loads(x.responseText)
def _wrap(d):
    if isinstance(d, dict): return _O(**{k: _wrap(v) for k, v in d.items()})
    if isinstance(d, list): return [_wrap(v) for v in d]
    return d
class RealOpenAI:
    """OpenAI-style client for a real provider. Needs a key from Settings and internet."""
    def __init__(self, provider, api_key=None, base_url=None, model=None):
        self.provider = provider; self.base_url = base_url or ENDPOINTS[provider][0]; self.model = model or ENDPOINTS[provider][1]
        self.api_key = api_key or _key(provider)
        if not self.api_key: raise RuntimeError(f"No {provider} key. Add a free key in Settings > AI providers, or use provider='sim' (offline).")
        self.calls = []
        outer = self
        class C:
            def create(self, model=None, messages=None, **kw):
                body = {'model': model if model and model != 'sim-1' else outer.model, 'messages': messages, **{k: v for k, v in kw.items() if v is not None}}
                outer.calls.append(body)
                return _wrap(_post(outer.base_url + 'chat/completions', outer.api_key, body))
        self.chat = _O(completions=C())
register_provider('gemini', lambda **k: RealOpenAI('gemini', **k))
register_provider('groq', lambda **k: RealOpenAI('groq', **k))
def has_key(provider): return bool(_key(provider))
ROTATE_ON = {0, 401, 402, 403, 408, 429}   # network error, bad/expired key, no quota, rate limit
def _rotatable(status): return status in ROTATE_ON or status >= 500
_DEAD = set()   # (provider, key) pairs that failed with key/quota errors, skipped until the app restarts the Python engine
class RotatingClient:
    """Tries every saved key in order (all Gemini keys, then all Groq keys). A key that is rejected or out of quota is skipped,
    the next key is tried, and the offline SIMULATED model answers last. Same interface as OpenAI()."""
    def __init__(self, keys=None, models=None):
        self.keys = keys if keys is not None else [(p, k) for p in ('gemini', 'groq') for k in _keylist(p)]
        self.models = models or {}; self.attempts = []; self.last = None; self._sim = SimOpenAI()
        outer = self
        class C:
            def create(self, model=None, messages=None, **kw): return outer._create(model, messages, **kw)
        self.chat = _O(completions=C())
    def _create(self, model, messages, **kw):
        n = {}
        for prov, key in self.keys:
            n[prov] = n.get(prov, 0) + 1; tag = f'{prov}#{n[prov]}'
            if (prov, key) in _DEAD: self.attempts.append((tag, 'skipped (earlier failure)')); continue
            body = {'model': self.models.get(prov) or ENDPOINTS[prov][1], 'messages': messages, **{k: v for k, v in kw.items() if v is not None}}
            try:
                d = _post(ENDPOINTS[prov][0] + 'chat/completions', key, body)
            except ProviderError as e:
                self.attempts.append((tag, f'failed {e.status}'))
                if not _rotatable(e.status): raise
                if e.status in (0, 401, 402, 403, 429): _DEAD.add((prov, key))
                continue
            self.attempts.append((tag, 'ok')); self.last = tag; return _wrap(d)
        self.last = 'sim'; self.attempts.append(('sim', 'ok (offline SIMULATED)'))
        return self._sim.chat.completions.create(model='sim-1', messages=messages, **kw)
def auto_client():
    """Multi-key client: real keys first (Gemini, then Groq), the offline SIMULATED model last."""
    return RotatingClient()

try:
    from langchain_core.language_models.chat_models import BaseChatModel
    from langchain_core.messages import AIMessage
    from langchain_core.outputs import ChatResult, ChatGeneration
    from langchain_core.utils.function_calling import convert_to_openai_tool
    class SimChatModel(BaseChatModel):
        """LangChain chat model backed by the same offline rules. SIMULATED. Supports bind_tools."""
        tool_specs: list = []
        rotate: bool = False   # True: use saved real keys first (NOT RUN without keys), SIMULATED last
        @property
        def _llm_type(self): return 'dl-sim'
        def bind_tools(self, tools, **kw): return SimChatModel(rotate=self.rotate, tool_specs=[convert_to_openai_tool(t) for t in tools])
        def _generate(self, messages, stop=None, run_manager=None, **kw):
            ms = [{'role': m.type, 'content': m.content if isinstance(m.content, str) else str(m.content)} for m in messages]
            if self.rotate:
                r = RotatingClient().chat.completions.create(messages=ms, tools=self.tool_specs or None).choices[0].message
                tcs = getattr(r, 'tool_calls', None)
                kind, val = ('tools', [(t.function.name, json.loads(t.function.arguments)) for t in tcs]) if tcs else ('text', r.content or '')
            else: kind, val = decide(ms, self.tool_specs or None)
            if kind == 'tools':
                ai = AIMessage(content='', tool_calls=[{'name': n, 'args': a, 'id': f'call_{next(_ids)}'} for n, a in val])
            else: ai = AIMessage(content=val)
            return ChatResult(generations=[ChatGeneration(message=ai)])
    def get_chat_model(): return SimChatModel(rotate=True)
except ImportError:
    pass


class LocalLangSmith:
    """Stands in for the LangSmith cloud client. Keeps every traced run in memory: nothing leaves the phone (that is the point of this lab).
    Pass it as client=... to @traceable, then call .show() or read .runs()."""
    tracing_queue = None
    def __init__(self): self._r = {}
    def create_run(self, **kw): self._r[str(kw['id'])] = dict(kw)
    def update_run(self, run_id, **kw): self._r.setdefault(str(run_id), {}).update(kw)
    def runs(self): return sorted(self._r.values(), key=lambda r: str(r.get('start_time')))
    def children(self, run): return [r for r in self.runs() if str(r.get('parent_run_id')) == str(run['id'])]
    def show(self):
        def walk(r, d):
            ms = ''
            try: ms = f" {(r['end_time'] - r['start_time']).total_seconds() * 1000:.0f} ms"
            except Exception: pass
            print('  ' * d + f"{r['name']} [{r.get('run_type')}]" + (' ERROR ' + str(r['error']).split(chr(10))[0] if r.get('error') else '') + ms)
            for c in self.children(r): walk(c, d + 1)
        for r in self.runs():
            if not r.get('parent_run_id'): walk(r, 0)
