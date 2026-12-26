"""Phone area codes of the USA: data of learnable-phone-codes-usa.html (usa-phone)

  pip install shapely scipy phonenumbers geonamescache zipcodes;  npm i us-atlas mapshaper
  MAPSHAPER=.../mapshaper python usa_phone.py <node_modules>/us-atlas <work dir> <learn dir>

Sources
  Codes in use and what belongs together: https://en.wikipedia.org/wiki/List_of_North_American_Numbering_Plan_area_codes, it cites the planning letters of NANPA. As of December 2026
  Town of every prefix: libphonenumber of Google, python package phonenumbers (Apache 2.0). It is made from the rate centers of NANPA
  Where the towns are: GeoNames, python package geonamescache (CC BY 4.0)
  Second opinion, ZIP code and area code: python package zipcodes (MIT). The two agree on 7,333 of 7,343 towns
  Counties and states: US Census Bureau (public domain), npm package us-atlas
A county belongs to the area most of its towns are in. Where at least a tenth is in another one, the county is cut between the towns.

AREAS: codes, the oldest first and the ones from 2022 on behind a slash | state | group on the page | towns, the best known first.
Codes behind the slash are named but never asked: they are too new to be on many signs."""
import collections, importlib, json, os, pkgutil, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

AREAS = """
206 | WA | nw | Seattle
253 | WA | nw | Tacoma, Kent, Federal Way
360 564 | WA | nw | Vancouver, Bellingham, Olympia
425 | WA | nw | Bellevue, Everett, Redmond
509 | WA | nw | Spokane, Yakima, Kennewick
503 971 | OR | nw | Portland, Salem, Beaverton
541 458 | OR | nw | Eugene, Bend, Medford
208 986 | ID | nw | Boise, Idaho Falls, Coeur d'Alene
406 | MT | nw | Billings, Missoula, Great Falls
307 | WY | nw | Cheyenne, Casper, Laramie
907 | AK | nw | Anchorage, Fairbanks, Juneau
808 | HI | nw | Honolulu, Hilo
415 628 | CA | can | San Francisco, San Rafael
510 341 | CA | can | Oakland, Berkeley, Fremont
650 | CA | can | San Mateo, Palo Alto, Daly City
408 669 | CA | can | San Jose, Sunnyvale, Gilroy
925 | CA | can | Concord, Livermore, Antioch
707 / 369 | CA | can | Santa Rosa, Napa, Eureka
916 279 | CA | can | Sacramento, Roseville, Folsom
209 / 350 | CA | can | Stockton, Modesto, Merced
530 / 837 | CA | can | Redding, Chico, South Lake Tahoe
831 | CA | can | Salinas, Santa Cruz, Monterey
213 323 / 738 | CA | cas | Los Angeles
310 424 | CA | cas | Santa Monica, Torrance, Compton
818 747 | CA | cas | Burbank, Glendale, San Fernando
626 | CA | cas | Pasadena, El Monte, West Covina
562 | CA | cas | Long Beach, Downey, Whittier
714 657 | CA | cas | Anaheim, Santa Ana, Huntington Beach
949 | CA | cas | Irvine, Mission Viejo, Newport Beach
619 858 | CA | cas | San Diego, Chula Vista, El Cajon
760 442 | CA | cas | Oceanside, Palm Springs, Barstow
951 | CA | cas | Riverside, Corona, Temecula
909 840 | CA | cas | San Bernardino, Ontario, Pomona
661 | CA | cas | Bakersfield, Lancaster, Santa Clarita
805 820 | CA | cas | Santa Barbara, Ventura, San Luis Obispo
559 / 357 | CA | cas | Fresno, Visalia, Madera
702 725 | NV | sw | Las Vegas, Henderson
775 | NV | sw | Reno, Carson City, Elko
801 385 | UT | sw | Salt Lake City, Provo, Ogden
435 | UT | sw | St. George, Logan, Moab
303 720 / 983 | CO | sw | Denver, Aurora, Boulder
719 | CO | sw | Colorado Springs, Pueblo, Alamosa
970 / 748 | CO | sw | Fort Collins, Grand Junction, Durango
602 480 623 | AZ | sw | Phoenix, Mesa, Scottsdale
520 | AZ | sw | Tucson, Casa Grande, Sierra Vista
928 | AZ | sw | Flagstaff, Yuma, Prescott
505 | NM | sw | Albuquerque, Santa Fe, Gallup
575 | NM | sw | Las Cruces, Roswell, Taos
214 972 469 945 | TX | tx | Dallas, Plano, Irving
817 682 | TX | tx | Fort Worth, Arlington
713 281 832 346 / 621 | TX | tx | Houston, Pasadena, Sugar Land
210 726 | TX | tx | San Antonio
512 737 | TX | tx | Austin, Round Rock, San Marcos
915 | TX | tx | El Paso
432 | TX | tx | Midland, Odessa, Fort Stockton
806 | TX | tx | Lubbock, Amarillo
325 | TX | tx | Abilene, San Angelo
940 | TX | tx | Wichita Falls, Denton
903 430 | TX | tx | Tyler, Longview, Sherman
254 | TX | tx | Waco, Killeen, Temple
936 | TX | tx | Conroe, Huntsville, Lufkin
409 | TX | tx | Beaumont, Galveston, Port Arthur
979 | TX | tx | College Station, Bryan, Lake Jackson
361 | TX | tx | Corpus Christi, Victoria
956 | TX | tx | Laredo, Brownsville, McAllen
830 | TX | tx | New Braunfels, Del Rio, Kerrville
701 | ND | pl | Fargo, Bismarck, Minot
605 | SD | pl | Sioux Falls, Rapid City, Pierre
402 531 | NE | pl | Omaha, Lincoln, Norfolk
308 | NE | pl | Grand Island, North Platte, Scottsbluff
316 | KS | pl | Wichita
620 | KS | pl | Dodge City, Garden City, Hutchinson
785 | KS | pl | Topeka, Lawrence, Hays
913 | KS | pl | Overland Park, Kansas City, Leavenworth
405 572 | OK | pl | Oklahoma City, Norman, Stillwater
918 539 | OK | pl | Tulsa, Muskogee, Bartlesville
580 | OK | pl | Lawton, Enid, Ardmore
314 / 557 | MO | pl | St. Louis
636 | MO | pl | St. Charles, O'Fallon, Chesterfield
573 / 235 | MO | pl | Columbia, Jefferson City, Cape Girardeau
417 | MO | pl | Springfield, Joplin, Branson
816 / 975 | MO | pl | Kansas City, St. Joseph, Independence
660 | MO | pl | Sedalia, Kirksville, Maryville
612 | MN | up | Minneapolis
651 | MN | up | St. Paul, Eagan, Red Wing
763 | MN | up | Brooklyn Park, Plymouth, Maple Grove
952 | MN | up | Bloomington, Eden Prairie, Burnsville
218 | MN | up | Duluth, Moorhead, Bemidji
320 | MN | up | St. Cloud, Willmar, Alexandria
507 / 924 | MN | up | Rochester, Mankato, Winona
515 | IA | up | Des Moines, Ames, Fort Dodge
319 | IA | up | Cedar Rapids, Iowa City, Waterloo
563 | IA | up | Davenport, Dubuque, Decorah
641 | IA | up | Mason City, Ottumwa, Marshalltown
712 | IA | up | Sioux City, Council Bluffs
414 | WI | up | Milwaukee
262 | WI | up | Kenosha, Racine, Waukesha
608 / 353 | WI | up | Madison, La Crosse, Janesville
920 / 274 | WI | up | Green Bay, Appleton, Oshkosh
715 534 | WI | up | Eau Claire, Wausau, Superior
312 773 872 | IL | il | Chicago
708 / 464 | IL | il | Cicero, Oak Lawn, Orland Park
847 224 | IL | il | Evanston, Waukegan, Elgin
630 331 | IL | il | Naperville, Aurora, Wheaton
815 779 | IL | il | Rockford, Joliet, Kankakee
217 447 | IL | il | Springfield, Champaign, Decatur
309 / 861 | IL | il | Peoria, Bloomington, Moline
618 / 730 | IL | il | Belleville, Carbondale, Alton
317 463 | IN | il | Indianapolis, Carmel
219 | IN | il | Gary, Hammond, Michigan City
574 | IN | il | South Bend, Elkhart, Warsaw
260 | IN | il | Fort Wayne, Huntington
765 | IN | il | Lafayette, Muncie, Kokomo
812 930 | IN | il | Evansville, Bloomington, Terre Haute
313 / 679 | MI | mo | Detroit, Dearborn
248 947 | MI | mo | Troy, Pontiac, Southfield
586 | MI | mo | Warren, Sterling Heights
734 | MI | mo | Ann Arbor, Livonia, Monroe
810 | MI | mo | Flint, Port Huron
517 | MI | mo | Lansing, Jackson
269 | MI | mo | Kalamazoo, Battle Creek
616 | MI | mo | Grand Rapids, Holland
231 | MI | mo | Muskegon, Traverse City, Petoskey
989 | MI | mo | Saginaw, Midland, Alpena
906 | MI | mo | Marquette, Sault Ste. Marie, Escanaba
216 | OH | mo | Cleveland
440 / 436 | OH | mo | Lorain, Elyria, Mentor
330 234 | OH | mo | Akron, Canton, Youngstown
419 567 | OH | mo | Toledo, Mansfield, Lima
614 380 | OH | mo | Columbus
740 220 | OH | mo | Newark, Zanesville, Athens
937 326 | OH | mo | Dayton, Springfield
513 / 283 | OH | mo | Cincinnati, Hamilton
501 | AR | la | Little Rock, Hot Springs, Conway
479 | AR | la | Fayetteville, Fort Smith, Rogers
870 / 327 | AR | la | Jonesboro, Pine Bluff, Texarkana
504 | LA | la | New Orleans, Metairie
985 | LA | la | Houma, Slidell, Hammond
225 | LA | la | Baton Rouge
337 | LA | la | Lafayette, Lake Charles
318 / 457 | LA | la | Shreveport, Monroe, Alexandria
601 769 | MS | la | Jackson, Hattiesburg, Meridian
662 / 471 | MS | la | Tupelo, Southaven, Greenville
228 | MS | la | Gulfport, Biloxi, Pascagoula
502 | KY | tn | Louisville, Frankfort
859 | KY | tn | Lexington, Covington
606 | KY | tn | Ashland, Pikeville, Somerset
270 364 | KY | tn | Bowling Green, Owensboro, Paducah
615 629 | TN | tn | Nashville, Murfreesboro
901 | TN | tn | Memphis
731 | TN | tn | Jackson, Dyersburg
931 | TN | tn | Clarksville, Cookeville, Columbia
865 | TN | tn | Knoxville, Sevierville
423 / 729 | TN | tn | Chattanooga, Johnson City, Kingsport
205 659 | AL | tn | Birmingham, Tuscaloosa
256 938 | AL | tn | Huntsville, Decatur, Gadsden
334 / 483 | AL | tn | Montgomery, Dothan, Auburn
251 | AL | tn | Mobile, Daphne
305 786 / 645 | FL | fl | Miami, Key West, Homestead
954 754 | FL | fl | Fort Lauderdale, Hollywood
561 / 728 | FL | fl | West Palm Beach, Boca Raton
772 | FL | fl | Port St. Lucie, Fort Pierce, Vero Beach
321 | FL | fl | Melbourne, Palm Bay, Titusville
407 689 | FL | fl | Orlando, Kissimmee, Sanford
386 | FL | fl | Daytona Beach, Deltona, Lake City
904 / 324 | FL | fl | Jacksonville, St. Augustine
352 | FL | fl | Gainesville, Ocala, Spring Hill
850 448 | FL | fl | Tallahassee, Pensacola, Panama City
727 | FL | fl | St. Petersburg, Clearwater
813 / 656 | FL | fl | Tampa, Brandon
863 | FL | fl | Lakeland, Winter Haven, Sebring
941 | FL | fl | Sarasota, Bradenton, Port Charlotte
239 | FL | fl | Fort Myers, Naples, Cape Coral
404 770 678 470 / 943 | GA | ca | Atlanta, Marietta, Gainesville
706 762 | GA | ca | Augusta, Columbus, Athens
478 | GA | ca | Macon, Warner Robins
229 | GA | ca | Albany, Valdosta
912 | GA | ca | Savannah, Brunswick, Statesboro
803 839 | SC | ca | Columbia, Rock Hill, Aiken
843 854 | SC | ca | Charleston, Myrtle Beach, Florence
864 / 821 | SC | ca | Greenville, Spartanburg, Anderson
704 980 | NC | ca | Charlotte, Gastonia, Concord
336 743 | NC | ca | Greensboro, Winston-Salem
919 984 | NC | ca | Raleigh, Durham, Goldsboro
252 | NC | ca | Greenville, Rocky Mount, Elizabeth City
910 / 472 | NC | ca | Fayetteville, Wilmington, Jacksonville
828 | NC | ca | Asheville, Hickory, Boone
703 571 | VA | va | Arlington, Alexandria, Reston
540 / 826 | VA | va | Roanoke, Harrisonburg, Winchester
276 | VA | va | Bristol, Martinsville, Galax
434 | VA | va | Lynchburg, Charlottesville, Danville
804 / 686 | VA | va | Richmond, Petersburg
757 / 948 | VA | va | Virginia Beach, Norfolk, Williamsburg
304 681 | WV | va | Charleston, Huntington, Morgantown
202 771 | DC | va | Washington
301 240 / 227 | MD | va | Frederick, Silver Spring, Waldorf
410 443 667 | MD | va | Baltimore, Annapolis, Ocean City
302 | DE | va | Wilmington, Dover, Newark
215 267 445 | PA | pn | Philadelphia
610 484 / 835 | PA | pn | Allentown, Reading, Bethlehem
717 223 | PA | pn | Harrisburg, Lancaster, Gettysburg
570 272 | PA | pn | Scranton, Wilkes-Barre, Williamsport
814 582 | PA | pn | Erie, Altoona, State College
412 724 878 | PA | pn | Pittsburgh, Butler, Uniontown
201 551 | NJ | pn | Jersey City, Hoboken, Hackensack
973 862 | NJ | pn | Newark, Paterson, Morristown
908 | NJ | pn | Elizabeth, Plainfield, Phillipsburg
732 848 | NJ | pn | Edison, New Brunswick, Toms River
609 640 | NJ | pn | Trenton, Atlantic City, Princeton
856 | NJ | pn | Camden, Cherry Hill, Vineland
212 646 332 | NY | ny | Manhattan
718 347 929 / 465 | NY | ny | Brooklyn, Queens, The Bronx, Staten Island
516 / 363 | NY | ny | Hempstead, Levittown, Hicksville
631 934 | NY | ny | Brentwood, Huntington, Montauk
914 | NY | ny | Yonkers, White Plains, New Rochelle
845 / 329 | NY | ny | Poughkeepsie, Newburgh, Kingston
518 838 | NY | ny | Albany, Schenectady, Plattsburgh
315 680 | NY | ny | Syracuse, Utica, Watertown
607 | NY | ny | Binghamton, Ithaca, Elmira
585 | NY | ny | Rochester, Batavia
716 / 624 | NY | ny | Buffalo, Niagara Falls, Jamestown
207 | ME | ne | Portland, Bangor, Augusta
603 | NH | ne | Manchester, Nashua, Concord
802 | VT | ne | Burlington, Rutland, Montpelier
401 | RI | ne | Providence, Newport
203 475 | CT | ne | Bridgeport, New Haven, Stamford
860 959 | CT | ne | Hartford, New London, Bristol
617 857 | MA | ne | Boston, Cambridge, Quincy
781 339 | MA | ne | Lynn, Waltham, Weymouth
978 351 | MA | ne | Lowell, Lawrence, Gloucester
508 774 | MA | ne | Worcester, New Bedford, Hyannis
413 | MA | ne | Springfield, Pittsfield, Amherst
"""
STATE = dict(l.split("=") for l in "AL=Alabama AK=Alaska AZ=Arizona AR=Arkansas CA=California CO=Colorado CT=Connecticut DE=Delaware DC=Washington_DC FL=Florida GA=Georgia HI=Hawaii ID=Idaho IL=Illinois IN=Indiana IA=Iowa KS=Kansas KY=Kentucky LA=Louisiana ME=Maine MD=Maryland MA=Massachusetts MI=Michigan MN=Minnesota MS=Mississippi MO=Missouri MT=Montana NE=Nebraska NV=Nevada NH=New_Hampshire NJ=New_Jersey NM=New_Mexico NY=New_York NC=North_Carolina ND=North_Dakota OH=Ohio OK=Oklahoma OR=Oregon PA=Pennsylvania RI=Rhode_Island SC=South_Carolina SD=South_Dakota TN=Tennessee TX=Texas UT=Utah VT=Vermont VA=Virginia WA=Washington WV=West_Virginia WI=Wisconsin WY=Wyoming".split())
STATE = {k: v.replace("_", " ") for k, v in STATE.items()}
FIPS = dict(zip("AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY".split(), "01 02 04 05 06 08 09 10 11 12 13 15 16 17 18 19 20 21 22 23 24 25 26 27 28 29 30 31 32 33 34 35 36 37 38 39 40 41 42 44 45 46 47 48 49 50 51 53 54 55 56".split()))
TOTAL = 372  # geographic codes in service in the 50 states and Washington, December 2026. 917 is the one that is not in the list: all of New York City
ONE = {"36061": "212", "36005": "718", "36047": "718", "36081": "718", "36085": "718", "12009": "321", "35013": "575"}  # counties that lie in one area for sure: New York City, Brevard around Melbourne, Doña Ana around Las Cruces


