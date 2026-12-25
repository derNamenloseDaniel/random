"""Regional clues of Indonesia and India: data, index, photo list and small pictures of learnable-clues-indonesia.html and learnable-clues-india.html
  python clues.py <folder with *_picks.json and the crops> <work dir> <learn dir>          needs MAPSHAPER for the outlines of India
work dir: poles/src/adm1.geojson (Natural Earth 1:10m, public domain). The outlines of Indonesia come from data/indonesia-provinces.js, photos and drawings of the poles from the pole pages.

The areas of Indonesia are the provinces by their code and a few islands of their own in capitals (NIAS, BANGKA, ...).
One line per clue: id | group | name | areas | sometimes in | how to recognize it (at most 110 characters, without the names of the areas if they fit into the list)
A clue without a photo and without a drawing is left out and printed, and so is a pair that needs it. tests/data_check.js proves that a pair fits one area only.
Facts: the source of every clue is in clue_sources.json (RMRG, Plonk It, Azuryne, Major Bajor on learnablemeta.com, GeoPinning) and shown with a link below the clue. Only facts were taken, no pictures.
The same file has the exceptions: but = the text, level = some, rare, extreme or look (only looks similar), at = regions they are in, * = everywhere"""
import glob, json, os, re, shutil, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from clue_drawings import DRAW, svg, picture
from PIL import Image
from shapely.geometry import Point, Polygon, box, shape
from shapely.ops import unary_union
SRC, W, LEARN = sys.argv[1:4]; sys.stdout.reconfigure(encoding="utf-8")

