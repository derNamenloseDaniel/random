"""Borders between the neighbors of a country: `borders` next to `land` in data/<key>.js (base) or geo/<key>.js. Without them all neighbors look like one country.

    python borders.py <workdir> <learn dir> [key ...]          after the script of the map (and road_map.py / state_roads.py)

Reads geo_dl/ne_10m_admin_0_countries.geojson from workdir: Natural Earth, public domain. A border = a piece of outline that two countries share.
The borders of the country itself are left out, its areas show them. Projections: MAPS, the same as in the script of each map."""
import sys, os, json, re, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from maplib import merc, write_js
from shapely.geometry import LineString, MultiLineString, Point, Polygon
from shapely.ops import linemerge, unary_union, nearest_points
sys.stdout.reconfigure(encoding="utf-8")
W, OUT = sys.argv[1:3]
DE, MX, BR, ZA, ID = (5.86, 55.06, 62), (-117.2, 32.8, 26), (-74.1, 5.4, 20), (16.4, -22.0, 48), (95, 6.1, 40)
MAPS = {"russia-phone": ((18.8, 78.2, 11.6), "RUS"), "brazil-phone": (BR, "BRA"), "brazil-states": (BR, "BRA"), "mexico-phone": (MX, "MEX"), "mexico-states": (MX, "MEX"), "peru-provinces": ((-81.4, 0.1, 50), "PER"), "japan-prefectures": ((122.6, 45.8, 42), "JPN"), "japan-phone": ((122.6, 45.8, 42), "JPN"),
        "south-africa-phone": (ZA, "ZAF"), "south-africa-highways": (ZA, "ZAF"), "germany-states": (DE, "DEU"), "germany-districts": (DE, "DEU"), "austria-states": ((9.52, 49.03, 100), "AUT"), "switzerland-cantons": ((5.95, 47.81, 172), "CHE"),
        "norway-highways": ((4.0, 71.4, 46), "NOR"), "indonesia-provinces": (ID, "IDN"), "indonesia-kabupaten": (ID, "IDN"), "indonesia-clues": (ID, "IDN"),
        "britain-roads": ((-8.8, 60.95, 40), "GBR"), "poland-roads": ((14.0, 54.95, 75), "POL"), "finland-roads": ((19.0, 70.15, 32), "FIN"), "sweden-phone": ((10.8, 69.1, 30), "SWE"), "cyprus-phone": ((32.2, 35.75, 300), "CYP"), "emirates-phone": ((51.5, 26.1, 145), "ARE"), "oman-phone": ((51.8, 26.5, 62), "OMN"), "lebanon-phone": ((35.05, 34.75, 400), "LBN"), "jordan-phone": ((34.9, 33.4, 150), "JOR"), "israel-roads": ((33.9, 33.5, 200), "ISR"), "georgia-phone": ((41.4, 43.3, 130), "GEO"), "kyrgyzstan-phone": ((69.0, 43.5, 80), "KGZ"), "kazakhstan-phone": ((46.4, 55.5, 22), "KAZ"), "croatia-phone": ((13.3, 46.65, 92), "HRV"), "czechia-phone": ((11.9, 51.2, 90), "CZE"), "slovakia-phone": ((16.6, 49.75, 110), "SVK"), "portugal-phone": ((-9.55, 42.2, 100), "PRT"), "kenya-postal": ((33.7, 5.6, 78), "KEN"), "botswana-roads": ((19.6, -17.5, 76), "BWA"), "botswana-phone": ((19.6, -17.5, 76), "BWA"), "namibia-roads": ((11.3, -16.7, 56), "NAM"), "namibia-phone": ((11.3, -16.7, 56), "NAM"), "eswatini-phone": ((30.65, -25.6, 400), "SWZ"), "ghana-phone": ((-3.3, 11.3, 110), "GHA"), "nigeria-states": ((2.6, 14.0, 62), "NGA"), "greece-phone": ((19.3, 41.8, 72), "GRC"), "denmark-roads": ((8.0, 57.8, 80), "DNK"), "netherlands-roads": ((3.2, 53.65, 128), "NLD"), "belgium-roads": ((2.4, 51.6, 150), "BEL"), "thailand-roads": ((97.2, 20.6, 50), "THA"),
        "turkey-phone": ((25.5, 42.3, 42), "TUR"), "thailand-phone": ((97.2, 20.6, 50), "THA"), "germany-phone": ((5.86, 55.06, 62), "DEU"), "france-phone": ((-5.3, 51.2, 52), "FRA"), "france-departments": ((-5.3, 51.2, 52), "FRA"), "italy-phone": ((6.5, 47.2, 50), "ITA"),
        "australia-clues": ((112.8, -9.8, 20), "AUS"), "hungary-roads": ((16.0, 48.65, 98), "HUN"), "bulgaria-roads": ((22.3, 44.3, 105), "BGR"), "romania-phone": ((20.1, 48.4, 88), "ROU"), "serbia-phone": ((18.7, 46.3, 108), "SRB"), "slovenia-phone": ((13.35, 46.9, 200), "SVN"), "latvia-roads": ((20.9, 58.15, 115), "LVA"), "lithuania-phone": ((20.9, 56.5, 130), "LTU"), "bosnia-phone": ((15.7, 45.3, 155), "BIH"), "montenegro-phone": ((18.4, 43.6, 250), "MNE"), "macedonia-phone": ((20.4, 42.4, 220), "MKD"), "estonia-roads": ((21.7, 59.75, 150), "EST"), "ukraine-roads": ((22.0, 52.5, 46), "UKR"), "guatemala-phone": ((-92.25, 17.82, 128), "GTM"), "panama-phone": ((-83.08, 9.68, 108), "PAN"), "costa-rica-roads": ((-86.0, 11.25, 165), "CRI"), "uruguay-phone": ((-58.6, -30.0, 95), "URY"), "bolivia-phone": ((-69.8, -9.5, 45), "BOL"), "paraguay-roads": ((-62.7, -19.2, 65), "PRY"), "colombia-phone": ((-79.2, 12.6, 50), "COL"), "ecuador-roads": ((-81.2, 1.6, 130), "ECU"), "cambodia-roads": ((102.1, 14.95, 125), "KHM"), "srilanka-phone": ((79.4, 9.95, 190), "LKA"), "bangladesh-phone": ((88.0, 26.65, 130), "BGD"), "nepal-phone": ((79.9, 30.6, 130), "NPL"), "bhutan-phone": ((88.6, 28.45, 300), "BTN"), "laos-phone": ((99.9, 22.65, 82), "LAO"), "taiwan-poles": ((119.2, 25.5, 165), "TWN"), "south-korea-phone": ((125.0, 38.75, 95), "KOR"), "philippines-provinces": ((116.7, 21.2, 60), "PHL")}
