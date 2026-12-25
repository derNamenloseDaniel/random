"""Countries and capitals of the world: data, index and flags of learnable-world.html
  python world.py <work dir> <learn dir> [flags]          needs MAPSHAPER, flags: load the flags again (needs Pillow)
work dir: geo_dl/ne_10m_admin_0_countries.geojson (Natural Earth 1:10m, public domain), wd_dl/cap.tsv (Wikidata: capitals with coordinates, names in English and German, CC0).
Flags: flagcdn.com, made from Wikimedia Commons, public domain. 197 countries: the 193 members of the UN, the Vatican, Palestine, Kosovo and Taiwan. Everything else is only land on the map.
Mercator like the map in the game, cut in the Bering Strait. Parts far away from the rest (French Guiana, the Aleutians, ...) are only land too."""
import json, math, os, re, sys, unicodedata, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from shapely.affinity import scale, translate
from shapely.geometry import Point, box, shape
from shapely.ops import unary_union
W, LEARN = sys.argv[1:3]; sys.stdout.reconfigure(encoding="utf-8"); KEY, CUT, WIDE = "world", -168.6, 2600
R = WIDE / 2 / math.pi; Y = lambda lat: R * math.log(math.tan(math.pi / 4 + math.radians(max(-80, min(83.7, lat))) / 2)); TOP = Y(83.7); P = lambda x, y: ((x - CUT) * WIDE / 360, TOP - Y(y))

