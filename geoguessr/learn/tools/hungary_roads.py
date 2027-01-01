"""First digit of the road numbers of Hungary: data of learnable-road-numbers-hungary.html (hungary-roads)

    MAPSHAPER=.../mapshaper python -X utf8 hungary_roads.py SRC PAGES GEONAMES LEARN       needs shapely

SRC: adm1.geojson, ne_10m_admin_0_countries.geojson and ne_roads.geojson from Natural Earth (public domain)
PAGES: {title: wikitext} of the 1343 pages of the Hungarian Wikipedia about single roads and "Roads in Hungary" of the English one ("31-es főút (Magyarország)", "5405-ös mellékút (Magyarország)", categories "… megye mellékútjai" and "Magyarország főútjai", Special:Export, January 1, 2027, CC BY-SA 4.0), only for facts: the towns on a road in order and its length
GEONAMES: cities500.txt (CC BY 4.0)
The rule: the lists of the main roads in the Hungarian, English and German Wikipedia, and the decree 65/2006 about the numbers of roads (https://njt.jog.gov.hu/jogszabaly/2006-65-20-0L, search excerpt).
The areas: the main roads 1 to 8 cut the country into sectors, and each one has the digit of the main road at its start, clockwise (sectors). check() counts how many of the real roads are in the sector of their first digit."""
import collections, json, math, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from main_roads import km, net, snap
from shapely import make_valid
from shapely.geometry import LineString, Point, box
from shapely.ops import polygonize, unary_union

KEY = "hungary-roads"; P = q.Proj(16.0, 48.65, 98)
#      name, biggest city inside (most big ones are on a main road, so between two sectors)
ROAD = {"1": ("The Danube in the northwest", ("Esztergom", 18.74, 47.79)), "2": ("The north", ("Eger", 20.37, 47.90)), "3": ("The northeast", ("Jászberény", 19.91, 47.50)), "4": ("The east and the southeast", ("Békéscsaba", 21.1, 46.68)),
        "5": ("The south", ("Baja", 18.96, 46.18)), "6": ("South of Lake Balaton", ("Kaposvár", 17.79, 46.36)), "7": ("North and west of Lake Balaton", ("Zalaegerszeg", 16.84, 46.84)), "8": ("The west", ("Szombathely", 16.62, 47.23))}
# the towns of the main roads from the list "Elsőrendű főutak" and the pages of the roads, the last point is behind the border
MAIN = {"1": "Budapest Budaörs Biatorbágy Bicske Tatabánya Tata Almásfüzitő Komárom Ács Győr Öttevény Mosonmagyaróvár 17.156,47.914 17.0,47.98",
        "2": "Budapest Dunakeszi Sződliget Vác Rétság 18.99,48.05 18.95,48.2",
        "3": "Budapest Kistarcsa Gödöllő Aszód Hatvan Gyöngyös Kerecsend Mezőkövesd Emőd Miskolc Szikszó Encs 21.25,48.52 21.25,48.65",
        "4": "Budapest Vecsés Üllő Monor Pilis Albertirsa Cegléd Abony Szolnok Törökszentmiklós Kisújszállás Karcag Püspökladány Kaba Hajdúszoboszló Debrecen Hajdúhadház Újfehértó Nyíregyháza Kemecse Kisvárda Záhony 22.2,48.5",
        "5": "Budapest Dunaharaszti Ócsa Dabas Örkény Lajosmizse Kecskemét Kiskunfélegyháza Kistelek Szatymaz Szeged Röszke 19.95,46.1",
        "6": "Budapest Érd Százhalombatta Ercsi Adony Dunaújváros Dunaföldvár Paks Tolna Szekszárd Bonyhád Mecseknádasd Pécsvárad Pécs Szentlőrinc Szigetvár Barcs 17.35,45.85",
        "7": "Budapest Martonvásár Velence Székesfehérvár Polgárdi Siófok Balatonföldvár Balatonlelle Fonyód 17.37,46.70 Zalakomár Nagykanizsa Becsehely Letenye 16.6,46.35",
        "8": "Székesfehérvár Várpalota Veszprém Herend Devecser Jánosháza Vasvár Körmend Szentgotthárd 16.1,46.95"}


SHORT = set()  # the page names too few towns: less than half of the road would be drawn, so it is not asked


