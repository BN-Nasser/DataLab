# Adaptive icon "D": code brackets + data bars. Writes res/drawable ic_bg/ic_fg/ic_mono, launcher xml, and /downloads/app/docs/icon.png (512)
import os
RES='/downloads/app/android/app/src/main/res/'; R=RES+'drawable/'
NS='xmlns:android="http://schemas.android.com/apk/res/android" xmlns:aapt="http://schemas.android.com/aapt"'
def rr(x,y,w,h,r): return f"M{x+r},{y} h{w-2*r} a{r},{r} 0 0 1 {r},{r} v{h-2*r} a{r},{r} 0 0 1 -{r},{r} h-{w-2*r} a{r},{r} 0 0 1 -{r},-{r} v-{h-2*r} a{r},{r} 0 0 1 {r},-{r} z"
BR="M44,32 L26,54 L44,76 M64,32 L82,54 L64,76"
BARS=[rr(46.5,50,4.6,12,2.3),rr(53,42,4.6,20,2.3),rr(59.5,46,4.6,16,2.3)]
GR=[(0,'#FDE68A'),(0.5,'#FBBF24'),(1,'#F97316')]
def grad(kind,attrs,items):
    it=''.join(f'<item android:offset="{o}" android:color="{c}"/>' for o,c in items)
    return f'<aapt:attr name="android:{{A}}"><gradient android:type="{kind}" {attrs}>{it}</gradient></aapt:attr>'
def fillg(k,a,i): return grad(k,a,i).replace('{A}','fillColor')
def strokeg(k,a,i): return grad(k,a,i).replace('{A}','strokeColor')
def vec(body): return f'<vector {NS} android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108">\n{body}</vector>\n'
RECT='M0,0h108v108h-108z'
bg=''.join(f'<path android:pathData="{RECT}">{g}</path>\n' for g in (
 fillg('linear','android:startX="0" android:startY="0" android:endX="108" android:endY="108"',[(0,'#1A120A'),(1,'#3A2410')]),
 fillg('radial','android:centerX="84" android:centerY="18" android:gradientRadius="75"',[(0,'#40FBBF24'),(1,'#00FBBF24')]),
 fillg('radial','android:centerX="16" android:centerY="100" android:gradientRadius="60"',[(0,'#26F97316'),(1,'#00F97316')])))
open(R+'ic_bg.xml','w').write(vec(bg))
LG='android:startX="28" android:startY="28" android:endX="80" android:endY="80"'
SC='<group android:scaleX="1.1" android:scaleY="1.1" android:pivotX="54" android:pivotY="54">\n'
fg=f'<path android:pathData="{BR}" android:strokeWidth="6.5" android:strokeLineCap="round" android:strokeLineJoin="round">{strokeg("linear",LG,GR)}</path>\n'
fg+=''.join(f'<path android:pathData="{b}">{fillg("linear",LG,GR)}</path>\n' for b in BARS)
open(R+'ic_fg.xml','w').write(vec(SC+fg+'</group>\n'))
mono=f'<path android:pathData="{BR}" android:strokeColor="#FFFFFF" android:strokeWidth="6.5" android:strokeLineCap="round" android:strokeLineJoin="round"/>\n'+''.join(f'<path android:fillColor="#FFFFFF" android:pathData="{b}"/>\n' for b in BARS)
open(R+'ic_mono.xml','w').write(vec(SC+mono+'</group>\n'))
open(RES+'mipmap-anydpi-v26/ic_launcher.xml','w').write('<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n  <background android:drawable="@drawable/ic_bg"/>\n  <foreground android:drawable="@drawable/ic_fg"/>\n  <monochrome android:drawable="@drawable/ic_mono"/>\n</adaptive-icon>\n')
# preview + 512 png
st=''.join(f'<stop offset="{o}" stop-color="{c}"/>' for o,c in GR)
defs=f'<linearGradient id="g" gradientUnits="userSpaceOnUse" x1="28" y1="28" x2="80" y2="80">{st}</linearGradient><linearGradient id="b" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="108" y2="108"><stop offset="0" stop-color="#1A120A"/><stop offset="1" stop-color="#3A2410"/></linearGradient><radialGradient id="r1" gradientUnits="userSpaceOnUse" cx="84" cy="18" r="75"><stop offset="0" stop-color="#FBBF24" stop-opacity=".25"/><stop offset="1" stop-color="#FBBF24" stop-opacity="0"/></radialGradient><radialGradient id="r2" gradientUnits="userSpaceOnUse" cx="16" cy="100" r="60"><stop offset="0" stop-color="#F97316" stop-opacity=".15"/><stop offset="1" stop-color="#F97316" stop-opacity="0"/></radialGradient>'
def art(P): return f'<g transform="translate(54 54) scale(1.1) translate(-54 -54)"><path d="{BR}" fill="none" stroke="{P}" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>'+''.join(f'<path d="{b}" fill="{P}"/>' for b in BARS)+'</g>'
bgs='<rect width="108" height="108" fill="url(#b)"/><rect width="108" height="108" fill="url(#r1)"/><rect width="108" height="108" fill="url(#r2)"/>'
def svg(i,shape,content,size): return f'<svg width="{size}" height="{size}" viewBox="0 0 108 108"><clipPath id="c{i}">{shape}</clipPath><g clip-path="url(#c{i})">{content}</g></svg>'
full=bgs+art('url(#g)'); mono='<rect width="108" height="108" fill="#3b3f5c"/>'+art('#d9dcff')
sqc='<rect width="108" height="108" rx="14"/>'; sq24='<rect width="108" height="108" rx="24"/>'
circ='<circle cx="54" cy="54" r="54"/>'; sq='<rect width="108" height="108" rx="30"/>'
open('/tmp/icon_final.html','w').write(f'<html><body style="margin:0;background:#1c1c22;padding:16px;width:700px"><svg width="0" height="0"><defs>{defs}</defs></svg><div style="display:flex;gap:18px;align-items:center">{svg(1,circ,full,150)}{svg(2,sq,full,150)}{svg(3,sqc,full,150)}{svg(4,sq,mono,110)}{svg(5,circ,full,48)}</div></body></html>')
open('/tmp/icon512.html','w').write(f'<html><body style="margin:0;background:transparent"><svg width="0" height="0"><defs>{defs}</defs></svg>{svg(9,sq24,full,512)}</body></html>')
