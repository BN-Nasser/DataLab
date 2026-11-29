import sys,tarfile,io,urllib.request,os,re
A="https://dl-cdn.alpinelinux.org/alpine/latest-stable"
pk={};prov={}
for repo in ("main","community"):
    raw=urllib.request.urlopen(f"{A}/{repo}/aarch64/APKINDEX.tar.gz").read()
    t=tarfile.open(fileobj=io.BytesIO(raw)); txt=t.extractfile("APKINDEX").read().decode()
    for blk in txt.split("\n\n"):
        d={}
        for l in blk.split("\n"):
            if len(l)>2 and l[1]==":": d.setdefault(l[0],l[2:])
        if "P" in d:
            d["repo"]=repo; pk[d["P"]]=d
            for p in d.get("p","").split(): prov.setdefault(re.split("[=<>~]",p)[0],d["P"])
            prov.setdefault(d["P"],d["P"])
base=set(l.split()[0] for l in open("base.txt")) if os.path.exists("base.txt") else set()
want=sys.argv[1:]; got={}; vis=set(); q=list(want)
while q:
    n=q.pop(); n=re.split("[=<>~]",n)[0]
    if n.startswith("!") or n in vis: continue
    vis.add(n)
    real=prov.get(n)
    if not real: print("unresolved",n,file=sys.stderr); continue
    if real in got: continue
    got[real]=pk[real]; q+=pk[real].get("D","").split()
tot=0
for d in got.values():
    print(d["P"],d["V"],d["repo"],d["S"]); tot+=int(d["S"])
print("TOTAL",tot,file=sys.stderr)
