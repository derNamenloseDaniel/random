"""Japan: prefectures (japan-prefectures) and phone area codes (japan-phone).

    MAPSHAPER=.../mapshaper python -X utf8 japan.py SOURCES GEONAMES LEARN

SOURCES (jp_dl):
  soumu/codes.pdf       list of the area codes with their municipalities, Ministry of Internal Affairs and Communications (March 2026)
                        https://www.soumu.go.jp/main_sosiki/joho_tsusin/top/tel_number/shigai_list.html . Needs pdfplumber, the table is kept in codes_raw.json
  s10/01.json ... 47    municipalities of 2021, National Land Numerical Information (Ministry of Land, Infrastructure, Transport and Tourism), simplified by
                        https://github.com/smartnews-smri/japan-topography (data/municipality/geojson/s0010)
  countries.geojson     Natural Earth 1:10m "Admin 0 - countries" (public domain), the neighbors
GEONAMES: JP.txt (CC BY 4.0), https://download.geonames.org/export/dump/JP.zip
A municipality with more than one code gets the one of its center (the list says "without ..." there), so a line on the map can be a few kilometers off."""
import collections, json, os, re, sys, unicodedata
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.stdout.reconfigure(encoding="utf-8")
import quizlib as q
from shapely.geometry import Point, box
from shapely.ops import unary_union
from shapely.strtree import STRtree
SRC, GN, LEARN = (os.path.abspath(p).replace("\\", "/") for p in sys.argv[1:4]); P = q.Proj(122.6, 45.8, 42)

PREF = {n: tuple(x.split(":")) for n, x in enumerate("""Hokkaido:hokkaido:北海道:Sapporo
Aomori:tohoku:青森:Aomori|Iwate:tohoku:岩手:Morioka|Miyagi:tohoku:宮城:Sendai|Akita:tohoku:秋田:Akita|Yamagata:tohoku:山形:Yamagata|Fukushima:tohoku:福島:Fukushima
Ibaraki:kanto:茨城:Mito|Tochigi:kanto:栃木:Utsunomiya|Gunma:kanto:群馬:Maebashi|Saitama:kanto:埼玉:Saitama|Chiba:kanto:千葉:Chiba|Tokyo:kanto:東京:Tokyo|Kanagawa:kanto:神奈川:Yokohama
Niigata:chubu:新潟:Niigata|Toyama:chubu:富山:Toyama|Ishikawa:chubu:石川:Kanazawa|Fukui:chubu:福井:Fukui|Yamanashi:chubu:山梨:Kofu|Nagano:chubu:長野:Nagano|Gifu:chubu:岐阜:Gifu|Shizuoka:chubu:静岡:Shizuoka|Aichi:chubu:愛知:Nagoya
Mie:kansai:三重:Tsu|Shiga:kansai:滋賀:Otsu|Kyoto:kansai:京都:Kyoto|Osaka:kansai:大阪:Osaka|Hyogo:kansai:兵庫:Kobe|Nara:kansai:奈良:Nara|Wakayama:kansai:和歌山:Wakayama
Tottori:chugoku:鳥取:Tottori|Shimane:chugoku:島根:Matsue|Okayama:chugoku:岡山:Okayama|Hiroshima:chugoku:広島:Hiroshima|Yamaguchi:chugoku:山口:Yamaguchi
Tokushima:shikoku:徳島:Tokushima|Kagawa:shikoku:香川:Takamatsu|Ehime:shikoku:愛媛:Matsuyama|Kochi:shikoku:高知:Kochi
Fukuoka:kyushu:福岡:Fukuoka|Saga:kyushu:佐賀:Saga|Nagasaki:kyushu:長崎:Nagasaki|Kumamoto:kyushu:熊本:Kumamoto|Oita:kyushu:大分:Oita|Miyazaki:kyushu:宮崎:Miyazaki|Kagoshima:kyushu:鹿児島:Kagoshima|Okinawa:kyushu:沖縄:Naha""".replace("\n", "|").split("|"), 1)}; assert len(PREF) == 47
REGION = {"hokkaido": ("Hokkaido", "Sapporo"), "tohoku": ("Tohoku", "Sendai"), "kanto": ("Kanto", "Tokyo"), "chubu": ("Chubu", "Nagoya"), "kansai": ("Kansai", "Osaka"), "chugoku": ("Chugoku", "Hiroshima"), "shikoku": ("Shikoku", "Matsuyama"), "kyushu": ("Kyushu and Okinawa", "Fukuoka")}
ZONE = {"1": "Hokkaido and the far north", "2": "Tohoku, Niigata and north of Tokyo", "3": "Tokyo", "4": "Around Tokyo, except the north", "5": "The middle, around Nagoya", "6": "Osaka", "7": "Around Osaka and the Hokuriku coast", "8": "Chugoku and Shikoku", "9": "Kyushu and Okinawa"}
FAR = unary_union([box(130.5, 20, 132.2, 26.3), box(136, 20, 156, 33.0), box(145.9, 43.0, 156, 50), box(145.3, 43.65, 156, 50)])  # Daito, Ogasawara, what lies beyond Hachijo, and the islands north of Nemuro