def lines(pages, T):  # {number: towns on the road in order}
    out = {}; en = {m[1]: (m[2], float(m[3])) for m in re.finditer(r"\|(?:\{\{jct\|country=HUN\|MR\||\[\[Main road \d+ \(Hungary\)\|)(\d+)(?:\}\}|\]\]) *\n\|([^\n]*)\n\| *(?:\{\{0\}\})*([\d.]+)", pages["Roads in Hungary"])}  # course and length in the English list
    for t, x in pages.items():
        if t == "Roads in Hungary": continue
        n = t.split("-")[0]; m = re.search(r"\n==+ *(?:Települések az út mentén|Települések|Települései|Érintett települések) *==+(.*?)(?=\n==|$)", x, re.S); parts = [m[1]] if m else []; i = re.search(r"\n==+ *(?:Nyomvonala?|Útvonala?|Fekvése|Jellemzői|Leírása) *==+(.*?)(?=\n==|$)", x, re.S); parts += [i[1]] if i else []
        s = re.search(r"eleje *= *(.*)", x); e = re.search(r"vége *= *(.*)", x); real = re.search(r"hossza? *= *'*([\d ]+(?:,\d+)?)", x); real = float(real[1].replace(" ", "").replace(",", ".")) if real and real[1].strip() else None; real = en[n][1] if n in en else real; best = None
        for p in parts + [(s[1] if s else "") + (e[1] if e else "")] + ([en[n][0]] if n in en else []):
            L = [T[a] for a in (re.sub(r"\s*\(.*", "", m[1]).strip() for m in re.finditer(r"\[\[([^\]|]+)(?:\|[^\]]*)?\]\]", p)) if a in T]; L = [c for i, c in enumerate(L) if not i or c != L[i - 1]]
            off = lambda i: km(L[i - 1], L[i]) + km(L[i], L[i + 1]) - km(L[i - 1], L[i + 1]) if 0 < i < len(L) - 1 else km(L[i], L[1 if i == 0 else -2]) - 20
            while len(L) > 2 and p not in en.get(n, ()) and max(map(off, range(len(L)))) > 14: del L[max(range(len(L)), key=off)]  # only named, not on the road
            r = sum(km(a, b) for a, b in zip(L, L[1:]))
            if L and (not real or r < 1.15 * real + 4) and (not best or r > best[0]): best = (r, L)  # of all lists on the page the one with most of the road
        if best: out[n] = best[1]
        if best and (not real or best[0] < .5 * real): SHORT.add(n)
    return out


def sectors(way, land):
    """the land between two main roads belongs to the first one of them, clockwise: the side is tested on the right of each road"""
    piece = [p for p in polygonize(unary_union([land.boundary] + [LineString(l) for l in way.values()])) if land.contains(p.representative_point())]; Z = collections.defaultdict(list); vote = [collections.Counter() for _ in piece]
    for k, l in way.items():
        r = LineString(l).simplify(.01); c = list(r.coords)
        for a, b in zip(c, c[1:]):
            d = math.hypot(b[0] - a[0], b[1] - a[1]); n = max(1, int(d / .02))
            for i in range(n):  # a point 3 km to the right of the road (from Budapest outwards), so clockwise
                x, y = a[0] + (b[0] - a[0]) * (i + .5) / n, a[1] + (b[1] - a[1]) * (i + .5) / n; p = Point(x + (b[1] - a[1]) / d * .035, y - (b[0] - a[0]) / d * .025)
                for j, g in enumerate(piece):
                    if g.contains(p): vote[j][k] += 1; break
    for g, v in sorted(zip(piece, vote), key=lambda e: -e[0].area):
        if v and g.area > .05: Z[v.most_common(1)[0][0]].append(g)
    for g, v in zip(piece, vote):  # crumbs: to the sector with the longest common border
        if not v or g.area <= .05: Z[max(Z, key=lambda k: unary_union(Z[k]).buffer(.0005).intersection(g.boundary).length)].append(g)
    return {k: unary_union([g.buffer(.0002) for g in v]).buffer(-.0002) for k, v in Z.items()}
def check(L, Z):
    """how much of each real road is in the sector of its digit"""
    good = collections.Counter(); every = collections.Counter(); bad = []
    for n, l in L.items():
        if len(n) < 2 or len(l) < 2 or n in SHORT: continue
        r = LineString(l)
        if not r.length: continue
        z = Z[n[0]].buffer(.02); s = r.intersection(z).length / r.length; every[n[0]] += 1; good[n[0]] += s > .5
        if s <= .5: bad.append(n)
    print(f"in the sector of their digit: {sum(good.values())} of {sum(every.values())} roads", {k: f"{good[k]}/{every[k]}" for k in every}, bad); return bad


