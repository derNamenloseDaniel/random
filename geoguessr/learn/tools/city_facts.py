"""Facts for the tooltip of a city: learn/cities/<name>.js for every group of maps with the same coordinates.
python city_facts.py <towns.json from town_names.js> <GeoNames cities500.txt> <folder with Wikidata> <learn dir>
Wikidata: p_<country>.tsv = item, name, place, population (P1082), c_<country>.tsv = item, name, place, local dialing code (P473); W.tsv = country, calling code (P474).
One line per town: name|x|y|population|phone code|capital of|known for, the last two as English~German. famous.txt holds what a city is known for."""
import sys, os, re, json, math, collections, unicodedata, zlib
import numpy as np
from shapely.geometry import Point, Polygon
from shapely.ops import unary_union
from shapely.strtree import STRtree
sys.stdout.reconfigure(encoding="utf-8")
TOWNS, GN, WD, OUT = sys.argv[1:5]
T = json.load(open(TOWNS, encoding="utf-8")); HERE = os.path.dirname(os.path.abspath(__file__))
ISO = {"Argentina": "AR", "Brazil": "BR", "Mexico": "MX", "South Africa": "ZA", "Vietnam": "VN", "USA": "US", "Canada": "CA", "Germany": "DE", "Austria": "AT", "Switzerland": "CH", "Indonesia": "ID", "Philippines": "PH", "India": "IN", "Japan": "JP", "Russia": "RU", "Norway": "NO", "Spain": "ES", "Peru": "PE", "Ireland": "IE", "United Kingdom": "GB", "Poland": "PL", "Finland": "FI", "Thailand": "TH", "Turkey": "TR", "France": "FR", "Italy": "IT", "World": "*"}
fold = lambda s: re.sub(r"[^a-z0-9]", "", "".join(c for c in unicodedata.normalize("NFD", s.lower().replace("đ", "d").replace("ß", "ss").replace("ø", "o")) if not unicodedata.combining(c)))
short = lambda s: re.sub(r", [a-z]{2}$|^(kota|kabupaten|city of|thanh pho|ciudad de|stadt)\s+|\s+(city|kota)$", "", s.lower())

# our own list of capitals where no map has them: town | English | German
CAPS = {"ES": "Santa Cruz de Tenerife|Canarias|Canarias", "AR": """La Plata|Buenos Aires|Buenos Aires
San Fernando del Valle de Catamarca|Catamarca|Catamarca
Resistencia|Chaco|Chaco
Rawson|Chubut|Chubut
Córdoba|Córdoba|Córdoba
Corrientes|Corrientes|Corrientes
Paraná|Entre Ríos|Entre Ríos
Formosa|Formosa|Formosa
San Salvador de Jujuy|Jujuy|Jujuy
Santa Rosa|La Pampa|La Pampa
La Rioja|La Rioja|La Rioja
Mendoza|Mendoza|Mendoza
Posadas|Misiones|Misiones
Neuquén|Neuquén|Neuquén
Viedma|Río Negro|Río Negro
Salta|Salta|Salta
San Juan|San Juan|San Juan
San Luis|San Luis|San Luis
Río Gallegos|Santa Cruz|Santa Cruz
Santa Fe|Santa Fe|Santa Fe
Santiago del Estero|Santiago del Estero|Santiago del Estero
Ushuaia|Tierra del Fuego|Feuerland
San Miguel de Tucumán|Tucumán|Tucumán""",
        "ZA": """Pretoria|South Africa (government)|Südafrika (Regierung)
Cape Town|Western Cape and South Africa (parliament)|Westkap und Südafrika (Parlament)
Bloemfontein|Free State and South Africa (courts)|Freistaat und Südafrika (Gerichte)
Johannesburg|Gauteng|Gauteng
Pietermaritzburg|KwaZulu-Natal|KwaZulu-Natal
Bhisho|Eastern Cape|Ostkap
Bisho|Eastern Cape|Ostkap
Kimberley|Northern Cape|Nordkap
Mahikeng|North West|Nordwest
Mbombela|Mpumalanga|Mpumalanga
Polokwane|Limpopo|Limpopo"""}
NATION = {"PE": ("Lima", "Peru", "Peru"), "AR": ("Buenos Aires", "Argentina", "Argentinien"), "BR": ("Brasília", "Brazil", "Brasilien"), "MX": ("Mexico City", "Mexico", "Mexiko"), "VN": ("Hà Nội", "Vietnam", "Vietnam"), "US": ("Washington", "the USA", "USA"), "CA": ("Ottawa", "Canada", "Kanada"),
          "DE": ("Berlin", "Germany", "Deutschland"), "AT": ("Wien", "Austria", "Österreich"), "CH": ("Bern", "Switzerland", "Schweiz"), "ID": ("Jakarta", "Indonesia", "Indonesien"), "PH": ("Manila", "the Philippines", "Philippinen"), "IN": ("New Delhi", "India", "Indien"), "JP": ("Tokyo", "Japan", "Japan"), "ES": ("Madrid", "Spain", "Spanien"), "RU": ("Moscow", "Russia", "Russland"), "NO": ("Oslo", "Norway", "Norwegen"), "IE": ("Dublin", "Ireland", "Irland"), "GB": ("London", "the UK", "Vereinigtes Königreich"), "PL": ("Warsaw", "Poland", "Polen"), "FI": ("Helsinki", "Finland", "Finnland"), "TH": ("Bangkok", "Thailand", "Thailand"), "TR": ("Ankara", "Turkey", "Türkei"), "FR": ("Paris", "France", "Frankreich"), "IT": ("Rome", "Italy", "Italien")}

