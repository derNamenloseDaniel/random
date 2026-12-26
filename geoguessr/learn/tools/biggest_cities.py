"""The quiz "Biggest cities of each country" (learnable-cities-world.html): all cities in one small file, the map of every country in a file of its own.

    python biggest_cities.py <cities500.txt> <wikidata folder> <natural earth folder> <learn folder> [CC,CC,...]

Natural Earth 1:10m (public domain): countries.geojson, lines.geojson (borders of states), places.geojson, rivers.geojson, lakes.geojson, roads.geojson
Which cities, and what they are called: biggest_cities_pick.py, corrected by biggest_cities.txt. Phone codes and what a city is known for: from ../cities/, made by city_facts.py
Writes data/world-cities.js (every city), index/world-cities.js (for the overview) and lands/<CC>.js (map, roads, rivers, more towns, facts). With a list of countries only their maps are written again.
Every country has its own map units: the longer side is 800. Islands far away are moved closer (INSET).
"""
import sys, os, re, json, math, functools, hashlib, collections, concurrent.futures as cf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, shapely
from shapely import make_valid
from shapely.geometry import shape, box, MultiPolygon, MultiLineString
from shapely.ops import unary_union, linemerge, polylabel
import quizlib as q, biggest_cities_pick as pick
from maplib import merc

A3 = dict(XK="KOS", FR="FRA", NO="NOR", PS="PSX")
JOIN = {"CY": ("CYP", "CYN", "CNM", "ESB", "WSB"), "IN": ("IND",), "SO": ("SOM", "SOL")}
CRIMEA = (32, 44, 36.8, 46.35)  # part of Ukraine, as on the other maps
# box, scale, place of its top left corner (longitude, latitude): islands that would make the map much larger
INSET = dict(ES=[((-18.3, 27.5, -13.3, 29.5), 1, (-13.6, 37.6))], PT=[((-31.4, 36.8, -25, 39.8), .8, (-15.3, 42)), ((-17.4, 32.3, -16.1, 33.2), 1, (-12.6, 38.6))], JP=[((126.5, 25.9, 128.5, 27), 1.6, (131, 43.6))])
LINES = dict(FR="region", ES="region", IT="region", GB="meta")  # the larger parts, not the departments and provinces
NO_LINES = set("SI MK LV LU AL ME XK EE CY LB IL UG RW".split())  # states so small that the lines are only noise
TIERS = ((0, 10), (10, 20), (20, 40)); ROOM = dict(land=17000, around=9000, roads=13000, rivers=5000, lakes=3500, lines=8000)  # bytes
TABLE = str.maketrans({"ø": "o", "Ø": "O", "ł": "l", "Ł": "L", "đ": "d", "Đ": "D", "ı": "i", "ß": "ss", "æ": "ae", "Æ": "Ae", "ð": "d", "þ": "th", "Þ": "Th", "ə": "e", "œ": "oe"})
OWN = dict(AR="phone-codes-argentina", BR="phone-codes-brazil", MX="phone-codes-mexico", ZA="phone-codes-south-africa", VN="phone-codes-vietnam", US="highways-usa", CA="provinces-canada", DE="districts-germany", AT="states-austria", CH="cantons-switzerland", ID="kabupaten-indonesia", PH="provinces-philippines", IN="poles-india", JP="phone-codes-japan",
  RU="phone-codes-russia", NO="highways-norway", PE="provinces-peru", IE="road-numbers-ireland", GB="road-numbers-britain", PL="road-numbers-poland", FI="road-numbers-finland", TH="phone-codes-thailand", TR="phone-codes-turkey", FR="phone-codes-france", IT="phone-codes-italy", ES="provinces-spain")
key = lambda cc, n: cc + re.sub(r"[^A-Za-z0-9]", "", pick.plain(n.translate(TABLE)))
both = lambda en, de: en if de in ("", en) else f"{en}~{de}"
rd = functools.lru_cache(None)(lambda p: json.load(open(p, encoding="utf-8")))
parsed = functools.lru_cache(None)(lambda p: [(f["properties"], shape(f["geometry"])) for f in rd(p)["features"] if f["geometry"] and f["geometry"]["coordinates"]])
polys = lambda g: MultiPolygon([p for p in shapely.get_parts(shapely.get_parts(g, return_index=False)) if p.geom_type == "Polygon"]) if g.geom_type == "GeometryCollection" else g
strings = lambda g: [l for l in shapely.get_parts(shapely.get_parts(g)) if l.geom_type == "LineString" and l.length]


