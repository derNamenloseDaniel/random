"""Data for "Learnable States USA" (usa-states) and "Learnable Provinces Canada" (canada-provinces). north_america_signs.py uses the same shapes.

Reads, all public domain, unzipped into one folder:
  https://www2.census.gov/geo/tiger/GENZ2023/shp/cb_2023_us_state_5m.zip                                   US Census Bureau, cartographic boundary files 2023
  https://naciscdn.org/naturalearth/10m/cultural/ne_10m_admin_1_states_provinces_lakes.zip                  Natural Earth, provinces with the big lakes cut out
  https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_populated_places_simple.geojson   Natural Earth, capitals
Run: python north_america_states.py <folder with the unzipped files> <empty work folder>          needs shapely and mapshaper (env MAPSHAPER)
     python north_america_states.py extras [flags]    only the capitals, flags and hints of the USA, from the finished data. flags: load the pictures again (needs Pillow)
Flags: flagcdn.com, made from Wikimedia Commons, public domain. State of 2026: with the new flags of Mississippi (2021), Utah and Minnesota (2024)
"""
import glob, json, os, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import quizlib as q
from maplib import merc
from shapely.affinity import translate
from shapely.geometry import MultiPolygon, box
LEARN = os.path.dirname(HERE)

# ---------------------------------------------------------------- USA
US_GROUPS = {"pacific": "WA OR CA AK HI", "mountain": "MT ID WY NV UT CO AZ NM", "plains": "ND SD NE KS OK TX", "midwest": "MN IA MO WI IL IN MI OH",
             "south": "AR LA MS AL TN KY GA FL SC NC", "midatlantic": "NY NJ PA DE MD VA WV", "newengland": "ME NH VT MA RI CT"}
US_BIG = dict(AL="Birmingham, Huntsville, Mobile", AK="Anchorage, Fairbanks", AZ="Tucson, Flagstaff", AR="Fayetteville, Fort Smith", CA="Los Angeles, San Diego, San Francisco", CO="Colorado Springs, Fort Collins",
              CT="Bridgeport, New Haven", DE="Wilmington", FL="Miami, Orlando, Tampa, Jacksonville", GA="Savannah, Augusta, Macon", HI="Hilo", ID="Idaho Falls, Pocatello", IL="Chicago, Rockford, Peoria",
              IN="Fort Wayne, Evansville", IA="Cedar Rapids, Davenport", KS="Wichita, Kansas City", KY="Louisville, Lexington", LA="New Orleans, Shreveport", ME="Portland, Bangor", MD="Baltimore",
              MA="Worcester, Springfield", MI="Detroit, Grand Rapids", MN="Minneapolis, Duluth, Rochester", MS="Gulfport, Biloxi", MO="Kansas City, St. Louis, Springfield", MT="Billings, Missoula, Bozeman",
              NE="Omaha", NV="Las Vegas, Reno", NH="Manchester, Nashua", NJ="Newark, Jersey City, Atlantic City", NM="Albuquerque, Las Cruces, Roswell", NY="New York City, Buffalo, Rochester", NC="Charlotte, Greensboro, Asheville",
              ND="Fargo, Grand Forks, Minot", OH="Cleveland, Cincinnati, Toledo", OK="Tulsa, Lawton", OR="Portland, Eugene, Medford", PA="Philadelphia, Pittsburgh, Erie", RI="Newport", SC="Charleston, Greenville, Myrtle Beach",
              SD="Sioux Falls, Rapid City", TN="Memphis, Knoxville, Chattanooga", TX="Houston, Dallas, San Antonio, El Paso", UT="Provo, St. George, Moab", VT="Burlington", VA="Virginia Beach, Norfolk, Roanoke", WA="Seattle, Spokane, Tacoma",
              WV="Huntington, Morgantown", WI="Milwaukee, Green Bay", WY="Casper, Laramie, Jackson")
US_P = q.Proj(-124.8, 49.5, 15)
def inset(lon, lat, scale, x, y): a, b = US_P(lon, lat); return (scale, x - a * scale, y - b * scale)  # the corner lon/lat goes to x, y
US_PLACE = {"AK": inset(-173.5, 71.4, .205, 14, 352), "HI": inset(-160.3, 22.25, 1.35, 158, 402)}

# ---------------------------------------------------------------- Canada
CA_GROUPS = {"west": "BC AB SK MB", "east": "ON QC NB NS PE NL", "north": "YT NT NU"}
CA_BIG = dict(BC="Vancouver, Kelowna, Prince George", AB="Calgary, Red Deer, Lethbridge", SK="Saskatoon, Prince Albert", MB="Brandon, Thompson", ON="Ottawa, Hamilton, London, Thunder Bay", QC="Montreal, Gatineau, Sherbrooke",
              NB="Moncton, Saint John", NS="Sydney, Truro", PE="Summerside", NL="Corner Brook, Labrador City", YT="Dawson City, Watson Lake", NT="Inuvik, Hay River")
