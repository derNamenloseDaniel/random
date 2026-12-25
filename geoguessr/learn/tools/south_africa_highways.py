"""South Africa: national (N), provincial (R, two digits) and regional roads (R, three digits): south-africa-highways

    MAPSHAPER=mapshaper python south_africa_highways.py WORK

Reads from WORK/dl (download them there first, under these names):
  osm.json          OpenStreetMap, all main roads (ODbL): https://overpass-api.de/api/interpreter with the query OSM below
  osm2.json         OpenStreetMap, small roads and closed roads (Meiringspoort) with an N or R number: query OSM2
  osm3.json         OpenStreetMap, places with a name: query OSM3
  w_r3.json         Wikipedia, end points of the three-digit roads, only used where they fit the road
                    https://en.wikipedia.org/w/api.php?action=parse&page=List_of_regional_routes_in_South_Africa&prop=wikitext&format=json
  ZA.zip            GeoNames, all places with other names (CC BY), https://download.geonames.org/export/dump/ZA.zip
  adm1.geojson      provinces, Municipal Demarcation Board / OCHA via geoBoundaries (CC BY 3.0 IGO), link gjDownloadURL in https://www.geoboundaries.org/api/current/gbOpen/ZAF/ADM1/
  cities5000.zip    GeoNames, cities with coordinates and population (CC BY), https://download.geonames.org/export/dump/cities5000.zip
  ne.geojson        Natural Earth 1:50m countries (public domain), https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_0_countries.geojson

The links with one number are joined to one line without double carriageways. A gap is closed along the other road if the road clearly goes on behind it,
otherwise the road keeps separate pieces. Projection, provinces and neighbors are the same as in south_africa_regions.py."""
import collections, json, math, os, re, subprocess, sys, zipfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
import usa_highways as u
import numpy as np
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components, dijkstra
from scipy.spatial import cKDTree
from shapely.geometry import LineString, MultiLineString, box
from shapely.ops import linemerge, unary_union
sys.stdout.reconfigure(encoding="utf-8"); u.COS = math.cos(math.radians(29.5))
AREA = 'area["ISO3166-1"="ZA"][admin_level=2]->.a;'
OSM = '[out:json][timeout:600][maxsize:1500000000];' + AREA + 'way["highway"~"^(motorway|trunk|primary|secondary)(_link)?$"](area.a);out tags geom qt;'
OSM2 = '[out:json][timeout:300];' + AREA + 'way["highway"~"^(tertiary|unclassified|residential|track|road|construction)$"]["ref"~"(^|[;, ])[NR] ?[0-9]"](area.a);out tags geom qt;'
OSM3 = '[out:json][timeout:300];' + AREA + 'node["place"~"^(city|town|village|hamlet)$"]["name"](area.a);out qt;'