# GeoNames
gn = collections.defaultdict(list)
for l in open(GN, encoding="utf-8"):
    f = l.rstrip("\n").split("\t")
    if f[7] in ("PPLX", "PPLH", "PPLQ", "PPLW"): continue
    gn[f[8]].append((f[1], {fold(short(n)) for n in [f[1], f[2]] + f[3].split(",") if n}, float(f[5]), float(f[4]), int(f[14]), f[0], f[7], f[11]))
rows_of = lambda p: [[x.strip('"') for x in l.split("\t")] for l in open(p, encoding="utf-8").read().split("\n")[1:] if l]
LEN = {"US": (3, 3), "CA": (3, 3), "DE": (2, 5), "AT": (1, 4), "CH": (2, 2), "ID": (2, 3), "PH": (1, 2), "JP": (1, 4), "IN": (2, 4)}
CC = {"US": "1", "CA": "1", "DE": "49", "AT": "43", "CH": "41", "ID": "62", "PH": "63", "JP": "81", "IN": "91"}


code = collections.defaultdict(lambda: collections.defaultdict(list)); call = collections.defaultdict(set)  # country -> name -> [(longitude, latitude, code)]
for cc in LEN:
    for i, n, xy, v in rows_of(os.path.join(WD, f"c_{cc}.tsv")):
        m = re.search(r"\((-?[\d.]+) (-?[\d.]+)", xy)
        if m: code[cc][fold(short(re.sub(r'"(@\w+)?$', "", n)))].append((float(m[1]), float(m[2]), v))
for cc, v in rows_of(os.path.join(WD, "W.tsv")): call[cc].add(v)


people = collections.defaultdict(lambda: collections.defaultdict(list))
for cc in ("BR", "MX", "PH", "ID", "US", "CA", "VN"):
    for i, n, xy, v in rows_of(os.path.join(WD, f"p_{cc}.tsv")):
        m = re.search(r"\((-?[\d.]+) (-?[\d.]+)", xy)
        if m: people[cc][fold(short(re.sub(r'"(@\w+)?$', "", n)))].append((float(m[1]), float(m[2]), float(v)))
ESP = {k: v for k, v in re.findall(r'(\w+)="([\d, ]+)"', re.search(r"PHONE = dict\((.*?)\)", open(os.path.join(HERE, "spain.py"), encoding="utf-8").read(), re.S)[1])}  # Spain: one code for each province
PER = {k: "0" + v for k, v in re.findall(r'"(\d\d)": \("\w+", "[^"]+", "(\d+)"', open(os.path.join(HERE, "peru.py"), encoding="utf-8").read())}  # Peru: one code for each department
SURE = {("AR", "Córdoba"): 1505250, ("ZA", "Johannesburg"): 4803262}  # GeoNames counts the whole region (censuses of 2022)
MORE = {("JP", "Tokyo"): "03"}  # Wikidata has it for its wards only