# ---- municipalities
def key(p): # wards belong to their city
    a, b, c = p["N03_001"], p.get("N03_003") or "", p.get("N03_004") or ""
    return a + (b if b.endswith("市") and c.endswith("区") else b + c if b.endswith("郡") else c)
raw = [(n, f) for n in range(1, 48) for f in q.rd(f"{SRC}/s10/{n:02d}.json")["features"]]; W = SRC + "/work"; os.makedirs(W, exist_ok=True)
json.dump(dict(type="FeatureCollection", features=[dict(type="Feature", properties=dict(k=key(f["properties"]), p=n), geometry=f["geometry"]) for n, f in raw]), open(W + "/all.json", "w", encoding="utf-8"), ensure_ascii=False)
G = collections.defaultdict(list); IN = {}
for f in q.simplify(W + "/all.json", "interval=1500", W, name="muni.json")["features"]:
    if f["geometry"]: k = f["properties"]["k"]; G[k].append(q.shape(f["geometry"]).buffer(0)); IN[k] = f["properties"]["p"]
G = {k: unary_union(v).difference(FAR) for k, v in G.items()}; G = {k: v for k, v in G.items() if not v.is_empty}; M = list(G)


# ---- the list of the codes: 北海道夕張市（富野を除く。）, 空知郡（A町及びB町に限る。） ...
if not os.path.exists(SRC + "/codes_raw.json"):
    import pdfplumber
    with pdfplumber.open(SRC + "/soumu/codes.pdf") as pdf: json.dump([[(c or "").replace("\n", "") for c in r] for p in pdf.pages for t in p.extract_tables() for r in t], open(SRC + "/codes_raw.json", "w", encoding="utf-8"), ensure_ascii=False)
ROWS = [(r[1].strip(), r[2].strip()) for r in q.rd(SRC + "/codes_raw.json") if re.fullmatch(r"\d+(-\d+)?", r[0].strip()) and r[2].strip()]
JP = sorted({f["properties"]["N03_001"] for _, f in raw}, key=len, reverse=True); V = collections.defaultdict(list); bad = []
FIX = {"龍ヶ崎": "龍ケ崎", "袖ヶ浦": "袖ケ浦", "鎌ヶ谷": "鎌ケ谷", "篠山市": "丹波篠山市", "檮原": "梼原"}
def split(s):
    out, d, c = [], 0, ""
    for ch in re.sub("及び(?!川|部)", "、", s):
        d += (ch == "（") - (ch == "）")
        if ch == "、" and not d: out.append(c); c = ""
        else: c += ch
    return [x for x in out + [c] if x]
def within(k): h = [m for m in M if k.startswith(m)]; return max(h, key=len) if h else None
def take(p, tok, code, ctx=""): # 4 = the whole municipality, 3 = all but some quarters, 1 = some quarters
    name, rest = re.match(r"^([^（]*)(?:（(.*)）)?", tok).groups(); full = p + ctx + name
    if full == "東京都23区":
        for m in M:
            if re.fullmatch("東京都[^市町村]+区", m): V[m].append((code, 4))
        return
    whole = [m for m in M if m.startswith(full)] if name.endswith("郡") else [full] if full in G else []
    if not rest:
        for m in whole: V[m].append((code, 4))
        if not whole: V[within(full)].append((code, 1)) if within(full) else bad.append((p, tok))
        return
    rest = rest.rstrip("。"); only = rest.endswith("に限る"); rest = re.sub("(に限る|を除く)$", "", rest)
    if name.endswith("郡"):
        if only: return [take(p, t, code, ctx + name) for t in split(rest)]
        out = {t.split("（")[0]: "（" in t for t in split(rest)}
        for m in whole:
            hit = [part or full + t != m for t, part in out.items() if (full + t).startswith(m)]
            if not hit or all(hit): V[m].append((code, 3 if hit else 4))
        return
    m = full if full in G else within(full)
    if m: V[m].append((code, 3 if m == full and not only else 1))
    else: bad.append((p, tok))