def areas():
    o = []
    for l in AREAS.strip().splitlines():
        c, st, g, n = [t.strip() for t in l.split("|")]; a, _, b = c.partition("/"); o.append(dict(key=a.split()[0], codes=a.split(), new=b.split(), st=st, g=g, n=n))
    al = [c for a in o for c in a["codes"] + a["new"]]; assert len(al) == len(set(al)) == TOTAL - 1, len(set(al)); return o


def topo(path, name):
    """the shapes of a TopoJSON file, lon/lat"""
    from shapely.geometry import shape
    T = json.load(open(path)); (sx, sy), (tx, ty) = T["transform"]["scale"], T["transform"]["translate"]; arcs = []
    for a in T["arcs"]:
        x = y = 0; o = []
        for dx, dy in a: x += dx; y += dy; o.append((x * sx + tx, y * sy + ty))
        arcs.append(o)
    def ring(r):
        o = []
        for i in r: p = arcs[i] if i >= 0 else arcs[~i][::-1]; o += p[1:] if o else p
        return o
    for g in T["objects"][name]["geometries"]:
        ps = [[ring(r) for r in p] for p in (g["arcs"] if g["type"] == "MultiPolygon" else [g["arcs"]])]
        yield g["id"], g["properties"]["name"], shape(dict(type="MultiPolygon", coordinates=[[r for r in p if len(r) > 3] for p in ps if len(p[0]) > 3])).buffer(0)


