"""Countries and capitals of the world: data, index and flags of learnable-world.html
  python world.py <work dir> <learn dir> [flags]          needs MAPSHAPER, flags: load the flags again (needs Pillow)
work dir: geo_dl/ne_10m_admin_0_countries.geojson (Natural Earth 1:10m, public domain), wd_dl/cap.tsv (Wikidata: capitals with coordinates, names in English and German, CC0).
Flags: flagcdn.com, made from Wikimedia Commons, public domain. 197 countries: the 193 members of the UN, the Vatican, Palestine, Kosovo and Taiwan. Territories (TERR) are items of their own with t = the country they belong to: a click on Greenland counts for Denmark.
z: a rough area around the islands of a country, so that the sea between them counts too. side: L or R, the side of the road. sv: 2 = official Street View, 1 = only a few places, from sv_dl/world.json.
(Antarctica, Western Sahara and uninhabited islands are only land.)
Mercator like the map in the game, cut in the Bering Strait. Parts far away from the rest (French Guiana, the Aleutians, ...) are only land too."""
import json, math, os, re, sys, unicodedata, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from shapely.affinity import scale, translate
from shapely import STRtree, union_all, voronoi_polygons
from shapely.geometry import MultiPoint, Point, box, shape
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
HINT = dict(ID="The future capital Nusantara is being built on Borneo.", GQ="Until 2026 the capital was Malabo, on the island in the north.", IL="Many countries have their embassy in Tel Aviv, not here.", PS="Seat of the government. East Jerusalem is claimed as the capital.", NR="Not an official capital, but the parliament is there.", CH="By law it is only the seat of the government. There is no official capital.", TZ="Until 1996 the capital was Dar es Salaam.", NG="Until 1991 the capital was Lagos.", KZ="Until 1997 the capital was Almaty.", MM="Until 2006 the capital was Yangon.", BR="Built as the new capital in the late 1950s. Before, it was Rio.", AU="It lies between Sydney and Melbourne, which are both larger.", CA="Toronto and Montreal are larger, but not the capital.", TR="The largest city is Istanbul, but it is not the capital.", CI="", NZ="The largest city is Auckland, but it is not the capital.", MA="The largest city is Casablanca, but it is not the capital.", VN="In the north. The largest city is in the south.", PK="The largest city is Karachi, but it is not the capital.", US="Not to be confused with Washington state. A district between Maryland and Virginia that belongs to no state.", CN="The largest city is Shanghai, but it is not the capital.", IN="Part of the large city of Delhi.", EC="Guayaquil is large too, but not the capital.", BZ="The largest city is Belize City, but it is not the capital.", CM="Douala is large too, but not the capital.")
# key | other names of today | former names. A star: the capital of the country
NAMES = """MM||Burma (until 1989)
SZ||Swaziland (until 2018)
MK||Macedonia (until 2019)
CZ|Czech Republic|
NL|Holland|
CI|Côte d'Ivoire|
CV|Cabo Verde|
TL|Timor-Leste|
TR|Türkiye|
CD|Congo-Kinshasa|Zaire (1971 to 1997)
CG|Congo-Brazzaville|
LK||Ceylon (until 1972)
IR||Persia (until 1935)
TH||Siam (until 1939)
GH||Gold Coast (until 1957)
BJ||Dahomey (until 1975)
BF||Upper Volta (until 1984)
ZW||Rhodesia (until 1980)
ZM||Northern Rhodesia (until 1964)
MW||Nyasaland (until 1964)
BW||Bechuanaland (until 1966)
LS||Basutoland (until 1966)
NA||South West Africa (until 1990)
BD||East Pakistan (until 1971)
BZ||British Honduras (until 1973)
GY||British Guiana (until 1966)
ID||Dutch East Indies (until 1945)
WS||Western Samoa (until 1997)
KI||Gilbert Islands (until 1979)
VU||New Hebrides (until 1980)
BY|Byelorussia|
TW|Republic of China|Formosa
KR|Republic of Korea|
KP|DPRK|
GB|UK, Great Britain|
US|USA|
AE|UAE|
VA|Holy See|
FK|Malvinas|
*CN|Peking|Peiping (1928 to 1949)
*KZ||Nur-Sultan (2019 to 2022), Akmola (1992 to 1998)
*UA|Kiev|
*GE||Tiflis (until 1936)
*NO||Kristiania (until 1925)
*ID||Batavia (until 1942)
*ZW||Salisbury (until 1982)
*MZ||Lourenço Marques (until 1976)
*CD||Léopoldville (until 1966)
*TD||Fort-Lamy (until 1973)
*MN||Urga (until 1924)
*KG||Frunze (1926 to 1991)
*TJ||Stalinabad (1929 to 1961)
*ME||Titograd (1946 to 1992)
*TR||Angora (until 1930)
*DO||Ciudad Trujillo (1936 to 1961)
*GM||Bathurst (until 1973)
*JP||Edo (until 1868)
*EE||Reval (until 1918)
*SK||Pressburg (until 1919)
*FI|Helsingfors|
*BN||Brunei Town (until 1970)
*TH|Krung Thep|
*BD||Dacca (until 1982)
*ZA|Tshwane|
*BI2||Usumbura (until 1962)"""
NAMES = {l.split("|")[0]: l.split("|")[1:] for l in NAMES.splitlines()}
# flags that are easy to mix up: what tells them apart. SAME: nobody can tell, both are right
SAME = [["ID", "MC"], ["RO", "TD"]]
FLAG = dict(ID="Red above white. Monaco has the same flag, only shorter.", MC="Red above white. Indonesia has the same flag, only longer.", PL="White above red. Red on top would be Indonesia.", RO="Chad has the same flag, its blue is only a little darker.", TD="Romania has the same flag, its blue is only a little lighter.",
            IE="Green at the pole. Orange at the pole would be Ivory Coast.", CI="Orange at the pole. Green at the pole would be Ireland.", NL="Red, white, dark blue. Luxembourg has a lighter blue.", LU="Red, white, light blue. The Netherlands have a darker blue.", RU="White, blue, red, no coat of arms.", SI="Like Russia, with three mountain tops in the arms.", SK="Like Russia, with a white cross in the arms.",
            NO="Blue cross on red. Iceland is the other way round.", IS="Red cross on blue. Norway is the other way round.", AU="Large white star under the Union Jack, six stars in all.", NZ="Four red stars, no large one.", CO="Yellow half, no arms and no stars.", EC="Yellow half with a coat of arms.", VE="Three equal stripes and an arc of stars.", ML="Green, yellow, red from the pole. Guinea is mirrored.", GN="Red, yellow, green from the pole. Mali is mirrored.", SN="Like Mali, with a green star.", CM="Green, red, yellow with a star.",
            HU="Red, white, green, lying down. Standing up it is Italy.", IT="Standing stripes. Mexico has an eagle in the middle.", MX="Like Italy, with an eagle in the middle.", BG="White, green, red, lying down.", IN="Blue wheel in the middle. Niger has an orange disc.", NE="Orange disc in the middle. India has a blue wheel.", AT="Two red stripes, a white one of the same height.", LV="Dark red, the white stripe is thin.", PE="Red, white, red, standing up.", CA="", HN="Five blue stars in the middle.", SV="Round coat of arms with text around it.", NI="Coat of arms with a triangle.", AR="A sun in the middle.", GT="Standing stripes, a bird in the middle.",
            QA="Dark red, much longer than others, nine points.", BH="Red, five points.", JP="Red disc on white.", BD="Red disc on green, a little left of the middle.", PW="Yellow disc on light blue.", TN="The star and crescent are in a white disc.", TR="White star and crescent on red, no disc.", PK="Green with a white stripe at the pole.", KP="Red star in a white disc.", CU="Five stripes, red triangle. Puerto Rico has the colors swapped.", JO="Star with seven points in the red triangle.", PS="Like Jordan, without the star.", SD="Green triangle, red on top.", KW="Black shape at the pole, green on top.", AE="Red stripe at the pole.",
            SY="Green on top, three red stars.", IQ="Green writing in the middle.", EG="Golden eagle in the middle.", YE="No symbol at all.", GH="Black star in the yellow stripe.", ET="Blue disc with a star.", BO="Red, yellow, green, lying down, with a coat of arms.", LT="Yellow, green, red, lying down.", BE="Black, yellow, red, standing up.", DE="Black, red, gold, lying down.", FR="Blue, white, red, standing up.", TH="Five stripes, the blue one in the middle is wide.", CR="Five stripes, the red one in the middle is wide.", LR="One star. Eleven stripes, not thirteen.", MY="Fourteen stripes, crescent and star.", GR="", FI="Blue cross on white.", SE="Yellow cross on blue.", DK="White cross on red.", CH="A square flag.", VA="A square flag.", NP="The only flag that is not a rectangle.")