class Flat:  # longitude and latitude to map units, not rounded
    def __init__(s, w, top, scale): s.w, s.t, s.s = w, merc(top), scale
    def __call__(s, g): return shapely.transform(g, lambda a: np.column_stack(((a[:, 0] - s.w) * s.s, (s.t - np.degrees(np.log(np.tan(np.pi / 4 + np.radians(a[:, 1]) / 2)))) * s.s)))
    def at(s, lon, lat): return (lon - s.w) * s.s, (s.t - merc(lat)) * s.s


@functools.lru_cache(None)
def load(NE):
    """every country with the outline it has on the other maps: {a3: geometry}"""
    C = {}; name = {}
    for f in rd(NE + "/countries.geojson")["features"]:
        a = f["properties"]; g = make_valid(shape(f["geometry"])); C[a["ADM0_A3"]] = polys(g); name[a["ADM0_A3"]] = (a["ISO_A2_EH"], a["NAME_EN"], a["NAME_DE"])
    ru = shapely.get_parts(C["RUS"]); b = box(*CRIMEA); C["RUS"] = MultiPolygon([p for p in ru if not b.contains(p)]); C["UKR"] = unary_union([C["UKR"], *[p for p in ru if b.contains(p)]])
    C["RUS"] = MultiPolygon([p if p.bounds[0] > -100 else shapely.transform(p, lambda a: a + [360, 0]) for p in shapely.get_parts(C["RUS"])])
    for k, v in JOIN.items(): C[v[0]] = unary_union([C.pop(a) for a in v if a in C])
    return C, name


def small(items, room, path):  # as many of the important ones as there is room for
    out = ""
    for r in sorted({r for r, _ in items}):
        p = path([g for k, g in items if k <= r]);
        if len(p) > room: return out or p if len(p) < 1.6 * room else out
        out = p
    return out


