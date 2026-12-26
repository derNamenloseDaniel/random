"""Which cities biggest_cities.py puts on its maps: name on signs, English and German name, local script, place and population.

    python biggest_cities_pick.py <cities500.txt> <wikidata folder> <ne places.geojson> [CC,CC,...]     prints the list, for reading through

GeoNames gives the places, Wikidata names and newer figures, Natural Earth names where the other two disagree. biggest_cities.txt corrects what they get wrong.
"""
import sys, os, re, collections, math, glob, json, unicodedata
HERE = os.path.dirname(os.path.abspath(__file__))
LANG = dict(TR="tr", IS="is", NO="nb", SE="sv", FI="fi", DK="da", EE="et", LV="lv", LT="lt", FR="fr", BE="nl", NL="nl", LU="fr", DE="de", CH="de", AT="de", PL="pl", CZ="cs", SK="sk", HU="hu", SI="sl", ES="es", PT="pt", IT="it", HR="hr", BA="bs", ME="bs", XK="sq", AL="sq", RO="ro", BR="pt", ID="id", MY="ms", VN="vi",
  MX="es", GT="es", CR="es", PA="es", DO="es", CO="es", EC="es", PE="es", BO="es", CL="es", PY="es", UY="es", AR="es", SN="fr")
SCRIPT = dict(TN="ar", LB="ar", IL="he", JO="ar", OM="ar", AE="ar", GE="ka", KZ="kk", KG="ky", NP="ne", BD="bn", MN="mn", KR="ko", JP="ja", TW="zh-tw", TH="th", LA="lo", KH="km", GR="el", CY="el", BG="bg", RS="sr", MK="mk", RU="ru", UA="uk")
SMALL = "GE SI MK ME AL XK CY LB AE LU LS SZ BT RW EE LV IS CR PA".split()
LARGE = "US CA MX BR AR ZA IN ID PH JP TR RU DE FR GB ES IT PL UA AU NG TH VN CO".split()
SKIP = "ST SG MC AD SM LI MT QA PS".split()  # too small for a quiz about places, or no list of towns that holds up
LANDS = sorted(set(LANG) | set(SCRIPT) | set("US CA GB IE AU NZ ZA IN PH LK BW NA LS SZ KE UG RW GH NG BT SN".split()))
COUNT = lambda cc: 40 if cc in LARGE else 10 if cc in SMALL else 20
BOX = dict(US=(-125.5,24,-66.5,49.6), FR=(-5.5,41,9.8,51.3), NL=(3,50.6,7.4,53.7), NO=(3,57.5,31.6,71.4), CL=(-77,-56,-66,-17), EC=(-81.5,-5.3,-75,1.7), AU=(112,-44,154.5,-10), NZ=(166,-47.6,179.2,-34), JP=(122,24,146,45.8), IN=(68,6.5,97.5,35.7))
fold = lambda t: "".join(c for c in unicodedata.normalize("NFD", t.lower().translate(str.maketrans({"ø":"o","ł":"l","đ":"d","ı":"i","ß":"ss","’":"'","‘":"'","æ":"ae","ð":"d","þ":"th"}))) if not unicodedata.combining(c))
clean = lambda s: re.sub(r"\s*\(.*?\)|,.*$", "", s).strip()
plain = lambda s: "".join(c for c in unicodedata.normalize("NFD", s) if not unicodedata.combining(c))
BAD = re.compile(r"keskustaajama|locality|urban area|municipality|savivaldyb|gemeinde|kreis|canton|kanton|county|komitat|žup|\bcity\b|ciudad|distri[ck]t|stadt\b|centro|lsjbot|capital|občina|commun|mukim|bandaraya|official|reuters|^kota |^kabupaten |metropol|region|universit|altstadt|upazila", re.I)
# what stands for "city" or "municipality" in the local label and not on signs
TRIM = dict(JP=r"(?<=..)[市]$|(?<=東京)都$", KR=r"(특별자치|특별|광역)?시$", TW=r"[市鎮區]$", TH=r"^เทศบาล(นคร|เมือง|ตำบล)|^เมือง(?=พ)", KH=r"^(ក្រុង|ស្រុក)", NP=r" ?(उप)?(महा)?नगरपालिका$", OM=r"^ولاية ", KZ=r" қаласы$", MN=r" хот$", LA=r"^(ເມືອງ|ນະຄອນ)", BD=r" (জেলা|সদর উপজেলা)$", KG=r" шаары$")

def km(a, b): return 111.2 * math.hypot(a["lat"] - b["lat"], (a["lon"] - b["lon"]) * math.cos(math.radians((a["lat"] + b["lat"]) / 2)))

CYR = dict(zip("abvgdđežzijklmnoprstćufhcčš", "абвгдђежзијклмнопрстћуфхцчш"))
def cyrillic(n):
    for a, b in (("lj", "љ"), ("nj", "њ"), ("dž", "џ"), ("Lj", "Љ"), ("Nj", "Њ"), ("Dž", "Џ")): n = n.replace(a, b)
    return "".join(CYR.get(x) or (CYR[x.lower()].upper() if x.lower() in CYR else x) for x in n)

