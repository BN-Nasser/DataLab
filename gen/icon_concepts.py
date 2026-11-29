# 4 icon concepts preview (SVG in headless Chrome). Same 108 viewBox as Android adaptive icon.
C={
'A':('Terminal prompt',('#0B1020','#162A5A'),[('#67E8F9',0),('#38BDF8',.5),('#6366F1',1)],'#22D3EE'),
'B':('D monogram',('#150A28','#31145C'),[('#F5D0FE',0),('#C084FC',.5),('#8B5CF6',1)],'#C084FC'),
'C':('Graph node',('#041A1E','#07383F'),[('#99F6E4',0),('#2DD4BF',.5),('#38BDF8',1)],'#2DD4BF'),
'D':('Code + data',('#1A120A','#3A2410'),[('#FDE68A',0),('#FBBF24',.5),('#F97316',1)],'#FBBF24'),
}
def shapes(k,P):
    if k=='A': return (f'<rect x="24" y="30" width="60" height="48" rx="9" fill="none" stroke="{P}" stroke-width="3.5"/>'
        f'<path d="M38,44 L52,54 L38,64" fill="none" stroke="{P}" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>'
        f'<path d="M58,65 H72" stroke="{P}" stroke-width="6.5" stroke-linecap="round"/>')
    if k=='B': return (f'<path fill-rule="evenodd" fill="{P}" d="M36,30 H54 C71,30 82,40 82,54 C82,68 71,78 54,78 H36 Z M46,40 H54 C64,40 71,46 71,54 C71,62 64,68 54,68 H46 Z"/>'
        f'<rect x="51" y="46" width="12" height="4" rx="2" fill="{P}"/><rect x="51" y="52" width="9" height="4" rx="2" fill="{P}"/><rect x="51" y="58" width="12" height="4" rx="2" fill="{P}"/>')
    if k=='C': return (f'<g stroke="{P}" stroke-width="2.6" stroke-linecap="round"><path d="M54,54 L33,37 M54,54 L77,39 M54,54 L75,73 M54,54 L35,72 M33,37 L77,39 M35,72 L75,73" opacity=".85"/></g>'
        f'<circle cx="54" cy="54" r="8.5" fill="{P}"/><circle cx="33" cy="37" r="5" fill="{P}"/><circle cx="77" cy="39" r="5.5" fill="{P}"/><circle cx="75" cy="73" r="5" fill="{P}"/><circle cx="35" cy="72" r="6" fill="{P}"/>')
    if k=='D': return (f'<path d="M44,32 L26,54 L44,76 M64,32 L82,54 L64,76" fill="none" stroke="{P}" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>'
        f'<rect x="46.5" y="50" width="4.6" height="12" rx="2.2" fill="{P}"/><rect x="53" y="42" width="4.6" height="20" rx="2.2" fill="{P}"/><rect x="59.5" y="46" width="4.6" height="16" rx="2.2" fill="{P}"/>')
defs='';cells=''
for k,(name,(b0,b1),gr,glow) in C.items():
    st=''.join(f'<stop offset="{o}" stop-color="{c}"/>' for c,o in gr)
    defs+=f'<linearGradient id="g{k}" gradientUnits="userSpaceOnUse" x1="28" y1="28" x2="80" y2="80">{st}</linearGradient><linearGradient id="b{k}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="108" y2="108"><stop offset="0" stop-color="{b0}"/><stop offset="1" stop-color="{b1}"/></linearGradient><radialGradient id="r{k}" gradientUnits="userSpaceOnUse" cx="80" cy="20" r="75"><stop offset="0" stop-color="{glow}" stop-opacity=".25"/><stop offset="1" stop-color="{glow}" stop-opacity="0"/></radialGradient>'
def ic(i,shape,content,size=130): return f'<svg width="{size}" height="{size}" viewBox="0 0 108 108"><clipPath id="c{i}">{shape}</clipPath><g clip-path="url(#c{i})">{content}</g></svg>'
circ='<circle cx="54" cy="54" r="54"/>';sq='<rect width="108" height="108" rx="30"/>'
n=0;cols=''
for k,(name,_,_,_) in C.items():
    bg=f'<rect width="108" height="108" fill="url(#b{k})"/><rect width="108" height="108" fill="url(#r{k})"/>'
    full=bg+shapes(k,f'url(#g{k})')
    mono='<rect width="108" height="108" fill="#3b3f5c"/>'+shapes(k,'#d9dcff')
    n+=3
    cols+=f'<div style="text-align:center;width:180px"><div style="font:700 22px sans-serif;color:#fff">{k}</div><div style="font:13px sans-serif;color:#aab;margin-bottom:10px">{name}</div>{ic(n,circ,full)}<br>{ic(n+1,sq,full,110)}<br><span style="font:11px sans-serif;color:#889">themed (mono)</span><br>{ic(n+2,sq,mono,90)}</div>'
html=f'<html><body style="margin:0;background:#1c1c22;padding:18px;width:780px"><svg width="0" height="0"><defs>{defs}</defs></svg><div style="display:flex;gap:12px">{cols}</div></body></html>'
open('/tmp/icon_concepts.html','w').write(html)
