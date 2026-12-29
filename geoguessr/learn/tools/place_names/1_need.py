"""Which names of places do the maps write, and which entry of GeoNames is each? -> names_need.json"""
import re,glob,os,json,collections
S=__import__('os').environ['WORK']+'/'; G=S+'site/geoguessr/learn/'
need=collections.defaultdict(dict)  # file -> name -> people
for p in glob.glob(G+'geo/*.js')+glob.glob(G+'data/*.js'):
    t=open(p,encoding='utf-8').read(); b=os.path.basename(p)[:-3]
    for key in ('cities','towns'):
        for m in re.finditer(r'"?\b'+key+r'"?\s*:\s*(\[\[)',t):
            i=m.start(1); d=0; q=False; j=i
            while True:
                c=t[j]
                if q:
                    if c=='\\': j+=1
                    elif c=='"': q=False
                elif c=='"': q=True
                elif c=='[': d+=1
                elif c==']':
                    d-=1
                    if not d: break
                j+=1
            try: a=json.loads(t[i:j+1])
            except Exception as e: print('??',b,key,str(e)[:60],t[i:i+80]); continue
            for c in a:
                if isinstance(c[0],str): need[b][c[0]]=max(need[b].get(c[0],0), (c[3] if len(c)>3 and isinstance(c[3],(int,float)) else 0))
print(len(need),'files',sum(map(len,need.values())),'names,',len({n for v in need.values() for n in v}),'different')
for b in sorted(need): print(b,len(need[b]),list(need[b].items())[:3])
json.dump(need,open(S+'work/names_need.json','w',encoding='utf-8'),ensure_ascii=False)
