"""City sizes for the maps: replaces the last value of every city in learn/geo/<key>.js by its population in thousands.
python population.py <argentina|vietnam> <GeoNames country file, e.g. AR.txt> <ne_10m_populated_places_simple.geojson> <learn dir>
Run it once after geography.py (which writes the file with other weights).

Population: GeoNames, or the urban area from Natural Earth where that is larger. Places without a value: a tenth of the former weight, thousands."""
import sys, os, re, json, math, unicodedata
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from maplib import Proj
sys.stdout.reconfigure(encoding="utf-8")
WHO, GN, NE, OUT = sys.argv[1:5]
AR = WHO == "argentina"; P = Proj(-74.0, -21.4, 20) if AR else Proj(101.9, 23.6, 42)
FIX = {"San Luis": 183, "Monte": 18} if AR else {"Kinh Bắc": 30, "Quế Võ": 30}   # wrong or missing in the sources
SAME = {"tucuman": "sanmigueldetucuman", "catamarca": "sanfernandodelvalledecatamarca", "bariloche": "sancarlosdebariloche"}

def fold(s):
    s = re.sub(r"[^a-z0-9]", "", "".join(c for c in unicodedata.normalize("NFD", s.lower().replace("đ", "d")) if not unicodedata.combining(c)))
    return SAME.get(s, s)

places = []   # names, x, y, population in thousands
for l in open(GN, encoding="utf-8"):
    f = l.rstrip("\n").split("\t")
    if f[6] == "P" and f[7] not in ("PPLX", "PPLH", "PPLQ") and int(f[14] or 0):
        places.append(({fold(n) for n in [f[1], f[2], *f[3].split(",")] if n}, *P(float(f[5]), float(f[4])), int(f[14]) / 1000))
urban = [({fold(q["name"]), fold(q["nameascii"])}, *P(q["longitude"], q["latitude"]), q["pop_max"] / 1000)
         for q in (f["properties"] for f in json.load(open(NE, encoding="utf-8"))["features"]) if q["adm0name"] == WHO.title()]

def find(src, n, x, y, r):
    o = [(n not in names, -p, p) for names, a, b, p in src if math.hypot(a - x, b - y) < r
         and (n in names or any(len(n) > 5 and len(m) > 5 and (n in m or m in n) for m in names))]
    return min(o)[2] if o else 0

path = os.path.join(OUT, "geo", WHO + "-phone.js"); t = open(path, encoding="utf-8").read()
m = re.search(r'"cities":(\[\[.*?\]\])', t); C = json.loads(m.group(1)); no = []
for c in C:
    if c[3] < 0: continue   # across the border
    n = fold(c[0]); p = FIX.get(c[0]) or max(find(places, n, c[1], c[2], P.s * .35), find(urban, n, c[1], c[2], P.s * .3))
    if not p: no.append(c[0]); p = c[3] * .1
    c[3] = round(p) if p >= 10 else round(p, 1)
C.sort(key=lambda c: -c[3])
open(path, "w", encoding="utf-8", newline="\n").write(t[:m.start(1)] + json.dumps(C, ensure_ascii=False, separators=(",", ":")) + t[m.end(1):])
print(WHO, "biggest:", ", ".join(f"{c[0]} {c[3]}" for c in C[:45])); print("no value:", no)
