"""Shared helpers: turn region outlines (GeoJSON, lon/lat) into the data files used by map-quiz.js and the overview page.

Projection is Web Mercator, the same as the GeoGuessr map, so shapes look familiar in the game.
"""
import json, math, os, subprocess, unicodedata
from shapely.geometry import shape
from shapely.ops import polylabel

merc = lambda la: math.degrees(math.log(math.tan(math.pi / 4 + math.radians(la) / 2)))
f1 = lambda v: ("%.1f" % v).rstrip("0").rstrip(".")
fold = lambda s: "".join(c for c in unicodedata.normalize("NFD", s) if not unicodedata.combining(c)).replace("đ", "d").replace("Đ", "D")
rd = lambda p: json.load(open(p, encoding="utf-8"))


class Proj:
    def __init__(self, lon0, lat0, scale): self.lon0, self.y0, self.s = lon0, merc(lat0), scale
    def __call__(self, lo, la): return (round((lo - self.lon0) * self.s, 1), round((self.y0 - merc(la)) * self.s, 1))

    def _polys(self, g): return g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]

    def path(self, g):
        out = ""
        for poly in self._polys(g):
            for r in poly:
                o = []
                for c in r:
                    p = self(*c)
                    if not o or p != o[-1]: o.append(p)
                if len(o) >= 4: out += "M" + "L".join(f1(x) + "," + f1(y) for x, y in o[:-1]) + "Z"
        return out

    def shape(self, g):
        return shape(dict(type="MultiPolygon", coordinates=[[[self(*c) for c in r] for r in p] for p in self._polys(g)])).buffer(0)

    def region(self, g, minpart=60):
        """path, label points [x, y, radius] (largest part first) and bounds"""
        s = self.shape(g); parts = sorted(s.geoms if hasattr(s, "geoms") else [s], key=lambda q: -q.area); L = []
        for i, q in enumerate(parts):
            if i and (q.area < minpart or q.area < .08 * parts[0].area): continue
            c = polylabel(q, .3); L.append([round(c.x, 1), round(c.y, 1), round(q.exterior.distance(c), 1)])
        return dict(d=self.path(g), l=L, b=[round(v, 1) for v in s.bounds])

    def lines(self, fc):
        o = ""
        for g in ([f["geometry"] for f in fc["features"]] if "features" in fc else fc["geometries"]):
            for l in (g["coordinates"] if g["type"] == "MultiLineString" else [g["coordinates"]]):
                o += "M" + "L".join(f1(x) + "," + f1(y) for x, y in (self(*c) for c in l))
        return o

    def box(self, w, n, e, s):
        a, b = self(w, n), self(e, s); return [a[0], a[1], round(b[0] - a[0], 1), round(b[1] - a[1], 1)]


def write_js(path, target, data):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    js = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    open(path, "w", encoding="utf-8", newline="\n").write(f"{target} = {js};\n"); print(os.path.basename(path), len(js) // 1024, "KB")


def write_index(path, key, coarse2, box, towns):
    """small file for the overview page: thumbnail of the 2-digit regions + searchable code list"""
    w, n, e, s = box; p = Proj(w, n, 100 / (merc(n) - merc(s)))
    thumb = {f["properties"]["f"]: p.path(f["geometry"]) for f in rd(coarse2)["features"]}
    write_js(path, f'(window.LEARN_INDEX ||= {{}})["{key}"]', dict(w=round((e - w) * p.s, 1), h=100, thumb=thumb, codes=[[c] + [t[0]] + ([t[4]] if len(t) > 4 else []) for c, t in towns.items()]))


# towns on islands that are too small for the outlines: their names would float in the sea. Name and longitude, some have a namesake on the mainland
SUNK = {"Bạch Long Vĩ": 107.7, "Kiên Hải": 104.8, "Thổ Châu": 103.5, "Phú Quý": 108.9, "Lý Sơn": 109.1, "Cô Tô": 107.8, "Tân Hiệp": 108.5, "Vila dos Remédios": -32.4, "Cap-aux-Meules": -61.9, "Twillingate": -54.8, "Helgoland": 7.9, "Tangier": -76.0}
def sunk(name, lon): return name in SUNK and abs(SUNK[name] - lon) < .3