ID = """
gadang | house | Roof with many spires | SB | | Curved like a boat, with several pointed spires. Offices have it too.
toba | house | Batak saddle roof | SU | | Saddle roof without spires, high front. Around Lake Toba.
karo | house | Four gables with buffalo heads | SU | | A crown of four gables on top. In the north of the province.
nias | house | Nias house | NIAS | | Very steep roof, thick slanted posts below.
riauhorn | house | Floral gable horns | RI KR | JA | Richly carved gable, often yellow or green, with small crossed boards on top.
limas | house | Raised house with a tiled roof | SS | | Wooden house on posts, many windows, wide roof with tiles.
bangka | house | Red edges on a gray roof | BANGKA | | Gray sheets, red tiles only along the edges.
joglo | house | Joglo, the hat roof | JT YO JI | MADURA | Steep hat in the middle, flat roof all around it.
ridge | house | Winged ridge ends | JI JT YO | MADURA | Curled or winged ornaments at both ends of the ridge.
tiles | house | Clay tile roofs | BT JK JB JT YO JI MADURA BA NB LA SS | KS JA KT KI SG BANGKA | Nearly every roof is red-brown tiles. Further north and east it is metal.
bali | house | Dark carved stone | BA | NB JI | Carved dark stone at gates and walls, crowns on the roofs.
candibentar | house | Split gate | BA | JI NB | One gate cut into two mirrored halves, with nothing above.
sasak | house | Bell-shaped roof | NB | | Curved like a bell, the shape of old rice barns. On Lombok.
sumba | house | High peak in the roof | SUMBA | | A tall narrow peak rises from the middle of a wide roof.
flores | house | Cone or hat of straw | FLORES | | Thatched cones in the west, thatched hats around Bajawa.
timor | house | Round straw house | TIMOR | | A round thatched roof that nearly touches the ground.
ulin | house | Wooden shingles | KT KS KI | | Small brown wooden plates instead of tiles.
banjar | house | Steep Banjar roof | KS | KT | Very steep roof in the middle, crossed boards like long ears.
dayak | house | Dayak ornaments | KI KU KB KT | | Curved, tangled lines on roofs, walls and gates.
longhouse | house | Longhouse on posts | KB KI KU | KT KS | One very long wooden house on posts.
chinese | house | Chinese temples and gates | KB | BANGKA KR SU JI | Red and gold temples and gates in the streets.
bugis | house | Bugis gable | SN SR | SG ST NB KI KU | Wooden stilt house, the gable has flat steps or slots.
tongkonan | house | Tongkonan | SN | | Huge saddle-shaped roof, both ends point to the sky. Around Rantepao.
minahasa | house | Minahasa house | SA | | Brown wooden house on short posts, many windows, stairs at the front.
fence | road | Painted low fence | SN SR ST GO SA SG | MU NB | Low fence in front of the houses, white with blue or red.
bollard | road | Black, white and yellow bollard | ST | | Black at the bottom, white in the middle, yellow on top.
greenbridge | road | Green on the bridge | KT KS | | Bright green footpaths or sides, often with yellow rails.
siger | road | Golden crown with many points | LA | | The Siger crown: on bridges, gates, lamps and houses.
sticks | road | Rows of sticks | LA | KS | Knee-high sticks along the street, often red and white.
quadpod | road | Dish on four legs | BANGKA | | A big satellite dish on four metal legs.
pipeline | road | Oil pipes and pumps | RI | | Pipes run beside the road, pumps stand in the fields.
herringbone | road | Zigzag brick street | JI MADURA | | Bricks laid in a zigzag. Around Surabaya.
balipave | road | Dark square paving stones | BA | | Paths and streets of dark square stones.
strips | road | Two strips of concrete | JT YO | JI JB | Two narrow strips for the wheels, grass between them.
penjor | road | Tall curved bamboo pole | BA | | Decorated bamboo that bends over the street.
blueyellow | road | Yellow and blue bollards and fences | MU | KU | Bollards or low fences painted in yellow and blue.
channel | pole | Supports end at a short bar | SA GO ST | | The supports end at a short bar below the crossbar, not at the pole.
triangle | pole | Small triangle at the top | BT JK JB RI KR SS | | Small upside-down triangle right below the crossbar.
trident | pole | Trident | JT YO | KT KS KB SU RI | The middle insulator stands higher than the other two.
extended | pole | Pole goes on above the crossbar | JI MADURA | KS | The pole goes on far above the crossbar.
boxpole | pole | Small rectangle at the top | BA | | Small rectangle right below the crossbar.
longpole | pole | One very long support | NB SUMBA FLORES TIMOR BA | | One support reaches out to the end of the crossbar.
steep | pole | Steep supports, flat beam | SB | | Two steep supports with a flat beam between them.
twopole | pole | Off-center, two supports | AC SS LA BE JA BANGKA BELITUNG SN SG | RI SU SR | The pole is off-center and has a support on each side.
onepole | pole | Off-center, one support | KT KS KI KU JI MADURA SS LA BE | JA SN SR SG | The pole is off-center with one support, on the long side.
west | pole | Off-center, long support | SR | SN | One very long support, out to the end of the long side.
indent | pole | Long groove in the pole | BT JB JK | | Concrete pole with a long flat groove on two sides.
paintst | pole | Light blue, gap, green | ST | SG | Two bands with bare pole between them.
paintki | pole | Purple on green | KI | | Light purple right on top of green, no gap.
paintkt | pole | Pink on gray | KT | | Pink right on top of gray, no gap.
paintsr | pole | One yellow band | SR | KI | One yellow band in the middle, nothing at the top.
gorontalo | land | Round green hills | GO | ST | Round hills with few trees, often corn or palms.
savannah | land | Dry grassland | SUMBA | FLORES TIMOR NB | Wide dry hills of grass, hardly a tree.
drynusa | land | Dry land with low shrubs | NB SUMBA FLORES TIMOR | JI | Dry hills, shrubs and few big trees.
whitesoil | land | White sand on red soil | BANGKA BELITUNG | | Red soil with white sand on top, white sand beside the road.
whitesand | land | Very white sandy soil | KT | BANGKA BELITUNG | Nearly white sand beside the road, flat land.
karst | land | Limestone towers | SN SB KS | | Steep gray rocks rise straight from the fields.
laketoba | land | Huge lake between mountains | SU | | Lake Toba: steep dry slopes, water far below.
oilpalm | land | Oil palms in rows | SU RI JA SS BE LA AC SB KB KT KI KS KU | ST SR SG BT GO BANGKA BELITUNG | Thick palms in endless rows.
tea | land | Tea on hills | JB | JT JI SU SB JA SS BE | Low, evenly cut bushes on slopes.
kelam | land | Giant bare rock | KB | | One huge bare rock on flat land. Near Sintang.
coal | land | Coal barges | KI KS | | Barges with black heaps on a wide brown river.
terraces | land | Terraces of dark limestone | YO | JT JI MADURA BA | Slopes in steps with walls of jagged rock. In the southeast.
rotewall | land | Long stone walls | TIMOR | FLORES BA | Low walls of piled-up stones along the fields. On Rote.
salt | land | Salt ponds | MADURA | JI | Flat ponds with white heaps of salt.
"""
ID2 = "greenbridge karst KS|ulin karst KS|fence karst SN|twopole karst SN"
IN = """
utile | house | Round tiles, uneven rows | CT JH BR MP OR | TN TG GJ UP | Half-round tiles in uneven rows, often dark with age.
wtile | house | Flat orange tiles | KL KA TN GA MH | MP OR TG | Flat tiles in neat rows, with a clear edge at every tile.
widetile | house | Wide tiles with a small point | WB | BR JH | Wide flat tiles, each with a small point in the middle.
tinhip | house | Steep metal roof on all sides | WB | BR OR | Large metal roof, all four sides are steep, often a spike on top.
panel | house | White walls in squares | SK AR MN AS ML | NL MZ TR | Thin dark beams divide white walls into squares.
sikkimroof | house | Roof edge like a curtain | SK | | A short edge hangs down from the roof like a curtain.
gurdwara | house | White temple with domes | PB | HR DL | Sikh temple: white, domes, often orange flags.
slate | house | Thin gray stone slabs | TG KA | MP | Roofs, walls and fences of thin gray slabs.
bluewall | house | Blue wall below a tiled roof | JH CT | MP | Village houses with a tiled roof and a blue wall.
gopuram | house | High colorful gate tower | TN AP KA | TG KL PY | A temple gate as a tall pyramid full of figures.
hayhut | house | Hut made of straw | BR | | Everything is straw, the walls too.
greenhouse | house | Hill town with green roofs | HP | | Steep town with many bright green and red metal roofs.
dream | house | Strong pink, purple and yellow | TN | KL AP | Houses in several strong colors at once.
tuktuk | road | Yellow rickshaw, black roof | TN AP TG | PY UP KA | Yellow body, black roof.
nagatuk | road | Black rickshaw, yellow roof | NL | | Black body, yellow roof: the other way round than in the south.
greentuk | road | Green and yellow rickshaw | HR UP BR JH DL | WB AP TG | Green body with a yellow roof or front.
erick | road | Blue electric rickshaw | WB | BR AS | Small, square and open. Often blue, also red or green.
blacktaxi | road | Black taxi, yellow roof | ML MH | | Black car with a yellow roof. Shillong or Mumbai.
sikkimtaxi | road | Taxi with a yellow hood | SK | | Yellow hood, or a yellow circle on it.
delhibus | road | Orange or bright green city bus | DL | | City buses in one strong color, orange or green.
treewbw | road | White, black, white | TN | PY | One black band between two white ones, on trees and poles.
treered | road | Red and white trees | BR | JH | Four red and white bands near the ground.
polestripes | road | Many thin yellow and black stripes | DL | | Five or more thin stripes on poles.
bamboo | road | Fence of thin sticks | AS TR ML WB | MN MZ NL AR OR BR | Thin bamboo sticks in a square pattern.
prayer | road | Prayer flags | SK AR LA HP | UT WB ML MZ TR MH | Rows of small flags, or tall narrow ones on poles.
meter | road | Mint green meter boxes | PB | HR | Mint green boxes with small windows, on poles or walls.
cactus | road | Hedge of cactus | GJ RJ MH | | Tall green plants like a cactus as a fence around fields.
kiln | road | Brick kilns | UP BR | TN WB PB HR | One tall chimney in flat fields.
shivaji | road | Rider with orange flags | MH | TG KA | Statue of Shivaji on a horse, often with orange flags.
communist | road | Hammer and sickle | KL | TN TR BR JH OR CT WB | Red flags and paintings with hammer and sickle.
dmk | road | Black and red flag | TN | PY | Party flag, black above red. Walls and poles have it too.
bluebridge | road | Blue and white bridge | WB KL | BR | The blocks of the railing are blue and white.
greenbridge | road | Green and white bridge | OR | KL | The blocks of the railing are green and white.
pinkbridge | road | Red and white bridge | AP TG | | Upright blocks in red, pink or orange, flat ones in white.
pavers | road | Village road of gray blocks | AS | | Gray blocks, even on small roads far from any town.
roundabout | road | Big blue sector signs | CH | PB HR | A planned city: wide roads, roundabouts and sector numbers.
indtrident | pole | Trident on concrete | KA | HR AP | The middle insulator stands right on top of a concrete pole.
mptop | pole | Flat upside-down A | MP | | Often several of them below each other.
mhtop | pole | Triangle below the top | MH CT | MP | Upside-down triangle below the top.
cttop | pole | Open frame | CT | ML TR MH | An open frame below the crossbar, wider at the top.
window | pole | Small window on top | PB HR | | Small window on top of the pole.
wbtop | pole | Tall narrow rectangle | WB | | Or two crossbars that are linked at the sides.
goatop | pole | Short bar above a long one | GA | | Two crossbars, the short one right above the long one.
holes | pole | Long holes in the pole | GJ DH | MH MP CT | Concrete with long holes all the way through.
dents | pole | Long dents in the pole | AP TG | | Concrete with long dents, but no holes.
mesh | pole | Metal mesh | SK | AR | The whole pole is a metal mesh.
klpole | pole | Metal pole with round holes | KL | | Often a small orange or yellow sign on it.
hppole | pole | Thin gray metal pole | HP UT SK AR AS ML NL MN MZ TR | | Thin gray metal poles, sometimes several together.
brpole | pole | Four thick stripes | BR | | Exactly four thick yellow and black stripes.
blacksoil | land | Nearly black soil | MH KA | MP TG GJ | The fields are dark gray to black.
redsoil | land | Deep red soil | GA KA KL CT OR AP TN | MP JH | Strong red soil beside the road.
desert | land | Sand and desert shrubs | RJ | | Dry and sandy, few shrubs.
ladakh | land | Bare high mountains | LA | HP | High, dry and brown, without trees.
salt | land | Salt flats | GJ | RJ TN | White ground without plants up to the horizon.
tea | land | Tea on flat land | AS WB | BR TR | Low bushes on flat land, thin shade trees above.
teahill | land | Tea on hills | KL TN | WB | Low, evenly cut bushes on steep slopes.
areca | land | Very thin palms | AS KL KA ML TR WB AN | OR GA MZ | Areca palms: thin straight trunks, small crowns, close together.
palmyra | land | Palms with round crowns | TN AP OR BR TG | JH WB MH GJ UP | Palmyra palms: thick trunk, round crown of fan leaves.
datepalm | land | Two kinds of palms | JH | TG BR | Many date palms with feathers, palmyra palms with fans.
khasi | land | Pines on rolling hills | ML MN | MZ AR NL | Khasi pines: loose crowns on green, rolling hills.
chir | land | Pines on mountain slopes | UT HP JK | AR | Chir pines: tall, far apart, round crowns.
monolith | land | Giant rocks on flat land | TN | | Huge bare rocks rise from the flat land. In the far south.
basalt | land | Dark rock with white dots | MH | | Dark volcanic rock with many small white spots.
ghats | land | Mountains with flat tops | MH | | Flat tops and dark steps in the slopes: the Western Ghats.
oilpalm | land | Oil palms in rows | AP | TG | Thick palms in endless rows. Around Eluru.
grapes | land | Vineyards | MH | KA | Grapes on wires. Around Nashik.
"""
IN2 = "bluebridge wtile KL|tuktuk teahill TN|blacktaxi panel ML|blacktaxi areca ML"
# photos and drawings of the pole pages: clue -> (page, layer, areas of the photos), the drawing comes from the first area
POLES = {
    "indonesia-clues": ("indonesia-poles", dict(channel="top SA GO ST", triangle="top BT JB KR", trident="top JT YO", extended="top JI", boxpole="top BA", longpole="top NB NT", steep="top SB", twopole="top AC LA JA", onepole="top KT KS KI", west="top SR", paintst="paint ST", paintki="paint KI", paintkt="paint KT", paintsr="paint SR")),
    "india-clues": ("india-poles", dict(indtrident="top KA", mptop="top MP", mhtop="top MH", cttop="top CT", window="top PB", wbtop="top WB", goatop="top GA", holes="body GJ", dents="body AP TG", mesh="body SK", klpole="body KL", hppole="body HP UT", brpole="body BR", treewbw="body TN", polestripes="body DL"))}
