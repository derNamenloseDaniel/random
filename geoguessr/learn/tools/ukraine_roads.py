"""First two digits of the T roads of Ukraine: data of learnable-road-numbers-ukraine.html (ukraine-roads)

    python -X utf8 ukraine_roads.py SRC LEARN       needs shapely 2.1

SRC: adm1.geojson, ne_10m_admin_0_countries.geojson and ne_10m_roads.geojson from Natural Earth (public domain)
     ua_t_roads.txt: wikitext of "Територіальні автомобільні шляхи України" in the Ukrainian Wikipedia (January 1, 2027, CC BY-SA 4.0), only for facts: number, towns in order and length of each road
     ua_pages.json {title: [lon, lat]}: the pages linked there, ua_settlements.json [[name, KOATUU code, lon, lat, people]]: all towns and villages of Ukraine (P1077), both from https://query.wikidata.org (CC0)
The rule: the same page, "Автомобільні шляхи України" and "Roads in Ukraine" in the English Wikipedia: T, two digits for the oblast, two digits for the road. check() counts how many real roads are in the oblast of their first two digits.
Crimea is a part of Ukraine on all maps here, Natural Earth gives it to Russia."""
import collections, json, math, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
import shapely
from road_routes import Net, km
from shapely import make_valid
from shapely.geometry import LineString, Point, box
from shapely.ops import unary_union

KEY = "ukraine-roads"; P = q.Proj(22.0, 52.5, 46)
# index | name | part | capital of the oblast | ISO code | first two digits of the places in the KOATUU
OB = """01|Crimea|s|Simferopol|34.1,44.95|43 40|01 85
02|Vinnytsia|c|Vinnytsia|28.47,49.24|05|05
03|Volyn|w|Lutsk|25.32,50.75|07|07
04|Dnipropetrovsk|e|Dnipro|35.04,48.47|12|12
05|Donetsk|e|Donetsk|37.8,48.02|14|14
06|Zhytomyr|c|Zhytomyr|28.66,50.25|18|18
07|Zakarpattia|w|Uzhhorod|22.295,48.62|21|21
08|Zaporizhzhia|s|Zaporizhzhia|35.12,47.85|23|23
09|Ivano-Frankivsk|w|Ivano-Frankivsk|24.71,48.92|26|26
10|Kyiv|c|Kyiv|30.52,50.45|32 30|32 80
12|Kirovohrad|c|Kropyvnytskyi|32.27,48.51|35|35
13|Luhansk|e|Luhansk|39.3,48.57|09|44
14|Lviv|w|Lviv|24.03,49.84|46|46
15|Mykolaiv|s|Mykolaiv|31.995,46.975|48|48
16|Odesa|s|Odesa|30.73,46.48|51|51
17|Poltava|c|Poltava|34.55,49.59|53|53
18|Rivne|w|Rivne|26.25,50.62|56|56
19|Sumy|c|Sumy|34.8,50.91|59|59
20|Ternopil|w|Ternopil|25.6,49.57|61|61
21|Kharkiv|e|Kharkiv|36.23,49.99|63|63
22|Kherson|s|Kherson|32.625,46.64|65|65
23|Khmelnytskyi|w|Khmelnytskyi|27.0,49.42|68|68
24|Cherkasy|c|Cherkasy|32.06,49.44|71|71
25|Chernihiv|c|Chernihiv|31.29,51.49|74|74
26|Chernivtsi|w|Chernivtsi|25.93,48.29|77|73"""
OB = {r[0]: r[1:] for r in (l.split("|") for l in OB.split("\n"))}; K = {c: k for k, v in OB.items() for c in v[5].split()}
CITIES = [("Kyiv", 30.52, 50.45, 2952), ("Kharkiv", 36.23, 49.99, 1421), ("Odesa", 30.73, 46.48, 1010), ("Dnipro", 35.04, 48.47, 968), ("Donetsk", 37.8, 48.02, 902), ("Lviv", 24.03, 49.84, 717), ("Zaporizhzhia", 35.12, 47.85, 710), ("Mykolaiv", 31.995, 46.975, 470), ("Vinnytsia", 28.47, 49.24, 370), ("Simferopol", 34.1, 44.95, 335),
          ("Chernihiv", 31.29, 51.49, 287), ("Poltava", 34.55, 49.59, 283), ("Kherson", 32.625, 46.64, 279), ("Zhytomyr", 28.66, 50.25, 262), ("Sumy", 34.8, 50.91, 266), ("Luhansk", 39.3, 48.57, 418), ("Chernivtsi", 25.93, 48.29, 265), ("Mariupol", 37.56, 47.13, 250), ("Rivne", 26.25, 50.62, 245), ("Uzhhorod", 22.295, 48.62, 115)]


def table(text):
    """{number: (names of the places in order, km)}"""
    R = {}
    for row in re.split(r"\n(?:\|-|=== )", text):
        m = re.match(r"[^\n]*\n\|\s*\{\{center\|\{\{Автошлях Т\|(\d{4})\}\}\s*\}\}\s*\|\|?(.*?)\|\|?\s*(?:\{\{center\|)?'*([\d,]+)'*(?:\}\})?\s*(?:\n\|\}.*)?$", row, re.S | re.I)
        if m: R[m[1]] = ([t.strip() for t in re.findall(r"\[\[([^\]|#]+)", m[2]) if not t.startswith("Файл")], float(m[3].replace(",", ".")))
    return R


