"""names_ids.json -> wd_names/<n>.json: English and local names from Wikidata (CC0), asked by the GeoNames id. Can be stopped and started again"""
import json,os,sys,time,urllib.request,urllib.parse,re,collections
from concurrent.futures import ThreadPoolExecutor
S=__import__('os').environ['WORK']+'/'; W=S+'wd_names/'; os.makedirs(W,exist_ok=True)
d=json.load(open(S+'work/names_ids.json',encoding='utf-8')); rows=d['rows']
LANG={'RU':'ru','JP':'ja','TH':'th','GR':'el','CY':'el','BG':'bg','UA':'uk','BY':'be','RS':'sr','MK':'mk','KZ':'kk','KG':'ky','TJ':'tg','MN':'mn','GE':'ka','AM':'hy','CN':'zh-hans zh-cn zh','TW':'zh-tw zh-hant zh','HK':'zh-hk zh-hant zh','MO':'zh-hk zh-hant zh','KR':'ko','KP':'ko','IL':'he','IR':'fa','AF':'fa ps','PK':'ur','BD':'bn','NP':'ne','LK':'si','MM':'my','LA':'lo','KH':'km','ET':'am','ER':'ti','BT':'dz','MV':'dv'}
for c in 'EG SA IQ SY LB JO YE OM AE QA BH KW LY SD DZ MA TN MR PS EH'.split(): LANG[c]='ar'
IN={'02':'te','40':'te','03':'as','26':'bn','28':'bn','09':'gu','13':'ml','16':'mr','19':'kn','23':'pa','25':'ta','22':'ta','33':'kok mr','12':'ur','21':''}
LATIN_IN={'17','18','20','29','30','31'}
def langs(r):
    if r[2]=='IN': return '' if r[3] in LATIN_IN else IN.get(r[3],'hi')
    return LANG.get(r[2],'')
ids=set()
for b,o in d['ids'].items():
    for n,v in o.items():
        for i in v[:3]:
            r=rows[str(i)]
            if langs(r) or r[4]>=20000 or b=='world' and i==v[0]: ids.add(i)
if __name__=='__main__':
    have=set()
    for f in os.listdir(W): have|=set(json.load(open(W+f,encoding='utf-8'))['asked'])
    todo=sorted(ids-have); print(len(ids),'wanted,',len(todo),'to ask'); L=sorted({l for r in rows.values() for l in langs(r).split()}|{'en'}); t0=time.time()
    def ask(part):
        if time.time()-t0>95: return 0
        q='SELECT ?g ?i ?l WHERE { VALUES ?g {'+' '.join(f'"{i}"' for i in part)+'} ?i wdt:P1566 ?g; rdfs:label ?l. FILTER(LANG(?l) IN ('+','.join(f'"{l}"' for l in L)+')) }'
        rq=urllib.request.Request('https://query.wikidata.org/sparql',data=urllib.parse.urlencode({'query':q,'format':'json'}).encode(),headers={'User-Agent':'map-label-names/1.0 (one-time lookup of place names)','Accept':'application/sparql-results+json'})
        for k in range(3):
            try:
                a=json.load(urllib.request.urlopen(rq,timeout=60))['results']['bindings']; break
            except Exception as e:
                print('retry',part[0],str(e)[:80]); time.sleep(5*(k+1))
        else: return 0
        o=collections.defaultdict(dict)
        for x in a: o[x['g']['value']].setdefault(x['i']['value'].rsplit('/',1)[1],{})[x['l']['xml:lang']]=x['l']['value']
        json.dump({'asked':part,'got':o},open(W+f'{part[0]}.json','w',encoding='utf-8'),ensure_ascii=False); return len(o)
    parts=[todo[i:i+350] for i in range(0,len(todo),350)]
    with ThreadPoolExecutor(3) as p: n=sum(p.map(ask,parts))
    print('found',n,'in',round(time.time()-t0),'s, files',len(os.listdir(W)))
