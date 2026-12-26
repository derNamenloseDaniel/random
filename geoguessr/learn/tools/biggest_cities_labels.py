"""Names of the chosen cities in English, German, the language and the script of the country from Wikidata (CC0), step 2 for biggest_cities.py: python biggest_cities_labels.py <cities500.txt> <wikidata folder> <ne places.geojson>

Writes labels.json into the wikidata folder. Slow on purpose: Wikidata answers 429 to more than one request at a time. Run again to go on."""
import sys,json,urllib.error,urllib.request,urllib.parse,time,concurrent.futures as cf
from biggest_cities_pick import *
WD=sys.argv[2]; S=Source(sys.argv[1],WD,sys.argv[3]); S.lab={}; want={}
for cc in LANDS:
    if cc in SKIP: continue
    for g in S.cities(cc):
        if g["q"]: want[g["q"]]={"en","de",LANG.get(cc,"en"),SCRIPT.get(cc,"en")}
def get(ids):
    langs=sorted(set().union(*(want[i] for i in ids))); u="https://www.wikidata.org/w/api.php?"+urllib.parse.urlencode(dict(action="wbgetentities",ids="|".join(ids),props="labels",languages="|".join(langs),format="json"))
    for k in range(6):
        try:
            r=json.load(urllib.request.urlopen(urllib.request.Request(u+"&maxlag=5",headers={"User-Agent":"static-map-builder/1.0"}),timeout=30))
            if "entities" in r: return {i:{l:v["value"] for l,v in e.get("labels",{}).items() if l in want[i]} for i,e in r["entities"].items() if i in want}
            w=6
        except urllib.error.HTTPError as e: w=min(90,int(e.headers.get("Retry-After") or 15)); print(e.code,"wait",w,flush=True)
        except Exception as e: w=5; print(e,flush=True)
        time.sleep(w)
    raise SystemExit("gave up, saved what is there")
import os
F=WD+"/labels.json"; out=json.load(open(F,encoding="utf-8")) if os.path.exists(F) else {}
q=sorted(i for i in want if i not in out); print(len(want),"wanted,",len(q),"open",flush=True)
for i in range(0,len(q),50):
    out.update(get(q[i:i+50])); json.dump(out,open(F,"w",encoding="utf-8"),ensure_ascii=False); time.sleep(1.2)
print("done",len(out))