FAR = {"FR": box(-10, 40, 10, 52), "NL": box(3, 50, 8, 54), "NO": box(0, 55, 35, 73), "US": box(-168.6, 15, -50, 75), "PT": box(-32, 30, -5, 43), "ES": box(-19, 27, 5, 44), "AU": box(112, -45, 155, -9), "NZ": box(165, -48, 179.9, -34), "ZA": box(15, -36, 34, -21), "CL": box(-76, -57, -66, -17), "EC": box(-93, -6, -75, 2)}
# code | name | German | belongs to | part of the world | box around it, if Natural Earth has it as a part of the country (lon, lat)
TERR = """GL|Greenland|Grönland|DK|northam
FO|Faroe Islands|Färöer|DK|europe
AX|Åland|Åland|FI|europe
SJ|Svalbard|Spitzbergen|NO|europe|10 74 34 81
IM|Isle of Man|Isle of Man|GB|europe
JE|Jersey|Jersey|GB|europe
GG|Guernsey|Guernsey|GB|europe
GI|Gibraltar|Gibraltar|GB|europe
BM|Bermuda|Bermuda|GB|northam
KY|Cayman Islands|Kaimaninseln|GB|northam
TC|Turks and Caicos Islands|Turks- und Caicosinseln|GB|northam
VG|British Virgin Islands|Britische Jungferninseln|GB|northam
AI|Anguilla|Anguilla|GB|northam
MS|Montserrat|Montserrat|GB|northam
FK|Falkland Islands|Falklandinseln|GB|southam
GS|South Georgia and the South Sandwich Islands|Südgeorgien und die Südlichen Sandwichinseln|GB|southam
SH|Saint Helena, Ascension and Tristan da Cunha|St. Helena, Ascension und Tristan da Cunha|GB|africa
PN|Pitcairn Islands|Pitcairninseln|GB|oceania
PM|Saint Pierre and Miquelon|St. Pierre und Miquelon|FR|northam
GP|Guadeloupe|Guadeloupe|FR|northam|-62 15.7 -60.9 16.6
MQ|Martinique|Martinique|FR|northam|-61.4 14.3 -60.7 15
BL|Saint Barthélemy|Saint-Barthélemy|FR|northam
MF|Saint Martin|Saint-Martin|FR|northam
GF|French Guiana|Französisch-Guayana|FR|southam|-55 2 -51 6
RE|Réunion|Réunion|FR|africa|55 -21.6 56 -20.7
YT|Mayotte|Mayotte|FR|africa|44.9 -13.2 45.5 -12.5
NC|New Caledonia|Neukaledonien|FR|oceania
PF|French Polynesia|Französisch-Polynesien|FR|oceania
WF|Wallis and Futuna|Wallis und Futuna|FR|oceania
AW|Aruba|Aruba|NL|northam
CW|Curaçao|Curaçao|NL|northam
SX|Sint Maarten|Sint Maarten|NL|northam
BQ|Bonaire, Sint Eustatius and Saba|Bonaire, Sint Eustatius und Saba|NL|northam|-68.6 11.9 -62.8 17.8
PR|Puerto Rico|Puerto Rico|US|northam
VI|U.S. Virgin Islands|Amerikanische Jungferninseln|US|northam
GU|Guam|Guam|US|oceania
MP|Northern Mariana Islands|Nördliche Marianen|US|oceania
AS|American Samoa|Amerikanisch-Samoa|US|oceania
CK|Cook Islands|Cookinseln|NZ|oceania
NU|Niue|Niue|NZ|oceania
TK|Tokelau|Tokelau|NZ|oceania|-173 -10 -171 -8
NF|Norfolk Island|Norfolkinsel|AU|oceania
CX|Christmas Island|Weihnachtsinsel|AU|oceania|105 -11 106 -10
CC|Cocos (Keeling) Islands|Kokosinseln|AU|oceania|96 -13 98 -11
HK|Hong Kong|Hongkong|CN|asia
MO|Macau|Macau|CN|asia"""
TERR = {l.split("|")[0]: l.split("|")[1:] for l in TERR.splitlines()}; NOFLAG = "SJ GP BL MF GF RE YT PM WF BQ".split()  # they use the flag of the country, or none is official
ISLES = "AG BB BH BS CV DM FJ FM GD JM KI KM KN LC MH MT MU MV NR PW SB SC SG ST TO TT TV VC VU WS AI AS AW AX BL BM BQ CC CK CW CX FK FO GG GP GS GU HK IM JE KY MF MO MP MQ MS NC NF NU PF PM PN PR RE SH SX TC TK VG VI WF YT".split()  # states without a land border: every island is kept, however small
rd = lambda f: json.load(open(f"{W}/{f}", encoding="utf-8")); fold = lambda t: re.sub(r"[^a-z0-9]+", " ", unicodedata.normalize("NFD", t.replace("ß", "ss").replace("’", "").replace("'", "").replace("ʻ", "").replace("Ø", "O")).encode("ascii", "ignore").decode().lower()).strip()