# part of the world -> regions: id | name | where | countries
WORLD = {"africa": ("Africa", """
north | North Africa | From Morocco to Egypt, down to Sudan. | MA DZ TN LY EG SD
west | West Africa | From Mauritania along the coast to Nigeria, and Niger. | MR SN GM GW GN SL LR ML CI BF GH TG BJ NE NG CV
middle | Central Africa | Around the Congo basin, from Chad to Angola. | TD CM CF GQ GA CG CD ST AO
east | East Africa | From Eritrea to Tanzania, with the islands in the Indian Ocean. | SS ET ER DJ SO KE UG RW BI TZ SC KM MG MU
south | Southern Africa | From Zambia to the Cape. | ZM MW MZ ZW BW NA ZA LS SZ"""),
         "asia": ("Asia", """
mideast | Middle East | From Turkey to Oman, and Iran. | TR SY LB IL PS JO IQ IR SA YE OM AE QA BH KW
caucasus | Caucasus and Central Asia | Three countries west of the Caspian Sea, six east of it. | GE AM AZ KZ UZ TM KG TJ AF
southasia | South Asia | India and the countries around it. | PK IN NP BT BD LK MV
eastasia | East Asia | China and the countries around it. | CN MN KP KR JP TW
southeast | Southeast Asia | From Myanmar to the islands in the east. | MM TH LA KH VN MY SG ID BN PH TL"""),
         "europe": ("Europe", """
nordic | Northern Europe | Iceland, Scandinavia and the Baltic states. | IS NO SE FI DK EE LV LT
westeurope | Western Europe | The British Isles, France and the Benelux countries. | GB IE FR BE NL LU MC
mideurope | Central Europe | From Germany to Hungary, and the Alps. | DE CH AT LI PL CZ SK HU SI
southeurope | Southern Europe | Spain, Portugal, Italy and the tiny states. | ES PT AD IT SM VA MT
balkans | The Balkans and Cyprus | From Croatia to Greece, up to Romania. | HR BA RS ME XK AL MK GR BG RO CY
easteurope | Eastern Europe | Russia, Ukraine, Belarus and Moldova. | RU UA BY MD"""),
         "northam": ("North America", """
bigthree | The three large ones | Canada, the USA and Mexico. | CA US MX
central | Central America | The land bridge from Guatemala to Panama. | GT BZ SV HN NI CR PA
caribbean | The Caribbean | Large islands in the west, a chain of small ones in the east. | CU JM HT DO BS KN AG DM LC VC BB GD TT"""),
         "southam": ("South America", """
andes | The west | Along the Andes. | CO VE EC PE BO CL
eastsouth | The east | From Guyana to Argentina. | GY SR BR PY UY AR"""),
         "oceania": ("Oceania", """
bigisles | The larger ones | Australia, New Zealand and the islands northeast of them. | AU NZ PG SB VU FJ
smallisles | The small islands | Spread over the Pacific. | TV KI NR MH FM PW WS TO""")}
NAME = dict(BS="Bahamas", GM="Gambia", CD="DR Congo", CG="Republic of the Congo", CN="China", CZ="Czechia", FM="Micronesia", IE="Ireland", NL="Netherlands", ST="São Tomé and Príncipe", US="United States")
ALT = dict(US="USA|America|United States of America|US|Vereinigte Staaten von Amerika", GB="UK|Great Britain|Britain|England|Grossbritannien", AE="UAE|Emirates|VAE|Emirate", CD="Democratic Republic of the Congo|DRC|Congo Kinshasa|Congo-Kinshasa|Zaire|DR Kongo|Kongo", CG="Congo|Congo Brazzaville|Congo-Brazzaville|Republic of Congo|Kongo|Kongo Brazzaville",
           CZ="Czech Republic|Tschechische Republik", CI="Cote d'Ivoire|Côte d’Ivoire", CV="Cabo Verde|Kapverden", TL="East Timor|Timor Leste", SZ="Swaziland|Swasiland", MM="Burma|Birma", MK="Macedonia|Mazedonien", NL="Holland|Niederlande|The Netherlands", TR="Turkiye|Türkiye", VA="Vatican|Vatikan|Holy See",
           BA="Bosnia|Bosnien|Bosnia-Herzegovina", CF="Central African Rep|CAR|ZAR", DO="Dominican Rep|Dom Rep", KP="DPRK", KR="Korea|Republic of Korea", BY="Belorussia|Weissrussland|Weißrussland", MD="Moldawien|Moldavia", FM="Mikronesien|Federated States of Micronesia", PG="PNG|Papua", ST="Sao Tome|Sao Tome und Principe", TT="Trinidad", AG="Antigua", KN="St Kitts|Saint Kitts|St Kitts and Nevis",
           VC="St Vincent|Saint Vincent|St Vincent and the Grenadines", LC="St Lucia", BS="The Bahamas", GM="The Gambia", KG="Kirgistan|Kirgisien|Kyrgyz Republic", CN="PRC|People's Republic of China", TW="Republic of China", GW="Guinea Bissau", PS="State of Palestine|Palestinian territories", SA="Saudi", NZ="Neuseeland", ZA="RSA", IE="Republic of Ireland", LK="Ceylon", KZ="Kasachstan", IR="Persia", VN="Viet Nam", FJ="Fidschi", MV="Malediven|The Maldives", NR="Nauru", SD="Sudan|North Sudan")
# capital that is asked with one per country, its part in the state, and the others: name:lon:lat:what it is
MAIN = dict(BO=("Sucre", "by the constitution"), ZA=("Pretoria", "government"), LK=("Sri Jayawardenepura Kotte", "parliament"), PS=("Ramallah", ""), YE=("Sanaa", "by the constitution"), SZ=("Mbabane", "government"), BJ=("Porto-Novo", "by the constitution"), MY=("Kuala Lumpur", "by the constitution"), NL=("Amsterdam", "by the constitution"), CI=("Yamoussoukro", "by law"), BI=("Gitega", "political capital"), ME=("Podgorica", "capital"), CL=("Santiago", "capital"))
MORE = dict(BO=["La Paz:-68.15:-16.5:government and parliament"], ZA=["Cape Town:18.42:-33.92:parliament", "Bloemfontein:26.22:-29.12:highest court of appeal"], LK=["Colombo:79.85:6.93:government"], YE=["Aden:45.03:12.79:government since 2015"], SZ=["Lobamba:31.2:-26.47:parliament and royal family"], BJ=["Cotonou:2.43:6.37:government"], MY=["Putrajaya:101.69:2.93:government"],
            NL=["The Hague:4.3:52.08:government and parliament"], CI=["Abidjan:-4.02:5.34:government"], BI=["Bujumbura:29.36:-3.38:economic capital"], ME=["Cetinje:18.92:42.39:old royal capital"], CL=["Valparaíso:-71.62:-33.05:parliament"])