fold = lambda s: re.sub(r"[^a-z]", "", re.sub(r"\bfls\b", "falls", re.sub(r"\bhts\b", "heights", re.sub(r"\bbch\b", "beach", re.sub(r"\bvly\b", "valley", s.lower().replace("saint", "st").replace("mount", "mt").replace("fort", "ft"))))))


def towns():
    """{(town, state): (lon, lat, people)}"""
    import geonamescache, zipcodes
    P = {}
    for c in sorted((c for c in geonamescache.GeonamesCache(min_city_population=500).get_cities().values() if c["countrycode"] == "US"), key=lambda c: c["population"]): P[fold(c["name"]), c["admin1code"]] = (c["longitude"], c["latitude"], c["population"])
    for z in zipcodes.list_all():
        if z["zip_code_type"] == "STANDARD" and z["lat"]: P.setdefault((fold(z["city"]), z["state"]), (float(z["long"]), float(z["lat"]), 0))
    return P


def seeds(A, T):
    """points with a known area: [lon, lat, area, weight]"""
    import phonenumbers.geodata as gd, zipcodes
    of = {c: i for i, a in enumerate(A) for c in a["codes"] + a["new"]}; W = collections.defaultdict(collections.Counter); S = []
    for m in pkgutil.iter_modules(gd.__path__):
        if not m.name.startswith("data"): continue
        for k, v in importlib.import_module("phonenumbers.geodata." + m.name).data.items():
            if len(k) >= 7 and k[1:4] in of and k[0] == "1" and ", " in v.get("en", ""):
                n, s = v["en"].rsplit(", ", 1)
                if A[of[k[1:4]]]["st"] == s: W[fold(n.split(", ")[-1]), s][of[k[1:4]]] += 1
    for k, v in W.items():
        v = {a: n for a, n in v.items() if n >= .12 * sum(v.values())}
        if k in T and len(v) == 1: S.append([*T[k][:2], next(iter(v)), 1.5])
    for z in zipcodes.list_all():
        a = {of[c] for c in z["area_codes"] if c in of and A[of[c]]["st"] == z["state"]}
        if z["active"] and z["lat"] and len(a) == 1: S.append([float(z["long"]), float(z["lat"]), a.pop(), 1])
    return S


