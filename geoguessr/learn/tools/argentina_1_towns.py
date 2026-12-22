"""Match every ENACOM (locality, area code) pair to official coordinates -> points.json"""
import openpyxl, xlrd, json, re, sys, unicodedata, collections, math, glob, os
sys.stdout.reconfigure(encoding="utf-8")
D = sys.argv[1]
fold = lambda s: "".join(c for c in unicodedata.normalize("NFD", s) if not unicodedata.combining(c)).upper()
def norm(s):
    s = fold(s)
    s = re.sub(r"\(.*?\)", " ", s)
    s = re.sub(r"[^A-Z0-9 ]", " ", s)
    rep = {"GRAL": "GENERAL", "CNEL": "CORONEL", "CNL": "CORONEL", "STA": "SANTA", "STO": "SANTO", "ING": "INGENIERO", "PTO": "PUERTO",
           "CDTE": "COMANDANTE", "CMTE": "COMANDANTE", "CTE": "COMANDANTE", "DR": "DOCTOR", "TTE": "TENIENTE", "SGTO": "SARGENTO", "CAP": "CAPITAN",
           "ALTE": "ALMIRANTE", "GDOR": "GOBERNADOR", "GOB": "GOBERNADOR", "PTE": "PRESIDENTE", "PDTE": "PRESIDENTE", "EST": "ESTACION", "COL": "COLONIA",
           "MTRO": "MINISTRO", "MAY": "MAYOR", "MYR": "MAYOR", "FTIN": "FORTIN", "BRIG": "BRIGADIER", "V": "VILLA", "S": "SAN", "STGO": "SANTIAGO"}
    return " ".join(rep.get(w, w) for w in s.split())
STOP = {"DE", "DEL", "LA", "EL", "LOS", "LAS", "Y"}
loose = lambda n: " ".join(w for w in n.split() if w not in STOP and w not in {"VILLA", "COLONIA", "ESTACION", "PUEBLO", "DOCTOR", "GENERAL", "INGENIERO"})

prov_of, head = {}, {}
sh = xlrd.open_workbook(os.path.join(D, "ind.xls")).sheet_by_index(0)
for i in range(1, sh.nrows):
    c, a, p = sh.row_values(i)
    prov_of[str(int(c))] = fold(p).strip(); head[str(int(c))] = a.strip()

import csv
g = json.load(open(os.path.join(D, "loc", "gist.json"), encoding="utf-8"))["files"]["datos.csv"]["content"]
pairs, lprov = collections.Counter(), {}
for r in csv.DictReader(g.splitlines()):
    c = r["código"].strip(); l = r["localidad"].strip()
    if l and c != "11": pairs[(l, c)] += 1; lprov[(l, c)] = fold(r["provincia"]).strip()
for c, l in head.items():
    if c != "11" and (l, c) not in pairs: pairs[(l, c)] += 1; lprov[(l, c)] = prov_of[c]
codes = {c for _, c in pairs}
print("pairs", len(pairs), "codes in table", len(codes), "missing vs list:", sorted(set(prov_of) - codes), "extra:", sorted(codes - set(prov_of)))

exact, lo = collections.defaultdict(list), collections.defaultdict(list)
seen = set()
for f, k in (("localidades-censales.json", "localidades_censales"), ("localidades.json", "localidades"), ("asentamientos.json", "asentamientos")):
    j = json.load(open(os.path.join(D, f), encoding="utf-8"))
    rows = j.get(k) or next(v for v in j.values() if isinstance(v, list))
    for x in rows:
        c = x["centroide"]; n = norm(x["nombre"]); rec = (c["lon"], c["lat"], fold(x["provincia"]["nombre"]), x["nombre"], f[:5])
        key = (n, round(c["lon"], 2), round(c["lat"], 2))
        if key in seen: continue
        seen.add(key); exact[n].append(rec); lo[loose(n)].append(rec)

PM = {"CAPITAL FEDERAL": "CIUDAD AUTONOMA DE BUENOS AIRES", "TIERRA DEL FUEGO": "TIERRA DEL FUEGO, ANTARTIDA E ISLAS DEL ATLANTICO SUR"}
def hint(loc):
    m = re.search(r"\((.*?)\)", fold(loc))
    if not m: return None
    h = re.sub(r"PROV(INCIA)?\.?|\bDE\b", " ", m.group(1)).strip(); return re.sub(r"\s+", " ", h) or None
def cands(loc, prov=None):
    n = norm(loc); c = exact.get(n)
    if not c: c = lo.get(loose(n), []) if loose(n) else []
    if prov:
        q = PM.get(prov, prov)[:9]
        if exact.get(n) and not any(x[2].startswith(q) for x in c): c = lo.get(loose(n), []) if loose(n) else []
        return [x for x in c if x[2].startswith(q)]
    h = hint(loc)
    if h:
        f = [x for x in c if h in x[2] or x[2].startswith(h[:6])]
        c = f or c
    return c