def towns(n, names, pages, N):
    """many villages share a name: the ones that make the shortest road, in the right oblast if there is one"""
    own = n[:2].replace("27", "01"); S = []
    for t in names:
        b = re.sub(r"\s*\(.*", "", t)
        if t in pages: S.append([(*pages[t], own)])
        elif b in N: S.append(sorted(N[b], key=lambda c: c[2] != own))
    if not S: return []
    far = lambda c: 0 if c[2] == own else 15; best = [(far(c), [c]) for c in S[0]]
    for v in S[1:]: best = [min(((d + km(p[-1], c) + far(c), p + [c]) for d, p in best), key=lambda z: z[0]) for c in v]
    L = [c[:2] for c in min(best, key=lambda z: z[0])[1]]; return [p for i, p in enumerate(L) if not i or p != L[i - 1]]


def draw(L, real, G):
    """the course: the net of Natural Earth where it has the road, else from town to town, if the real length leaves no room for a big detour. None = not good enough"""
    if len(L) < 2: return None
    try:
        line, k, off = G.way(L)
        if off < 4 and .85 < k / real < 1.12: return [list(c) for c in line.coords]
    except Exception: pass
    legs = [km(a, b) for a, b in zip(L, L[1:])]; s = sum(legs)
    return [list(p) for p in L] if s > 8 and real / s > .96 and .5 * max(0, (real / s) ** 2 - 1) ** .5 * max(legs) < 10 else None


if __name__ == "__main__":
    SRC, LEARN = sys.argv[1:3]; rd = lambda f: json.load(open(f"{SRC}/{f}", encoding="utf-8")); pages = rd("ua_pages.json"); N = collections.defaultdict(list)
    for n, k, x, y, _ in rd("ua_settlements.json"): N[n].append((x, y, K[k[:2]]))
    M = {f["properties"]["iso_3166_2"][3:]: make_valid(q.shape(f["geometry"])) for f in q.rd(f"{SRC}/adm1.geojson")["features"] if (f["properties"]["iso_3166_2"] or "").startswith("UA-")}
    Z = {k: unary_union([M[i].buffer(.002) for i in v[4].split()]).buffer(-.002) if " " in v[4] else M[v[4]] for k, v in OB.items()}
    Z = dict(zip(Z, shapely.coverage_simplify(shapely.set_precision(list(Z.values()), .0001), .02))); Z = {k: q.MultiPolygon([p for p in q._polys(g) if p.area > .003]) for k, g in Z.items()}
    R = table(open(f"{SRC}/ua_t_roads.txt", encoding="utf-8").read()); T = {n: towns(n, v[0], pages, N) for n, v in R.items()}; G = Net(f"{SRC}/ne_10m_roads.geojson", (21.5, 44, 40.5, 52.6)); ways = {}; touch = every = half = 0
    for n, L in T.items():
        if not L: continue
        z = Z[n[:2].replace("27", "01")].buffer(.04); inside = [z.contains(Point(p)) for p in L]; every += 1; touch += any(inside); half += sum(inside) * 2 >= len(L); w = draw(L, R[n][1], G)
        if w and LineString(w).intersection(z).length / LineString(w).length > .6 and n[:2] != "27": ways[n] = w
    print(len(R), "roads in the list,", every, "with known places,", touch, "touch the oblast of their first two digits, half of the places:", half, "| drawn:", len(ways), collections.Counter(n[:2] for n in ways))
    items = [dict(key=k, n=v[0], g=v[1], geom=Z[k], city=(v[2], *map(float, v[3].split(",")))) for k, v in OB.items()]
    view = box(14, 40, 48, 57); nb = [make_valid(q.shape(f["geometry"])).intersection(view) for f in q.rd(f"{SRC}/ne_10m_admin_0_countries.geojson")["features"] if f["properties"]["ADM0_A3"] not in ("UKR",)]; own = unary_union(list(Z.values()))
    D = q.write(KEY, LEARN, P, {"1": items}, base=dict(land=unary_union([g for g in nb if not g.is_empty]).difference(own.buffer(.02)).simplify(.01), names=[("Poland", 22.0, 51.3), ("Belarus", 27.8, 52.35), ("Russia", 38.0, 51.3), ("Moldova", 28.6, 47.25), ("Romania", 25.2, 47.1), ("Slovakia", 21.3, 48.9), ("Hungary", 21.2, 47.5), ("Black Sea", 31.6, 45.2), ("Sea of Azov", 36.3, 46.1)], cities=CITIES), minarea=1)
    num = sorted(ways); D["ways"] = {n: q.line_path(q.project(q.MultiLineString([ways[n]]), P).simplify(.3)) for n in num}; D["roads"] = {k: " ".join(n for n in num if n[:2] == k) for k in OB}
    q.write_js(f"{LEARN}/data/{KEY}.js", "window.LEARN_DATA", D); print(D["fit"], {k: v["l"][0] for k, v in D["layers"]["1"]["items"].items()}, os.path.getsize(f"{LEARN}/data/{KEY}.js") // 1000, "KB")