# the first two steps of the page ask some of the same areas: {layer: {group: codes}}
STEPS = {"state": {"one":"907 808 208 406 307 701 605 304 202 302 401 603 802 207", "two":"702 775 801 435 503 541 505 575 402 308 203 860 301 410", "three":"602 520 928 303 719 970 405 918 580 501 479 870 601 228 662 803 843 864"},
         "city": {"west":"206 503 415 408 916 559 213 619 702 602 801 303 505", "south":"214 817 713 210 512 915 405 918 504 901 615", "middle":"612 414 312 317 313 216 614 513 314 816 402 502", "east":"404 704 919 904 407 813 305 757 804 202 410 215 412 212 718 716 617"}}
CITY = {"757": "Virginia Beach, Norfolk", "718": "Brooklyn, Queens"}

def shapes(atlas, A, T):
    """one shape for each area"""
    import numpy as np
    from scipy.spatial import cKDTree
    from shapely.geometry import MultiPoint, Point, box
    from shapely.ops import unary_union, voronoi_diagram
    from shapely.strtree import STRtree
    S = seeds(A, T); xy = np.array([s[:2] for s in S]); nb = cKDTree(xy).query(xy, k=10)[1]
    S = [s for s, n in zip(S, nb) if sum(S[j][2] == s[2] for j in n[1:]) >= 2]  # a point among strangers is a mistake
    pts = [Point(s[:2]) for s in S]; tree = STRtree(pts); state = {v: k for k, v in FIPS.items()}; at = {a["key"]: i for i, a in enumerate(A)}; out = collections.defaultdict(list); cut = 0
    for fid, _, geom in topo(os.path.join(atlas, "counties-10m.json"), "counties"):
        st = state.get(fid[:2])
        if not st or geom.is_empty: continue
        if st == "AK": geom = geom.intersection(box(-180, 50, 0, 72))  # without the islands beyond 180 degrees
        if fid in ONE: out[at[ONE[fid]]].append(geom); continue
        ix = [i for i in tree.query(geom, predicate="intersects") if A[S[i][2]]["st"] == st and S[i][2] != at["212"]]; c = collections.Counter()
        for i in ix: c[S[i][2]] += S[i][3]
        if not c: p = geom.representative_point(); c[min((s for s in S if A[s[2]]["st"] == st), key=lambda s: (s[0] - p.x) ** 2 + (s[1] - p.y) ** 2)[2]] = 1
        keep = {k for k, v in c.items() if v >= .1 * sum(c.values()) and v >= 2 or v >= 5}; at_ = {}
        for i in ix:
            if S[i][2] in keep: at_.setdefault((round(S[i][0], 4), round(S[i][1], 4)), collections.Counter())[S[i][2]] += S[i][3]
        lab = [v.most_common(1)[0][0] for v in at_.values()]
        if len(set(lab)) < 2: out[c.most_common(1)[0][0]].append(geom); continue
        cut += 1; P = [Point(k) for k in at_]; t = STRtree(P)
        for cell in voronoi_diagram(MultiPoint(P), envelope=geom.envelope.buffer(.5)).geoms: out[lab[t.query(cell, predicate="intersects")[0]]].append(cell.intersection(geom))
    print("counties cut in two or more:", cut); G = [unary_union(out[i]).buffer(0) for i in range(len(A))]
    # crumbs of a cut county go to the area around them
    for i, g in enumerate(G):
        ps = sorted(getattr(g, "geoms", [g]), key=lambda p: -p.area)
        for p in ps[1:]:
            if p.area > .03 * ps[0].area and p.area > .004: continue
            j = max((j for j in range(len(G)) if j != i and A[j]["st"] == A[i]["st"]), key=lambda j: G[j].boundary.intersection(p.boundary.buffer(1e-6)).length, default=None)
            if j is not None and G[j].boundary.intersection(p.boundary.buffer(1e-6)).length > .4 * p.exterior.length: G[i] = G[i].difference(p); G[j] = unary_union([G[j], p.buffer(1e-7)])
    return G