def tidy(cc, vs):  # the codes the way they are dialed inside the country
    o = set()
    for v in vs:
        for p in re.split(r"[,;/]| and ", v):
            d = re.sub(r"^(\+|00)" + CC[cc], "", re.sub(r"[^\d+]", "", p)).lstrip("+0")
            if LEN[cc][0] <= len(d) <= LEN[cc][1]: o.add(d if cc in ("US", "CA") else "0" + d)
    o = sorted(o)
    if cc not in ("US", "CA"): o = [v for v in o if len(v) == min(map(len, o))]; return ", ".join(o) if len(o) < 3 else o[0]  # further ones are for villages that belong to it
    return ", ".join(o) if len(o) <= 4 else ", ".join(o[:3]) + " …"


fam = collections.defaultdict(dict); c = None
for l in open(os.path.join(HERE, "famous.txt"), encoding="utf-8"):
    l = l.rstrip("\n")
    if l.startswith("## "): c = ISO[l[3:]]
    elif l and l[0] != "#": q = [x.strip() for x in l.split(" | ")]; fam[c][fold(short(q[0]))] = q[1] + "~" + q[2]


def shape(d):
    ps = []
    for s in d.split("M"):
        m = [tuple(map(float, q)) for q in re.findall(r"(-?[\d.]+),(-?[\d.]+)", s)]
        if len(m) > 2: q = Polygon(m); ps.append(q if q.is_valid else q.buffer(0))
    return unary_union(ps)


def area_codes(v):  # -> f(x, y): the code of our own checked phone map at this place
    if isinstance(v, dict): four = v.get("r4") or {}; split = {q[:3] for q in four}; ks = {**four, **{k: d for k, d in v["r3"].items() if k not in split}}
    else: ks = v[-1][1]
    ids = [k for k in ks if ks[k]]; sh = [shape(ks[k]) for k in ids]; tree = STRtree(sh)

    def f(x, y):
        p = Point(x, y); i = [j for j in tree.query(p) if sh[j].covers(p)]; j = min(i, key=lambda j: sh[j].area) if i else tree.nearest(p)  # the smallest: Berlin lies in a hole of 033
        return ids[j] if sh[j].distance(p) < 6 else ""
    return f


class Fit:  # longitude, latitude -> the coordinates of a map, learned from the towns whose names are clear
    def __init__(s, cc, towns):
        by = collections.defaultdict(list)
        for g in gn[cc]:
            for n in g[1]: by[n].append(g)
        A = []
        for n, x, y, w in towns:
            g = sorted(by.get(fold(short(n)), []), key=lambda q: -q[4])
            if len(g) == 1 or len(g) > 1 and g[0][4] > 20 * g[1][4] + 1: A.append((g[0][2], g[0][3], x, y))
        A = np.array(A); s.m, s.sd, s.small = A[:, :2].mean(0), A[:, :2].std(0) + 1e-9, len(A) < 40; ok = np.ones(len(A), bool)
        for _ in range(12):
            F = s.feat(A[:, 0], A[:, 1]); s.c = np.linalg.lstsq(F[ok], A[ok, 2:], rcond=None)[0]; e = np.hypot(*(F @ s.c - A[:, 2:]).T); ok = e < max(3, np.median(e) * 4)
        s.by, s.err, s.n = by, float(np.median(e[ok])), int(ok.sum())

    def feat(s, lon, lat):
        a, b = (lon - s.m[0]) / s.sd[0], (lat - s.m[1]) / s.sd[1]; o = [np.ones_like(a), a, b]
        return np.stack(o if s.small else o + [a * b, a**2, b**2, b**3, a**2 * b, a * b**2, a**3], 1)

    def __call__(s, lon, lat): return tuple((s.feat(np.array([lon]), np.array([lat])) @ s.c)[0])