CNAME = dict(NR="Yaren", VA="Vatican City", LU="Luxembourg", GQ="Ciudad de la Paz", US="Washington, D.C.", TO="Nuku'alofa", GD="St. George's", AG="St. John's", TD="N'Djamena")
CALT = dict(US="Washington|Washington DC", UA="Kiev|Kyjiw", MM="Nay Pyi Taw|Naypyitaw", MN="Ulan Bator|Ulaanbataar", LK="Kotte|Sri Jayewardenepura", KI="Tarawa|Bairiki", KZ="Nur-Sultan", IN="Delhi", MX="Mexico|Mexiko City", KW="Kuwait|Kuwait Stadt", GT="Guatemala", PA="Panama", TV="Vaiaku", PW="Melekeok", GQ="Djibloho|Oyala|Ciudad de la Paz", CN="Pekin", SA="Riad|Riyad", QA="Ad-Dawha", YE="Sana'a|Sana", PG="Moresby", MV="Male", CR="San Jose", NP="Katmandu", BN="Bandar", XK="Prishtina|Priština", CM="Yaounde|Jaunde", ET="Addis Abeba", TM="Ashkhabad", NL="", DZ="Alger", LB="Beyrouth|Beyrut", CV="", SY="Damas", KP="Pyongjang|Pjongjang", GE="Tiblisi|Tiflis", SV="", CO="Bogota", LI="", IL="", MC="Monte Carlo|Monaco-Ville", MO="", SM="", BY="", SO="Mogadischu", MY="KL", ZA="Tshwane", UZ="Taschkent", VN="Ha Noi", TG="Lome")
HINT = dict(ID="Nusantara on Borneo is being built as the next one.", GQ="Until 2026 it was Malabo, on the island in the north.", IL="Many countries have their embassy in Tel Aviv instead.", PS="Seat of the government. East Jerusalem is claimed as the capital.", NR="Not an official capital, but the parliament is there.", CH="By law only the seat of the government.", TZ="Until 1996 it was Dar es Salaam.", NG="Until 1991 it was Lagos.", KZ="Until 1997 it was Almaty.", MM="Until 2006 it was Yangon.", BR="Built for this in the late 1950s. Not Rio, not São Paulo.", AU="Between Sydney and Melbourne, neither of the two.", CA="Not Toronto, not Montreal.", TR="Not Istanbul.", CI="", NZ="Not Auckland.", MA="Not Casablanca.", VN="In the north. The largest city is in the south.", PK="Not Karachi.", US="Not in a state, but in a district of its own.", CN="Not Shanghai.", IN="Part of the large city of Delhi.", EC="Not Guayaquil.", BZ="Not Belize City.", CM="Not Douala.")
# flags that are easy to mix up: what tells them apart. SAME: nobody can tell, both are right
SAME = [["ID", "MC"], ["RO", "TD"]]
FLAG = dict(ID="Red above white. Monaco has the same flag, only shorter.", MC="Red above white. Indonesia has the same flag, only longer.", PL="White above red. Red on top would be Indonesia.", RO="Chad has the same flag, its blue is only a little darker.", TD="Romania has the same flag, its blue is only a little lighter.",
            IE="Green at the pole. Orange at the pole would be Ivory Coast.", CI="Orange at the pole. Green at the pole would be Ireland.", NL="Red, white, dark blue. Luxembourg has a lighter blue.", LU="Red, white, light blue. The Netherlands have a darker blue.", RU="White, blue, red, no coat of arms.", SI="Like Russia, with three mountain tops in the arms.", SK="Like Russia, with a white cross in the arms.",
            NO="Blue cross on red. Iceland is the other way round.", IS="Red cross on blue. Norway is the other way round.", AU="Large white star under the Union Jack, six stars in all.", NZ="Four red stars, no large one.", CO="Yellow half, no arms and no stars.", EC="Yellow half with a coat of arms.", VE="Three equal stripes and an arc of stars.", ML="Green, yellow, red from the pole. Guinea is mirrored.", GN="Red, yellow, green from the pole. Mali is mirrored.", SN="Like Mali, with a green star.", CM="Green, red, yellow with a star.",
            HU="Red, white, green, lying down. Standing up it is Italy.", IT="Standing stripes. Mexico has an eagle in the middle.", MX="Like Italy, with an eagle in the middle.", BG="White, green, red, lying down.", IN="Blue wheel in the middle. Niger has an orange disc.", NE="Orange disc in the middle. India has a blue wheel.", AT="Two red stripes, a white one of the same height.", LV="Dark red, the white stripe is thin.", PE="Red, white, red, standing up.", CA="", HN="Five blue stars in the middle.", SV="Round coat of arms with text around it.", NI="Coat of arms with a triangle.", AR="A sun in the middle.", GT="Standing stripes, a bird in the middle.",
            QA="Dark red, much longer than others, nine points.", BH="Red, five points.", JP="Red disc on white.", BD="Red disc on green, a little left of the middle.", PW="Yellow disc on light blue.", TN="The star and crescent are in a white disc.", TR="White star and crescent on red, no disc.", PK="Green with a white stripe at the pole.", KP="Red star in a white disc.", CU="Five stripes, red triangle. Puerto Rico has the colors swapped.", JO="Star with seven points in the red triangle.", PS="Like Jordan, without the star.", SD="Green triangle, red on top.", KW="Black shape at the pole, green on top.", AE="Red stripe at the pole.",
            SY="Green on top, three red stars.", IQ="Green writing in the middle.", EG="Golden eagle in the middle.", YE="No symbol at all.", GH="Black star in the yellow stripe.", ET="Blue disc with a star.", BO="Red, yellow, green, lying down, with a coat of arms.", LT="Yellow, green, red, lying down.", BE="Black, yellow, red, standing up.", DE="Black, red, gold, lying down.", FR="Blue, white, red, standing up.", TH="Five stripes, the blue one in the middle is wide.", CR="Five stripes, the red one in the middle is wide.", LR="One star. Eleven stripes, not thirteen.", MY="Fourteen stripes, crescent and star.", GR="", FI="Blue cross on white.", SE="Yellow cross on blue.", DK="White cross on red.", CH="A square flag.", VA="A square flag.", NP="The only flag that is not a rectangle.")