if __name__ == "__main__":
    SRC, PAGES, GN, LEARN = sys.argv[1:5]; T = {}
    for l in open(GN, encoding="utf-8"):
        f = l.split("\t")
        if f[8] == "HU" and int(f[14] or 0) >= T.get(f[1], (0, 0, -1))[2]: T[f[1]] = (float(f[5]), float(f[4]), int(f[14] or 0))
    T = {n: v[:2] for n, v in T.items()}; pages = json.load(open(PAGES, encoding="utf-8")); L = lines(pages, T); print(len(pages), "pages,", len(L), "roads;", {k: len(L[k]) for k in ROAD if k in L})
    land = unary_union([make_valid(q.shape(f["geometry"])).buffer(.001) for f in q.rd(f"{SRC}/adm1.geojson")["features"] if f["properties"]["adm0_a3"] == "HUN"]).buffer(-.001); G = net(f"{SRC}/ne_roads.geojson", (16, 45.5, 23, 48.7)); way = {}
    at = lambda s: T[s] if s in T else tuple(map(float, s.split(",")))
    for k, s in MAIN.items(): way[k], far = snap(G, [at(x) for x in s.split()]); print(k, round(sum(km(a, b) for a, b in zip(way[k], way[k][1:]))), "km, straight", round(far))
    for k in way: way[k] = ([way["7"][min(range(len(way["7"])), key=lambda i: km(way["7"][i], way["8"][0]))]] if k == "8" else [T["Budapest"]]) + way[k]  # all from one point
    Z = sectors(way, land); out = check(L, Z)
    items = [dict(key=k, n=n, g=k, geom=Z[k], city=city) for k, (n, city) in ROAD.items()]
    print("in another area:", [(k, c[0]) for k, (n, c) in ROAD.items() if not Z[k].buffer(.03).contains(Point(c[1:]))], {n: [j for j in Z if Z[j].buffer(.003).contains(Point(T[n]))] for n in "Budapest Székesfehérvár Eger Nyíregyháza Kecskemét Szolnok Békéscsaba Baja Kaposvár Zalaegerszeg Veszprém Sopron Tatabánya Salgótarján Esztergom Dunaújváros Keszthely Siófok Hódmezővásárhely Szekszárd Pápa Ózd Hatvan Cegléd".split()})
    view = box(12, 43, 26, 51.5); nb = [make_valid(q.shape(f["geometry"])).intersection(view) for f in q.rd(f"{SRC}/ne_10m_admin_0_countries.geojson")["features"] if f["properties"]["ADM0_A3"] in ("ROU", "SRB", "HRV", "SVN", "AUT", "SVK", "UKR", "BIH", "CZE", "POL", "ITA", "MNE", "KOS")]
    D = q.write(KEY, LEARN, P, {"1": items}, base=dict(land=unary_union(nb).simplify(.005), names=[("Slovakia", 19.2, 48.5), ("Austria", 16.1, 47.85), ("Slovenia", 15.95, 46.35), ("Croatia", 17.4, 45.75), ("Serbia", 19.9, 45.85), ("Romania", 21.9, 46.5), ("Ukraine", 22.6, 48.45)],
        cities=[("Budapest", 19.05, 47.5, 1741), ("Debrecen", 21.63, 47.53, 202), ("Szeged", 20.15, 46.25, 160), ("Miskolc", 20.78, 48.1, 154), ("Pécs", 18.23, 46.07, 143), ("Győr", 17.63, 47.68, 129), ("Nyíregyháza", 21.72, 47.96, 118), ("Kecskemét", 19.69, 46.91, 110), ("Székesfehérvár", 18.42, 47.19, 97), ("Szombathely", 16.62, 47.23, 78), ("Vác", 19.13, 47.78, 33), ("Nagykanizsa", 16.99, 46.45, 47), ("Sopron", 16.59, 47.68, 62), ("Békéscsaba", 21.1, 46.68, 58)]), minarea=1)
    show = {n: l for n, l in {**L, **way}.items() if len(l) > 1 and n not in SHORT - set(ROAD) and (len(n) < 4 or sum(km(a, b) for a, b in zip(l, l[1:])) > 22)}; num = sorted(show, key=lambda n: (len(n), n))
    D["ways"] = {n: q.line_path(q.project(q.MultiLineString([show[n]]), P).simplify(.8 if n in way else .3)) for n in num}  # drawn after an answer, and all of them with an open area
    D["roads"] = {k: " ".join(n for n in num if n[0] == k and len(n) > 1 and n not in out) for k in ROAD}  # real numbers, for the questions
    q.write_js(f"{LEARN}/data/{KEY}.js", "window.LEARN_DATA", D); print(D["fit"], {k: len(v.split()) for k, v in D["roads"].items()}, os.path.getsize(f"{LEARN}/data/{KEY}.js") // 1000, "KB")