rd = lambda f: json.JSONDecoder().raw_decode((t := open(f, encoding="utf-8").read()), t.index("{", t.index("=")))[0]
data = lambda k: rd(f"{LEARN}/data/{k}.js"); same = lambda x, y: (x, y)
poly = lambda d: unary_union([Polygon([tuple(map(float, c.split(","))) for c in r.rstrip("Z").split("L")]).buffer(0) for r in d.split("M")[1:] if r.count("L") > 1])


def thumb(im, w, h):  # the middle of a photo
    s = max(w / im.width, h / im.height); im = im.resize((max(w, round(im.width * s)), max(h, round(im.height * s))), Image.LANCZOS); x, y = (im.width - w) // 2, (im.height - h) // 2; return im.crop((x, y, x + w, y + h))


def caveat(s, on, shapes, deg):
    """exceptions of a clue: open from the start if they can cost the player a lot. A neighbor is less bad than a place far away. deg: units of the map per degree"""
    if not s.get("but"): return {}
    if s["level"] == "look": return dict(but=s["but"], like=1)
    away = 999 if s["at"] == ["*"] else max(min(shapes[a].distance(shapes[o]) for o in on) * 111 / deg for a in s["at"])  # km between the regions
    return dict(but=s["but"], **({"open": 1} if away > {"some": 100, "rare": 500, "extreme": 9999}[s["level"]] else {}))