if __name__ == "__main__":
    import north_america_states as na, quizlib as q
    from shapely.geometry import MultiLineString, Point, mapping, shape
    from shapely.ops import unary_union
    atlas, work, learn = sys.argv[1:4]; A = areas(); T = towns(); G = shapes(atlas, A, T); src = os.path.join(work, "areas.geojson")
    json.dump(dict(type="FeatureCollection", features=[dict(type="Feature", properties=dict(id=a["key"]), geometry=mapping(g)) for a, g in zip(A, G)]), open(src, "w"))
    S = {f["properties"]["id"]: shape(f["geometry"]).buffer(0) for f in q.simplify(src, "45%", work)["features"]}
    items = []; place = {k: na.US_PLACE[s] for k, s in (("907", "AK"), ("808", "HI"))}; HAND = {"Tri-Cities": 0, "Manhattan": (-73.97, 40.78, 1694), "The Bronx": (-73.87, 40.85, 1472), "Hyannis": (-70.29, 41.65, 15)}
    where = lambda t, st: HAND.get(t) or T.get((fold(t), st)) or T.get((fold(t.replace("St.", "Saint")), st))
    for a, g in zip(A, G):
        for t in a["n"].split(", "):
            w = where(t, a["st"]); assert w, f"{t}, {a['st']}: where is it?"; d = g.distance(Point(w[:2])); (d > .02) and print("CHECK", a["key"], t, "lies outside,", round(d, 2))
        x, y = where(a["n"].split(", ")[0], a["st"])[:2]; also = a["codes"][1:] + a["new"]
        items.append(dict(key=a["key"], n=STATE[a["st"]] if a["key"] == "202" else a["n"], a=a["key"], g=a["g"], geom=S[a["key"]], city=(a["n"].split(", ")[0], x, y), more=[["State", STATE[a["st"]]]] + ([["Same area", ", ".join(also)]] if also else [])))
    st = {s: unary_union([S[a["key"]].buffer(1e-6) for a in A if a["st"] == s]) for s in STATE}; inner = []
    ks = [s for s in STATE if s not in ("AK", "HI")]
    for i, s in enumerate(ks):
        for r in ks[i + 1:]:
            if st[s].distance(st[r]) < 1e-4: l = st[s].boundary.intersection(st[r].buffer(2e-5)); inner += [p for p in getattr(l, "geoms", [l]) if p.geom_type == "LineString"]
    from shapely.ops import linemerge
    lines = linemerge(inner) if inner else None
    base = dict(lines=lines, states=[(STATE[s], s, st[s]) for s in ks if s != "DC"])
    D = q.write("usa-phone", learn, na.US_P, {"all": items}, place=place, base=base)
    for i, a in zip(items, A): D["layers"]["all"]["items"][a["key"]]["q"] = a["codes"]
    B = {a["key"]: a for a in A}; name = lambda l, g, k: STATE[B[k]["st"]] if g == "one" else B[k]["n"] if l == "state" else CITY.get(k) or B[k]["n"].split(", ")[0]
    D["steps"] = {l: {g: {k: name(l, g, k) for k in ks.split()} for g, ks in o.items()} for l, o in STEPS.items()}
    q.write_js(os.path.join(learn, "data", "usa-phone.js"), "window.LEARN_DATA", D)
    f = os.path.join(learn, "index", "usa-phone.js"); t = open(f, encoding="utf-8").read(); h, ix = t.split(" = ", 1); ix = json.loads(ix.rstrip().rstrip(";"))
    ix["items"]["all"] = [[*r[:4], "", " ".join(a["codes"][1:] + a["new"])] if len(a["codes"] + a["new"]) > 1 else r for r, a in zip(ix["items"]["all"], A)]; ix["items"].update({l: [[k, n, k, g] for g, ks in o.items() for k, n in ks.items()] for l, o in D["steps"].items()}); q.write_js(f, h, ix)  # the other codes of an area, for the search of the overview