def turn(g):  # what lies east of the cut comes to the right edge, both halves of Chukotka and Fiji are one again
    ps = q._polys(g); far = [p for p in ps if p.bounds[2] < CUT + .7]  # Samoa lies on both sides of the cut: all of it stays together with its neighbors in the east
    return unary_union([translate(p, 360).buffer(1e-5) for p in far] + [p.buffer(1e-5) if p.bounds[2] > 179.99 else p for p in ps if p not in far]) if far else g


F = rd("geo_dl/ne_10m_admin_0_countries.geojson")["features"]; OF = {k: (c, r) for c, (_, t) in WORLD.items() for r, ks in ((l.split("|")[0].strip(), l.split("|")[3].split()) for l in t.strip().splitlines()) for k in ks}; assert len(OF) == 197, len(OF)
geo, rest, nm = {}, [], {}
for f in F:
    p = f["properties"]; k, g = p["ISO_A2_EH"], shape(f["geometry"]).buffer(0)
    k = {"Somaliland": "SO", "Northern Cyprus": "CY", "Cyprus No Mans Area": "CY", "Baykonur Cosmodrome": "KZ", "Brazilian Island": "BR"}.get(p["ADMIN"], k)
    if k in OF: geo.setdefault(k, []).append(g); nm.setdefault(k, p["NAME_LONG"]) if p["ADMIN"] not in ("Somaliland",) else None
    elif k in TERR: geo.setdefault(k, []).append(g)
    elif k != "AQ": rest.append(g)
