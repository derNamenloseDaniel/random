"""Data for "Learnable States USA" (usa-states) and "Learnable Provinces Canada" (canada-provinces). north_america_signs.py uses the same shapes.

Reads, all public domain, unzipped into one folder:
  https://www2.census.gov/geo/tiger/GENZ2023/shp/cb_2023_us_state_5m.zip                                   US Census Bureau, cartographic boundary files 2023
  https://naciscdn.org/naturalearth/10m/cultural/ne_10m_admin_1_states_provinces_lakes.zip                  Natural Earth, provinces with the big lakes cut out
  https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_populated_places_simple.geojson   Natural Earth, capitals
Run: python north_america_states.py <folder with the unzipped files> <empty work folder>          needs shapely and mapshaper (env MAPSHAPER)
"""
import glob, os, subprocess, sys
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


def simplify(src, where, meters, out):
    """in Web Mercator, so that the detail is the same everywhere on the map; shared borders stay together"""
    exe = os.environ.get("MAPSHAPER") or "mapshaper"; src, out = src.replace("\\", "/"), out.replace("\\", "/")
    subprocess.run([exe, "-i", src, "snap", "-filter", where, "-proj", "webmercator", "-simplify", f"interval={metres}", "weighted", "keep-shapes", "-clean", "-proj", "wgs84", "-o", out, "format=geojson"], check=True, shell=os.name == "nt")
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
    src, work = sys.argv[1:3]
    I, base = usa(src, work); G = group(US_GROUPS)
    for i in I: i.update(g=G[i["key"]], more=[["Other cities", US_BIG[i["key"]]]])
    D = q.write("usa-states", LEARN, US_P, {"state": I}, place=US_PLACE, base=base); print("usa", D["fit"])
    I = canada(src, work); G = group(CA_GROUPS)
    for i in I:
        i["g"] = G[i["key"]]
        if i["key"] in CA_BIG: i["more"] = [["Other cities", CA_BIG[i["key"]]]]
    print("canada", canada_write("canada-provinces", "province", I)["fit"])