# number | group | from | to | well-known towns it passes, in order
N = """
1|c|Cape Town|Beitbridge|Beaufort West, Bloemfontein, Johannesburg, Polokwane
2|e|Cape Town|Ermelo|George, Gqeberha, KuGompo City, Durban
3|e|Durban|Johannesburg|Pietermaritzburg, Harrismith
4|e|Skilpadshek|Komatipoort|Rustenburg, Pretoria, Emalahleni, Mbombela
5|c|Winburg|Harrismith|Senekal, Bethlehem
6|c|KuGompo City|Bloemfontein|Komani, Aliwal North
7|w|Cape Town|Vioolsdrif|Malmesbury, Clanwilliam, Springbok
8|w|Groblershoop|Maseru Bridge|Kimberley, Bloemfontein, Ladybrand
9|c|George|Colesberg|Robert Sobukwe, Middelburg
10|w|Gqeberha|Nakop|Nxuba, De Aar, Prieska, Upington
11|e|Ladysmith|Groblersbrug|Newcastle, Ermelo, Middelburg, Mokopane
12|c|George|Emalahleni|Beaufort West, Kimberley, Klerksdorp, Johannesburg
14|w|Springbok|Pretoria|Upington, Kuruman, Vryburg, Krugersdorp
17|e|Johannesburg|Oshoek|Springs, Bethal, Ermelo
18|w|Warrenton|Ramatlabama|Vryburg, Mahikeng
"""
R = """
21|gp|Boksburg|Pretoria|Kempton Park, Centurion
22|kz|Hluhluwe|Kosi Bay|Mbazwana, Manguzi
23|gp|Kempton Park|Volksrust|Benoni, Heidelberg, Standerton
24|gp|Rustenburg|Kempton Park|Krugersdorp, Johannesburg
25|gp|Johannesburg|Groblersdal|Kempton Park, Bronkhorstspruit
26|fs|Rouxville|Villiers|Ladybrand, Ficksburg, Bethlehem, Frankfort
27|wc|Vredendal|Keimoes|Calvinia, Brandvlei, Kenhardt
28|gp|Krugersdorp|Vereeniging|Randfontein, Westonaria
29|gp|Johannesburg|Kinross|Boksburg, Benoni, Springs, Leandra
30|fs|Bloemfontein|Rustenburg|Welkom, Klerksdorp, Ventersdorp
31|fs|Kimberley|Rietfontein|Barkly West, Kuruman, Hotazel
33|ne|Pietermaritzburg|Lephalale|Dundee, Vryheid, Carolina, Modimolle
34|fs|Vryburg|Richards Bay|Kroonstad, Newcastle, Vryheid, Empangeni
35|ne|Amersfoort|Middelburg|Morgenzon, Bethal
36|ne|Ermelo|Bandelierkop|Carolina, Lydenburg, Tzaneen
37|ne|Polokwane|Mbombela|Burgersfort, Lydenburg
38|ne|Standerton|Kaapmuiden|Bethal, Carolina, Barberton
39|ne|Standerton|Ermelo|Morgenzon
40|ne|Bulembu|Phalaborwa|Barberton, Mbombela, Bushbuckridge, Hoedspruit
41|gp|Randfontein|Johannesburg|Roodepoort
42|gp|Parys|Bronkhorstspruit|Vereeniging, Heidelberg, Nigel, Delmas
43|wc|Bredasdorp|Ceres|Gansbaai, Hermanus, Worcester
44|wc|Kleinmond|Piketberg|Somerset West, Stellenbosch, Wellington
45|wc|Saldanha|Villiersdorp|Malmesbury, Paarl, Franschhoek
46|wc|Malmesbury|Touws River|Tulbagh, Ceres
48|fs|De Aar|Petrusburg|Petrusville, Koffiefontein
49|fs|Mahikeng|Kopfontein|Zeerust
50|gp|Pretoria|Standerton|Delmas, Leandra
51|gp|Bapsfontein|Villiers|Springs, Nigel, Balfour
52|fs|Biesiesvlei|Rustenburg|Lichtenburg, Koster
53|fs|Swartruggens|Parys|Ventersdorp, Potchefstroom
54|gp|Potchefstroom|Villiers|Vanderbijlpark, Vereeniging
55|gp|Sandton|Pretoria|Kyalami, Laudium
56|ec|Middelburg|Pietermaritzburg|Molteno, Matatiele, Kokstad, Ixopo
57|fs|Vanderbijlpark|Phuthaditjhaba|Sasolburg, Heilbron, Reitz
58|ec|Colesberg|Ngcobo|Burgersdorp, Aliwal North, Barkly East
59|fs|Hertzogville|Alberton|Bothaville, Parys, Sasolburg, Vereeniging
60|wc|Worcester|Swellendam|Robertson, Ashton
61|ec|Beaufort West|Port Shepstone|Robert Sobukwe, Nxuba, Komani, Mthatha
62|wc|Ashton|Humansdorp|Montagu, Ladismith, Oudtshoorn, Joubertina
63|ec|Calvinia|Komga|Carnarvon, Robert Sobukwe, Somerset East, Qonce
64|fs|Kimberley|Bloemfontein|Boshof, Dealesville
65|ne|Ermelo|Nerston|Amsterdam
66|kz|Gingindlovu|Pongola|Eshowe, Ulundi, Nongoma
67|ec|Port Alfred|Komani|Makhanda, Fort Beaufort
68|kz|Dundee|Melmoth|Nqutu, Babanango
69|kz|Vryheid|Mkuze|Louwsburg
70|fs|Odendaalsrus|Ficksburg|Ventersburg, Senekal
71|ne|Polokwane|Phalaborwa|Haenertsburg, Tzaneen
72|ec|Gqeberha|KuGompo City|Kenton-on-Sea, Port Alfred
73|fs|Winburg|Welkom|Virginia
74|kz|Harrismith|KwaDukuza|Bergville, Colenso, Greytown
75|ec|Gqeberha|Robert Sobukwe|Kariega, Jansenville
76|fs|Orkney|Bethlehem|Viljoenskroon, Kroonstad, Lindley
80|gp|Pretoria|Soshanguve|
81|ne|Polokwane|Thohoyandou|Giyani, Malamulele
82|gp|Johannesburg|Kroonstad|Vereeniging, Sasolburg
"""
APART = {"101", "102", "103", "104"}  # old national roads: the pieces between the new ones stay pieces
JOIN = {("R", "394"): 3}  # close gaps up to this many km, 60 if not given
DROP = {("R", "64"): (23.5, -28.8), ("R", "374"): (27.8, -26), ("R", "517"): (30, -26.3), ("R", "539"): (17.9, -29.7), ("R", "540"): (27.8, -26), ("R", "567"): (28.6, -25.35)}  # pieces far from the road: old or wrong numbers in the source
SKIP = {"237", "368", "686", "734", "907", "964"}  # only in OpenStreetMap, against the numbering by region, no second source
OLD = {"KuGompo City": "East London", "Robert Sobukwe": "Graaff-Reinet", "Nxuba": "Cradock"}  # renamed in 2026, 2026 and 2022, signs still show the older name
AKA = {"Queenstown": "Komani", "Grahamstown": "Makhanda", "Graaff Reinet": "Robert Sobukwe", "Robert Sobukwe Town": "Robert Sobukwe", **{o: n for n, o in OLD.items()}, "Ballitoville": "Ballito", "Mafikeng": "Mahikeng", "uMnambithi (Ladysmith)": "Ladysmith", "eMalahleni (Witbank)": "Emalahleni", "eMalahleni": "Emalahleni", "Mashishing": "Lydenburg",
       "Bela Bela": "Bela-Bela", "Port Elizabeth": "Gqeberha", "King William's Town": "Qonce", "Mafikeng/Mahikeng": "Mahikeng", "Nelspruit": "Mbombela", "Witbank": "Emalahleni", "Uitenhage": "Kariega", "Piet Retief": "eMkhondo", "Mitchell's Plain": "Mitchells Plain", "Cape St. Francis": "Cape St Francis", "eNtokozweni": "Machadodorp", "eMakhazeni": "Belfast",
       "KwaNojoli": "Somerset East", "Xamdeboo": "Aberdeen", "Nqweba": "Kirkwood", "Khowa": "Elliot", "Mooirivier": "Mooi River", "Elandsbaai": "Elands Bay", "Kleinsee": "Kleinzee", "Meqheleng": "Ficksburg", "Hlohlolwane": "Clocolan", "Augrabies Falls Rest Camp": "Augrabies Falls", "oThongathi": "Tongaat"}