def land(cc, NE, cities, towns, N, facts):
    C, name = load(NE); C = dict(C); own3 = next(a for a, v in name.items() if v[0] == cc and a in C) if cc not in A3 else A3[cc]; own = C[own3]
    if cc in pick.BOX: own = polys(own.intersection(box(*pick.BOX[cc]).union(unary_union([box(*i[0]) for i in INSET.get(cc, [])]))))
    ins = INSET.get(cc, []); far = unary_union([box(*i[0]) for i in ins]) if ins else None; main = polys(own.difference(far)) if ins else own
    pts = [c for c in cities if not far or not far.contains(shapely.Point(c["lon"], c["lat"]))]; ps = list(shapely.get_parts(main)); top = max(p.area for p in ps); P0 = shapely.points([(c["lon"], c["lat"]) for c in pts])
    keep = [p for p in ps if p.area > .008 * top or shapely.dwithin(p, P0, .06).any()]; w, s, e, n = unary_union(keep).bounds; n = min(n, dict(CA=70, RU=74, NO=71.4, US=49.6).get(cc, 84)); s = max(s, -56)
    for b, k, at in ins: w = min(w, at[0]); e = max(e, at[0] + (b[2] - b[0]) * k); n = max(n, at[1]); s = min(s, at[1] - (b[3] - b[1]) * k)
    size = max(e - w, merc(n) - merc(s)); P = Flat(w, n, 800 / size); W, H = P.at(e, s); mw, mh = max(W * .3, H * 1.05 - W / 2, 30), max(H * .3, W * .7 - H / 2, 30); view = box(-mw, -mh, W + mw, H + mh)
    geo = box(max(-180, w - mw / P.s), -80, e + mw / P.s, 83); a = merc(83); lat = lambda y: math.degrees(2 * math.atan(math.exp(math.radians(P.t - y / P.s))) - math.pi / 2); geo = box(max(-180, w - mw / P.s), max(-80, lat(H + mh)), e + mw / P.s, min(83, lat(-mh)))
    near = {k: g for k, g in C.items() if g.intersects(geo)}; near[own3] = C[own3]; ks = list(near); tol = .55
    def moved(g):  # the far islands of the country itself
        out = []
        for b, k, at in ins:
            p = polys(own.intersection(box(*b)));
            if not p.is_empty: h = P(p); x, y = P.at(b[0], b[3]); u, v = P.at(*at); out.append(shapely.transform(h, lambda a: (a - [x, y]) * k + [u, v]))
        return out
    def spot(lon, lat):
        for b, k, at in ins:
            if b[0] < lon < b[2] and b[1] < lat < b[3]: x, y = P.at(b[0], b[3]); u, v = P.at(*at); p, q_ = P.at(lon, lat); return (p - x) * k + u, (q_ - y) * k + v
        return P.at(lon, lat)
    frames = [box(*P.at(at[0], at[1]), *[(a + d) for a, d in zip(P.at(*at), ((P.at(b[2], 0)[0] - P.at(b[0], 0)[0]) * k, (P.at(0, b[1])[1] - P.at(0, b[3])[1]) * k))]) for b, k, at in ins]; hide = unary_union(frames) if frames else None
    cut = [P(make_valid(near[k].intersection(box(-180, -80, 200, 83.5)))) for k in ks]; small_ = lambda g, m: MultiPolygon([p for p in shapely.get_parts(polys(g)) if p.area > m]) if not g.is_empty else g
    for tol, tiny in ((.35, .35), (.5, .5), (.7, 1), (1, 2), (1.3, 4), (1.6, 9)):  # coarser until it fits
        G = dict(zip(ks, shapely.coverage_simplify(cut, tol))); me = make_valid(G[own3])
        if cc in pick.BOX: me = polys(me.intersection(unary_union([P(box(*pick.BOX[cc]))]).buffer(.01)))
        if ins: me = polys(me.difference(P(far)))
        mine = unary_union([small_(me, tiny), *[small_(g.simplify(.2), .3) for g in moved(own)]]); D = q.area_path(mine, .35)
        if len(D) < ROOM["land"]: break
    others = {k: make_valid(g).intersection(view) for k, g in G.items() if k != own3}
    if cc in pick.BOX: rest = make_valid(make_valid(G[own3]).intersection(view)).difference(P(box(*pick.BOX[cc])).buffer(.01)); others["_"] = polys(rest)
    if hide: others = {k: g.difference(hide) for k, g in others.items()}
    around = unary_union([shapely.make_valid(g) for g in others.values() if not g.is_empty]) if others else None
    for t in (.4, .8, 1.3, 2, 3):
        R = q.area_path(polys(around).simplify(t), 2 + t) if around and not around.is_empty else ""
        if len(R) < ROOM["around"]: break
    keys = [k for k in others if k != "_" and not others[k].is_empty]; edge = []; far_ = []; tree = {k: G[k].boundary for k in [own3, *keys]}
    for i, a in enumerate([own3, *keys]):
        for b in [own3, *keys][i + 1:]:
            if tree[a].intersects(tree[b]): (edge if a == own3 else far_).extend(strings(tree[a].intersection(tree[b])))
    def joined(ls): u = unary_union(ls) if ls else MultiLineString([]); return linemerge(u) if u.geom_type == "MultiLineString" and not u.is_empty else u
    line = shapely.union(joined(edge).simplify(.3), joined(far_).simplify(1.5)).intersection(view); borders = q.line_path(MultiLineString(strings(line.difference(hide) if hide else line)))
    inner = []
    if cc not in NO_LINES:
        inner = [P(g) for a, g in parsed(NE + "/lines.geojson") if a["ADM0_A3"] == own3 and re.search(LINES.get(cc, "."), a["FEATURECLA"])]; sea = mine.buffer(-.6)
        for t in (.4, .7, 1.1, 1.8):
            lines = q.line_path(MultiLineString([l for l in strings(joined(inner).simplify(t).intersection(sea)) if l.length > 1.2])) if inner else ""
            if len(lines) < ROOM["lines"]: break
        else: lines = "" if len(lines) > 1.6 * ROOM["lines"] else lines
    else: lines = ""
    lines += "".join(q.line_path(f.exterior) for f in frames)
    # roads, rivers and lakes of the country and a little around it
    zone = box(-W * .04 - 8, -H * .04 - 8, W * 1.04 + 8, H * 1.04 + 8).intersection(view); zg = P(geo); wide = (w - 1, s - 1, e + 1, n + 1); touch = lambda g: g.bounds[0] < wide[2] and g.bounds[2] > wide[0] and g.bounds[1] < wide[3] and g.bounds[3] > wide[1]
    def lay(file, rank, ok, t, inside):
        o = []
        for a, g in parsed(f"{NE}/{file}.geojson"):
            if ok(a) and touch(g): h = P(g).intersection(inside); h = h.difference(hide) if hide else h; o += [(rank(a), h)] if not h.is_empty else []
        return o
    lp = lambda t, m: lambda gs: q.line_path(MultiLineString([l for l in strings(joined([l for g in gs for l in strings(g)]).simplify(t)) if l.length > m]))
    roads = small(lay("roads", lambda p: p["scalerank"], lambda p: "Ferry" not in (p["type"] or ""), .5, mine.buffer(.5)), ROOM["roads"], lp(.5, 1.5)); rivers = small(lay("rivers", lambda p: p["scalerank"], lambda p: True, .5, mine.buffer(1)), ROOM["rivers"], lp(.6, 3))
    ap = lambda gs: q.area_path(polys(unary_union([make_valid(g) for g in gs])).simplify(.5), .8); lakes = small([(r, polys(make_valid(g))) for r, g in lay("lakes", lambda p: p["scalerank"], lambda p: True, .5, zone)], ROOM["lakes"], ap)
    f1 = lambda v: round(v, 1); names = []
    for k in keys:  # the neighbors that are large enough on the map for their name
        part = polys(make_valid(others[k].intersection(box(-mw * .8, -mh * .8, W + mw * .8, H + mh * .8)))); part = max(shapely.get_parts(part), key=lambda p: p.area, default=None) if not part.is_empty else None
        if part is None or part.area < 900: continue
        c = polylabel(part, 2); r = part.exterior.distance(c)
        if r > 12: iso, en, de = name[k]; en, de = N.get(iso, (en, de)); names.append([both(en, de), f1(c.x), f1(c.y)])
    xy = {}; T = []
    for c in cities + towns: x, y = spot(c["lon"], c["lat"]); c["x"], c["y"] = f1(min(max(x, 2), W - 2)), f1(min(max(y, 2), H - 2))  # a town right at the border, as Narva, stays on the map
    big = sorted(cities + towns, key=lambda c: -c["p"]); label = lambda c: both(c["en"], c["de"]) if cc not in pick.LANG and cc in pick.SCRIPT else c["loc"]
    for i, c in enumerate(big):
        if c in towns: T.append([label(c), c["x"], c["y"], round(c["p"] / 1000), f1(min(math.hypot(c["x"] - d["x"], c["y"] - d["y"]) for d in big[:i]) if i else 99)])
    data = dict(fit=[0, 0, f1(W), f1(H)], base=dict(own=D, land=R, borders=borders, lines=lines, names=names), geo=dict(roads=[["", roads, 9]] if roads else [], rivers=[["", rivers]] if rivers else [], lakes=lakes, towns=T), facts=facts(cc, big, label))
    return cc, data, [(c["loc"], c["x"], c["y"]) for c in cities]