def build(key, table, pairs, areas, base, fit):
    """areas: dicts for quizlib with skip=1. Collects the photos, makes the small pictures and writes all files"""
    rows = [[c.strip() for c in l.split("|")] for l in table.strip().splitlines()]; ph = f"{LEARN}/img/{key}/photo"; th = f"{LEARN}/img/{key}/thumb"
    for d in (ph, th, f"{LEARN}/img/{key}/draw"): shutil.rmtree(d, ignore_errors=True); os.makedirs(d)
    photos, first, items, none = {}, {}, list(areas), []; known = {a["key"] for a in areas}; ids = {r[0] for r in rows}
    for f in sorted(glob.glob(os.path.join(SRC, "*_picks.json"))):
        for p in json.load(open(f, encoding="utf-8")):
            if p["page_key"] != key or p["key"] not in ids or len(photos.get(p["key"], [])) > 3: continue
            assert re.match(r"(CC BY(-SA)? \d|CC0|Public domain)", p["lic"]), (p["file"], p["lic"]); a = photos.setdefault(p["key"], []); name = f"{p['key']}-{len(a) + 1}.jpg"; im = Image.open(os.path.join(SRC, p["file"])).convert("RGB")
            first.setdefault(p["key"], im.copy()); im.thumbnail((480, 480), Image.LANCZOS); im.save(f"{ph}/{name}", quality=78, optimize=True, progressive=True)
            a.append({"f": f"img/{key}/photo/{name}", "by": p["by"].strip(), "lic": p["lic"], "lu": p["licurl"] or "https://creativecommons.org/publicdomain/", "url": p["page"], **({"ed": 1} if p.get("edited") else {})})
    own = DRAW.get(key, {}); dr = f"{LEARN}/img/{key}/draw"; page, poles = POLES[key]; PP = rd(f"{LEARN}/data/{page}-photos.js"); PD = data(page)["layers"]; draw = {}
    for c, s in poles.items():
        l, *ks = s.split(); draw[c] = PD[l]["items"][ks[0]]["img"]
        if c not in photos:
            a = [x for k in ks for x in PP.get(l, {}).get(k, [])[:2]][:4]
            if a: photos[c] = a
    small = {}
    assert len(known) == len(areas) and len(ids) == len(rows) and not known & ids, known & ids  # areas and clues share one list
    SRCS = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "clue_sources.json"), encoding="utf-8"))["ID" if key == "indonesia-clues" else "IN"]; shapes = {a["key"]: a["geom"] for a in areas}; deg = 40 if key == "indonesia-clues" else 24
    for c, g, n, on, also, hint in rows:
        on, also = on.split(), also.split(); assert set(on + also) <= known, (c, set(on + also) - known); assert len(hint) <= 110 and not set(on) & set(also), c
        if c in first: thumb(first[c], 144, 108).save(f"{th}/{c}.jpg", quality=76, optimize=True); small[c] = f"img/{key}/thumb/{c}.jpg"
        elif c in draw: small[c] = draw[c]
        elif c in own:
            small[c] = f"img/{key}/draw/{c}.svg"; open(f"{dr}/{c}.svg", "w", encoding="utf-8", newline="\n").write(svg(own[c]()))
        else: none.append(c); continue
        items.append(dict(key=c, g=g, n=n, on=on, img=small[c], hint=hint, src=[SRCS[c]["by"], SRCS[c]["u"]], **({"also": also} if also else {}), **caveat(SRCS[c], on, shapes, deg)))
    name = {i["key"]: i["n"] for i in items}
    for s in pairs.split("|"):
        a, b, on = s.split()
        if a not in small or b not in small: none.append(f"{a}+{b}"); continue
        im = Image.new("RGB", (144, 108), "#aab4bf")
        for i, c in enumerate((a, b)):
            f = first.get(c) or (Image.open(f"{LEARN}/{photos[c][0]['f']}").convert("RGB") if photos.get(c) else picture(own[c]()) if c in own else None)
            if f: im.paste(thumb(f, 71, 108), (i * 73, 0))
        im.save(f"{th}/{a}{b}.jpg", quality=76, optimize=True); items.append(dict(key=a + b, g="pair", n=f"{name[a]} + {name[b][0].lower() + name[b][1:]}", on=[on], two=[a, b], img=f"img/{key}/thumb/{a}{b}.jpg"))
    D = q.write(key, LEARN, same, {"clue": items}, fit=fit); D["base"] = base; q.write_js(f"{LEARN}/data/{key}.js", "window.LEARN_DATA", D)
    with open(f"{LEARN}/data/{key}-photos.js", "w", encoding="utf-8", newline="\n") as f:
        f.write("// real photos with a free license, made by tools/clues.py\nwindow.LEARN_PHOTOS = {\n\"clue\":{\n" + ",\n".join(f'  "{k}":{json.dumps(v, ensure_ascii=False)}' for k, v in sorted(photos.items()) if k in small) + "\n}\n};\n")
    size = sum(os.path.getsize(f"{d}/{f}") for d in (ph, th) for f in os.listdir(d)) // 1024
    print(f"{key}: {len(small)} clues, {sum(len(v) for v in photos.values())} photos, {sum(1 for i in items if i.get('two'))} pairs, {size} KB of pictures. Only a drawing: {[c for c in small if c not in photos]}. LEFT OUT: {none}")


