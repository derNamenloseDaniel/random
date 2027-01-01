"""The small world map of the overview: learn/atlas-data.js, made from learn/data/world.js. Run after world.py: python atlas.py
Borders are shared, so neighbors still fit together. No texts: the names come from learn/index/world.js, so every language uses the same file. Of the territories only Puerto Rico is there: it has an own map to learn."""
import json, pathlib, re, subprocess
import shapely
from shapely.geometry import Polygon, MultiPolygon

HERE = pathlib.Path(__file__).resolve().parent.parent
TOL = 2.2  # units of the world map, 2585 wide: about a pixel on a normal screen

def read():
    js = 'const w={};new Function("window",require("fs").readFileSync(process.argv[1],"utf8"))(w);const D=w.LEARN_DATA,I=D.layers.country.items;console.log(JSON.stringify({fit:D.fit,items:Object.fromEntries(Object.entries(I).filter(([k,x])=>!x.t||k==="PR").map(([k,x])=>[k,{d:x.d,l:x.l[0],b:x.b}]))}))'
    return json.loads(subprocess.run(["node", "-e", js, str(HERE / "data/world.js")], capture_output=True, check=True, encoding="utf-8").stdout)

def shape(d):
    rings = [[tuple(map(float, p.split(","))) for p in r.replace("Z", "").split("L")] for r in d.split("M") if r.strip()]
    out = None  # evenodd: a ring inside another one is a hole
    for p in sorted((Polygon(r).buffer(0) for r in rings if len(r) > 2), key=lambda p: -p.area):
        out = p if out is None else out.symmetric_difference(p)
    return out

def path(g):
    out = []
    for p in (g.geoms if hasattr(g, "geoms") else [g]):
        if p.geom_type != "Polygon" or p.is_empty: continue
        for r in [p.exterior, *p.interiors]:
            c = [(round(x, 1), round(y, 1)) for x, y in r.coords[:-1]]
            c = [q for i, q in enumerate(c) if q != c[i - 1]]
            if len(c) > 2: out.append("M" + "L".join(f"{x:g},{y:g}" for x, y in c) + "Z")
    return "".join(out)

def main():
    W = read(); ks = list(W["items"]); gs = [shape(W["items"][k]["d"]) for k in ks]
    small = []
    for k, g, s in zip(ks, gs, shapely.coverage_simplify(gs, TOL)):
        parts = [p for p in (s.geoms if hasattr(s, "geoms") else [s]) if p.geom_type == "Polygon"]
        big = max((p.area for p in parts), default=0); keep = [p for p in parts if p.area > 3 or p.area == big]
        small.append(MultiPolygon(keep) if big > 1 else g)
    items = {}
    for k, g in zip(ks, small):
        x, y, r = W["items"][k]["l"]; m = max(g.geoms, key=lambda p: p.area) if hasattr(g, "geoms") else g
        items[k] = [path(g), round(x), round(y), [round(v) for v in m.bounds]]
    js = "window.LEARN_ATLAS=" + json.dumps({"fit": W["fit"], "items": items}, separators=(",", ":")) + ";\n"
    (HERE / "atlas-data.js").write_text(js, encoding="utf-8", newline="\n"); print(len(js), "bytes", len(items), "countries")

main()