CITIES = """Cape Town|Johannesburg|Durban|Pretoria|Gqeberha|Bloemfontein|KuGompo City|Polokwane|Mbombela|Kimberley|Pietermaritzburg|George|Upington|Rustenburg|Mthatha|Worcester|Beaufort West|Springbok|Richards Bay|Newcastle|Welkom|Klerksdorp|Vryburg|Kuruman|Mahikeng|Ermelo|Ladysmith|Harrismith|Bethlehem|Aliwal North|Komani|Robert Sobukwe|Middelburg|Colesberg|De Aar|Prieska|Calvinia|Oudtshoorn|Mossel Bay|Makhanda|Port Shepstone|Kokstad|Musina|Mokopane|Phalaborwa|Tzaneen|Thohoyandou|Lephalale|Lydenburg|Emalahleni|Vryheid|Kroonstad|Vereeniging|Potchefstroom|Nxuba|Port Alfred|Vredendal|Saldanha|Malmesbury|Hermanus|Swellendam|Knysna|Humansdorp|Ulundi|Standerton|Ficksburg|Somerset East|Lichtenburg|Bela-Bela|Victoria West|Burgersdorp|Clanwilliam|Zeerust|Komatipoort|KwaDukuza"""
at = lambda W, n: os.path.join(W, "dl", n).replace("\\", "/")