# maps with the same coordinates share a file
country = lambda p: ISO[T[p]["en"]["country"]]
groups = []
for p in sorted(T, key=lambda p: -len(T[p]["en"]["towns"])):
    at = {t[0]: t[1:3] for t in T[p]["en"]["towns"]}
    for g in groups:
        k = [n for n in at if n in g["at"]]
        if g["cc"] == country(p) and "phone-codes-vietnam-old" not in (p, g["pages"][0]) and k and sum(math.dist(at[n], g["at"][n]) < 2 for n in k) > .8 * len(k): g["pages"].append(p); break
    else: groups.append({"cc": country(p), "pages": [p], "at": at})
own = {p: area_codes(T[p]["en"]["code"]) for p in T if T[p]["en"]["code"]}
for g in groups:
    towns = {}
    for p in g["pages"]:
        for n, x, y, w in T[p]["en"]["towns"]: towns[n, x, y] = max(towns.get((n, x, y), 0), w)
    g["rows"], seen = [], collections.defaultdict(list)
    for (n, x, y), w in sorted(towns.items(), key=lambda q: -q[1]):
        if any(math.dist((x, y), q) < 6 for q in seen[n]): continue
        seen[n].append((x, y)); g["rows"].append([n, x, y, w])
    g["fit"] = Fit(g["cc"], g["rows"]) if g["cc"] != "*" and len(g["rows"]) > 9 else None
    if g["fit"] and g["fit"].err > 4: g["fit"] = None  # islands that are not where they belong


def capitals(g):  # town -> [(English, German, x, y)]
    caps, cc = collections.defaultdict(list), g["cc"]
    for p in g["pages"]:
        e, d = T[p]["en"], T[p]["de"]; labels = {l[0]: l for l in e["labels"]}
        for a, b in sorted(zip(e["caps"], d["caps"]), key=lambda q: q[0][0].startswith("old/")):
            l = labels[a[0].split("/")[0]]; what = (a[4], b[4])
            if l[0] == "capital": what = (a[5], b[5])
            if p.startswith("districts") or a[1] == a[4] and l[0] == "district": continue
            if l[3] == "Seat": what = (a[4] + " (kabupaten)", b[4] + " (Kabupaten)")
            if l[0] == "old":
                if a[4] in [q[0] for q in caps[a[1]]]: continue
                what = (a[4] + " until 2025", b[4] + " bis 2025")
            if a[6]: what = (what[0] + f" ({a[6]})", what[1] + f" ({b[6]})")
            if what[0] not in [q[0] for q in caps[a[1]]]: caps[a[1]].append((*what, a[2], a[3]))
    for l in CAPS.get(cc, "").split("\n"):
        if l: n, a, b = l.split("|"); caps[n].append((a, b, None, None))
    if cc in NATION: n, a, b = NATION[cc]; caps[n].insert(0, (a, b, None, None))
    return caps