def km(a, b): return math.hypot((a[0]-b[0])*111.3*math.cos(math.radians((a[1]+b[1])/2)), (a[1]-b[1])*111.3)

by = collections.defaultdict(list)
for (l, c), n in pairs.items(): by[c].append(l)
fuzzy = []
from functools import lru_cache
@lru_cache(None)
def near(q): return [(n, x) for n, v in exact.items() for x in v if x[2].startswith(q)]
points, un, far, anchors = [], [], [], {}
for c, locs in by.items():
    p = PM.get(prov_of.get(c, ""), prov_of.get(c, ""))
    C = {l: cands(l, lprov[(l, c)]) for l in locs}
    # anchor: head town in its own province, otherwise densest combination
    h = [x for x in cands(head.get(c, ""), prov_of.get(c)) ]
    allc = [x for v in C.values() for x in v if p == "AMBA" or x[2].startswith(p[:8])]
    def score(a): return sum(min([km(a, x) for x in v] + [300]) for v in C.values() if v)
    pool = (h if len(h) == 1 else []) or list({(x[0], x[1]): x for x in h + allc}.values()) or [x for v in C.values() for x in v]
    if len(h) == 1 and allc and score(h[0]) > 1.6 * min(map(score, allc)) + 200: pool = allc
    if c == "11": a = (-58.45, -34.6)
    elif not pool: un += [(l, c) for l in locs]; continue
    else: a = min(pool, key=score)
    anchors[c] = [round(a[0], 3), round(a[1], 3)]
    lim = 380 if c[:2] in ("29", "28") or c in ("260", "2338") else 200
    for l, v in C.items():
        if not v:   # misspelt / shortened / lost ñ: closest similar name nearby in the same province
            import difflib
            q = PM.get(lprov[(l, c)], lprov[(l, c)])[:9]; n = norm(l.replace("&#039;", "'")); nt = set(n.split()) - STOP; best = None
            for (nm, x) in near(q):
                d = km(a, x)
                if d > 130: continue
                r = difflib.SequenceMatcher(None, n, nm).ratio()
                mt = set(nm.split()) - STOP
                if len(n) > 4 and nt and (nt <= mt or (mt <= nt and len(max(mt, key=len, default="")) > 5)): r = max(r, .9)
                if r >= .86 and (best is None or (r, -d) > best[0]): best = ((r, -d), x)
            if not best: un.append((l, c)); continue
            v = [best[1]]; fuzzy.append((l, c, best[1][3]))
        b = min(v, key=lambda x: km(a, x) + (0 if x[4] == "local" else 5))
        if km(a, b) > lim: far.append((l, c, round(km(a, b)))); continue
        points.append(dict(code=c, name=l, lon=b[0], lat=b[1], n=pairs[(l, c)], prov=b[2]))
AMBA = {fold(x) for x in ["Avellaneda","Lanús","Lomas de Zamora","Quilmes","Berazategui","Florencio Varela","Almirante Brown","Esteban Echeverría","Ezeiza","La Matanza","Morón","Ituzaingó","Hurlingham","Tres de Febrero","General San Martín","Vicente López","San Isidro","San Fernando","San Miguel","Tigre"]}
others = [(q["lon"], q["lat"]) for q in points]
dep = json.load(open(os.path.join(D, "departamentos.json"), encoding="utf-8"))["departamentos"]
loc = json.load(open(os.path.join(D, "localidades.json"), encoding="utf-8"))["localidades"]
for x in loc:
    c = x["centroide"]; pv = x["provincia"]["id"]; dn = fold((x["departamento"] or {}).get("nombre") or "")
    if (pv == "02" or (pv == "06" and dn in AMBA)) and c["lat"] < -34.35 and all(km((c["lon"], c["lat"]), o) > 1.5 for o in others):
        points.append(dict(code="11", name=x["nombre"], lon=c["lon"], lat=c["lat"], n=1, prov="AMBA"))
have = {p["code"] for p in points}
print("matched", len(points), "unmatched", len(un), "too far", len(far), "codes without any point:", [(c, head.get(c)) for c in sorted(codes - have)])
print("fuzzy", len(fuzzy), fuzzy[:45]); print("unmatched sample", un[:25]); print("far sample", far[:25])
json.dump(dict(points=points, anchors=anchors, head=head, prov=prov_of), open(os.path.join(D, "points.json"), "w", encoding="utf-8"), ensure_ascii=False)