class Source:
    def __init__(s, gn, wd, ne):
        rows = lambda p: (l.rstrip("\n").split("\t") for l in open(p, encoding="utf-8") if l[0] == '"')
        q = lambda t: re.sub(r'^"(.*)"(@[\w-]+|\^\^.*)?$', r"\1", t)
        s.wd = collections.defaultdict(lambda: collections.defaultdict(dict)); s.nm = collections.defaultdict(dict); s.by = collections.defaultdict(list); s.ne = collections.defaultdict(list); s.fix = {}
        for p in glob.glob(wd + "/b*.tsv"):
            for gid, qid, pop, t, rank, en, de in rows(p):
                e = s.wd[q(gid)][qid[32:-1]]; e["en"], e["de"] = q(en), q(de)
                try: e.setdefault("p", []).append((float(q(pop).split("^")[0].strip('"')), q(t)[:4] if t else "", rank[41:-5]))
                except ValueError: pass
        for p in glob.glob(wd + "/n*.tsv"):
            for gid, qid, l, g in rows(p): s.nm[qid[32:-1]][q(g)] = q(l)
        s.lab = json.load(open(wd + "/labels.json", encoding="utf-8")) if os.path.exists(wd + "/labels.json") else {}
        for l in open(gn, encoding="utf-8"):
            f = l.rstrip("\n").split("\t")
            if f[7] in ("PPL","PPLA","PPLA2","PPLA3","PPLA4","PPLA5","PPLC","PPLG","PPLL","STLMT") and f[8] in LANDS: s.by[f[8]].append(dict(id=f[0], n=f[1], asc=f[2], alt=f[3], lat=float(f[4]), lon=float(f[5]), pop=int(f[14] or 0), c=f[7]))
        for f in json.load(open(ne, encoding="utf-8"))["features"]:
            a = {k.lower(): v for k, v in f["properties"].items()}; cc = {"KOS": "XK", "NOR": "NO", "FRA": "FR"}.get(a["adm0_a3"], a["iso_a2"]); s.ne[cc].append((f["geometry"]["coordinates"], a))
        for l in open(HERE + "/biggest_cities.txt", encoding="utf-8"):
            if l[0] == "#" or ":" not in l: continue
            cc, t = l.split(":", 1); F = s.fix[cc] = dict(no=set(), yes=set(), pop={}, name={}, scr={})
            for x in filter(None, (x.strip() for x in t.split(";"))):
                if x[0] == "-": F["no"].add(x[1:])
                elif x[0] == "+": F["yes"].add(x[1:])
                elif "@" in x: k, v = x.split("@"); F["scr"][k] = v
                elif ">" in x: k, v = x.split(">"); F["name"][k] = v.split("|")
                else: k, v = x.rsplit("=", 1); F["pop"][k] = v

    def wpop(s, gid):
        best = []
        for qid, e in s.wd[gid].items():
            ps = [x for x in e.get("p", []) if x[2] != "Deprecated" and x[0] > 100]; ps = [x for x in ps if x[2] == "Preferred"] or ps
            if ps: x = max(ps, key=lambda x: x[1] or "0"); best.append((x[0], x[1], qid))
        return max(best, key=lambda x: x[1] or "0", default=None)

    def names(s, cc, g):  # on signs, English, German, script: from the Wikidata item that is called like the town, else from Natural Earth
        alts = {fold(x) for x in [g["n"], g["asc"], *g["alt"].split(",")] if x}; best = None; lang = LANG.get(cc, "en"); own = ""  # own: the local script of any item of the town
        for qid, e in s.wd[g["id"]].items():
            l = {**s.nm[qid], **s.lab.get(qid, {})}; c = [clean(l.get(lang, "")), clean(e["en"]), clean(e["de"]), clean(l.get(SCRIPT.get(cc, ""), ""))]
            w = sum(3 if not x else 2 if BAD.search(x) else 0 if fold(x) in alts else 1 for x in c[:3])
            own = own or c[3]
            if best is None or w < best[0]: best = (w, c, qid)
        c = best[1] if best else [""] * 4; c[3] = c[3] or own; ne = min(s.ne[cc], key=lambda x: (x[0][0] - g["lon"])**2 + (x[0][1] - g["lat"])**2, default=None)
        a = ne[1] if ne and math.hypot(ne[0][0] - g["lon"], ne[0][1] - g["lat"]) < .12 else {}
        near = lambda x: x if x and not BAD.search(x) and fold(x) in alts else ""; good = lambda x: x if x and not BAD.search(x) else ""
        n = near(c[0]) or near(clean(a.get("name_" + lang) or "")) or g["n"]
        en = near(c[1]) or near(clean(a.get("name_en") or "")) or good(c[1]) or n; de = near(c[2]) or near(clean(a.get("name_de") or "")) or good(c[2]) or n
        if lang == "en": n = en
        if cc in ("JP", "LA", "NP", "IN", "BD", "KH", "LB", "OM", "JO", "AE"): n, en = plain(n), plain(en); de = plain(de) if cc in ("JP", "IN", "LA", "KH") else de
        w = re.sub("[\u064b-\u0652\u0640]", "", c[3]); w = re.sub(TRIM[cc], "", w).strip() if cc in TRIM else w
        if cc == "RS": w = cyrillic(n)  # Serbian is written in both, letter by letter
        return n, en, de, w if any(ord(x) > 0x24f for x in w) else "", best and best[2]

    def cities(s, cc, log=None, extra=0):  # extra: that many more, for the towns in the background
        F = s.fix.get(cc) or dict(no=set(), yes=set(), pop={}, name={}, scr={}); L = []; used = set(); b = BOX.get(cc); low = 900 if cc == "IS" else 3000
        for g in s.by[cc]:
            if b and not (b[0] < g["lon"] < b[2] and b[1] < g["lat"] < b[3]): continue
            w = s.wpop(g["id"]); p = g["pop"]; f = ""
            if g["n"] in F["no"]: used.add(g["n"]); continue
            if w and p:
                if .6 < w[0] / p < 1.7: p = int(w[0]) if int(w[1] or 0) >= 2017 else p
                else: f = f"!g{p//1000}w{int(w[0]/1000)}"; p = int(min(p, w[0]))
            elif w: p = int(w[0])
            g = dict(g, p=p, f=f)
            if p < low and not {g["n"]} & (F["yes"] | set(F["pop"])): continue
            g["loc"], g["en"], g["de"], g["scr"], g["q"] = s.names(cc, g); K = {g["n"], g["loc"], g["en"]}
            if K & F["no"]: used |= K; continue
            for k in (g["n"], g["loc"]):
                if k in F["pop"] and (max(g["pop"], w[0] if w else 0) > 2000 or F["pop"][k].isdigit() and k in F["yes"]):
                    v = F["pop"][k]; g["p"] = g["pop"] if v == "g" else int(w[0]) if v == "w" and w else int(v) * 1000 if v.isdigit() else p; g["f"] = "=" + v; used.add(k); break
            for k in (g["n"], g["loc"]):
                if k in F["name"]: v = F["name"][k]; g["loc"] = v[0]; g["en"] = v[1] if len(v) > 1 else v[0]; g["de"] = v[2] if len(v) > 2 else g["en"]; used.add(k); break
            for k in (g["n"], g["loc"], g["en"]):
                if k in F["scr"]: g["scr"] = F["scr"][k]; used.add(k); break
            g["yes"] = bool((K | {g["loc"]}) & F["yes"]); g["K"] = K | {g["loc"]}; L.append(g)
        for k in F["yes"]:  # several places of one name: the largest
            m = sorted((g for g in L if k in g["K"]), key=lambda g: -g["p"])
            for g in m[1:]: g["yes"] = False
            if m: used.add(k)
        if log: log(" ".join("?" + k for k in sorted((F["yes"] | set(F["pop"]) | set(F["name"]) | set(F["scr"])) - used)))
        L.sort(key=lambda g: -g["p"]); n = COUNT(cc) + extra; o = []; top = L[:60]
        size = max(km(dict(lat=min(g["lat"] for g in top), lon=0), dict(lat=max(g["lat"] for g in top), lon=0)), km(dict(lon=min(g["lon"] for g in top), lat=top[0]["lat"]), dict(lon=max(g["lon"] for g in top), lat=top[0]["lat"])))
        far = lambda g, h: km(g, h) >= max(.018 * size, min(45, 7 + 11 * math.sqrt(h["p"] / 1e6)))
        must = [g for g in L if g["yes"]]; free = n - len(must)
        for g in L:
            if g["yes"]: o.append(g); continue
            if free <= 0: continue
            if g["p"] < low or any(not far(g, h) for h in o) or any(km(g, h) < 12 for h in must) or any(fold(g["loc"]) == fold(h["loc"]) for h in o): continue
            o.append(g); free -= 1
        return o

if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8"); S = Source(*sys.argv[1:4])
    for cc in (sys.argv[4].split(",") if len(sys.argv) > 4 else LANDS):
        if cc in SKIP: continue
        note = []; o = S.cities(cc, note.append); low = o[-1]["p"]
        print(f"## {cc} {len(o)}: " + "; ".join(f"{g['loc']}{'~' + g['en'] if g['en'] != g['loc'] else ''}{'~~' + g['de'] if g['de'] not in (g['loc'], g['en']) else ''}{'/' + g['scr'] if g['scr'] else ''} {round(g['p']/1000)}{g['f']}" for g in o))
        miss = [f"{a['name']} {a['pop_max']//1000}" for c, a in S.ne[cc] if a["pop_max"] > max(low * 1.4, 5000) and all(km(dict(lat=c[1], lon=c[0]), h) > 45 for h in o)]
        if miss: print("   missing?", ", ".join(miss[:14]))
        if note[0]: print("   unused:", note[0])
