"""Population and names of the largest places from Wikidata (CC0), step 1 for biggest_cities.py: python biggest_cities_fetch.py <cities500.txt> <new wikidata folder>

Writes b000.tsv (population with date and rank) and n000.tsv (names), and so on. Run again after an error: what is there is kept. Then biggest_cities_labels.py."""
import sys, os, collections, urllib.request, urllib.parse, time, json
from concurrent.futures import ThreadPoolExecutor
GN, OUT = sys.argv[1:3]; os.makedirs(OUT, exist_ok=True)
LANDS = "TN SN GH NG ST KE UG RW BW NA ZA LS SZ TR LB IL PS JO OM AE QA GE KZ KG IN NP BT BD LK MN KR JP TW TH LA KH VN MY SG ID PH IS NO SE FI DK EE LV LT GB IE FR BE NL LU MC DE CH AT LI PL CZ SK HU SI ES PT AD IT SM MT HR BA RS ME XK AL MK GR BG RO CY RU UA CA US MX GT CR PA DO CO EC PE BO CL BR PY UY AR AU NZ".split()
by = collections.defaultdict(list)
for l in open(GN, encoding="utf-8"):
    f = l.rstrip("\n").split("\t")
    if f[8] in LANDS and f[7] in ("PPL","PPLA","PPLA2","PPLA3","PPLA4","PPLA5","PPLC","PPLG","PPLX","PPLL","STLMT") and int(f[14] or 0) > 0: by[f[8]].append((int(f[14]), f[0]))
ids = [i for c in LANDS for _, i in sorted(by[c], reverse=True)[:100]]
print(len(ids)); N = 250
def get(n):
    p = os.path.join(OUT, f"b{n:03d}.tsv")
    if os.path.exists(p) and os.path.getsize(p) > 200: return n, "kept"
    v = " ".join(f'"{i}"' for i in ids[n*N:(n+1)*N])
    q = f'''SELECT ?gn ?q ?pop ?t ?rank ?en ?de WHERE {{ VALUES ?gn {{ {v} }} ?q wdt:P1566 ?gn. OPTIONAL {{ ?q p:P1082 ?s. ?s ps:P1082 ?pop; wikibase:rank ?rank. OPTIONAL {{ ?s pq:P585 ?t }} }} OPTIONAL {{ ?q rdfs:label ?en FILTER(LANG(?en)="en") }} OPTIONAL {{ ?q rdfs:label ?de FILTER(LANG(?de)="de") }} }}'''
    q2 = f'''SELECT ?gn ?q ?l (LANG(?l) AS ?g) WHERE {{ VALUES ?gn {{ {v} }} ?q wdt:P1566 ?gn. {{ ?q rdfs:label ?l }} FILTER(LANG(?l) IN ("fr","nl","it","es","pt","pl","cs","sk","hu","sl","hr","bs","sq","ro","tr","da","sv","nb","fi","is","et","lv","lt","vi","id","ms","el","bg","sr","sr-ec","mk","ru","uk","ka","kk","ar","he","ne","bn","mn","ko","ja","zh","zh-tw","zh-hant","th","lo","km","lb")) }}'''
    for name, qq in ((p, q), (p.replace("b", "n", 1) if 0 else os.path.join(OUT, f"n{n:03d}.tsv"), q2)):
        for a in range(4):
            try:
                r = urllib.request.Request("https://query.wikidata.org/sparql", data=urllib.parse.urlencode({"query": qq}).encode(), headers={"Accept": "text/tab-separated-values", "User-Agent": "map-quiz-builder/1.0"})
                d = urllib.request.urlopen(r, timeout=70).read(); open(name, "wb").write(d); break
            except Exception as e: err = e; time.sleep(6 * (a + 1))
        else: return n, f"FAILED {err}"
    return n, "ok"
with ThreadPoolExecutor(3) as ex:
    for r in ex.map(get, range((len(ids) + N - 1) // N)): print(*r, flush=True)