def indonesia():
    D = data("indonesia-provinces"); P = {k: v for k, v in D["layers"]["province"]["items"].items()}; S = {k: poly(v["d"]) for k, v in D["layers"]["island"]["items"].items()}; G = {k: poly(v["d"]) for k, v in P.items()}
    part = lambda k, *isl: unary_union([p for p in q._polys(G[k]) if any(p.intersects(S[i]) for i in isl)]); rest = lambda k, *gs: unary_union([p for p in q._polys(G[k]) if not any(p.equals(x) or p.within(x.buffer(.01)) for x in gs)])
    nias, sumba, bangka, madura = part("SU", "nias"), part("NT", "sumba"), part("BB", "bangka"), part("JI", "madura"); timor = part("NT", "timor", "rote", "sabu"); papua = [k for k, v in P.items() if v["g"] == "papua"]
    own = {"NIAS": ("Nias", "sumatra", nias), "BANGKA": ("Bangka", "sumatra", bangka), "BELITUNG": ("Belitung", "sumatra", rest("BB", bangka)), "MADURA": ("Madura", "java", madura), "SUMBA": ("Sumba", "nusa", sumba), "TIMOR": ("Timor", "nusa", timor), "FLORES": ("Flores", "nusa", rest("NT", sumba, timor)), "PAPUA": ("Papua", "papua", unary_union([G[k].buffer(.05) for k in papua]).buffer(-.05))}
    cut = {"SU": rest("SU", nias), "JI": rest("JI", madura)}; PART = dict(sumatra="Sumatra", java="Java", nusa="Bali and Nusa Tenggara", kalimantan="Kalimantan", sulawesi="Sulawesi", maluku="Maluku", papua="Papua")
    A = [dict(key=k, n=v["n"], a=v["a"], g=v["g"], p=PART[v["g"]], geom=cut.get(k, G[k]), skip=1) for k, v in P.items() if k not in ("BB", "NT") and k not in papua] + [dict(key=k, n=n, a=n, g=g, p=PART[g], geom=x, skip=1) for k, (n, g, x) in own.items()]
    build("indonesia-clues", ID, ID2, A, D["base"], D["fit"])


