"""-> site/geoguessr/learn/names/<geo or data file>.js: what the map of GeoGuessr (Google Maps in English) writes for our places.
Each place is matched by its position: a smooth curve from longitude and latitude to our x and y is fitted to the sure ones, the candidate nearest to it is the right one"""
import json,os,re,sys,unicodedata,collections,glob
import numpy as np
import importlib; globals().update(vars(importlib.import_module('3_wikidata')))
G=S+'site/geoguessr/learn/'; OUT=G+'labels/'; os.makedirs(OUT,exist_ok=True)
got={}
for f in os.listdir(W): got.update(json.load(open(W+f,encoding='utf-8'))['got'])
want={i for o in d['ids'].values() for v in o.values() for i in v}; alt={}
for l in open(S+'gn_dl/c500/cities500.txt',encoding='utf-8'):
    f=l.split('\t',4); i=int(f[0])
    if i in want: alt[i]=f[3].split(',')
SCRIPT={'th':'\u0e00-\u0e7f','ja':'\u3040-\u30ff\u4e00-\u9fff','el':'\u0370-\u03ff\u1f00-\u1fff','ka':'\u10a0-\u10ff','hy':'\u0530-\u058f','he':'\u0590-\u05ff','ko':'\uac00-\ud7af','km':'\u1780-\u17ff','lo':'\u0e80-\u0eff','my':'\u1000-\u109f','am':'\u1200-\u137f','si':'\u0d80-\u0dff','bn':'\u0980-\u09ff','ta':'\u0b80-\u0bff','te':'\u0c00-\u0c7f','kn':'\u0c80-\u0cff','ml':'\u0d00-\u0d7f','gu':'\u0a80-\u0aff','pa':'\u0a00-\u0a7f'}
def clean(s,cc):
    s=re.sub(r'\s*[（(].*?[)）]','',s).strip()
    if cc=='TH': s=re.sub(r'^(เทศบาล(นคร|เมือง|ตำบล)|องค์การบริหารส่วนตำบล|จังหวัด|อำเภอ|ตำบล)','',s)
    if cc in ('RU','UA','BY','KZ','KG','TJ','BG','RS','MK','MN'): s=re.sub(r'^([а-яёіїєқғүұһө-]+ )+(?=[А-ЯЁІЇЄҚӨҰҮ])','',s)
    if cc=='JP': s='東京' if s=='東京都' else re.sub(r'(?<=.)市$','',s) if s not in ('四日市','廿日市') else s
    if cc=='TW': s=re.sub(r'(?<=..)[市區区鎮鄉]$','',s)
    return s
def local(i):
    r=rows[str(i)]; ls=langs(r).split()
    if r[1]=='New Delhi': return 'नई दिल्ली'
    if not ls or r[2]=='HK' or r[2]=='MO': return ''
    g=got.get(str(i)) or {}
    for q in sorted(g,key=lambda k:int(k[1:])):
        for l in ls:
            if l in g[q]:
                s=clean(g[q][l],r[2])
                if s and not re.search('[A-Za-z]',s): return s
    c=[clean(a,r[2]) for l in ls if l in SCRIPT for a in alt[i] if re.fullmatch('['+SCRIPT[l]+r'\s\-ー々ヶ]+',a)]
    if ls==['ja']: k=[a for a in c if re.search('[\u4e00-\u9fff]',a)]; c=k if len(set(k))==1 or k and sorted(k,key=len)[0] in sorted(k,key=len)[-1] else []
    return min(c,key=len) if c else ''
# English names that differ from ours. Checked with the English Google Maps where a map of ours has them; everything else keeps its own spelling there, too
from english import EN
plain=lambda s:unicodedata.normalize('NFD',s).replace('\u0304','')
def english(n,cc):
    if cc=='JP': return unicodedata.normalize('NFC',plain(n))
    return n
def places(b):
    if b=='india': return [[n,0,0] for n in d['ids'][b]]
    p=next(q for q in (G+f'geo/{b}.js',G+f'data/{b}.js') if os.path.exists(q)); t=open(p,encoding='utf-8').read(); a=[]
    for m in re.finditer(r'"?\b(?:cities|towns)"?\s*:\s*(\[\[)',t):
        try: a+=[c for c in json.JSONDecoder().raw_decode(t[m.start(1):])[0] if isinstance(c[0],str)]
        except ValueError: pass
    return a
