"""Road numbers of Puerto Rico: data of learnable-road-numbers-puerto-rico.html (puerto-rico-roads): the first digit from 300 on, and five strips for 100 to 199

    python -X utf8 puerto_rico_roads.py SRC LEARN       needs shapely 2.1

SRC: PR_mun.geojson = the 78 municipalities out of us-atlas counties-10m (US Census, public domain), ne_10m_admin_0_countries.geojson from Natural Earth (public domain)
PR_roads.json = {number: [municipalities]} from https://query.wikidata.org (CC0): every item "Puerto Rico Highway N" with its P131 or P276
PR_list.json = the same with the two ends of each road: "List of highways in Puerto Rico" in the English Wikipedia
The rule (the same page and "1953 Puerto Rico highway renumbering"): numbers grow from the west to the east, 800 is San Juan, 900 the east coast. Which municipality belongs to which digit is counted here: the digit that most of its roads have. count() says how many roads fit."""
import json, os, sys
from collections import Counter, defaultdict
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
import shapely
from shapely import make_valid
from shapely.geometry import box
from shapely.ops import unary_union

KEY = "puerto-rico-roads"; P = q.Proj(-67.3, 18.54, 300)
DIGIT = {"3": ("The southwest", "Mayagüez"), "4": ("The northwest", "Aguadilla"), "5": ("Around Ponce", "Ponce"), "6": ("The north", "Arecibo"), "7": ("The center and the southeast", "Caguas"), "8": ("San Juan and west of it", "San Juan"), "9": ("The east", "Humacao")}
STRIP = {"100": ("100 to 119", "Mayagüez"), "120": ("120 to 139", "Ponce"), "140": ("140 to 159", "Manatí"), "160": ("160 to 179", "San Juan"), "180": ("180 to 198", "Caguas")}
CITIES = [("San Juan", -66.106, 18.466, 418), ("Bayamón", -66.156, 18.399, 203), ("Carolina", -65.957, 18.381, 170), ("Ponce", -66.624, 18.01, 137), ("Arecibo", -66.716, 18.472, 88), ("Caguas", -66.049, 18.234, 87), ("Mayagüez", -67.14, 18.201, 73), ("Fajardo", -65.652, 18.326, 32), ("Guayama", -66.114, 17.984, 22), ("Humacao", -65.827, 18.15, 20), ("Yauco", -66.85, 18.035, 20), ("Cayey", -66.166, 18.112, 18), ("Manatí", -66.492, 18.427, 16), ("Aguadilla", -67.154, 18.427, 16), ("Coamo", -66.358, 18.08, 12), ("Cabo Rojo", -67.146, 18.087, 11), ("Utuado", -66.7, 18.266, 10)]


def count(roads, key, A):
    """{municipality: key of most of its roads}. Without a road of its own or with a tie: as most of its border"""
    H = defaultdict(Counter)
    for r, m in roads.items():
        for t in m: H[t][key(r)] += 1
    best = {m: [k for k, n in H[m].items() if n == max(H[m].values())] for m in A}; own = {m: b[0] for m, b in best.items() if len(b) == 1}
    while len(own) < len(A):
        m, k = max(((m, k) for m in A if m not in own for k in best[m] or set(own.values())), key=lambda x: sum(A[x[0]].boundary.intersection(A[n].buffer(.001)).length for n, v in own.items() if v == x[1])); own[m] = k; print("  by its neighbors:", m, k, dict(H[m]))
    fit = [r for r, m in roads.items() if key(r) in {own[t] for t in m}]; print(f"{len(fit)} of {len(roads)} roads fit, not {[(r, roads[r]) for r in roads if r not in fit]}"); return own


if __name__ == "__main__":
    SRC, LEARN = sys.argv[1:3]; A = {f["properties"]["name"]: make_valid(q.shape(f["geometry"])) for f in q.rd(f"{SRC}/PR_mun.geojson")["features"]}
    R, W = ({int(k): v for k, v in json.load(open(f"{SRC}/PR_{n}.json", encoding="utf-8")).items() if v} for n in ("roads", "list")); every = {**W, **R}
    d = count({r: every[r] for r in sorted(every) if 300 <= r < 1000}, lambda r: str(r)[0], A); far = ("Vieques", "Culebra"); main = {m: g for m, g in A.items() if m not in far}
    s = count({r: [t for t in {*W.get(r, []), *R.get(r, [])} if t not in far] for r in sorted({*W, *R}) if 100 <= r < 199}, lambda r: str(100 + (r - 100) // 20 * 20), main)
    A = dict(zip(A, shapely.coverage_simplify(shapely.set_precision(list(A.values()), .0001), .004))); join = lambda m: unary_union([A[t].buffer(.0005) for t in m]).buffer(-.0005); big = {c[0]: c[:3] for c in CITIES}
    L = {"1": [dict(key=k, n=n, g=k, geom=join([m for m in d if d[m] == k]), city=big[c]) for k, (n, c) in DIGIT.items()], "2": [dict(key=k, n=n, g=k, geom=join([m for m in s if s[m] == k]), city=big[c]) for k, (n, c) in STRIP.items()]}
    for l in L.values(): print({i["key"]: len(q._polys(i["geom"])) for i in l})
    land = unary_union(list(A.values())); f = land.bounds; fit = [*P(f[0], f[3]), *P(f[2], f[1])]
    D = q.write(KEY, LEARN, P, L, base=dict(land=land, names=[("Vieques", -65.43, 18.17), ("Culebra", -65.3, 18.35)], cities=CITIES), fit=fit, minarea=1)
    D["roads"] = {k: " ".join(str(r) for r in sorted(every) if 300 <= r < 1000 and str(r)[0] == k and k in {d[t] for t in every[r]}) for k in DIGIT} | {k: " ".join(str(r) for r in sorted({*W, *R}) if int(k) <= r < min(199, int(k) + 20) and any(s.get(t) == k for t in {*W.get(r, []), *R.get(r, [])})) for k in STRIP}
    q.write_js(f"{LEARN}/data/{KEY}.js", "window.LEARN_DATA", D); print(D["fit"], {l: {k: v["l"] for k, v in D["layers"][l]["items"].items()} for l in L}, D["roads"], os.path.getsize(f"{LEARN}/data/{KEY}.js") // 1000, "KB")