SKIP = {"KAB", "USG", "CNM", "KAS"}  # leases and strips that no map of ours shows as a country

own = collections.defaultdict(list)  # piece of outline -> countries
for f in q.rd(os.path.join(W, "geo_dl/ne_10m_admin_0_countries.geojson"))["features"]:
    a = f["properties"]["ADM0_A3"]
    if a in SKIP: continue
    for p in q._polys(q.shape(f["geometry"])):
        for r in [p.exterior, *p.interiors]:
            c = list(r.coords)
            for s, e in zip(c, c[1:]): own[(s, e) if s < e else (e, s)].append(a)
own = {k: v for k, v in own.items() if len(set(v)) > 1}


def rings(d): return [[tuple(map(float, x.split(","))) for x in re.findall(r"-?[\d.]+,-?[\d.]+", m)] for m in d.split("M") if m]
def solid(d): # the polygons of a path, holes stay holes
    g = Polygon()
    for r in sorted((Polygon(r).buffer(0) for r in rings(d) if len(r) > 2), key=lambda p: -p.area): g = g.symmetric_difference(r)
    return g
def read(p): t = open(p, encoding="utf-8").read(); return t[:t.index(" = ")], json.loads(t[t.index("{"):t.rindex("}") + 1])


for key in sys.argv[3:] or MAPS:
    (lon, lat, s), me = MAPS[key]; at = {k: os.path.join(OUT, k, key + ".js") for k in ("data", "geo")}; F = {k: read(p) for k, p in at.items() if os.path.exists(p)}; D = F["data"][1]
    base = D["base"] if D.get("base", {}).get("land") else None; where = "data" if base else "geo"; base = base if base else F["geo"][1]
    xy = lambda lo, la: ((lo - lon) * s, (merc(lat) - merc(la)) * s); land = solid(base["land"]); x0, y0, x1, y1 = land.bounds
    items = {k: v for l in D["layers"].values() for k, v in l["items"].items() if v.get("d")}; first = next(iter(D["layers"].values()))["items"].values(); areas = unary_union([solid(v["d"]) for v in first if v.get("d")]).buffer(.6)
    ends = collections.Counter(); keep = []; mine = set()
    for (a, b), v in own.items():
        if not (-180 < a[0] and abs(a[1]) < 84): continue
        p, r = xy(*a), xy(*b)
        if s < 13 and p[0] < x0 - 50: p, r = (p[0] + 360 * s, p[1]), (r[0] + 360 * s, r[1])  # beyond 180 degrees
        if max(p[0], r[0]) < x0 or min(p[0], r[0]) > x1 or max(p[1], r[1]) < y0 or min(p[1], r[1]) > y1: continue
        if me in v: mine |= {p, r}
        else: keep.append((p, r))
    m = linemerge(MultiLineString(keep)) if keep else MultiLineString(); lines = []
    for l in q._lines(m):
        c = list(l.simplify(.35).coords)
        for i, j in ((0, 0), (-1, len(c))): # where three countries meet the line goes on to the area that is drawn: its outline is simpler than ours
            if not areas.is_empty and c[i] in mine:
                n = nearest_points(areas, Point(c[i]))[0]
                if 0 < n.distance(Point(c[i])) < 9: c.insert(j, (n.x, n.y)) if i == 0 else c.append((n.x, n.y))
        lines.append(LineString(c))
    g = unary_union(lines).intersection(land.buffer(.5)).difference(areas) if lines else MultiLineString(); g = linemerge(g) if g.geom_type == "MultiLineString" and not g.is_empty else g
    g = MultiLineString([l for l in q._lines(g) if l.length > 1.5]); base.pop("borders", None)
    if not g.is_empty: base["borders"] = q.line_path(g)
    write_js(at[where], F[where][0], F[where][1]); print(key, where, len(g.geoms), "borders", round(g.length))