FAR = {"FR": box(-10, 40, 10, 52), "NL": box(3, 50, 8, 54), "NO": box(0, 55, 35, 82), "US": box(-168.6, 15, -50, 75), "PT": box(-32, 30, -5, 43), "ES": box(-19, 27, 5, 44), "AU": box(112, -45, 155, -9), "NZ": box(165, -48, 179.9, -34), "ZA": box(15, -36, 34, -21), "CL": box(-76, -57, -66, -17), "EC": box(-93, -6, -75, 2)}
ISLES = "AG BB BH BS CV DM FJ FM GD JM KI KM KN LC MH MT MU MV NR PW SB SC SG ST TO TT TV VC VU WS".split()  # states without a land border: every island is kept, however small
rd = lambda f: json.load(open(f"{W}/{f}", encoding="utf-8")); fold = lambda t: re.sub(r"[^a-z0-9]+", " ", unicodedata.normalize("NFD", t.replace("ß", "ss").replace("’", "").replace("'", "").replace("ʻ", "").replace("Ø", "O")).encode("ascii", "ignore").decode().lower()).strip()


def turn(g):  # what lies east of the cut comes to the right edge, both halves of Chukotka and Fiji are one again
    ps = q._polys(g); far = [p for p in ps if p.bounds[2] < CUT + .7]
    return unary_union([translate(p, 360).buffer(1e-5) for p in far] + [p.buffer(1e-5) if p.bounds[2] > 179.99 else p for p in ps if p not in far]) if far else g