for text, code in ROWS:
    p = None
    for a, b in FIX.items(): text = text.replace(a, b) if b not in text else text
    for t in split(text):
        for x in JP:
            if t.startswith(x): p = x; t = t[len(x):]; break
        take(p, t, code)
CODE = {m: max(V[m], key=lambda x: x[1])[0] for m in V}; CODE["広島県福山市"] = "84"; print(len(ROWS), "rows, not read:", bad, "without a code:", [m for m in M if m not in CODE])
ALL = {c for _, c in ROWS}; print("codes", len(ALL), "not on the map:", sorted(ALL - set(CODE.values())))


# ---- towns
flat = lambda s: "".join(c for c in unicodedata.normalize("NFD", s) if not unicodedata.combining(c)).replace("’", "'"); T = []
for l in open(GN, encoding="utf-8"):
    f = l.rstrip("\n").split("\t")
    if f[6] == "P" and f[7] not in ("PPLX", "PPLH", "PPLQ") and (int(f[14] or 0) > 3000 or f[7] in ("PPLC", "PPLA", "PPLA2")): T.append((re.sub("(-shi|-cho|-machi|-mura|-son)$", "", flat(f[1])), float(f[5]), float(f[4]), int(f[14] or 0), f[7], f[3].split(",")))
SPELL = {"Kakogawacho-honmachi": "Kakogawa", "Higashi-Matsuyama": "Higashimatsuyama", "Aizu-Wakamatsu": "Aizuwakamatsu", "Higashiosaka": "Higashi-Osaka", "Higashihiroshima": "Higashi-Hiroshima", "Sekimachi": "Seki", "Kukichuo": "Kuki", "Muroto-misakicho": "Muroto", "Odacho-oda": "Oda", "Narutocho-mitsuishi": "Naruto", "Nomimachi": "Nomi", "Minamishibetsucho": "Shibetsu", "Aizu-misato Machi": "Aizumisato", "Onagawa Cho": "Onagawa", "Hitachi-ota": "Hitachiota", "Aki-takata": "Akitakata", "Shimojo": "Anan", "Kanda": "Kanda"}
HAND = {"北海道斜里郡斜里町": "Shari", "熊本県八代市": "Yatsushiro", "鹿児島県薩摩川内市": "Satsumasendai"}; EMPTY = {"174": "Sotogahama", "240": "Namie, Tomioka", "585": "Ibigawa", "851": "Oki Islands", "892": "Kumakogen", "991": "Mishima, Tokara Islands"}  # too small for the town list
def town(n, g): c = [t for t in T if t[0] == n and g.buffer(.05).contains(Point(t[1], t[2]))]; assert c, n; b = max(c, key=lambda t: (t[4][:4] in ("PPLA", "PPLC"), t[3])); return (n, b[1], b[2])
def join(ms): return unary_union([G[m].buffer(.0006, join_style=2) for m in ms]).buffer(-.0006, join_style=2)
def digits(cs): # 11, 12, 13 -> 011 to 013
    out = []
    for c in sorted(cs):
        if out and len(c) == len(out[-1][-1]) and int(c) == int(out[-1][-1]) + 1: out[-1].append(c)
        else: out.append([c])
    return ", ".join(x for r in out for x in ([f"0{r[0]} to 0{r[-1]}"] if len(r) > 2 else ["0" + c for c in r]))
def main(g): return q.MultiPolygon([p for p in q._polys(g) if p.area > .0025] or [max(q._polys(g), key=lambda p: p.area)])  # without tiny islands
OF = {n: [m for m in M if IN[m] == n] for n in PREF}; U = {n: join(OF[n]) for n in PREF}; SHAPE = {n: main(U[n]) for n in PREF}
END = lambda n: "" if n == 1 else "都" if n == 13 else "府" if n in (26, 27) else "県"
pref = [dict(key=k.lower(), n=k, g=r, geom=SHAPE[n], city=town(cap, U[n]), more=[["In kanji", kan + END(n)], ["Phone codes", digits({CODE[m][:2] for m in OF[n] if m in CODE})]]) for n, (k, r, kan, cap) in PREF.items()]
kanji = [dict(key=k.lower(), n=kan, g=r, geom=SHAPE[n], city=town(cap, U[n]), more=[["Read as", k]]) for n, (k, r, kan, cap) in PREF.items()]
R = {r: main(join([m for n, v in PREF.items() if v[1] == r for m in OF[n]])) for r in REGION}
region = [dict(key=r, n=n, g=r, geom=R[r], city=town(c, R[r]), more=[["Prefectures", ", ".join(v[0] for v in PREF.values() if v[1] == r)]] if r != "hokkaido" else []) for r, (n, c) in REGION.items()]
view = box(112, 20, 156, 54); land = unary_union(list(U.values())); near = unary_union([q.shape(f["geometry"]).buffer(0).intersection(view) for f in q.rd(f"{SRC}/countries.geojson")["features"] if f["properties"]["ADM0_A3"] != "JPN"]).simplify(.02).buffer(0).difference(land.buffer(.01))
NAMES = [("South Korea", 128.0, 36.4), ("North Korea", 127.2, 39.9), ("China", 125.6, 44.2), ("Russia", 134.6, 45.4)]
x0, y1 = P(127.55, 26.05); x1, _ = P(145.85, 30); _, y0 = P(130, 45.6); FIT = [x0 - 6, y0, x1, y1 + 4]
D = q.write("japan-prefectures", LEARN, P, {"region": region, "prefecture": pref, "kanji": kanji}, base=dict(land=near, names=NAMES), fit=FIT, thumb="region"); print("prefectures", D["fit"])


