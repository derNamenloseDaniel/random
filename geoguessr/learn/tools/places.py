"""Small towns for the road maps: adds `window.LEARN_GEO.towns` to learn/geo/<key>.js, [name, x, y, population in thousands, reach].
python places.py <argentina|brazil|mexico|south-africa|vietnam> <GeoNames cities500.txt> <learn dir> [localidades-censales.json]
Run it after geography.py / road_map.py and population.py. Argentina takes every place of the official census list, so that empty regions have their villages.

reach = distance to the next more important place, in map units. A town is written as soon as its reach is wide enough on screen: empty regions show
villages early, busy ones only when zoomed in, and a name that is on the map stays there while zooming in."""
import sys, os, re, json, math, unicodedata
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from maplib import Proj, sunk
sys.stdout.reconfigure(encoding="utf-8")
WHO, GN, OUT = sys.argv[1:4]; CENSUS = sys.argv[4] if len(sys.argv) > 4 else None
P, CC, LEAST = {"argentina": (Proj(-74.0, -21.4, 20), "AR", 2.2), "brazil": (Proj(-74.1, 5.4, 20), "BR", 3.4), "mexico": (Proj(-117.2, 32.8, 26), "MX", 3.6),
                "south-africa": (Proj(16.4, -22.0, 48), "ZA", 6), "vietnam": (Proj(101.9, 23.6, 42), "VN", 3.2)}[WHO]
fold = lambda s: re.sub(r"[^a-z0-9]", "", "".join(c for c in unicodedata.normalize("NFD", s.lower().replace("đ", "d")) if not unicodedata.combining(c)))
data = open(os.path.join(OUT, "data", WHO + "-phone.js"), encoding="utf-8").read(); path = os.path.join(OUT, "geo", WHO + "-phone.js")
t = re.sub(r"\n?window\.LEARN_GEO\.towns = .*?;\n?$", "\n", open(path, encoding="utf-8").read(), flags=re.S).rstrip() + "\n"
m = re.search(r'"cities":(\[\[.*?\]\])', t) or re.search(r'"cities":(\[\[.*?\]\])', data); have = [c for c in json.loads(m.group(1)) if c[3] >= 0]
gn = []
for l in open(GN, encoding="utf-8"):
    f = l.rstrip("\n").split("\t")
    if f[8] == CC and f[1] != "Hoàng Sa" and not (CC == "MX" and f[1] == "Río Bravo") and not sunk(f[1], float(f[5])) and f[7] not in ("PPLX", "PPLH", "PPLQ", "PPLW"): gn.append([re.sub(r"^(Thị Trấn|Thị Xã|Huyện) |^Ciudad (?=Río Bravo)", "", f[1]), *P(float(f[5]), float(f[4])), int(f[14] or 0) / 1000, {fold(n) for n in [f[1], f[2], *f[3].split(",")]}])
if CENSUS:
    rows = []
    for x in json.load(open(CENSUS, encoding="utf-8"))["localidades_censales"]:
        a, b = P(x["centroide"]["lon"], x["centroide"]["lat"]); n = re.sub(r"\s*\(.*?\)", "", x["nombre"]).split(" - ")[0].strip()
        if x["provincia"]["id"] == "02" or x["centroide"]["lat"] < -56 or x["centroide"]["lat"] < -50 and x["centroide"]["lon"] > -62 or len(n) > 26: continue
        w = max([g[3] for g in gn if abs(g[1] - a) < 3 and abs(g[2] - b) < 3 and (fold(n) in g[4] or any(len(q) > 6 and fold(n) and (q in fold(n) or fold(n) in q) for q in g[4]))] or [0]); rows.append([n, a, b, w])
else: rows = [g[:4] for g in gn]
near, seen, keep = P.s * .04, [(c[1], c[2]) for c in have], []
rows = [r for r in rows if not any(math.hypot(c[1] - r[1], c[2] - r[2]) < (P.s * .25 if fold(c[0]) == fold(r[0]) else near) for c in have)]
for n, x, y, w in sorted(rows, key=lambda r: (-r[3], len(r[0]))):
    d = min(math.hypot(a - x, b - y) for a, b in seen)
    if d < LEAST: continue
    seen.append((x, y)); keep.append([n, x, y, round(w) if w >= 10 else round(w, 1), round(d, 1)])
open(path, "w", encoding="utf-8", newline="\n").write(t + "window.LEARN_GEO.towns = " + json.dumps(keep, ensure_ascii=False, separators=(",", ":")) + ";\n")
print(WHO, len(have), "cities,", len(keep), "more towns,", round(os.path.getsize(path) / 1000), "kB, widest:", [k[0] for k in sorted(keep, key=lambda k: -k[4])[:14]])
