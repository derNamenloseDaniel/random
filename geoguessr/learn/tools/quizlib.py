"""Writes learn/data/<key>.js and learn/index/<key>.js for the click quiz pages. Format: learn/QUIZ.md

    import quizlib as q
    P = q.Proj(-125, 49, 10)                                  # lon/lat of the top left corner, map units per degree (country about 300-900 units wide)
    gj = q.simplify("states.geojson", "10%", workdir, "TX_ID")  # keeps shared borders together, needs mapshaper (env MAPSHAPER)
    items = [dict(key="TX", n="Texas", a="TX", g="west", geom=q.shape(f["geometry"]), city=("Austin", -97.74, 30.27)) for f in gj["features"]]
    q.write("usa-states", LEARN_DIR, P, {"state": items})

geom is a shapely geometry in lon/lat: (Multi)Polygon = area, (Multi)LineString = road.
place = {key: (scale, dx, dy)} draws single items as an inset: map coordinates are multiplied by scale, then moved."""
import json, os, re, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from maplib import Proj, f1, rd, write_js  # noqa: F401  (Proj and rd are for the scripts)
from shapely.geometry import shape, mapping, MultiPolygon, Polygon, MultiLineString, LineString  # noqa: F401
from shapely.affinity import affine_transform
from shapely.ops import linemerge, polylabel, transform, unary_union


def simplify(src, keep, workdir, dissolve=None, fields=None, name="simple.json"):
    """mapshaper: simplify with shared borders, optionally dissolve by a field first. Returns GeoJSON."""
    exe = os.environ.get("MAPSHAPER") or "mapshaper"; out = os.path.join(workdir, name).replace("\\", "/"); src = src.replace("\\", "/")  # mapshaper cannot mix slashes
    cmd = [exe, "-i", src, "snap"] + (["-dissolve", dissolve] + (["copy-fields=" + fields] if fields else []) if dissolve else []) + ["-simplify", keep, "weighted", "keep-shapes", "-clean", "-o", out, "format=geojson"]
    subprocess.run(cmd, check=True, shell=os.name == "nt"); return rd(out)


def _polys(g): return [p for p in (g.geoms if hasattr(g, "geoms") else [g]) if p.geom_type == "Polygon" and p.area > 0]
def _lines(g): return [p for p in (g.geoms if hasattr(g, "geoms") else [g]) if p.geom_type == "LineString"]


def _d(pts, close):
    o = []
    for x, y in pts:
        p = f1(round(x, 1)) + "," + f1(round(y, 1))
        if not o or p != o[-1]: o.append(p)
    if close and len(o) > 1 and o[0] == o[-1]: o.pop()
    return "" if len(o) < (3 if close else 2) else "M" + "L".join(o) + ("Z" if close else "")


def area_path(g, minarea=0):
    ps = sorted(_polys(g), key=lambda p: -p.area); return "".join(_d(r.coords, True) for i, p in enumerate(ps) if not i or p.area >= minarea for r in [p.exterior, *p.interiors])


def line_path(g): return "".join(_d(l.coords, False) for l in _lines(g))


def nearest(points, land):
    """points = [(key, lon, lat)]: {key: the part of land that is nearest to one of its points}. For areas that nobody publishes as a free map"""
    from shapely.geometry import MultiPoint, Point
    from shapely.ops import voronoi_diagram
    at = {(x, y): k for k, x, y in points}; out = {}
    for c in voronoi_diagram(MultiPoint(list(at)), envelope=land.envelope.buffer(1)).geoms: out.setdefault(next(k for p, k in at.items() if c.contains(Point(p))), []).append(c.intersection(land))
    return {k: unary_union(v) for k, v in out.items()}


def phone_codes(country):
    """{code: towns} of a country code in the list of libphonenumber (pip install phonenumbers)"""
    import importlib, pkgutil, phonenumbers.geodata as g
    L = {}
    for m in pkgutil.iter_modules(g.__path__):
        if m.name.startswith("data"): L |= {k[len(country):]: v["en"] for k, v in importlib.import_module("phonenumbers.geodata." + m.name).data.items() if k.startswith(country) and "en" in v}
    return L