def own_facts(OUT, cc):  # what city_facts.py found out: folded name -> [population, phone code, capital of, known for]
    o = {}
    for f in [OWN.get(cc), "world"]:
        if not f: continue
        t = open(f"{OUT}/cities/{f}.js", encoding="utf-8").read(); t = t[t.index("`") + 1:t.rindex("`")]
        for l in t.split("\n"):
            v = (l.split("|") + [""] * 7)[:7]; k = pick.fold(v[0].split(",")[0])
            if f == "world": o.setdefault("*" + k, v)
            else: o.setdefault(k, v)
    return o


def facts_of(OUT, N):
    def f(cc, big, label):
        O = own_facts(OUT, cc); L = []
        for c in big:
            v = next((O[pick.fold(k)] for k in (c["loc"], c["en"], c["de"], c["n"]) if pick.fold(k) in O), None); cap = c["c"] == "PPLC"; w = next((O["*" + pick.fold(k)] for k in (c["loc"], c["en"], c["de"], c["n"]) if cap and "*" + pick.fold(k) in O), None)
            row = [label(c).split("~")[0], c["x"], c["y"], c["p"] if c["p"] < 1e4 else round(c["p"], -3 if c["p"] < 1e6 else -4), v[4] if v else "", (v and v[5]) or (w and w[5]) or (both(*N[cc]) if cap else ""), (v and v[6]) or (w and w[6]) or ""]
            L.append("|".join(map(str, row)).rstrip("|"))
        return "\n".join(L)
    return f


def job(a): return land(*a[:5], facts_of(a[5], a[4]))


def world_names(OUT):  # ISO -> English and German name, as in the quiz of all countries
    t = open(OUT + "/data/world.js", encoding="utf-8").read(); I = json.loads(t[t.index("{"):].rstrip().rstrip(";"))["layers"]["country"]["items"]; d = {}; sec = ""; L = open(OUT + "/tools/de/data.txt", encoding="utf-8").read().split("\n")
    for i, l in enumerate(L):
        if l.startswith("## "): sec = l[3:].strip()
        elif sec in ("*", "world") and l[:1] != "=" and i + 1 < len(L) and L[i + 1][:1] == "=" and (sec == "world" or l not in d): d[l] = L[i + 1][2:] or l
    return {k: (v["n"], d.get(v["n"], v["n"])) for k, v in I.items()}