def india():
    D = data("india-poles"); src = f"{W}/work/in_adm.geojson"; F = [f for f in json.load(open(f"{W}/poles/src/adm1.geojson", encoding="utf-8"))["features"] if f["properties"]["iso_3166_2"].startswith("IN-")]
    json.dump({"type": "FeatureCollection", "features": [{"type": "Feature", "properties": {"k": f["properties"]["iso_3166_2"][3:], "n": f["properties"]["name"]}, "geometry": f["geometry"]} for f in F]}, open(src, "w", encoding="utf-8"))
    P = q.Proj(68, 37.2, 24); PART = dict(north="the north", west="the west", middle="the middle", east="the east", northeast="the northeast", south="the south", isles="the islands")
    of = {k: p for p, ks in dict(north="LA JK HP UT PB CH HR DL UP", west="RJ GJ MH GA DH", middle="MP CT", east="BR JH WB OR", northeast="SK AR AS ML TR MZ MN NL", south="KA KL TN AP TG PY", isles="AN LD").items() for k in ks.split()}; NAME = {"AN": "Andaman and Nicobar", "DH": "Daman and Diu"}
    A = [dict(key=(k := f["properties"]["k"]), n=NAME.get(k, f["properties"]["n"]), a={"OR": "OD"}.get(k, k), g=of[k], p=PART[of[k]], geom=q.project(shape(f["geometry"]).buffer(0), P), skip=1) for f in q.simplify(src, "9%", f"{W}/work", name="in_adm_s.json")["features"]]
    build("india-clues", IN, IN2, A, D["base"], None)


if __name__ == "__main__":
    for f in (indonesia, india):
        if len(sys.argv) < 5 or f.__name__ in sys.argv[4:]: f()