geo = {k: unary_union(v) for k, v in geo.items()}
crimea = [p for p in q._polys(geo["RU"]) if p.within(box(32, 44, 36.9, 46.4))]; assert crimea  # borders as the UN sees them
geo["UA"] = unary_union([geo["UA"], *(p.buffer(.003) for p in crimea)]); geo["RU"] = geo["RU"].difference(unary_union(crimea).buffer(.004))
for k, b in FAR.items():
    a = [p for p in q._polys(geo[k])]; geo[k] = unary_union([p for p in a if p.intersects(b)]); rest += [p for p in a if not p.intersects(b)]
for k, v in TERR.items():
    if len(v) > 4: b = box(*map(float, v[4].split())); at = [p for p in rest if p.intersects(b) and p.within(b.buffer(.3))]; assert at, k; geo[k] = unary_union(at); rest = [p for p in rest if p not in at]
geo = {k: turn(g) for k, g in geo.items()}; land = turn(unary_union(rest)); assert set(geo) == {*OF, *TERR}, {*OF, *TERR} ^ set(geo)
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
for k, (n, de, own, c, *_) in TERR.items(): countries.append(dict(key=k, n=n, a=k, g=c, geom=big(q.project(S[k], P)), img=None if k in NOFLAG else f"img/{KEY}/{k.lower()}.webp", alt=uniq(n, de), t=own, skip=1))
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
    if a["key"] in ISLES: v = D["layers"]["country"]["items"][a["key"]]; v["d"], v["i"] = isles(a["key"], a["geom"], (a.get("city") or [0, 0, 0])[1:]); v["l"] = [v["i"][0], *(p for p in v["l"] if p != v["i"][0])][:6]
for l, a in (("country", countries), ("capital", capitals)):
    for i in a:  # other names are shown and found in the search
        o = NAMES.get(("*" if l == "capital" else "") + i["key"]) or ["", ""]; i.update(aka=o[0], once=o[1], alt=list(dict.fromkeys([*i["alt"], *(fold(re.sub(r" \(.*", "", x)) for q in o if q for x in q.split(", "))])))
    for i in a: D["layers"][l]["items"][i["key"]].update({x: i[x] for x in ("alt", "aka", "once", "role", "hint", "fh", "of", "r", "t") if i.get(x)}); i.get("on") and B[i["key"]].update(city=i["city"])