FIX={'New Delhi':'नई दिल्ली','Dhaka':'ঢাকা','Kingisepp':'Кингисепп','Yuryevets':'Юрьевец','Imeni Poliny Osipenko':'Имени Полины Осипенко'}
T=collections.Counter(); show={}
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from fixes import fix # fixes.txt: by hand
DEG=3
def fit(P,XY):
    f=lambda p:np.stack([np.ones(len(p)),*(p[:,0]**i*p[:,1]**j for i in range(DEG+1) for j in range(DEG+1) if 0<i+j<=DEG)],1); mu,sd=P.mean(0),P.std(0)+1e-9
    c=np.linalg.lstsq(f((P-mu)/sd),XY,rcond=None)[0]; return lambda q:f((np.atleast_2d(q)-mu)/sd)@c
for b in ('japan-prefectures','russia-phone','thailand-phone','world','india'):
    o=d['ids'][b]; a=[]
    for f in ('geo','data'):
        if os.path.exists(G+f'{f}/{b}.js'): break
    a=places(b)+(json.loads('[]')); pos=lambda i:(rows[str(i)][6]+(360 if rows[str(i)][6]<-168.9 and b!='world' else 0),rows[str(i)][5])
    sure=[(pos(o[c[0]][0]),c[1:3]) for c in a if len(o.get(c[0],[]))==1]
    if len(sure)<25: sure=[(pos(o[c[0]][0]),c[1:3]) for c in a if o.get(c[0])]
    P=np.array([s[0] for s in sure],float); XY=np.array([s[1] for s in sure],float); keep=np.ones(len(P),bool); big=np.array([rows[str(o[c[0]][0])][4]>=200000 for c in a if len(o.get(c[0],[]))==1]) if len(sure)>=25 else keep
    if len(big)==len(P) and big.sum()>40: keep=big # the big ones are surely right: they begin
    if len(P)>14:
        for _ in range(25):
            g=fit(P[keep],XY[keep]); e=np.hypot(*(g(P)-XY).T); keep=e<=(np.quantile(e,.55) if _<20 else max(4*np.median(e),1))
    else: g=None
    res={}; twice={}
    for c in a:
        v=o.get(c[0]) or []; i=None
        if v and g is not None:
            e=np.hypot(*(g(np.array([pos(q) for q in v]))-np.array(c[1:3])).T); k=int(e.argmin()); i=v[k] if e[k]<=max(e[0]-6,0) or k==0 else v[0]
            if e[k]>25: T[b+' far']+=1; i=None # another place with this name
        elif v: i=v[0]
        if i is None: T['none']+=1; continue
        cc=rows[str(i)][2]; en=english(c[0],cc); lo=FIX.get(c[0]) or local(i).split(',')[0]
        if en==c[0] and not lo: continue
        w=(en if en!=c[0] else '',lo)
        if c[0] in res and res[c[0]]!=w: twice[f'{c[0]}@{int(c[1]+.5)}']=w; continue
        res[c[0]]=w
    L=fix(b,[k+'|'+(w[0] or '')+('|'+w[1] if w[1] else '') for k,w in {**res,**twice}.items()])
    need_lo=[c for c in a if o.get(c[0]) and langs(rows[str(o[c[0]][0])])]; T[b]=len(L)
    if L: open(OUT+b+'.js','w',encoding='utf-8',newline='\n').write('window.LEARN_LABELS = `'+'\n'.join(L).replace('`',"'")+'`;\n')
    elif os.path.exists(OUT+b+'.js'): os.remove(OUT+b+'.js')
    print(f'{b}: {len(a)} places, {len(L)} differ, local {sum(1 for w in res.values() if w[1])} of {len(need_lo)}, twice {len(twice)}, far {T[b+" far"]}, {os.path.getsize(OUT+b+".js")//1024 if L else 0} KB'); show[b]=L
for b in show: print(b,show[b][:7],show[b][300:306],[x for x in show[b] if '@' in x][:6])