CA_TOP = 68.9  # upper edge of the map. Shapes go on to CA_CUT: the far Arctic has no roads and would double the height of the map
CA_CUT = 70.8
CA_P = q.Proj(-141, CA_TOP, 10)

# the biggest city where it is not the capital, US Census 2020
US_FIRST = dict(AL="Huntsville", AK="Anchorage", CA="Los Angeles", CT="Bridgeport", DE="Wilmington", FL="Jacksonville", IL="Chicago", KS="Wichita", KY="Louisville", LA="New Orleans", ME="Portland", MD="Baltimore", MI="Detroit",
                MN="Minneapolis", MO="Kansas City", MT="Billings", NE="Omaha", NV="Las Vegas", NH="Manchester", NJ="Newark", NM="Albuquerque", NY="New York City", NC="Charlotte", ND="Fargo", OR="Portland", PA="Philadelphia",
                SC="Charleston", SD="Sioux Falls", TX="Houston", VT="Burlington", VA="Virginia Beach", WA="Seattle", WI="Milwaukee")
# what tells a flag apart, never with the name of the state
US_FLAG = dict(AL="Red cross from corner to corner, nothing else.", AK="The Big Dipper and the North Star in gold.", AZ="Red and yellow rays, a copper star in the middle.", AR="A white diamond on red. The name is on it.", CA="A bear and one red star. The name is below it.",
               CO="A red C around a yellow disc.", CT="White shield with three grapevines on blue.", DE="A light brown diamond on light blue, with a date below.", FL="Red cross from corner to corner, with the seal in the middle.", GA="Three stripes, red, white, red, and a ring of stars in the blue corner.",
               HI="The British flag in the corner, with eight stripes.", ID="Blue with a round seal, the name is on a ribbon below it.", IL="An eagle with a red ribbon on white. The name is below it.", IN="A golden torch with stars around it.", IA="Blue, white, red, upright, with an eagle.",
               KS="A sunflower above the seal, the name below it.", KY="Two men greet each other in a round seal, with plants around the lower half.", LA="A pelican feeds its young.", ME="A farmer and a sailor beside a shield with a pine and a moose.", MD="Black and gold, red and white: two patterns, each of them twice.",
               MA="White, with a blue shield. A Native American stands on it.", MI="An elk and a moose hold the shield.", MN="A white star with eight points on dark blue, light blue on the right.", MS="A white magnolia on dark blue, red at both sides.", MO="Red, white, blue, with a ring of stars around the seal.",
               MT="The name in large letters above the round seal.", NE="A round golden seal on blue. The date on it is March 1st 1867.", NV="Blue, with a small star between two branches in the corner.", NH="A ship in the round seal, with a wreath and stars around it.", NJ="Light yellow, with a shield of three plows.",
               NM="A red sun symbol on yellow.", NY="Two women beside a shield, with an eagle on a globe on top.", NC="An N, a star and a C on blue at the left.", ND="An eagle with a ribbon below it. The name is on the ribbon.", OH="The only one that is not a rectangle.",
               OK="A round shield with feathers on light blue.", OR="The name on top, 1859 at the bottom.", PA="Two black horses hold the shield.", RI="A golden anchor in a ring of stars.", SC="A palm tree and a crescent on blue.",
               SD="A round seal with sun rays on light blue, letters all around it.", TN="Three white stars in a blue disc on red.", TX="One white star on blue at the left, white above red.", UT="A beehive in front of white mountains.", VT="A pine and a cow on the shield, with a deer's head on top.",
               VA="A woman stands on a beaten king.", WA="Green, with the portrait of a president.", WV="White with a blue frame, a wreath around the arms.", WI="The name on top, 1848 at the bottom.", WY="A white bison.")