DECODE = """  const de = typeof document !== "undefined" && document.documentElement.lang === "de" ? 1 : 0, say = t => { const a = t.split("~"); return a[de] ?? a[0]; }, ABC = {ø:"o", Ø:"O", ł:"l", Ł:"L", đ:"d", Đ:"D", ı:"i", ß:"ss", æ:"ae", Æ:"Ae", ð:"d", þ:"th", Þ:"Th", ə:"e", œ:"oe"};
  const keyOf = (cc, n) => cc + n.split("~")[0].replace(/[^\\x00-\\x7f]/g, c => ABC[c] || c).normalize("NFD").replace(/[^A-Za-z0-9]/g, ""), tier = i => i < 10 ? "top" : i < 20 ? "next" : "more";
"""


def main():
    GN, WD, NE, OUT = sys.argv[1:5]; OUT = OUT.rstrip("/"); S = pick.Source(GN, WD, NE + "/places.geojson"); N = world_names(OUT); every = [c for c in pick.LANDS if c not in pick.SKIP]; todo = sys.argv[5].split(",") if len(sys.argv) > 5 else every
    os.makedirs(OUT + "/lands", exist_ok=True); jobs = []; F = OUT + "/data/world-cities.js"; old = {m[1]: m[0] for m in re.finditer(r"^([A-Z]{2}) [0-9a-f]{6} .*$", open(F, encoding="utf-8").read(), re.M)} if os.path.exists(F) else {}
    slim = lambda c: {k: v for k, v in c.items() if k not in ("alt", "K", "asc")}; C = {}
    for cc in todo:
        a = S.cities(cc); n = pick.COUNT(cc); ids = {c["id"] for c in a}; more = [c for c in S.cities(cc, extra=70 if cc in pick.LARGE else 40) if c["id"] not in ids]; C[cc] = [slim(c) for c in a]; jobs.append((cc, NE, C[cc], [slim(c) for c in more], N, OUT))
    rows = {}
    with cf.ProcessPoolExecutor(4) as ex:
        for cc, D, at in ex.map(job, sorted(jobs, key=lambda j: j[0] not in ("RU", "CA", "US", "ID"))):
            js = f"/* made by tools/biggest_cities.py */\nwindow.LEARN_LAND = {json.dumps({k: v for k, v in D.items() if k != 'facts'}, ensure_ascii=False, separators=(',', ':'))};\nwindow.LEARN_CITIES = `{D['facts'].replace('`', chr(8217))}`;\n"
            open(f"{OUT}/lands/{cc}.js", "w", encoding="utf-8", newline="\n").write(js); o = []; seen = set(); latin = cc in pick.LANG or cc not in pick.SCRIPT
            for c, (_, x, y) in zip(C[cc], at):
                name = c["loc"] if latin else both(c["en"], c["de"]); x2 = both(c["en"], c["de"]) if latin and (c["en"], c["de"]) != (c["loc"],) * 2 else ""; k = key(cc, name.split("~")[0]); assert k not in seen and len(k) > 3, k; seen.add(k)
                o.append("|".join([name, f"{x:g}", f"{y:g}", f"{c['p'] / 1000:.{1 if c['p'] < 1e4 else 0}f}", c["scr"], x2]).rstrip("|"))
            rows[cc] = f"{cc} {hashlib.sha1(js.encode()).hexdigest()[:6]} " + ";".join(o); print(cc, len(o), len(js) // 1024, "KB", {k: len(v) // 1000 for k, v in D["base"].items() if isinstance(v, str)}, {k: len(json.dumps(v)) // 1000 for k, v in D["geo"].items()}, D["fit"][2:], flush=True)
    rows = {**old, **rows}; rows = [rows[c] for c in every if c in rows]
    js = """/* The biggest cities of every country, made by tools/biggest_cities.py: country, version of its map in ../lands/, then its cities by size: name on signs|x|y|population in thousands|local script|other name (English~German).
   All cities are always there, so that the progress of every country is known. The map of a country is loaded when it is chosen: ?set=FR, or the one with the city of ?find=Lyon, else the one that was open last. */
(t => {
""" + DECODE + """  const layers = {top:{items:{}}, next:{items:{}}, more:{items:{}}}, lands = {}, R = .5;
  for (const l of t.trim().split("\\n")) { const cc = l.slice(0, 2); lands[cc] = l.slice(3, 9); l.slice(10).split(";").forEach((c, i) => { const [n, x0, y0, p, w, o] = c.split("|"), x = +x0, y = +y0, name = say(n), v = {n:name, g:cc, c:0, r:i + 1, p:p * 1000, d:`M${x - R},${y - R}L${x + R},${y - R}L${x + R},${y + R}L${x - R},${y + R}Z`, l:[[x, y, R]], b:[x - R, y - R, x + R, y + R]}; if (w) v.w = w; if (o && say(o) !== name) v.x = say(o); v.alt = [...new Set([...n.split("~"), ...(o || "").split("~"), w])].filter(a => a && a !== name); layers[tier(i)].items[keyOf(cc, n)] = v; }); }
  window.LEARN_DATA = {fit:[0, 0, 800, 800], layers, lands, base:{}};
  if (typeof document === "undefined") return; // the tools and tests read all countries at once
  const url = new URLSearchParams(location.search), ask = url.get("land") || url.get("set"), find = url.get("find"); let last = null; try { last = JSON.parse(localStorage.getItem("cities.land")); } catch {} const land = [ask, url.get("set"), document.documentElement.dataset.set, find && Object.values(layers).flatMap(l => Object.values(l.items)).find(v => v.n === find)?.g, last, de ? "DE" : "US"].find(c => lands[c]); window.LEARN_DATA.land = land; try { localStorage.setItem("cities.land", JSON.stringify(land)); } catch {}
  window.LEARN_SHOW = () => { const M = window.LEARN_LAND, D = window.LEARN_DATA; D.fit = M.fit; D.base = M.base; M.base.names = M.base.names.map(([n, x, y]) => [say(n), x, y]); const F = Object.fromEntries(window.LEARN_CITIES.split("\\n").map(l => l.split("|")).map(a => [a[1] + "," + a[2], a])); for (const l of Object.values(layers)) for (const v of Object.values(l.items)) if (v.g === land) { const a = F[v.l[0][0] + "," + v.l[0][1]] || []; if (a[5]) v.cap = say(a[5]); if (a[6]) v.known = say(a[6]); } const G = window.LEARN_GEO = M.geo; G.towns = G.towns.map(([n, ...r]) => [say(n), ...r]); M.base.cities = Object.values(layers).flatMap(l => Object.values(l.items)).filter(v => v.g === land).map(v => [v.n, v.l[0][0], v.l[0][1], v.p / 1000]); };
  document.write(`<script src="${document.currentScript.src.replace(/data\\/world-cities\\.js.*/, "lands/")}${land}.js?v=${lands[land]}"><\\/script><script>LEARN_SHOW()<\\/script>`);
})(`
""" + "\n".join(rows) + "\n`);\n"
    open(F, "w", encoding="utf-8", newline="\n").write(js); print("world-cities.js", len(js.encode()) // 1024, "KB", sum(r.count(";") + 1 for r in rows), "cities,", len(rows), "countries")
    cs = rd(NE + "/countries.geojson")["features"]; w = Flat(-170, 78, 100 / 345); th = unary_union([make_valid(shape(f["geometry"])).intersection(box(-170, -56, 180, 78)).buffer(.05) for f in cs]); th = polys(w(th)).simplify(.5); H = w.at(0, -56)[1]
    ix = """(window.LEARN_INDEX ||= {})["world-cities"] = (t => {
""" + DECODE + """  const items = {top:[], next:[], more:[]}; for (const l of t.trim().split("\\n")) l.slice(3).split(";").forEach((c, i) => { const [n, o = ""] = c.split("|"), x = say(o); items[tier(i)].push([keyOf(l.slice(0, 2), n), say(n), x.length > 5 && x !== say(n) ? x : "", l.slice(0, 2)]); }); return {w:""" + f"{w.at(180, 0)[0]:.1f}, h:{H:.1f}, thumb:" + json.dumps({"": q.area_path(th, .5)}, separators=(",", ":")) + """, items};
})(`
""" + "\n".join(r[:3] + ";".join("|".join([c.split("|")[0], *c.split("|")[5:6]]) for c in r[10:].split(";")) for r in rows) + "\n`);\n"
    open(OUT + "/index/world-cities.js", "w", encoding="utf-8", newline="\n").write(ix); print("index", len(ix.encode()) // 1024, "KB")


if __name__ == "__main__": sys.stdout.reconfigure(encoding="utf-8"); main()
