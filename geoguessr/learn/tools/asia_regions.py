"""Areas of four maps: japan-poles, indonesia-poles, india-poles, india-languages. The pictures are made by asia_pictures.py.

    python asia_regions.py <work folder> [key ...]          needs shapely and mapshaper (env MAPSHAPER)

Reads from the work folder:
  adm1.geojson       Natural Earth 1:10m "Admin 1 - states, provinces, without large lakes" (public domain), only JPN, IDN and IND
                     https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-admin-1-states-provinces/
  adm0.geojson       Natural Earth 1:10m "Admin 0 - countries" (public domain), for Bangladesh
  ind_adm2.geojson   districts of India, geoBoundaries / lgdirectory.gov.in (ODbL 1.0), only for the three districts of the Barak Valley
                     link in https://www.geoboundaries.org/api/current/gbOpen/IND/ADM2/

Japan: supply areas of the ten power companies. They follow the prefectures, except
  Shizuoka  east of the Fuji river: Tokyo, west: Chubu
  Fukui     east with Tsuruga: Hokuriku, west (Wakasa): Kansai
  Mie       the far south: Kansai
  The three lines are drawn by hand and right to a few km. Small islands far away are left out, Okinawa is an inset."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from shapely.geometry import box, shape, MultiPolygon, Polygon, LineString, MultiLineString
from shapely.ops import unary_union
W, WANT = sys.argv[1], sys.argv[2:]
LEARN = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
at = lambda n: os.path.join(W, n)
A = {f["properties"]["iso_3166_2"]: shape(f["geometry"]).buffer(0) for f in q.simplify(at("adm1.geojson"), "14%", W)["features"]}
wanted = lambda k: not WANT or k in WANT
join = lambda ks: unary_union([A[k].buffer(.004) for k in ks]).buffer(-.004)  # closes hairlines between the parts
parts = lambda g, ok: MultiPolygon([p for p in (g.geoms if hasattr(g, "geoms") else [g]) if ok(p)])


def borders(ks):
    """lines between the areas ks, without the coast"""
    o = []
    for i, a in enumerate(ks):
        for b in ks[i + 1:]:
            if A[a].distance(A[b]) < .01:
                l = A[a].boundary.intersection(A[b].boundary.buffer(.01)); o += [x for x in (l.geoms if hasattr(l, "geoms") else [l]) if x.geom_type == "LineString" and x.length > .03]
    return MultiLineString(o)


CODE = {k: k for k in "KA MN AS MH MP PB HR WB ML AR MZ GA GJ AP SK KL HP TN DL BR AN".split()} | {"CT": "CG", "TG": "TS", "UT": "UK"}  # letters on number plates
SHORT = dict(SU="N. Sum.", SB="W. Sum.", KR="Riau Is.", SS="S. Sum.", BB="Bangka", JB="W. Java", JT="C. Java", JI="E. Java", YO="Yogya", NB="W. Nusa", NT="E. Nusa", KB="W. Kal.", KT="C. Kal.", KS="S. Kal.", KI="E. Kal.", SA="N. Sul.", ST="C. Sul.", SR="W. Sul.", SN="S. Sul.", SG="SE. Sul.")  # for the quiz option "Show names on the map", where the full name has no room


def items(key, rows):
    """rows = {key: (name, group, geometry, city or None, picture or list of pictures or None, more)}"""
    out = []
    for k, (n, g, geom, city, p, more) in rows.items():
        p = [p] if isinstance(p, str) else p or []; f = [f"img/{key}/{x}.svg" for x in p]
        out.append(dict(key=k, n=n, a=CODE.get(k) if key == "india-poles" else None, s=SHORT.get(k) if key == "indonesia-poles" else None, g=g, geom=geom, city=city, img=f[0] if f else None, pics=f[1:] or None, more=more or None, **({} if f else {"skip": 1})))
    return out


# ---------------------------------------------------------------- Japan
if wanted("japan-poles"):
    J = {k: v for k, v in A.items() if k[:2] == "JP"}; jp = lambda t: join([f"JP-{int(x):02d}" for x in t.split()])
    fuji = Polygon([(138.47, 36), (138.47, 35.35), (138.56, 35.2), (138.64, 35.05), (138.64, 34), (141, 34), (141, 36)]); fukui = box(136.0, 35, 138, 37); mie = box(135, 33, 137, 33.95)
    main = lambda g, y=33.0: parts(g, lambda p: p.centroid.y > y and p.area > .004)
    SZ, FK, MI = J["JP-22"], J["JP-18"], J["JP-24"]; gap = lambda g: g.buffer(.004).buffer(-.004)
    G = {"hokkaido": main(jp("1")), "tohoku": main(jp("2 3 4 5 6 7 15")), "tokyo": main(gap(unary_union([jp("8 9 10 11 12 13 14 19"), SZ.intersection(fuji).buffer(.004)])), 34.5), "chubu": main(gap(unary_union([jp("20 21 23"), SZ.difference(fuji).buffer(.004), MI.difference(mie).buffer(.004)]))),
         "hokuriku": main(gap(unary_union([jp("16 17"), FK.intersection(fukui).buffer(.004)]))), "kansai": main(gap(unary_union([jp("25 26 27 28 29 30"), FK.difference(fukui).buffer(.004), MI.intersection(mie).buffer(.004)]))), "chugoku": main(jp("31 32 33 34 35")), "shikoku": main(jp("36 37 38 39")),
         "kyushu": parts(jp("40 41 42 43 44 45 46"), lambda p: p.centroid.y > 30 and p.area > .004), "okinawa": parts(J["JP-47"], lambda p: 127.4 < p.centroid.x < 128.5 and p.area > .002)}
    N = dict(hokkaido=("Hokkaido", ("Sapporo", 141.35, 43.06)), tohoku=("Tohoku", ("Sendai", 140.87, 38.27)), tokyo=("Tokyo area", ("Tokyo", 139.69, 35.69)), chubu=("Chubu", ("Nagoya", 136.91, 35.18)), hokuriku=("Hokuriku", ("Toyama", 137.21, 36.7)),
             kansai=("Kansai", ("Osaka", 135.5, 34.69)), chugoku=("Chugoku", ("Hiroshima", 132.46, 34.4)), shikoku=("Shikoku", ("Takamatsu", 134.05, 34.34)), kyushu=("Kyushu", ("Fukuoka", 130.4, 33.59)), okinawa=("Okinawa", ("Naha", 127.68, 26.21)))
    WHERE = dict(tohoku="Aomori to Fukushima, with Niigata", tokyo="Kanto, Yamanashi, Shizuoka east of the Fuji river", chubu="Nagano, Gifu, Aichi, Mie, most of Shizuoka", hokuriku="Toyama, Ishikawa, east of Fukui",
                 kansai="Shiga, Kyoto, Osaka, Hyogo, Nara, Wakayama, west of Fukui", chugoku="Tottori, Shimane, Okayama, Hiroshima, Yamaguchi", kyushu="All of Kyushu, with Amami")
    PL = dict(hokkaido=("num", "hokkaido"), okinawa=("num", "okinawa"), tohoku=("shape", "tohoku"), hokuriku=("shape", "hokuriku"), chubu=("shape", ["chubu", "chubukana"]), tokyo=("kanji", ["tokyo", "tokyodark"]), kansai=("kanji", ["kansai", "kansaikana"]), chugoku=("kana", "chugoku"), shikoku=("kana", "shikoku"), kyushu=("kana", "kyushu"))
    GW = dict(hokkaido=("striped", "wound"), tohoku=("striped", "wound"), chubu=("striped", "blocks"), hokuriku=("striped", "bottle"), kansai=("striped", "bottle"), shikoku=("striped", "bottle"), tokyo=("plain", "plain"), chugoku=("plain", "bulb"), kyushu=("plain", "socket"), okinawa=("plain", None))
    row = lambda T: {k: (N[k][0], T[k][0], G[k], N[k][1], T[k][1], [["Prefectures", WHERE[k]]] if k in WHERE else None) for k in G}
    P = q.Proj(128.4, 45.7, 42); s = 2.0; x, y = P(127.5, 27.0); put = {"okinawa": (s, 550 - x * s, 660 - y * s)}  # Okinawa in the empty sea south of Tokyo, twice as large
    D = q.write("japan-poles", LEARN, P, {"plate": items("japan-poles", row(PL)), "guy": items("japan-poles", row(GW))}, place=put); print("japan", D["fit"], D["layers"]["plate"]["items"]["okinawa"]["b"])

# ---------------------------------------------------------------- Indonesia
if wanted("indonesia-poles"):
    C = {"AC": ("Aceh", "Banda Aceh", 95.32, 5.55), "SU": ("North Sumatra", "Medan", 98.67, 3.59), "SB": ("West Sumatra", "Padang", 100.35, -.95), "RI": ("Riau", "Pekanbaru", 101.45, .53), "KR": ("Riau Islands", "Tanjung Pinang", 104.45, .92), "JA": ("Jambi", "Jambi", 103.61, -1.61),
         "BE": ("Bengkulu", "Bengkulu", 102.26, -3.8), "SS": ("South Sumatra", "Palembang", 104.76, -2.99), "BB": ("Bangka Belitung", "Pangkal Pinang", 106.11, -2.13), "LA": ("Lampung", "Bandar Lampung", 105.26, -5.43), "BT": ("Banten", "Serang", 106.15, -6.12), "JK": ("Jakarta", None, 0, 0), "JB": ("West Java", "Bandung", 107.61, -6.91),
         "JT": ("Central Java", "Semarang", 110.42, -6.99), "YO": ("Yogyakarta", None, 0, 0), "JI": ("East Java", "Surabaya", 112.75, -7.25), "BA": ("Bali", "Denpasar", 115.21, -8.65), "NB": ("West Nusa Tenggara", "Mataram", 116.11, -8.58), "NT": ("East Nusa Tenggara", "Kupang", 123.6, -10.17),
         "KB": ("West Kalimantan", "Pontianak", 109.33, -.03), "KT": ("Central Kalimantan", "Palangka Raya", 113.92, -2.21), "KS": ("South Kalimantan", "Banjarmasin", 114.59, -3.32), "KI": ("East and North Kalimantan", "Samarinda", 117.15, -.5), "SA": ("North Sulawesi", "Manado", 124.84, 1.49), "GO": ("Gorontalo", None, 0, 0),
         "ST": ("Central Sulawesi", "Palu", 119.87, -.9), "SR": ("West Sulawesi", "Mamuju", 118.89, -2.68), "SN": ("South Sulawesi", "Makassar", 119.43, -5.15), "SG": ("Southeast Sulawesi", "Kendari", 122.51, -3.97)}
    TOP = {"BT JK JB RI KR": ("even", "triangle"), "JT YO": ("even", "trident"), "BA": ("even", "box"), "NB NT": ("even", "long"), "SA GO ST": ("even", "channel"), "SU": ("even", "onetwo"), "SB": ("even", "steep"), "KB": ("even", None), "BB": ("even", None),
           "JI": ("uneven", "extended"), "KT KS KI": ("uneven", "uneven"), "AC SS LA BE JA SN": ("uneven", "two"), "SR": ("uneven", "unevenlong"), "SG": ("uneven", None)}
    PAINT = {"ST": ("two", "bandsgap"), "KI": ("two", "bandstouch"), "KT": ("two", "bandspink"), "SR": ("one", "yellow"), "KB": ("one", "yellowtop"), "BA": ("one", "bluetext")}
    big = lambda g: parts(g, lambda p: p.area > .012 or p.area > .2 * g.area)
    def rows(T):
        o = {}
        for ks, (g, p) in T.items():
            for k in ks.split(): n, c, x, y = C[k]; o[k] = (n, g, big(A["ID-" + k]), (c, x, y) if c else None, p, None)
        return o
    P = q.Proj(95, 6, 24); r = rows(TOP); assert set(r) == set(C); far = unary_union([A["ID-" + k] for k in ("MA", "MU", "PA", "PB")]); fx = P(107.6, 4.6) + P(125.4, -9.4)
    D = q.write("indonesia-poles", LEARN, P, {"top": items("indonesia-poles", r), "paint": items("indonesia-poles", rows(PAINT))}, base=dict(land=unary_union([far, *(v[2] for v in r.values())])), fits={"paint": fx}); print("indonesia", D["fit"], fx)

# ---------------------------------------------------------------- India
IN = lambda k: A["IN-" + k]
if wanted("india-poles") or wanted("india-languages"):
    BD = next(shape(f["geometry"]).buffer(0) for f in q.rd(at("adm0.geojson"))["features"] if f["properties"]["ADM0_A3"] == "BGD").simplify(.01)
    ALL = [k[3:] for k in A if k[:2] == "IN"]; P = q.Proj(68, 37.2, 24); solid = lambda g: parts(g, lambda p: p.area > .003 or p.area > .2 * g.area)

if wanted("india-poles"):
    C = {"KA": ("Karnataka", "Bengaluru", 77.59, 12.97), "MN": ("Manipur", "Imphal", 93.94, 24.82), "AS": ("Assam", "Dispur", 91.79, 26.14), "MH": ("Maharashtra", "Mumbai", 72.88, 19.08), "MP": ("Madhya Pradesh", "Bhopal", 77.41, 23.26), "CT": ("Chhattisgarh", "Raipur", 81.63, 21.25), "PB": ("Punjab", "Chandigarh", 76.78, 30.73), "HR": ("Haryana", "Chandigarh", 76.78, 30.73),
         "WB": ("West Bengal", "Kolkata", 88.36, 22.57), "ML": ("Meghalaya", "Shillong", 91.88, 25.57), "AR": ("Arunachal Pradesh", "Itanagar", 93.61, 27.1), "MZ": ("Mizoram", "Aizawl", 92.72, 23.73), "GA": ("Goa", "Panaji", 73.83, 15.49), "GJ": ("Gujarat", "Gandhinagar", 72.65, 23.22), "AP": ("Andhra Pradesh", "Amaravati", 80.52, 16.57), "TG": ("Telangana", "Hyderabad", 78.49, 17.39),
         "SK": ("Sikkim", "Gangtok", 88.61, 27.33), "KL": ("Kerala", "Thiruvananthapuram", 76.95, 8.49), "HP": ("Himachal Pradesh", "Shimla", 77.17, 31.1), "UT": ("Uttarakhand", "Dehradun", 78.03, 30.32), "TN": ("Tamil Nadu", "Chennai", 80.27, 13.08), "DL": ("Delhi", None, 0, 0), "BR": ("Bihar", "Patna", 85.14, 25.59), "AN": ("Andaman Islands", "Port Blair", 92.73, 11.67)}
    TOP = {"KA": ("pins", "trident"), "MN": ("pins", "metaltrident"), "AS": ("pins", "bent"), "MH": ("frame", "triangle"), "MP": ("frame", "letter"), "CT": ("frame", "trapezoid"), "PB HR": ("frame", "window"), "WB": ("frame", ["rectangle", "linked"]), "ML AR": ("bars", "arrow"), "MZ": ("bars", "bars"), "GA": ("bars", "shortlong")}
    BODY = {"GJ": ("shape", "holes"), "AP TG": ("shape", "ladder"), "SK": ("shape", "mesh"), "KL": ("shape", ["metalholes", "marking"]), "HP UT": ("shape", "thin"), "TN": ("paint", "wbw"), "DL": ("paint", "thinstripes"), "BR": ("paint", ["fourstripes", "tree"]), "AN": ("paint", "sticker")}
    def rows(T):
        o = {}
        for ks, (g, p) in T.items():
            for k in ks.split(): n, c, x, y = C[k]; o[k] = (n, g, solid(IN(k)) if k != "AN" else parts(IN(k), lambda p: p.centroid.y > 10.4), (c, x, y) if c else None, p, None)
        return o
    land = unary_union([parts(IN(k), lambda p: p.centroid.y > 7.9 and p.area > .003) for k in ALL if k != "LD"]); a, b = P(68, 37.2), P(97.5, 7.9)
    D = q.write("india-poles", LEARN, P, {"top": items("india-poles", rows(TOP)), "body": items("india-poles", rows(BODY))}, base=dict(land=land, lines=borders(["IN-" + k for k in ALL])), fit=[*a, *b]); print("india poles", D["fit"])

if wanted("india-languages"):
    d2 = [shape(f["geometry"]).buffer(0) for f in q.rd(at("ind_adm2.geojson"))["features"] if f["properties"]["shapeName"] in ("Cachar", "Karimganj", "Hailakandi")]; assert len(d2) == 3
    barak = unary_union([g.buffer(.02) for g in d2]).buffer(-.01).simplify(.01).intersection(IN("AS")); barak = parts(barak.buffer(0), lambda p: p.area > .05); assam = parts(IN("AS").difference(barak), lambda p: p.area > .05)
    st = lambda t: solid(join(["IN-" + k for k in t.split()])); K = "india-languages"
    pics = lambda k, n: [f"{k}"] + [f"{k}{i + 1}" for i in range(n)]
    R = {"hi": ("Hindi", "line", st("RJ UP MP BR JH CT HR HP UT DL CH"), None, pics("hi", 3), [["Where", "The north and the center, from Rajasthan to Bihar"]]), "mr": ("Marathi", "line", st("MH GA"), None, pics("mr", 3), [["Where", "Maharashtra. Goa writes Konkani with the same letters"]]),
         "pa": ("Punjabi", "line", st("PB"), None, pics("pa", 3), [["Where", "Punjab"]]), "bn": ("Bengali", "line", solid(unary_union([IN("WB"), IN("TR"), barak])), None, pics("bn", 3), [["Where", "West Bengal, Tripura, Barak Valley in the south of Assam"]]), "as": ("Assamese", "line", assam, None, pics("as", 3), [["Where", "Assam without the Barak Valley"]]),
         "gu": ("Gujarati", "open", st("GJ DH"), None, pics("gu", 3), [["Where", "Gujarat"]]), "or": ("Odia", "open", st("OR"), None, pics("or", 3), [["Where", "Odisha"]]), "te": ("Telugu", "open", st("AP TG"), None, pics("te", 3), [["Where", "Andhra Pradesh, Telangana"]]), "kn": ("Kannada", "open", st("KA"), None, pics("kn", 3), [["Where", "Karnataka"]]),
         "ta": ("Tamil", "open", solid(unary_union([IN("TN"), box(79.6, 11.7, 79.95, 12.1).intersection(IN("PY"))])), None, pics("ta", 3), [["Where", "Tamil Nadu"]]), "ml": ("Malayalam", "open", solid(IN("KL")), None, pics("ml", 3), [["Where", "Kerala"]]),
         "mni": ("Meitei", "other", st("MN"), None, pics("mni", 2), [["Where", "Manipur"]]), "lus": ("Mizo", "other", st("MZ"), None, pics("lus", 2), [["Where", "Mizoram"]]), "ur": ("Urdu", "other", st("JK"), None, pics("ur", 2), [["Where", "Jammu and Kashmir"]]), "bo": ("Ladakhi", "other", st("LA"), None, pics("bo", 2), [["Where", "Ladakh"]])}
    icon = lambda k, i, n: [i] + [f"b-{k}{j + 1}" for j in range(n)]
    B = {"wb": ("West Bengal", "india", solid(IN("WB")), ("Kolkata", 88.36, 22.57), icon("wb", "b-in", 3), [["Postal code", "70 to 74"], ["Plates", "WB"]]), "tr": ("Tripura", "india", solid(IN("TR")), ("Agartala", 91.28, 23.83), icon("tr", "b-tr", 3), [["Postal code", "799"], ["Plates", "TR"]]),
         "bk": ("Barak Valley", "india", barak, ("Silchar", 92.78, 24.82), icon("bk", "b-bk", 3), [["Postal code", "788"], ["Plates", "AS 10, AS 11, AS 24"]]), "asm": ("Rest of Assam", "india", assam, ("Guwahati", 91.74, 26.14), icon("as", "b-as", 3), [["Postal code", "781 to 787"], ["Plates", "AS"]]),
         "bd": ("Bangladesh", "bd", solid(BD), ("Dhaka", 90.41, 23.81), icon("bd", "b-bd", 4), [["Phone", "11 digits, mobile numbers start with 01"], ["Plates", "Bengali letters, white or green"]])}
    land = unary_union([parts(IN(k), lambda p: p.centroid.y > 7.9 and p.area > .003) for k in ALL if k not in ("LD", "AN")] + [BD]); a, b = P(68, 37.2), P(97.5, 7.9); fx = P(85.6, 28.4) + P(96.4, 20.6)
    D = q.write(K, LEARN, P, {"all": items(K, R), "bn": items(K, B)}, base=dict(land=land, lines=borders(["IN-" + k for k in ALL if k not in ("AN", "LD")])), fit=[*a, *b], fits={"bn": fx}); print("languages", D["fit"], fx, "barak", round(barak.area, 2))