F = rd("geo_dl/ne_10m_admin_0_countries.geojson")["features"]; OF = {k: (c, r) for c, (_, t) in WORLD.items() for r, ks in ((l.split("|")[0].strip(), l.split("|")[3].split()) for l in t.strip().splitlines()) for k in ks}; assert len(OF) == 197, len(OF)
geo, rest, nm = {}, [], {}
for f in F:
    p = f["properties"]; k, g = p["ISO_A2_EH"], shape(f["geometry"]).buffer(0)
    k = {"Somaliland": "SO", "Northern Cyprus": "CY", "Cyprus No Mans Area": "CY", "Baykonur Cosmodrome": "KZ", "Brazilian Island": "BR"}.get(p["ADMIN"], k)
    if k in OF: geo.setdefault(k, []).append(g); nm.setdefault(k, p["NAME_LONG"]) if p["ADMIN"] not in ("Somaliland",) else None
    elif k != "AQ": rest.append(g)
geo = {k: unary_union(v) for k, v in geo.items()}
crimea = [p for p in q._polys(geo["RU"]) if p.within(box(32, 44, 36.9, 46.4))]; assert crimea  # borders as the UN sees them
geo["UA"] = unary_union([geo["UA"], *(p.buffer(.003) for p in crimea)]); geo["RU"] = geo["RU"].difference(unary_union(crimea).buffer(.004))
for k, b in FAR.items():
    a = [p for p in q._polys(geo[k])]; geo[k] = unary_union([p for p in a if p.intersects(b)]); rest += [p for p in a if not p.intersects(b)]
geo = {k: turn(g) for k, g in geo.items()}; land = turn(unary_union(rest)); assert set(geo) == set(OF), set(OF) ^ set(geo)
os.makedirs(f"{W}/work", exist_ok=True); src = f"{W}/work/world.geojson"
from shapely.geometry import mapping
json.dump({"type": "FeatureCollection", "features": [{"type": "Feature", "properties": {"k": k}, "geometry": mapping(g)} for k, g in [*geo.items(), ("-", land)]]}, open(src, "w"))
S = {f["properties"]["k"]: shape(f["geometry"]).buffer(0) for f in q.simplify(src, "interval=0.12", f"{W}/work", name="world_s.json")["features"]}
print("lost while simplifying:", [k for k in geo if k not in S])
for k, g in geo.items():
    if k in ISLES: S[k] = unary_union([p.simplify(min(.015, p.area ** .5 / 12)) for p in q._polys(g)]); continue
    more = [p.simplify(.03) for p in q._polys(g) if p.area > .006 and not p.intersects(S[k])]  # islands that got lost, from about 70 km2
    if more: S[k] = unary_union([S[k], *more])
    if g.area < .25: S[k] = g.simplify(min(.01, g.area ** .5 / 30))  # small islands and states keep their shape

wd = {}
for l in open(f"{W}/wd_dl/cap.tsv", encoding="utf-8").read().split("\n")[1:]:
    c = [m[1] if (m := re.match(r'"(.*?)"(@\w+|\^\^.*)?$', x)) else x for x in l.split("\t")]
    if len(c) > 6 and (m := re.match(r"Point\(([-+\d.eE]+) ([-+\d.eE]+)\)", c[6])): wd.setdefault(c[0], []).append(dict(n=c[1], de=c[2], cap=c[4], capde=c[5], x=float(m[1]), y=float(m[2])))
uniq = lambda main, *more: list(dict.fromkeys(f for t in more for f in map(fold, t.split("|") if t else []) if f and f != fold(main)))
at = lambda x, y: [round(v, 1) for v in P(x + 360 if x < CUT else x, y)]
def big(g):  # one unit is 15 km: the Vatican would vanish
    w = max(g.bounds[2] - g.bounds[0], g.bounds[3] - g.bounds[1]); return scale(g, .8 / w, .8 / w, origin="center") if w < .8 else g