def extras(flags=False):
    """the capitals as a second layer, flags and their hints. The page gives the capitals the shapes of the states"""
    cut = lambda f, a: (lambda t: (t[:t.index(a) + len(a)], t[t.index(a) + len(a):].rstrip().rstrip(";")))(open(f, encoding="utf-8").read())
    F, X = f"{LEARN}/data/usa-states.js", f"{LEARN}/index/usa-states.js"; D = json.loads(cut(F, "window.LEARN_DATA = ")[1]); I = D["layers"]["state"]["items"]; assert set(US_FLAG) == set(I) and len(I) == 50
    for k, v in I.items(): v.update(img=f"img/usa-states/{k.lower()}.webp", fh=US_FLAG[k])
    D["layers"]["capital"] = dict(items={k: dict(n=v["city"][0], a=k, g=v["g"], city=v["city"], of=v["n"], hint=f"The biggest city of the state is {US_FIRST[k]}." if k in US_FIRST else "It is also the biggest city of the state.") for k, v in I.items()})
    q.write_js(F, "window.LEARN_DATA", D); head, x = cut(X, '["usa-states"] = '); x = json.loads(x)
    x["items"]["capital"] = [[k, v["city"][0], k, v["g"]] for k, v in I.items()]; open(X, "w", encoding="utf-8", newline="").write(head + json.dumps(x, ensure_ascii=False, separators=(",", ":")) + ";\n")
    if flags:
        import io, urllib.request; from PIL import Image; d = f"{LEARN}/img/usa-states"; os.makedirs(d, exist_ok=True)
        for k in I:
            im = Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request(f"https://flagcdn.com/w640/us-{k.lower()}.png", headers={"User-Agent": "Mozilla/5.0 learnable-maps"}), timeout=30).read())).convert("RGBA"); im.thumbnail((480, 480), Image.LANCZOS); im.save(f"{d}/{k.lower()}.webp", quality=88, method=6)
        print("flags", sum(os.path.getsize(f"{d}/{f}") for f in os.listdir(d)) // 1024, "KB")


def simplify(src, where, meters, out):
    """in Web Mercator, so that the detail is the same everywhere on the map; shared borders stay together"""
    exe = os.environ.get("MAPSHAPER") or "mapshaper"; src, out = src.replace("\\", "/"), out.replace("\\", "/")
    subprocess.run([exe, "-i", src, "snap", "-filter", where, "-proj", "webmercator", "-simplify", f"interval={meters}", "weighted", "keep-shapes", "-clean", "-proj", "wgs84", "-o", out, "format=geojson"], check=True, shell=os.name == "nt")
    return q.rd(out)["features"]


def parts(g, keep): return MultiPolygon([p for p in (g.geoms if hasattr(g, "geoms") else [g]) if keep(p)])
def capitals(src, country):
    f = [x["properties"] for x in q.rd(os.path.join(src, "ne_10m_populated_places_simple.geojson"))["features"]]
    return {p["adm1name"]: (" ".join(p["name"].split()), p["longitude"], p["latitude"]) for p in f if p["adm0name"] == country and p["featurecla"] == "Admin-1 capital"}
def find(src, name): return glob.glob(os.path.join(src, "**", name), recursive=True)[0]
def group(G): return {k: g for g, v in G.items() for k in v.split()}


def usa(src, work):
    """items without groups, base (Washington, D.C. as neutral land)"""
    F = simplify(find(src, "cb_2023_us_state_5m.shp"), "+STATEFP < 60", 1500, os.path.join(work, "us.json")); cap = capitals(src, "United States of America"); I = []; dc = None
    for f in F:
        k, n, g = f["properties"]["STUSPS"], f["properties"]["NAME"], q.shape(f["geometry"]).buffer(0)
        if k == "DC": dc = g; continue
        if k == "AK": g = MultiPolygon([translate(p, -360) if p.centroid.x > 0 else p for p in g.geoms]); g = parts(g, lambda p: p.centroid.x > -173.5 and p.area > .02)  # without the far Aleutians
        if k == "HI": g = parts(g, lambda p: p.centroid.x > -161)  # the eight main islands
        I.append(dict(key=k, n=n, a=k, geom=g, city=cap[n]))
    assert len(I) == 50; return sorted(I, key=lambda i: i["n"]), dict(land=dc)


def canada(src, work):
    F = simplify(find(src, "ne_10m_admin_1_states_provinces_lakes.shp"), 'adm0_a3 == "CAN"', 2600, os.path.join(work, "ca.json")); cap = capitals(src, "Canada"); I = []
    for f in F:
        k, n, g = f["properties"]["postal"], f["properties"]["name"], q.shape(f["geometry"]).buffer(0)
        c = cap[n]; g = g.intersection(box(-180, 0, 0, CA_CUT)); g = parts(g, lambda p: p.area > (.004 if k in ("PE", "NS", "NB") else .03))
        I.append(dict(key=k, n=n.replace("é", "e"), a=k, geom=g, city=(c[0].replace("é", "e"),) + c[1:]))
    assert len(I) == 13; return sorted(I, key=lambda i: i["n"])


def canada_write(key, layer, items, base=None):
    w = lambda fit=None: q.write(key, LEARN, CA_P, {layer: items}, base=base, fit=fit)
    b = [v["b"] for v in w()["layers"][layer]["items"].values()]; return w([min(x[0] for x in b), 0, max(x[2] for x in b), max(x[3] for x in b)])  # without the part above CA_TOP


if __name__ == "__main__":
    if sys.argv[1] == "extras": extras("flags" in sys.argv); sys.exit()
    src, work = sys.argv[1:3]
    I, base = usa(src, work); G = group(US_GROUPS)
    for i in I: i.update(g=G[i["key"]], more=[["Other cities", US_BIG[i["key"]]]])
    D = q.write("usa-states", LEARN, US_P, {"state": I}, place=US_PLACE, base=base); extras(); print("usa", D["fit"])
    I = canada(src, work); G = group(CA_GROUPS)
    for i in I:
        i["g"] = G[i["key"]]
        if i["key"] in CA_BIG: i["more"] = [["Other cities", CA_BIG[i["key"]]]]
    print("canada", canada_write("canada-provinces", "province", I)["fit"])