def zones():  # a rough area around the islands of a country: as wide as the way to the next country allows, 5 to 26 units (75 to 390 km). Every point of it is closer to this country than to any other
    G = {a["key"]: a["geom"] for a in countries}; H = {}; dots, own = [], []
    for k in ISLES:
        parts = [p.convex_hull for p in q._polys(G[k])]
        while m := next(((a, b) for i, a in enumerate(parts) for b in parts[i + 1:] if a.distance(b) < 75), None): parts = [p for p in parts if p not in m] + [unary_union(m).convex_hull]  # islands closer together than 75 units are one group
        H[k] = parts
    near = unary_union([p.envelope for v in H.values() for p in v]).buffer(60)
    for k, g in [*G.items(), *[("-", p) for p in q._polys(q.project(S["-"], P))]]:
        for p in q._polys(g):
            if p.intersects(near): a = [c for c in p.exterior.segmentize(3).coords[:-1] if near.contains(Point(c))] + ([q.polylabel(p, .1).coords[0]] if p.area < 9 else []); dots += a; own += [k] * len(a)
    one = {}
    for c, k in zip(dots, own): one.setdefault((round(c[0], 1), round(c[1], 1)), k)  # points almost on top of each other break the cells
    dots, own = list(one), list(one.values()); tree = STRtree([Point(c) for c in dots]); cells = {}
    for c in voronoi_polygons(MultiPoint(dots), extend_to=box(0, 0, WIDE, 2000)).geoms: i = int(tree.nearest(c.representative_point())); i = next((n for n in tree.query(c) if c.contains(Point(dots[n]))), i); cells.setdefault(own[i], []).append(c)
    solid = STRtree(gs := [p for k, g in G.items() if k not in H for p in q._polys(g)])
    for k, parts in H.items():
        o = []
        for p in parts: d = min([p.distance(gs[solid.nearest(p)])] + [p.distance(g) for j, v in H.items() if j != k for g in v]); o.append(p.buffer(max(5, min(26, d * .48)), 6))
        m = unary_union(o); z = union_all([c.buffer(0).intersection(m) for c in cells[k] if c.intersects(m)], grid_size=.01); z = unary_union([p for p in q._polys(z) if p.area > 4]).buffer(-.8).buffer(.8, 3); yield k, z


ALL = D["layers"]["country"]["items"]
W2 = json.load(open(f"{W}/sv_dl/world.json", encoding="utf-8")); SIDE = {x["code"]: x["side"][0].upper() for x in W2["driving"]["sides"]}; SV = {x["code"]: 2 if x["status"] == "official" else 1 for x in W2["coverage"] if x["code"]}
for k, v in ALL.items(): v["side"] = SIDE[k]; v["sv"] = SV.get(k, 0)
print("Street View:", [sum(v["sv"] == 2 and bool(v.get("t")) == b for v in ALL.values()) for b in (False, True)], "limited", [k for k, v in ALL.items() if v["sv"] == 1], "left:", sum(v["side"] == "L" for v in ALL.values()))
for k, z in zones(): ALL[k]["z"] = q.area_path(z.simplify(.35), 0)
print("zones:", sum("z" in v for v in ALL.values()), "without:", [k for k in ISLES if "z" not in ALL[k]])
for v in B.values(): [v.pop(x, None) for x in "dlbc"]  # the same shapes as the countries, the page puts them in
q.write_js(f"{LEARN}/data/{KEY}.js", "window.LEARN_DATA", D); print(f"{len(countries)} countries and territories, {len(capitals)} capitals, {os.path.getsize(f'{LEARN}/data/{KEY}.js') // 1024} KB")
f = f"{LEARN}/index/{KEY}.js"; js = open(f, encoding="utf-8").read(); cut = js.index(" = ") + 3; IX = json.loads(js[cut:].rstrip().rstrip(";")); IX["skip"] = {"view": [k for k, v in ALL.items() if v["sv"] == 1 and not v.get("t")]}; q.write_js(f, js[:cut - 3], IX)  # not asked in the Street View quiz
if "flags" in sys.argv:
    import io; from PIL import Image; d = f"{LEARN}/img/{KEY}"; os.makedirs(d, exist_ok=True)
    for k in [*OF, *(k for k in TERR if k not in NOFLAG)]:
        im = Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request(f"https://flagcdn.com/w640/{k.lower()}.png", headers={"User-Agent": "Mozilla/5.0"}), timeout=30).read())).convert("RGBA"); im.thumbnail((480, 480), Image.LANCZOS); im.save(f"{d}/{k.lower()}.webp", quality=88, method=6)
    print("flags", sum(os.path.getsize(f"{d}/{f}") for f in os.listdir(d)) // 1024, "KB")