def links(W):
    ways = q.rd(at(W, "osm.json"))["elements"] + q.rd(at(W, "osm2.json"))["elements"]; used = collections.Counter(); L = []; seen = set()
    for w in ways:
        if w["id"] in seen: continue
        seen.add(w["id"]); p = [(round(c["lon"], 5), round(c["lat"], 5)) for c in w["geometry"]]; p = [a for a, b in zip(p, [None] + p) if a != b]
        ref = re.sub(r"\s", "", w["tags"].get("ref", "")); L.append((p, frozenset((r[0], r[1:]) for r in re.split(r"[;,/]", ref) if re.fullmatch(r"[NR]\d+", r)))); used.update(set(p))
    for p, signs in L:  # cut at junctions
        s = 0
        for i in range(1, len(p)):
            if i == len(p) - 1 or used[p[i]] > 1: yield [p[s:i + 1]], signs, 0; s = i


def tree(net, on, nodes=None):
    e = np.where(on)[0]; ids, inv = np.unique(np.r_[net.U[e], net.V[e]], return_inverse=True); m = len(e); lab = connected_components(csr_matrix((np.ones(m), (inv[:m], inv[m:])), shape=(len(ids),) * 2), directed=False)[1]
    return e, ids, lab, lab[inv[:m]], np.bincount(lab[inv[:m]], weights=net.L[e])


def way(net, G, idx, nodes):
    """the longest way between two of these nodes"""
    far = lambda d: int(nodes[np.argmax(np.where(np.isfinite(d[nodes]), d[nodes], -1))])
    a = far(dijkstra(G, directed=False, indices=int(nodes[0]))); d, pr = dijkstra(G, directed=False, indices=a, return_predecessors=True); return net.walk(pr, idx, a, far(d))