pages = {}
os.makedirs(os.path.join(OUT, "cities"), exist_ok=True)
for g in groups:
    cc, out, fit, caps, nc = g["cc"], [], g["fit"], capitals(g), 0
    phone = next((p for p in own if p in g["pages"]), None) or next((p for p in own if country(p) == cc and "old" not in p), None)
    pf = next((q["fit"] for q in groups if phone in q["pages"]), None) if phone else None; most = {}
    for n, x, y, w in g["rows"]: most[n] = max(most.get(n, 0), w)
    for n, x, y, w in g["rows"]:
        cd, key = "", fold(short(n))
        if cc == "*":
            i = [a for a in T["world"]["en"]["caps"] if a[1] == n and math.dist(a[2:4], (x, y)) < 6]; iso = i[0][0].split("/")[1][:2] if i else ""
            l = [q for q in gn.get(iso, []) if key in q[1]] or [q for q in gn.get(iso, []) if q[6] == "PPLC"]; b = max(l, key=lambda q: q[4]) if l else None
            cd = "+" + ("90" if iso == "TR" else min(sorted(call[iso]), key=len).lstrip("+")) if call.get(iso) else ""  # Wikidata has a wrong second code for Turkey
        else:
            l = [q for q in fit.by.get(key, []) if math.dist(fit(q[2], q[3]), (x, y)) < 9] if fit else [q for q in gn[cc] if key in q[1]]; b = max(l, key=lambda q: q[4]) if l else None
            if cc == "ES" and not b and x > 540 and y > 490: l = [q for q in gn[cc] if key in q[1] and q[2] < -12]; b = max(l, key=lambda q: q[4]) if l else None  # the Canaries are drawn as an inset
            if cc == "ES": cd = ESP.get(b[7], "") if b else ""
            elif cc == "PE": cd = PER.get(b[7][:2] or "15", "") if b else ""
            elif phone:
                xy = (x, y) if phone in g["pages"] else pf(b[2], b[3]) if b and pf else None; o = T[phone]["en"]["code"]
                me = [q[0] for q in o["own"] if q[1] == n and phone in g["pages"] and math.dist(q[2:4], (x, y)) < 8] if isinstance(o, dict) else []
                cd = me[0] if me else own[phone](*xy) if xy else ""
                if cc in ("ZA", "JP", "DE", "FR", "IT", "TR", "TH") and cd: cd = "0" + cd.lstrip("0")
            elif b: cd = tidy(cc, [q[2] for k in b[1] for q in code[cc].get(k, []) if abs(q[0] - b[2]) * math.cos(math.radians(b[3])) < .12 and abs(q[1] - b[3]) < .12])
        pop = round(w * 1000) if w >= 10 else b[4] if b else round(w * 1000)
        if b and pop > 90000:  # far off: the census in Wikidata counts, in Vietnam only where a city has grown
            v = max([q[2] for k in b[1] for q in people[cc].get(k, []) if abs(q[0] - b[2]) < .2 and abs(q[1] - b[3]) < .2] or [0])
            if v and abs(math.log(v / pop)) > .3 and (cc != "VN" or pop < v < 2e6): pop = v
        pop = SURE.get((cc, n), pop); cd = MORE.get((cc, n), cd); pop = int(float(f"{pop:.{3 if pop >= 1e7 else 2}g}")); first = w == most[n]
        cp = [q for q in caps.get(n, []) if (first if q[2] is None else math.dist(q[2:4], (x, y)) < 8)]; cp = [q for i, q in enumerate(cp) if q[0] not in [r[0] for r in cp[:i]]]; fm = fam[cc].get(key, "") if first else ""
        if not (pop or cd or cp or fm): continue
        nc += bool(cd); out.append("|".join([n, f"{x:g}", f"{y:g}", str(pop or ""), cd, ", ".join(q[0] for q in cp) + "~" + ", ".join(q[1] for q in cp) if cp else "", fm]).rstrip("|"))
    name = max(g["pages"], key=lambda p: len(T[p]["en"]["towns"])); pages.update({p: name for p in g["pages"]})
    s = "window.LEARN_CITIES = `" + "\n".join(out).replace("`", "'") + "`;\n"; open(os.path.join(OUT, "cities", name + ".js"), "w", encoding="utf-8", newline="\n").write(s)
    print(f"{name}: {g['pages']} {len(g['rows'])} towns, {len(out)} with facts, {nc} codes, {len(s) // 1000} kB", f"fit {fit.err:.2f} of {fit.n}" if fit else "", "| not on this map:", ", ".join(n for n in fam[cc] if n not in {fold(short(k)) for k in most})[:200])
    print("   ", " // ".join(out[:3]))
for p, name in pages.items():  # every page names its file, the number changes with the content
    f = os.path.join(OUT, "..", f"learnable-{p}.html"); t = open(f, encoding="utf-8", newline="").read(); v = zlib.crc32(open(os.path.join(OUT, "cities", name + ".js"), "rb").read()) % 10**6
    tag = f'<script src="learn/city-tips.js?v=1" data-cities="{name}.js?v={v}"></script>'
    t = re.sub(r'(?<=data-cities=")[^"]*', f"{name}.js?v={v}", t) if "city-tips.js" in t else re.sub(r'(<script src="learn/tips\.js\?v=\d+"></script>)', lambda m: m[1] + "\n" + tag, t, count=1)
    open(f, "w", encoding="utf-8", newline="").write(t)