def join(by, workdir, keep):
    """{key: [geometry in lon/lat, ...]} -> {key: one geometry}, closed along the common borders and simplified together"""
    from shapely import make_valid
    f = os.path.join(workdir, "join.json"); json.dump({"type": "FeatureCollection", "features": [{"type": "Feature", "properties": {"id": k}, "geometry": mapping(unary_union([g.buffer(.0008) for g in v]).buffer(-.0008))} for k, v in by.items()]}, open(f, "w"))
    G = {x["properties"]["id"]: make_valid(shape(x["geometry"])) for x in simplify(f, keep, workdir, "id")["features"]}; assert set(G) == set(by), set(by) ^ set(G); return G


def project(g, P, put=None):
    h = transform(lambda x, y, z=None: ([P(a, b)[0] for a, b in zip(x, y)], [P(a, b)[1] for a, b in zip(x, y)]) if hasattr(x, "__iter__") else P(x, y), g)
    if put: s, dx, dy = put; h = affine_transform(h, [s, 0, 0, s, dx, dy])
    return h.buffer(0) if "Polygon" in h.geom_type else h


def _labels(g):
    ps = sorted(_polys(g), key=lambda p: -p.area); out = []
    for i, p in enumerate(ps[:6]):
        if i and p.area < .12 * ps[0].area: break
        c = polylabel(p, max(.05, p.area ** .5 / 60)); out.append([round(c.x, 1), round(c.y, 1), round(p.exterior.distance(c), 1)])
    return out


def _shades(geoms):
    """0-3 so that neighbors differ (greedy, most neighbors first)"""
    ks = list(geoms); nb = {k: set() for k in ks}
    for i, a in enumerate(ks):
        for b in ks[i + 1:]:
            if geoms[a].distance(geoms[b]) < .15: nb[a].add(b); nb[b].add(a)
    c = {}
    for k in sorted(ks, key=lambda k: -len(nb[k])):
        used = [c[n] for n in nb[k] if n in c]; c[k] = min(range(4), key=lambda v: (used.count(v), v))
    return c


older = lambda v: [t for n, t in v.get("more") or [] if re.match(r"Older name|Until ", n) and not v.get("line")][:1]  # former names, for the search of the overview


def ru_town(n):
    """a Russian town of GeoNames the way English texts write it: Novosëlovo = Novosyolovo, Ust’-Kut = Ust-Kut, Mirnyy = Mirny"""
    n = re.sub(r"(?<=sh|ch|zh)ë", "o", n.replace("’", "")).replace("ë", "yo").replace("Ë", "Yo")
    return re.sub(r"(iy|yy)\b", "y", n)