def road(net, key, log):
    """list of pieces, each a list of links"""
    on, G, idx = net.weights([key]); e, ids, lab, elab, size = tree(net, on); n = len(size); boss = list(range(n))
    def top(i):
        while boss[i] != i: i = boss[i]
        return i
    most = JOIN.get(key, 5 if key[1] in APART else 60)
    for c in np.argsort(-size):  # close the gaps
        src = ids[lab == c]; d, pr, s = dijkstra(G, directed=False, indices=src, return_predecessors=True, min_only=True, limit=most * 5 + 5)
        best = {}
        for j in np.where(np.isfinite(d[ids]) & (lab != c))[0]:
            k = lab[j]
            if k not in best or d[ids[j]] < d[best[k]]: best[k] = int(ids[j])
        for k, b in sorted(best.items(), key=lambda x: d[x[1]]):
            if top(c) == top(k): continue
            g = net.walk(pr, idx, int(s[b]), b); off = [x for x, _, _ in g if not on[x]]; km = sum(net.L[x] for x in off); direct = float(np.hypot(*(u.xy(net.P[[int(s[b])]]) - u.xy(net.P[[b]])).T)[0]); other = sum(net.L[x] for x in off if net.signed[x])
            if km <= 3 or km <= most and km <= 1.4 * direct + 2 and other >= .6 * km:
                boss[top(k)] = top(c)
                if km > 3: log.append(f"{key[0]}{key[1]}: gap of {km:.0f} km closed near {net.P[b].round(2)}")
    groups = collections.defaultdict(list)
    for c in range(n): groups[top(c)].append(c)
    total = {g: size[v].sum() for g, v in groups.items()}; big = max(total.values()); out = []
    for g, v in sorted(groups.items(), key=lambda x: -total[x[0]]):
        nodes = ids[np.isin(lab, v)]
        if total[g] < 3 and total[g] < big: log.append(f"{key[0]}{key[1]}: {total[g]:.1f} km left out at {net.P[nodes[0]].round(2)}"); continue
        if key in DROP and np.hypot(*(net.P[nodes].mean(0) - DROP[key])) < .4: log.append(f"{key[0]}{key[1]}: {total[g]:.0f} km dropped at {net.P[nodes[0]].round(2)}"); continue
        w = way(net, G, idx, nodes); out.append(w); mine = e[np.isin(elab, v)]
        for _ in range(4):  # what lies off this line: branches, the other side of a loop
            t = cKDTree(np.array([p for x in out for p in u.xy(np.array(net.coords(x)))])); mid = np.array([net.C[x][len(net.C[x]) // 2] for x in mine]); left = np.zeros(len(net.L), bool); left[mine[t.query(u.xy(mid))[0] > 1.5]] = True
            if not left.any(): break
            _, i2, l2, _, s2 = tree(net, left); k = int(s2.argmax())
            if s2[k] < 6: break
            x = way(net, G, idx, i2[l2 == k])
            if sum(net.L[a] for a, _, _ in x) < 6: break
            d = t.query(u.xy(net.P[[x[0][1], x[-1][2]]]))[0]; out.append(x); log.append(f"{key[0]}{key[1]}: branch {sum(net.L[a] for a, _, _ in x):.0f} km at {net.P[x[0][1]].round(2)}, {d.min():.1f} km from the line")
    ax = 1 if abs(net.P[out[0][0][1]][1] - net.P[out[0][-1][2]][1]) > abs(net.P[out[0][0][1]][0] - net.P[out[0][-1][2]][0]) else 0
    return out if net.P[out[0][0][1]][ax] <= net.P[out[0][-1][2]][ax] else [[(a, z, y) for a, y, z in x[::-1]] for x in out]


ENDS = {k: (a, b) for k, a, b in (x.split("|") for x in """328||Cango Caves
340|Prince Alfred Pass|Plettenberg Bay
349||Willowvale
360||Mata Mata
371||N14 north of Reivilo
380||McCarthy's Rest
402||N2 near Kareedouw
412|R61 near Mthatha|
510||Stockpoort
516|Leeupoort|
521||Pontdrif
524||Punda Maria Gate
525|Mopane|Pafuri Gate
529|Ofcolaco|
531||Orpen Gate
532||Blyde River Canyon
536||Paul Kruger Gate
539||R37 south of Sabie
543||Mahamba
552|Fourways|Lanseria
561||Zanzibar border post
567|N11 north of Mokopane|
569||Numbi Gate
571|Mananga|Crocodile Bridge
572|R510 north of Lephalale|""".split("\n"))}  # by hand: gates, passes and borders, checked against the ends of the lines


def places(W):
    """{name: [(lon, lat, people)]}, old and new names, GeoNames and OpenStreetMap"""
    P = collections.defaultdict(list)
    for r in (l.split("\t") for l in zipfile.ZipFile(at(W, "ZA.zip")).read("ZA.txt").decode("utf-8").splitlines()):
        if r[6] == "P":
            for n in {AKA.get(n, n) for n in (r[1], r[2], *r[3].split(","))}: P[n].append((float(r[5]), float(r[4]), int(r[14] or 0)))
    for e in q.rd(at(W, "osm3.json"))["elements"]: n = AKA.get(e["tags"]["name"], e["tags"]["name"]); P[n].append((e["lon"], e["lat"], dict(city=50000, town=5000).get(e["tags"]["place"], 500)))
    return P


def ends(W, keys, raw):
    """end towns of every piece of the three-digit roads: Wikipedia where it fits, otherwise the nearest place"""
    P = places(W); rank = dict(city=0, town=3, village=8, hamlet=13); flat = []
    for e in q.rd(at(W, "osm3.json"))["elements"]:
        n = AKA.get(e["tags"]["name"], e["tags"]["name"])
        if not re.search(r"\d|/|\(|Camp|Park|Lodge", n): flat.append((n, e["lon"], e["lat"], rank[e["tags"]["place"]]))
    T = cKDTree(u.xy(np.array([f[1:3] for f in flat]))); dist = lambda p, c: float(np.hypot(*(u.xy(np.array([p])) - u.xy(np.array([c[:2]])))[0]))
    text = q.rd(at(W, "w_r3.json"))["parse"]["wikitext"]["*"]; text = re.sub(r"<ref[^>]*/>|<ref.*?</ref>|<!--.*?-->", "", text, flags=re.S); wiki = {}
    for b in text.split("\n|-")[1:]:
        m = re.search(r"\{\{Jct\|country=ZAF\|R\|(\d+)[^}]*\}\}\s*\|\|?\s*(.*)", b, re.S)
        if m: wiki[m[1]] = re.sub(r"\[\[(?:[^|\]]*\|)?([^\]]*)\]\]", r"\1", re.split(r"\n\|\}", m[2])[0]).strip()
    res = {}; how = collections.Counter(); split = r"\bbetween\b|\band\b|\bnear\b|\bat\b|\bin\b|\bsouth of\b|\bnorth of\b|\bwest of\b|\bfrom\b"
    for k in keys:
        names = []  # (name, km from the end that still count)
        for s in wiki.get(k, "").split("\n"):
            parts = [x.strip() for x in re.split(r"\s*[–]\s*|\s+-\s+", re.sub(r"\([^)]*\)|\* Section \d:", "", s)) if x.strip()]
            for i, x in enumerate(parts): names += [(AKA.get(n.strip(), n.strip()), 20 if i in (0, len(parts) - 1) else 6) for n in re.split(split, x) if n.strip() and not re.match(r"\s*[NRM]\d", n)]
        res[k] = []
        for l in raw[k]:
            got = []
            for end in (l[0], l[-1]):
                c = [(d, n) for n, most in names for p in P.get(n, []) if n not in got for d in [dist(end, p)] if d < most]
                if c: got.append(min(c)[1]); how["wikipedia"] += 1; continue
                d, i = T.query(u.xy(np.array([end])), k=25); got.append(next(n for _, n in sorted((d + flat[j][3], flat[j][0]) for d, j in zip(d[0], i[0])) if n not in got)); how["nearest"] += 1
            res[k].append(got)
        res[k][0] = [b or a for a, b in zip(res[k][0], ENDS.get(k, ("", "")))]
    print("end towns:", dict(how)); return res, wiki


def build(W, learn):
    P = q.Proj(16.4, -22.0, 48); net = u.Net(links(W)); print("network:", net.n, "nodes"); rows = {"n": [r.split("|") for r in N.strip().split("\n")], "r": [r.split("|") for r in R.strip().split("\n")]}; log = []
    have = {k for k in net.byr}; r3 = sorted((k for t, k in have if t == "R" and len(k) == 3 and k not in SKIP), key=int); raw = {}; G = {}; rep = {}
    print("not in the table:", sorted(t + k for t, k in have if len(k) < 3 and k not in {r[0] for r in rows[t.lower()]}), "not in the source:", [t + r[0] for t in "NR" for r in rows[t.lower()] if (t, r[0]) not in have])
    for lay, keys in (("n", [r[0] for r in rows["n"]]), ("r", [r[0] for r in rows["r"]]), ("r3", r3)):
        raw[lay] = {}
        for k in keys:
            w = road(net, ("N" if lay == "n" else "R", k), log); raw[lay][k] = [[(float(a), float(b)) for a, b in net.coords(x)] for x in w]; rep[lay + k] = dict(km=[round(float(sum(net.L[e] for e, _, _ in x)), 1) for x in w], line=raw[lay][k])
        G[lay] = u.simplify(raw[lay], P, .3 if lay == "r3" else .12)
    print("\n".join(log)); json.dump(rep, open(W + "/roads.json", "w")); geom = lambda ls: MultiLineString(ls) if len(ls) > 1 else LineString(ls[0]); layers = {}; via = {}
    for lay, t in (("n", "N"), ("r", "R")):
        layers[lay] = []; via[lay] = {}
        for k, g, a, b, v in rows[lay]:
            layers[lay].append(dict(key=k, n=t + k, a=t + k, g=g, geom=geom(G[lay][k]), from_=a, to=b, more=[["Also", "Cape Town to Velddrif, the West Coast road"]] if t + k == "R27" else None)); via[lay][k] = [x for x in v.split(", ") if x]
    E, wiki = ends(W, r3, raw["r3"]); also = lambda k: ["; ".join(f"{a} to {b}" for (a, b), km in list(zip(E[k], rep["r3" + k]["km"]))[1:] if km > 15)]; layers["r3"] = [dict(key=k, n="R" + k, a="R" + k, g="a" + k[0], geom=geom(G["r3"][k]), from_=E[k][0][0], to=E[k][0][1], more=[["Also", *also(k)]] if also(k)[0] else None) for k in r3]
    print("three digits:", len(r3), "roads. In Wikipedia but not here:", sorted(set(wiki) - set(r3)), "here but not in Wikipedia:", sorted(set(r3) - set(wiki)))

    # background, the same steps as in south_africa_regions.py
    subprocess.run([os.environ.get("MAPSHAPER") or "mapshaper", at(W, "adm1.geojson"), "-snap", "interval=0.0005", "-clean", "-filter-islands", "min-area=30km2", "-simplify", "weighted", "interval=1300", "keep-shapes", "-clean", "-o", at(W, "prov.json"), "format=geojson", "precision=0.0001"], check=True, shell=os.name == "nt")
    prov = [q.MultiPolygon([p for p in q._polys(q.shape(f["geometry"])) if p.centroid.y > -36 and p.area > .004]) for f in q.rd(at(W, "prov.json"))["features"]]; land = unary_union(prov); lines = linemerge(unary_union([p.boundary for g in prov for p in q._polys(g)]))
    near = []; frame = box(8, -40, 40, -14)
    for f in q.rd(at(W, "ne.geojson"))["features"]:
        a = f["properties"]["ADM0_A3"]; g = q.shape(f["geometry"]).buffer(0).intersection(frame)
        if a == "ZAF": own = g
        elif not g.is_empty and a != "MDG": near.append(g)
    near = unary_union(near); back = unary_union([near, own.intersection(near.buffer(.15)), land.intersection(near.buffer(.15))]).simplify(.02); every = q.MultiPolygon([p for p in q._polys(unary_union([back, land.buffer(.001)])) if p.area > .004])
    names = [("Namibia", 17.9, -26.6), ("Botswana", 23.3, -23.8), ("Zimbabwe", 29.7, -21.4), ("Mozambique", 32.6, -23.6), ("Eswatini", 31.5, -26.55), ("Lesotho", 28.25, -29.6)]; T = collections.defaultdict(list)
    for r in (l.split("\t") for l in zipfile.ZipFile(at(W, "cities5000.zip")).read("cities5000.txt").decode("utf-8").splitlines()):
        if r[8] == "ZA": T[AKA.get(r[1], r[1])].append((float(r[5]), float(r[4]), int(r[14])))
    for lay in layers:  # the older names of towns the road names
        for d in layers[lay]:
            s = json.dumps([d["from_"], d["to"], via.get(lay, {}).get(d["key"]), d["more"]], ensure_ascii=False); o = [f"{OLD[n]} ({n})" for n in OLD if n in s]
            if o: d["more"] = (d["more"] or []) + [["Older name" if len(o) == 1 else "Older names", ", ".join(o)]]
    T["Middelburg"].sort(key=lambda t: t[1]); T["Calvinia"] = [(19.774, -31.467, 9000)]; print("no such town:", [c for c in CITIES.split("|") if not T[c]])  # the Middelburg in the Eastern Cape
    base = dict(land=land, lines=lines, names=names, cities=[(c, T[c][0][0], T[c][0][1], T[c][0][2] / 1000) for c in CITIES.split("|") if T[c]]); f = land.bounds; fit = [*P(f[0], f[3]), *P(f[2], f[1])]
    q.write("south-africa-highways", learn, P, layers, base=base, fit=fit)  # the picture on the overview is the country alone, the map also has the neighbors
    f = os.path.join(learn, "data", "south-africa-highways.js"); s = open(f, encoding="utf-8").read(); D = json.loads(s[s.index("{"):s.rindex("}") + 1]); D["base"]["land"] = q.area_path(q.project(every, P), .3); q.write_js(f, "window.LEARN_DATA", D)
    A = places(W); used = {}
    for lay in ("n", "r"):
        for k, _, a, b, v in rows[lay]:
            c = np.array(rep[lay + k]["line"][0]); t = cKDTree(u.xy(c)); at_ = []
            for n in [a, *via[lay][k], b]:
                x = min(A.get(n, []), key=lambda x: (t.query(u.xy(np.array([x[:2]])))[0][0] > 12, -x[2], t.query(u.xy(np.array([x[:2]])))[0][0]), default=None); d, i = t.query(u.xy(np.array([x[:2]]))) if x else ([999], [0])
                if d[0] < 25: used.setdefault(n, x)
                if d[0] > (12 if n in via[lay][k] else 25): print(f"{lay}{k}: {n} is {d[0]:.0f} km from the road")
                elif n in via[lay][k]: at_.append(int(i[0]))
            if at_ != sorted(at_) and at_ != sorted(at_, reverse=True): print(f"{lay}{k}: order of the towns {at_}")
    for n in ("Middelburg", "Heidelberg"): used.pop(n, None)  # two towns with this name
    u.add_via(learn, "south-africa-highways", via, used, P)


if __name__ == "__main__": build(sys.argv[1], os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")))
