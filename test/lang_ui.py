# REAL Pyodide in the app's own worker: LangChain, LangGraph, LangSmith from the bundled wheels (vendor/lang). Arg 1 = full-vendor copy of www.
import threading, http.server, socketserver, functools, sys, time
from playwright.sync_api import sync_playwright
ROOT=sys.argv[1] if len(sys.argv)>1 else '/tmp/fp3'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8196),functools.partial(Q,directory=ROOT)); threading.Thread(target=srv.serve_forever,daemon=True).start()
bad=[]
def ok(n,c,x=''):
    print(('PASS ' if c else 'FAIL ')+n,'' if c else x,flush=True)
    if not c: bad.append(n)
RUN="""async(code)=>{const m=await import('./js/pyrun.js');const outs=[];let o='';
 const r=await m.pyRun({code},{onOut:(s,e)=>{o+=s}}); return {err:r.err||null,out:o,res:r.res||null}}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':360,'height':780},device_scale_factor=2,is_mobile=True,has_touch=True,locale='ar-EG'); pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    reqs=[]; pg.on('request',lambda r:reqs.append(r.url))
    pg.goto('http://127.0.0.1:8196/index.html'); pg.wait_for_selector('.card')
    t0=time.time()
    r=pg.evaluate(RUN,"""
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.language_models.fake_chat_models import FakeListChatModel
from langchain_core.output_parsers import StrOutputParser
chain = ChatPromptTemplate.from_messages([('system','You are {role}'),('human','{q}')]) | FakeListChatModel(responses=['Hello from the fake model']) | StrOutputParser()
print(chain.invoke({'role':'tutor','q':'hi'}))
import importlib.metadata as m
print(m.version('langchain-core'), m.version('langgraph'), m.version('langsmith'))
""")
    print(r, 'first load %.1fs'%(time.time()-t0))
    ok('LangChain chain runs (REAL)', r['err'] is None and 'Hello from the fake model' in r['out'], r)
    ok('pinned versions', '0.3.45' in r['out'] and '0.3.34' in r['out'], r)
    ext=[u for u in reqs if not u.startswith(('http://127.0.0.1','blob:','data:'))]
    ok('no external requests', not ext, ext[:3])
    r=pg.evaluate(RUN,"""
from typing import TypedDict
from langchain_core.messages import AIMessage, HumanMessage
from langchain_core.tools import tool
from langgraph.graph import StateGraph, START, END, MessagesState
from langgraph.checkpoint.memory import MemorySaver
from langgraph.prebuilt import ToolNode
@tool
def add(a:int,b:int)->int:
    "Add two numbers"
    return a+b
def agent(s):
    if isinstance(s['messages'][-1],HumanMessage):
        return {'messages':[AIMessage(content='',tool_calls=[{'name':'add','args':{'a':2,'b':3},'id':'1'}])]}
    return {'messages':[AIMessage(content='The answer is 5')]}
route=lambda s: 'tools' if s['messages'][-1].tool_calls else END
g=StateGraph(MessagesState); g.add_node('agent',agent); g.add_node('tools',ToolNode([add]))
g.add_edge(START,'agent'); g.add_conditional_edges('agent',route); g.add_edge('tools','agent')
app=g.compile(checkpointer=MemorySaver())
res=app.invoke({'messages':[HumanMessage('2+3?')]},{'configurable':{'thread_id':'t1'}})
print(res['messages'][-1].content, len((app.get_state({'configurable':{'thread_id':'t1'}})).values['messages']))
from langsmith import traceable
@traceable(run_type='chain')
def f(x): return x*2
print(f(4))
""")
    print(r)
    ok('LangGraph agent loop + tool + checkpointer (MemorySaver) + LangSmith traceable (REAL)', r['err'] is None and 'The answer is 5 4' in r['out'] and '8' in r['out'], r)
    r=pg.evaluate(RUN,"print(1+1)")
    ok('plain python still fine', r['err'] is None and '2' in r['out'], r)
    ok('no page errors', not errs, errs[:2])
    b.close()
print('FAILED' if bad else 'ALL PASS', bad)