def write(key, out, P, layers, place=None, base=None, fit=None, minarea=.3, thumb=None, fits=None, rings=None):
    """layers = {layer id: [item, ...]}, item = dict(key, n, geom, g, a?, city=(name, lon, lat)?, img?, pics?, more?, from_?, to?, s? = short name for the map, p? = part of the country)
    or a clue: dict(key, n, g, img, on=[keys of the areas it is found in], two=[keys of two clues]?), see "Clue pages" in QUIZ.md
    base = dict(land=geom?, lines=geom?, names=[(text, lon, lat)]?, cities=[(name, lon, lat, population in thousands)]?, states=[(name, short name, geom)]?)
    fits = {layer id: [x0, y0, x1, y1]}: a layer that shows only a part of the map
    rings = {layer id: geom}: circles for distances, shown with the groups and slides that have `rings:1`
    thumb = layer id for the small picture on the overview (default: the first one with areas, or base["land"] for roads)"""
    place = place or {}; L = {}; IX = {}; allg = []; tg = {}
    for lid, items in layers.items():
        G = {i["key"]: project(i["geom"], P, place.get(i["key"])) for i in items if not i.get("on")}; assert len({i["key"] for i in items}) == len(items), "double keys in " + lid
        area = {k: v for k, v in G.items() if "Polygon" in v.geom_type}; sh = _shades(area); o = {}
        for i in items:
            k = str(i["key"]); assert re.fullmatch(r"[A-Za-z0-9]+", k), k
            if i.get("on"): # a clue without a shape of its own: the areas it is found in
                assert all(a in G for a in i["on"]), k; o[k] = {a: i[a] for a in ("n", "g", "on", "also", "two", "img", "sign", "hint", "src", "but", "like", "open", "only") if i.get(a)}
                if i.get("way"): o[k]["way"] = line_path(project(i["way"], P).simplify(.5))  # the line of a road, drawn once it is no secret
                continue
            g = G[i["key"]]; assert not g.is_empty, k
            r = dict(n=i["n"]);
            if i.get("a"): r["a"] = i["a"]
            r["g"] = str(i["g"]); r["c"] = sh.get(i["key"], 0)
            if i["key"] in area: r["d"] = area_path(g, minarea); r["l"] = _labels(g); tg.setdefault(lid, {}).setdefault(r["g"], []).append(g)
            else:
                m = linemerge(g) if g.geom_type == "MultiLineString" else g; ls = sorted(_lines(m), key=lambda l: -l.length); r["line"] = line_path(m)
                n = max(1, min(6, int(ls[0].length // 90))); r["l"] = [[round(q.x, 1), round(q.y, 1)] for q in (ls[0].interpolate((j + .5) / n, normalized=True) for j in range(n))]
            r["b"] = [round(v, 1) for v in g.bounds]; allg.append(r["b"])
            if i.get("city"):
                c = i["city"]; x, y = P(c[1], c[2]); s, dx, dy = place.get(i["key"], (1, 0, 0)); r["city"] = [c[0], round(x * s + dx, 1), round(y * s + dy, 1)]
            for a, b in (("img", "img"), ("draw", "draw"), ("more", "more"), ("from_", "from"), ("to", "to"), ("skip", "skip"), ("via", "via"), ("pics", "pics"), ("s", "s"), ("p", "p")):
                if i.get(a): r[b] = i[a]
            o[k] = r
        L[lid] = dict(items=o, **({"fit": [round(v, 1) for v in fits[lid]]} if fits and lid in fits else {}), **({"rings": line_path(project(rings[lid], P))} if rings and lid in rings else {})); IX[lid] = [[k, v["n"], v.get("a") or (v.get("city") or [""])[0], v["g"], *older(v)] for k, v in o.items() if not v.get("skip")]  # what is never asked does not count on the overview
    f = fit or [min(b[0] for b in allg), min(b[1] for b in allg), max(b[2] for b in allg), max(b[3] for b in allg)]; D = dict(fit=[round(v, 1) for v in f], layers=L)
    if base:
        B = {}; land = base.get("land") is not None and project(base["land"], P)
        if land: B["land"] = area_path(land, minarea)
        if base.get("lines") is not None: B["lines"] = line_path(project(base["lines"], P))
        if base.get("names"): B["names"] = [[t, *P(x, y)] for t, x, y in base["names"]]
        if base.get("cities"): B["cities"] = [[t, *P(x, y), round(w)] for t, x, y, w in base["cities"]]
        if base.get("states"): B["states"] = [[n, *_labels(project(g, P))[0], a] for n, a, g in base["states"]]
        D["base"] = B
        if not tg and land: tg = {"": {"": [land]}}
    write_js(os.path.join(out, "data", key + ".js"), "window.LEARN_DATA", D)
    t = tg[thumb or next(iter(tg))]; un = {g: unary_union([x.buffer(.05) for x in v]) for g, v in t.items()}; w, h = f[2] - f[0], f[3] - f[1]; s = 100 / max(w, h)
    small = {g: affine_transform(u, [s, 0, 0, s, -f[0] * s, -f[1] * s]).simplify(.35) for g, u in un.items()}
    write_js(os.path.join(out, "index", key + ".js"), f'(window.LEARN_INDEX ||= {{}})["{key}"]', dict(w=round(w * s, 1), h=round(h * s, 1), thumb={g: area_path(v, .25) for g, v in small.items()}, items=IX))
    return D