# ---- phone codes. 03 and 06 have no second digit: Tokyo is 3 on every level, Osaka 6
def areas(n):
    o = collections.defaultdict(list)
    for m, c in CODE.items():
        if m in G: o[c[:n]].append(m)
    return {c: main(join(ms)) for c, ms in sorted(o.items())}
A = {n: areas(n) for n in (1, 2, 3)}; print({n: len(a) for n, a in A.items()}, "groups:", dict(collections.Counter(c[:2] for c in A[3])))
TREE = STRtree([Point(t[1], t[2]) for t in T]); TOWN = {} # municipality: its town, found by the name in kanji
for m, g in G.items():
    c = [T[i] for i in TREE.query(g.buffer(.02), predicate="intersects")]; s = m[len(next(x for x in JP if m.startswith(x))):]; s = s if s.endswith("市") else re.sub("^.+?郡(?=.)", "", s)
    h = [t for t in c if s in t[5] or s[:-1] in t[5]]
    if h: b = max(h, key=lambda t: t[3]); n = HAND.get(m) or SPELL.get(b[0]) or (re.sub("(?<=.{3})(cho|machi)$", "", b[0]) if not re.search("[町]市?$", s) or s.endswith("町") else b[0]); TOWN[m] = (n, b[1], b[2], b[3])
TOWN["東京都千代田区"] = (*town("Tokyo", U[13]), 9000000)
no = [m for m in M if m.endswith("市") and m not in TOWN]; print("cities without a town:", len(no), no[:40])
def big(ms, n): return sorted((TOWN[m] for m in ms if m in TOWN and not (re.fullmatch("東京都[^市町村]+区", m) and m != "東京都千代田区")), key=lambda t: (-t[3]))[:n]
def where(ms):
    c = collections.Counter()
    for m in ms: c[PREF[IN[m]][0]] += G[m].area
    return ", ".join(p for p, a in c.most_common() if a > sum(c.values()) * .04)
def item(c, g, n, group, names):
    ms = [m for m in CODE if m in G and CODE[m][:n] == c]; b = big(ms, names) or [("-", *g.representative_point().coords[0], 0)]; full = sorted({CODE[m] for m in ms}); w = where(ms)
    return dict(key=c, a="0" + c, n=ZONE[c] if n == 1 else EMPTY.get(c) or ", ".join(t[0] for t in b), g=group, geom=g, city=b[0][:3] if b[0][0] != "-" else None, more=([["Prefectures" if "," in w else "Prefecture", w]] if n > 1 else []) + ([["Complete codes", ", ".join("0" + x for x in full)]] if n == 3 and full != [c] else []))
L = {"1": [item(c, g, 1, c, 1) for c, g in A[1].items()], "2": [item(c, g, 2, c[0], 3) for c, g in A[2].items()], "3": [item(c, g, 3, c[:2], 3) for c, g in A[3].items()]}
D = q.write("japan-phone", LEARN, P, L, base=dict(land=near, names=NAMES), fit=FIT, thumb="1"); print("phone", D["fit"], {k: os.path.getsize(f"{LEARN}/data/{k}.js") // 1024 for k in ("japan-phone", "japan-prefectures")}, "KB")
print("without a town:", [i["key"] for i in L["3"] if i["n"] == "-"])
for i in L["2"]: print(i["key"], i["n"], "|", i["more"][0][1])
print({i["key"]: i["n"] for i in L["3"] if i["key"] > "949" or re.search("cho|machi|-|Cho|Anan", i["n"])})
print("odd:", [(m, TOWN[m][0]) for m in TOWN if re.search("honmachi|-ku|cho-|Honmachi", TOWN[m][0])])