countries, capitals = [], []
for c, (_, t) in WORLD.items():
    for k in (k for l in t.strip().splitlines() for k in l.split("|")[3].split()):
        a = wd[k]; n = NAME.get(k) or a[0]["n"]; main, role = MAIN.get(k, (None, "")); w = next((x for x in a if x["cap"] == main), a[0]) if k != "MY" else next(x for x in a if x["cap"] == "Kuala Lumpur"); cap = main or CNAME.get(k) or w["cap"]; g = big(q.project(S[k], P)); xy = at(w["x"], w["y"])
        no = uniq(n, a[0]["n"], a[0]["de"], nm[k], ALT.get(k, "")); countries.append(dict(key=k, n=n, a=k, g=c, r=OF[k][1], geom=g, city=[cap, *xy], img=f"img/{KEY}/{k.lower()}.webp", alt=no, fh=FLAG.get(k) or None))
        capitals.append(dict(key=k, n=cap, a=k, g=c, r=OF[k][1], of=n, geom=g, city=[cap, *xy], alt=uniq(cap, w["cap"], w["capde"], CALT.get(k, "")), role=role or None, hint=HINT.get(k) or None))
        for i, s in enumerate(MORE.get(k, []), 2): m, x, y, role = s.split(":"); capitals.append(dict(key=f"{k}{i}", n=m, g=c, r=OF[k][1], of=n, on=[k], city=[m, *at(float(x), float(y))], alt=uniq(m, {"Cape Town": "Kapstadt", "The Hague": "Den Haag|Hague", "Valparaíso": "Valparaiso"}.get(m, "")), role=role))
for a in countries + capitals:  # where to look: Russia without Siberia, so that Europe is not a thin strip
    if a["key"] == "RU": a["vb"] = [round(v, 1) for v in (*P(27.5, 69), *P(60, 41.5))]
FIT = [*P(-168, 77), *P(190, -56)]
D = q.write(KEY, LEARN, lambda x, y: (x, y), {"country": countries, "capital": capitals}, base=dict(land=q.project(S["-"], P)), fit=FIT, minarea=.3)
def isles(k, g, city):  # path of all islands, and i: where they are, [x, y, radius], the capital's island first, then by size. What is closer than 1.2 units is one
    ps = sorted(q._polys(g), key=lambda p: -p.area); c = Point(*city); home = min(ps, key=lambda p: (round(p.distance(c), 1), -p.area)) if k == "KI" else ps[0]; ps.remove(home); o, d = [], ""
    for p in [home, *ps]:
        a = q.polylabel(p, max(.02, p.area ** .5 / 60)); r = p.exterior.distance(a); d += "M" + "L".join(f"{x:.2f},{y:.2f}" for x, y in p.exterior.coords[:-1]) + "Z"
        if all(math.hypot(a.x - x, a.y - y) > 1.2 for x, y, _ in o): o.append([round(a.x, 1), round(a.y, 1), round(r, 1)])
    return d, o


B = D["layers"]["capital"]["items"]
for a in countries:
    if a["key"] in ISLES: v = D["layers"]["country"]["items"][a["key"]]; v["d"], v["i"] = isles(a["key"], a["geom"], a["city"][1:]); v["l"] = [v["i"][0], *(p for p in v["l"] if p != v["i"][0])][:6]
for l, a in (("country", countries), ("capital", capitals)):
    for i in a: D["layers"][l]["items"][i["key"]].update({x: i[x] for x in ("alt", "role", "hint", "fh", "of", "r") if i.get(x)}); i.get("on") and B[i["key"]].update(city=i["city"])
for v in B.values(): [v.pop(x, None) for x in "dlbc"]  # the same shapes as the countries, the page puts them in
q.write_js(f"{LEARN}/data/{KEY}.js", "window.LEARN_DATA", D); print(f"{len(countries)} countries, {len(capitals)} capitals, {os.path.getsize(f'{LEARN}/data/{KEY}.js') // 1024} KB")
if "flags" in sys.argv:
    import io; from PIL import Image; d = f"{LEARN}/img/{KEY}"; os.makedirs(d, exist_ok=True)
    for k in OF:
        im = Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request(f"https://flagcdn.com/w640/{k.lower()}.png", headers={"User-Agent": "Mozilla/5.0 learnable-maps"}), timeout=30).read())).convert("RGBA"); im.thumbnail((480, 480), Image.LANCZOS); im.save(f"{d}/{k.lower()}.webp", quality=88, method=6)
    print("flags", sum(os.path.getsize(f"{d}/{f}") for f in os.listdir(d)) // 1024, "KB")
