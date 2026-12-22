"""Interstates and US highways of the lower 48 states: learn/data/usa-highways.js and learn/index/usa-highways.js

    python usa_highways.py fetch WORK                       # downloads the sources, about 15 minutes, 200 MB
    MAPSHAPER=mapshaper python usa_highways.py build WORK   # finds the roads and writes the files, about 5 minutes

Reads (all public domain):
  National Highway Planning Network, FHWA / BTS (NTAD): every link with up to three route numbers
    https://services.arcgis.com/xOi1kZaI0eWDREZv/arcgis/rest/services/NTAD_National_Highway_Planning_Network/FeatureServer/0
  National Highway System, FHWA / BTS (NTAD): the newer Interstates
    https://services.arcgis.com/xOi1kZaI0eWDREZv/arcgis/rest/services/NTAD_National_Highway_System/FeatureServer/0
  Natural Earth 10m states (without lakes) and populated places
    https://github.com/nvkelso/natural-earth-vector

A road is the shortest way between its two ends along the links that carry its number. Where the number is missing (more than three
roads on one link, a gap in the data) the way follows other highways. So there are no stray pieces and no double lines for the two directions."""
import json, math, os, re, subprocess, sys, time, urllib.parse, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
import numpy as np
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components, dijkstra
from scipy.spatial import cKDTree
from shapely.geometry import LineString, MultiLineString, Point, shape

UA = {"User-Agent": "map-data-script/1.0"}
SVC = "https://services.arcgis.com/xOi1kZaI0eWDREZv/arcgis/rest/services/"
NE = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/"
TOL = .12  # simplification in map units

# number | group | from | to        odd: south to north, even: west to east.  " / " = second stretch
IS = """
2|ews|La Joya, TX|Harlingen, TX
4|ews|Tampa, FL|Daytona Beach, FL
5|nsw|San Diego, CA|Blaine, WA
8|ews|San Diego, CA|Casa Grande, AZ
10|ews|Santa Monica, CA|Jacksonville, FL
11|nsw|Boulder City, NV|Las Vegas, NV
12|ews|Baton Rouge, LA|Slidell, LA
15|nsw|San Diego, CA|Sweetgrass, MT
16|ews|Macon, GA|Savannah, GA
17|nsw|Phoenix, AZ|Flagstaff, AZ
19|nsw|Nogales, AZ|Tucson, AZ
20|ews|Kent, TX|Florence, SC
22|ews|Byhalia, MS|Birmingham, AL
24|ews|Marion, IL|Chattanooga, TN
25|nsw|Las Cruces, NM|Buffalo, WY
26|ews|Kingsport, TN|Charleston, SC
27|nsw|Lubbock, TX|Amarillo, TX
29|nsw|Kansas City, MO|Pembina, ND
30|ews|Fort Worth, TX|North Little Rock, AR
35|nsw|Laredo, TX|Duluth, MN
37|nsw|Corpus Christi, TX|San Antonio, TX
39|nsm|Normal, IL|Wausau, WI
40|ews|Barstow, CA|Wilmington, NC
41|nsm|Russell, IL|Green Bay, WI
43|nsm|Beloit, WI|Green Bay, WI
44|ews|Wichita Falls, TX|St. Louis, MO
45|nsm|Galveston, TX|Dallas, TX
49|nsm|Lafayette, LA / Alma, AR|Texarkana, AR / Kansas City, MO
55|nsm|LaPlace, LA|Chicago, IL
57|nsm|Sikeston, MO / North Little Rock, AR|Chicago, IL / Walnut Ridge, AR
59|nsm|Slidell, LA|Wildwood, GA
64|ewn|Wentzville, MO|Chesapeake, VA
65|nsm|Mobile, AL|Gary, IN
66|ewn|Middletown, VA|Washington, DC
68|ewn|Morgantown, WV|Hancock, MD
69|nsm|Evansville, IN|Port Huron, MI
70|ewn|Cove Fort, UT|Baltimore, MD
71|nse|Louisville, KY|Cleveland, OH
72|ewn|Hannibal, MO|Champaign, IL
73|nse|Rockingham, NC|Greensboro, NC
74|ewn|Davenport, IA|Cincinnati, OH
75|nse|Miami Lakes, FL|Sault Ste. Marie, MI
76|ewn|Denver, CO / Akron, OH|Big Springs, NE / Camden, NJ
77|nse|Columbia, SC|Cleveland, OH
78|ewn|Lebanon, PA|New York, NY
79|nse|Charleston, WV|Erie, PA
80|ewn|San Francisco, CA|Teaneck, NJ
81|nse|Dandridge, TN|Wellesley Island, NY
82|ewn|Ellensburg, WA|Hermiston, OR
83|nse|Baltimore, MD|Harrisburg, PA
84|ewn|Portland, OR / Scranton, PA|Echo, UT / Sturbridge, MA
85|nse|Montgomery, AL|Petersburg, VA
86|ewn|Declo, ID / Erie, PA|Pocatello, ID / Binghamton, NY
87|nse|New York, NY / Raleigh, NC|Champlain, NY / Wendell, NC
88|ewn|Moline, IL / Binghamton, NY|Chicago, IL / Schenectady, NY
89|nse|Concord, NH|Highgate, VT
90|ewn|Seattle, WA|Boston, MA
91|nse|New Haven, CT|Derby Line, VT
93|nse|Canton, MA|St. Johnsbury, VT
94|ewn|Billings, MT|Port Huron, MI
95|nse|Miami, FL|Houlton, ME
96|ewn|Muskegon, MI|Detroit, MI
99|nse|Bedford, PA / Williamsport, PA|Bellefonte, PA / Corning, NY
"""
US = """
1|nse|Key West, FL|Fort Kent, ME
2|ewn|Everett, WA / Rouses Point, NY|St. Ignace, MI / Houlton, ME
3|nse|Cambridge, MA|Pittsburg, NH
4|ewn|East Greenbush, NY|Portsmouth, NH
5|nse|New Haven, CT|Derby Line, VT
6|ewn|Bishop, CA|Provincetown, MA
7|nse|Norwalk, CT|Highgate Springs, VT
8|ewn|Forest Lake, MN|Norway, MI
9|nse|Laurel, DE|Champlain, NY
10|ewn|West Fargo, ND|Bay City, MI
11|nse|New Orleans, LA|Rouses Point, NY
12|ewn|Aberdeen, WA|Detroit, MI
13|nse|Fayetteville, NC|Morrisville, PA
14|ewn|Yellowstone, WY|Chicago, IL
15|nse|Walterboro, SC|Painted Post, NY
16|ewn|Yellowstone, WY|Rapid City, SD
17|nse|Punta Gorda, FL|Winchester, VA
18|ewn|Orin, WY|Milwaukee, WI
19|nse|Bradenton, FL|Erie, PA
20|ewn|Newport, OR|Boston, MA
21|nse|Hunting Island, SC|Wytheville, VA
22|ewn|Cincinnati, OH|Newark, NJ
23|nse|Jacksonville, FL|Mackinaw City, MI
24|ewn|Minturn, CO|Clarkston, MI
25|nse|Brunswick, GA|Covington, KY
26|ewn|Seaside, OR|Ogallala, NE
27|nse|Miami, FL|Fort Wayne, IN
29|nse|Pensacola, FL|Ellicott City, MD
30|ewn|Astoria, OR|Atlantic City, NJ
31|nsm|Spanish Fort, AL|Mackinaw City, MI
33|nsm|Richmond, VA|Elkhart, IN
34|ewn|Granby, CO|Berwyn, IL
35|nsm|Teays Valley, WV|Michigan City, IN
36|ewn|Estes Park, CO|Uhrichsville, OH
40|ewm|Park City, UT|Atlantic City, NJ
41|nsm|Miami Beach, FL|Copper Harbor, MI
42|ewm|Louisville, KY|Cleveland, OH
43|nsm|Mobile, AL|Columbia, TN
44|ewm|Kerhonkson, NY|Plymouth, MA
45|nsm|Mobile, AL|Ontonagon, MI
49|nsm|Gulfport, MS|Piggott, AR
50|ewm|West Sacramento, CA|Ocean City, MD
51|nsm|LaPlace, LA|Hurley, WI
52|ewm|Portal, ND|Charleston, SC
53|nsm|La Crosse, WI|International Falls, MN
54|ewm|El Paso, TX|Griggsville, IL
56|ewm|Springer, NM|Kansas City, MO
58|ewm|Cumberland Gap, TN|Virginia Beach, VA
59|nsm|Laredo, TX|Lancaster, MN
60|ewm|Brenda, AZ|Virginia Beach, VA
61|nsm|New Orleans, LA|Wyoming, MN
62|ewm|El Paso, TX|Niagara Falls, NY
63|nsm|Ruston, LA|Ashland, WI
64|ewm|Teec Nos Pos, AZ|Nags Head, NC
65|nsm|Clayton, LA|Albert Lea, MN
67|nsm|Presidio, TX|Sabula, IA
68|ews|Paducah, KY|Findlay, OH
69|nsm|Port Arthur, TX|Albert Lea, MN
70|ews|Globe, AZ|Atlantic, NC
71|nsm|Krotz Springs, LA|International Falls, MN
72|ews|Memphis, TN|Chattanooga, TN
74|ews|Chattanooga, TN|Wrightsville Beach, NC
75|nsw|Dallas, TX|Noyes, MN
76|ews|Chattanooga, TN|Wrightsville Beach, NC
77|nsw|Brownsville, TX|Sioux City, IA
78|ews|Swifton, AR|Charleston, SC
79|nsw|Round Rock, TX|Russellville, KY
80|ews|Dallas, TX|Tybee Island, GA
81|nsw|Fort Worth, TX|Pembina, ND
82|ews|Alamogordo, NM|Brunswick, GA
83|nsw|Brownsville, TX|Westhope, ND
84|ews|Pagosa Springs, CO|Midway, GA
85|nsw|El Paso, TX|Fortuna, ND
87|nsw|Port Lavaca, TX|Havre, MT
89|nsw|Flagstaff, AZ|Babb, MT
90|ews|Van Horn, TX|Jacksonville Beach, FL
93|nsw|Wickenburg, AZ|Eureka, MT
95|nsw|San Luis, AZ|Eastport, ID
97|nsw|Weed, CA|Oroville, WA
98|ews|Bude, MS|Palm Beach, FL
101|nsw|Los Angeles, CA|Olympia, WA
"""
ALSO = {("is", "69"): "Short pieces in Houston, the Rio Grande Valley, Memphis and western Kentucky", ("is", "74"): "Pieces in North Carolina"}

# Roads that are not just "the longest way with this number": stretches as points (lon, lat), start, places on the way, end.
PARTS = {
    ("is", "11"): [[(-114.74, 36.01), (-115.14, 36.17), (-115.31, 36.38)]],
    ("is", "49"): [[(-92.01, 30.26), (-94.04, 33.47)], [(-94.2, 35.49), (-94.54, 38.94)]],
    ("is", "57"): [[(-89.54, 36.87), (-87.62, 41.72)], [(-92.22, 34.79), (-91.62, 35.27), (-90.96, 36.05)]],
    ("is", "69"): [[(-87.54, 37.93), (-86.92, 39.0), (-82.42, 43.0)], [(-95.81, 29.55), (-95.14, 30.27)], [(-90.29, 34.85), (-90.02, 35.0), (-90.02, 35.2)],
                   [(-88.88, 36.5), (-88.32, 37.02), (-87.56, 37.78)], [(-97.48, 25.89), (-97.78, 26.53)], [(-97.84, 27.55), (-97.62, 27.87)], [(-98.17, 26.19), (-98.15, 26.4)]],
    ("is", "74"): [[(-90.53, 41.6), (-84.6, 39.2)], [(-80.76, 36.56), (-80.62, 36.45)], [(-80.28, 36.24), (-79.77, 35.0)], [(-79.34, 34.75), (-79.05, 34.58)]],
    ("is", "76"): [[(-105.08, 39.79), (-102.16, 41.03)], [(-81.9, 41.03), (-75.1, 39.87)]],
    ("is", "84"): [[(-122.67, 45.53), (-111.43, 40.97)], [(-75.61, 41.42), (-72.06, 42.13)]],
    ("is", "86"): [[(-113.52, 42.57), (-112.44, 42.91)], [(-79.8, 42.17), (-76.55, 42.0), (-76.05, 42.09)]],
    ("is", "87"): [[(-73.92, 40.8), (-73.45, 45.01)], [(-78.57, 35.77), (-78.38, 35.8)]],
    ("is", "88"): [[(-90.34, 41.54), (-87.93, 41.85)], [(-75.9, 42.16), (-74.02, 42.79)]],
    ("is", "99"): [[(-78.52, 40.05), (-77.72, 40.93)], [(-77.0, 41.24), (-77.1, 42.16)]],
    ("us", "2"): [[(-122.19, 47.98), (-117.4, 47.66), (-116.55, 48.27), (-116.32, 48.69), (-115.55, 48.39), (-84.72, 45.87)], [(-73.37, 45.0), (-73.21, 44.48), (-67.8, 46.13)]],
    ("us", "3"): [[(-71.1, 42.37), (-71.54, 43.21), (-71.47, 43.53), (-71.69, 43.76), (-71.2, 45.25)]],
    ("us", "4"): [[(-73.7, 42.61), (-73.67, 42.82), (-70.8, 43.09)]],
    ("us", "9"): [[(-75.57, 38.55), (-75.12, 38.78)], [(-74.96, 38.97), (-73.45, 44.98)]],  # ferry
    ("us", "10"): [[(-96.9, 46.87), (-87.66, 44.09)], [(-86.45, 43.95), (-83.95, 43.6)]],  # ferry
    ("us", "13"): [[(-78.8, 35.12), (-74.83, 40.18)]],
    ("us", "14"): [[(-110.0, 44.49), (-87.66, 41.99)]],
    ("us", "16"): [[(-110.0, 44.49), (-103.23, 44.08)]],
    ("us", "20"): [[(-124.05, 44.64), (-111.1, 44.66)], [(-110.0, 44.49), (-108.06, 44.49), (-107.96, 44.02), (-108.21, 43.65), (-106.32, 42.85), (-71.11, 42.35)]],
    ("us", "25"): [[(-81.48, 31.15), (-84.51, 39.09)]],
    ("us", "26"): [[(-123.92, 45.97), (-101.72, 41.11)]],
    ("us", "27"): [[(-80.26, 25.81), (-85.07, 41.1)]],
    ("us", "33"): [[(-77.45, 37.55), (-85.97, 41.65)]],
    ("us", "60"): [[(-114.01, 33.66), (-106.84, 34.42), (-106.24, 34.52), (-105.21, 34.6), (-104.24, 34.47), (-75.98, 36.86)]],
    ("us", "61"): [[(-90.08, 29.96), (-93.0, 45.33)]],
    ("us", "62"): [[(-106.48, 31.75), (-83.84, 38.75), (-83.61, 39.2), (-83.46, 39.52), (-79.06, 43.09)]],
    ("us", "63"): [[(-92.64, 32.52), (-92.64, 33.21), (-92.0, 34.2), (-91.55, 34.5), (-91.58, 34.8), (-91.19, 34.91), (-90.72, 35.8), (-90.97, 36.05), (-91.05, 46.54)]],
    ("us", "64"): [[(-109.09, 36.92), (-88.99, 35.26), (-88.59, 35.17), (-88.25, 35.22), (-87.33, 35.24), (-75.6, 35.91)]],
    ("us", "72"): [[(-90.05, 35.14), (-85.31, 35.03)]],
    ("us", "74"): [[(-85.31, 35.03), (-84.32, 35.02), (-77.8, 34.21)]],
    ("us", "78"): [[(-91.13, 35.82), (-90.7, 35.82), (-90.3, 35.38), (-90.05, 35.14), (-79.94, 32.79)]],
    ("us", "80"): [[(-96.65, 32.8), (-80.85, 31.99)]],
    ("us", "81"): [[(-97.32, 32.77), (-97.24, 49.0)]],
    ("us", "89"): [[(-111.6, 35.21), (-110.67, 44.13)], [(-110.7, 45.03), (-113.38, 49.0)]],
    ("us", "101"): [[(-118.22, 34.03), (-123.43, 48.12), (-122.88, 47.82), (-122.93, 47.03)]],
    ("us", "98"): [[(-90.85, 31.46), (-80.04, 26.68)]],
}
# Other numbers a road shares, where its own number is not in the data (newer than the network or left out)
EXTRA = {("is", "11"): ["I515", "U95"], ("is", "57"): ["U67"], ("is", "69"): ["U59", "U77", "U281", "I164", "I55", "I240", "I24"], ("is", "74"): ["U52", "U74", "I73", "U311", "U220"],
         ("is", "87"): ["I495", "U64"], ("is", "99"): ["U15", "U220"], ("us", "63"): ["U79", "I40", "U49", "U412", "U62"], ("us", "78"): ["I555", "I55", "U63", "I22"]}
# E and W branches belong to the main number: where they part, places on the way, where they meet again
BRANCH = {
    ("is", "35"): {"35E": [(-97.09, 32.06), (-96.82, 32.8), (-97.17, 33.21)], "35W": [(-97.09, 32.06), (-97.32, 32.75), (-97.17, 33.21)], "35E ": [(-93.28, 44.74), (-93.09, 44.95), (-93.03, 45.22)], "35W ": [(-93.28, 44.74), (-93.25, 44.97), (-93.03, 45.22)]},
    ("us", "11"): {"11W": [(-83.92, 35.97), (-83.0, 36.41), (-82.56, 36.54), (-82.18, 36.6)], "11E": [(-83.92, 35.97), (-83.29, 36.21), (-82.83, 36.16), (-82.35, 36.31), (-82.18, 36.6)]},
    ("us", "19"): {"19W": [(-82.39, 35.91), (-82.42, 36.14), (-82.35, 36.31), (-82.26, 36.47)], "19E": [(-82.39, 35.91), (-82.06, 35.91), (-82.21, 36.35), (-82.26, 36.47)]},
    ("us", "25"): {"25W": [(-83.19, 35.97), (-83.92, 35.97), (-84.15, 36.22), (-84.16, 36.74), (-84.1, 36.95)], "25E": [(-83.19, 35.97), (-83.29, 36.21), (-83.72, 36.61), (-84.1, 36.95)]},
    ("us", "31"): {"31W": [(-86.78, 36.17), (-86.44, 36.99), (-85.86, 37.69), (-85.76, 38.25)], "31E": [(-86.78, 36.17), (-86.45, 36.39), (-85.91, 37.0), (-85.47, 37.81), (-85.76, 38.25)]},
    ("us", "45"): {"45W": [(-88.83, 35.76), (-88.91, 35.82), (-89.05, 36.42), (-88.87, 36.49)], "45E": [(-88.83, 35.76), (-88.76, 35.92), (-88.85, 36.34), (-88.87, 36.49)]},
    ("us", "49"): {"49W": [(-90.41, 32.86), (-90.65, 33.45), (-90.43, 34.01)], "49E": [(-90.41, 32.86), (-90.19, 33.52), (-90.43, 34.01)]},
}

CITIES = """Seattle WA|Spokane WA|Portland OR|Boise ID|Sacramento CA|San Francisco CA|Fresno CA|Los Angeles CA|San Diego CA|Reno NV|Las Vegas NV|Phoenix AZ|Tucson AZ|Flagstaff AZ|Salt Lake City UT|Missoula MT|Billings MT|Denver CO|Cheyenne WY|Albuquerque NM|El Paso TX|Amarillo TX|San Antonio TX|Laredo TX|Houston TX|Dallas TX|Oklahoma City OK|Wichita KS|Kansas City MO|Omaha NE|Sioux Falls SD|Rapid City SD|Fargo ND|Bismarck ND|Minneapolis MN|Duluth MN|Des Moines IA|St. Louis MO|Little Rock AR|Shreveport LA|New Orleans LA|Jackson MS|Memphis TN|Nashville TN|Birmingham AL|Mobile AL|Atlanta GA|Louisville KY|Indianapolis IN|Chicago IL|Milwaukee WI|Detroit MI|Cleveland OH|Columbus OH|Pittsburgh PA|Buffalo NY|New York NY|Philadelphia PA|Washington DC|Boston MA|Albany NY|Portland ME|Richmond VA|Charlotte NC|Savannah GA|Jacksonville FL|Orlando FL|Tampa FL|Miami FL"""
AT = {"MI": (-84.9, 43.6), "FL": (-81.6, 28.0), "LA": (-92.5, 31.0), "ID": (-114.6, 43.7), "MD": (-76.9, 39.55)}  # places for state names where the middle of the shape is bad


# towns on the way, by hand where the biggest ones are not the best ones. All others: towns()
VIA = {"is": """10|Phoenix, El Paso, Houston, New Orleans
11|Henderson
12|Hammond, Covington
16|Dublin
17|Camp Verde
19|Green Valley
27|Plainview
35|San Antonio, Oklahoma City, Kansas City, Minneapolis
37|Pleasanton
45|Houston, Huntsville
57|Marion, Champaign
66|Front Royal, Manassas
68|Cumberland
69|Indianapolis, Fort Wayne, Lansing
73|Asheboro
74|Peoria, Champaign, Indianapolis
76|Fort Morgan, Sterling
80|Reno, Salt Lake City, Omaha, Des Moines
81|Roanoke, Harrisburg, Scranton, Syracuse
86|American Falls
88|Dixon, Aurora
89|Montpelier, Burlington
90|Spokane, Billings, Chicago, Buffalo
91|Hartford, Springfield
93|Boston, Manchester, Concord
94|Fargo, Minneapolis, Chicago, Detroit
95|Jacksonville, Washington, New York, Boston
96|Grand Rapids, Lansing""", "us": """3|Manchester, Concord
4|Rutland, Concord
5|Hartford, Springfield
6|Denver, Des Moines, Cleveland, Providence
8|Rhinelander
9|Atlantic City, New York, Albany
10|Minneapolis, Appleton, Ludington
12|Missoula, Minneapolis, Chicago
14|Rapid City, Pierre, Madison
16|Cody, Gillette
17|Jacksonville, Savannah, Charleston, Norfolk
20|Boise, Sioux City, Chicago, Albany
30|Boise, Cheyenne, Fort Wayne, Philadelphia
36|Denver, St. Joseph, Indianapolis
45|Meridian, Tupelo, Paducah, Champaign
52|Fargo, Minneapolis, Indianapolis, Cincinnati
60|Phoenix, Amarillo, Louisville, Lexington
62|Lubbock, Oklahoma City, Columbus, Buffalo
69|Muskogee, Kansas City, Des Moines
89|Salt Lake City, Great Falls
101|San Francisco, Eureka, Astoria"""}
TOWNS = {"Marion": (-88.93, 37.73), "Covington": (-90.1, 30.48), "Hammond": (-90.46, 30.5), "Asheboro": (-79.81, 35.71), "Pleasanton": (-98.48, 28.97), "Front Royal": (-78.19, 38.92), "Manassas": (-77.48, 38.75), "Champaign": (-88.24, 40.12), "Dixon": (-89.48, 41.84), "Ludington": (-86.45, 43.96), "Rutland": (-72.97, 43.61), "Camp Verde": (-111.85, 34.56), "Green Valley": (-110.99, 31.85), "Henderson": (-114.98, 36.04), "Plainview": (-101.71, 34.18), "Fort Morgan": (-103.8, 40.25), "Sterling": (-103.21, 40.63), "American Falls": (-112.85, 42.79)}  # not in Natural Earth, from GeoNames (CC BY)
FULL = {"Ft. Worth": "Fort Worth", "Winston Salem": "Winston-Salem"}
PLAIN = {("Kansas City", "MO"), ("Portland", "OR"), ("Columbus", "OH"), ("Charleston", "SC"), ("Las Vegas", "NV"), ("Houston", "TX"), ("Denver", "CO"), ("Atlanta", "GA"), ("Phoenix", "AZ"), ("Miami", "FL"), ("Nashville", "TN"), ("Cleveland", "OH"), ("Dallas", "TX"), ("Buffalo", "NY"), ("Rochester", "NY"), ("Jacksonville", "FL")}  # no state needed


# ---------- download
def fetch(W):
    os.makedirs(W + "/dl", exist_ok=True)

    def ask(svc, p):
        for t in range(6):
            try:
                d = json.load(urllib.request.urlopen(urllib.request.Request(SVC + svc + "/FeatureServer/0/query", data=urllib.parse.urlencode(p).encode(), headers=UA), timeout=120))
                if "features" not in d or d.get("exceededTransferLimit"): raise OSError(str(d)[:200])
                return d["features"]
            except OSError as e: print("again:", e); time.sleep(3 * (t + 1))
        sys.exit("download failed")

    def layer(svc, last, fields, name, where=""):  # by ranges of the row number: every other filter is very slow there
        out = f"{W}/dl/{name}.json"; F = []
        if os.path.exists(out): return
        for a in range(0, last, 2000):
            fs = ask(svc, dict(where=f"OBJECTID>{a} AND OBJECTID<={a + 2000}" + where, outFields=fields, outSR=4326, geometryPrecision=5, maxAllowableOffset=.0005, f="json"))
            F += [[f["attributes"], f["geometry"]["paths"]] for f in fs if f.get("geometry")]; time.sleep(.2)
        json.dump(F, open(out, "w"), separators=(",", ":")); print(name, len(F))
    layer("NTAD_National_Highway_Planning_Network", 628000, "SIGNT1,SIGNN1,SIGNQ1,SIGNT2,SIGNN2,SIGNQ2,SIGNT3,SIGNN3,SIGNQ3,STFIPS", "nhpn")
    layer("NTAD_National_Highway_System", 494000, "SIGNT1,SIGNN1,STFIPS", "nhs_i", " AND SIGNT1='I'")
    for n in ("ne_10m_admin_1_states_provinces_lakes", "ne_10m_populated_places_simple"):
        if not os.path.exists(f"{W}/dl/{n}.geojson"): open(f"{W}/dl/{n}.geojson", "wb").write(urllib.request.urlopen(urllib.request.Request(NE + n + ".geojson", headers=UA)).read())


# ---------- network
DROP = set("ABLPTYSCOX")  # alternate, business, loop, proposed, truck, bypass, spur ...
COS = math.cos(math.radians(38.5))
def xy(c): return np.c_[c[:, 0] * 111.32 * COS, c[:, 1] * 110.57]  # flat km, good enough for near points


def km(c):
    c = np.asarray(c, float); return float(np.hypot(np.diff(c[:, 0]) * 111.32 * np.cos(np.radians((c[1:, 1] + c[:-1, 1]) / 2)), np.diff(c[:, 1]) * 110.57).sum())


def links(W):
    """(paths, numbers, second source?)"""
    for a, g in q.rd(W + "/dl/nhpn.json"):
        if a["STFIPS"] in ("02", "15", "72"): continue
        v = [((a["SIGNT" + i] or "").strip(), (a["SIGNN" + i] or "").strip().lstrip("0"), set((a["SIGNQ" + i] or "").strip())) for i in "123"]
        yield g, frozenset((t, n) for t, n, x in v if t in ("I", "U") and n and not x & DROP), 0
    for a, g in q.rd(W + "/dl/nhs_i.json"):
        if a["STFIPS"] not in (2, 15, 72): yield g, frozenset([("I", (a["SIGNN1"] or "").strip().lstrip("0"))]), 1


class Net:
    """graph of road links, also used by south_africa_highways.py"""
    def __init__(s, links):
        ids = {}; U = []; V = []; L = []; s.C = []; s.S = []; src = []
        def add(paths, signs, k):
            for p in paths:
                if len(p) < 2: continue
                p = [(round(c[0], 5), round(c[1], 5)) for c in p]; U.append(ids.setdefault(p[0], len(ids))); V.append(ids.setdefault(p[-1], len(ids))); s.C.append(p); L.append(max(1e-4, km(p))); s.S.append(signs); src.append(k)
        for g, signs, k in links: add(g, signs, k)
        s.P = np.array(list(ids), float); s.n = len(ids); U = np.array(U); V = np.array(V); src = np.array(src)
        # bridges of up to 1.2 km: loose ends and the second source to the nearest other nodes
        deg = np.bincount(np.r_[U, V], minlength=s.n); second = np.zeros(s.n, bool); second[np.r_[U[src == 1], V[src == 1]]] = True
        T = s.T = cKDTree(xy(s.P)); ends = np.where((deg == 1) | second)[0]; B = [(e, i, d) for e, dd, ii in zip(ends, *T.query(xy(s.P[ends]), k=6, distance_upper_bound=1.2)) for d, i in zip(dd, ii) if np.isfinite(d) and i != e]
        s.U = np.r_[U, [b[0] for b in B]].astype(int); s.V = np.r_[V, [b[1] for b in B]].astype(int); s.L = np.r_[L, [b[2] for b in B]]; s.bridge = np.r_[np.zeros(len(U), bool), np.ones(len(B), bool)]
        s.S += [frozenset()] * len(B); s.C += [[tuple(s.P[a]), tuple(s.P[b])] for a, b, _ in B]
        s.pair = np.minimum(s.U, s.V) * s.n + np.maximum(s.U, s.V); s.signed = np.array([bool(x) for x in s.S]); s.byr = {}
        for i, sg in enumerate(s.S):
            for r in sg: s.byr.setdefault(r, []).append(i)

    def weights(s, routes):
        """own links cost their length, other numbered roads 3 times, the rest 5 times, bridges 6 times"""
        on = np.zeros(len(s.L), bool)
        for r in routes: on[s.byr.get(r, [])] = True
        w = s.L * np.where(on, 1, np.where(s.signed, 3, np.where(s.bridge, 6, 5))) + s.bridge * .02; o = np.lexsort((w, s.pair)); p = s.pair[o]
        e = o[np.r_[True, p[1:] != p[:-1]] & (s.U[o] != s.V[o])]; G = csr_matrix((np.r_[w[e], w[e]], (np.r_[s.U[e], s.V[e]], np.r_[s.V[e], s.U[e]])), shape=(s.n, s.n)); return on, G, dict(zip(s.pair[e].tolist(), e.tolist()))

    def near(s, c, on):
        ids = np.unique(np.r_[s.U[on], s.V[on]]); d = np.hypot(*(xy(s.P[ids]) - xy(np.array([c], float))).T); i = int(d.argmin())
        return int(ids[i]) if d[i] < 5 else int(s.T.query(xy(np.array([c], float)))[1][0])  # no link with the number here: the nearest road of any kind

    def walk(s, pr, idx, a, b):
        o = []
        while b != a: y = int(pr[b]); assert y >= 0, "no way"; o.append((idx[min(b, y) * s.n + max(b, y)], y, b)); b = y
        return o[::-1]

    def path(s, G, idx, a, b): return s.walk(dijkstra(G, directed=False, indices=a, return_predecessors=True)[1], idx, a, b)

    def longest(s, on, G, idx, mincomp=8):
        """the longest way along the numbered links, pieces below mincomp km do not count as an end"""
        e = np.where(on)[0]; ids, inv = np.unique(np.r_[s.U[e], s.V[e]], return_inverse=True); m = len(e)
        lab = connected_components(csr_matrix((np.ones(m), (inv[:m], inv[m:])), shape=(len(ids),) * 2), directed=False)[1]; size = np.bincount(lab[inv[:m]], weights=s.L[e]); ok = ids[size[lab] >= mincomp]
        def far(d): return int(ok[np.argmax(np.where(np.isfinite(d[ok]), d[ok], -1))])
        a = far(dijkstra(G, directed=False, indices=int(ids[lab == size.argmax()][0]))); d, pr = dijkstra(G, directed=False, indices=a, return_predecessors=True); return s.walk(pr, idx, a, far(d))

    def coords(s, way):
        o = []
        for e, a, b in way: c = s.C[e] if s.U[e] == a else s.C[e][::-1]; o += c[1:] if o else c
        return o


def road(N, lay, k):
    t = "I" if lay == "is" else "U"; own = [(t, k + x) for x in ("", "E", "W", "N", "S", "C") if (t, k + x) in N.byr] + [(x[0], x[1:]) for x in EXTRA.get((lay, k), [])]; on, G, idx = N.weights(own); ways = []
    if (lay, k) in PARTS:
        for p in PARTS[lay, k]: ns = [N.near(c, on) for c in p]; ways.append([e for a, b in zip(ns, ns[1:]) if a != b for e in N.path(G, idx, a, b)])
    else:
        w = N.longest(on, G, idx); ax = int(k) % 2; ways.append(w if N.P[w[0][1]][ax] <= N.P[w[-1][2]][ax] else [(e, b, a) for e, a, b in w[::-1]])
    used = {n for w in ways for _, a, b in w for n in (a, b)}
    for s, p in BRANCH.get((lay, k), {}).items():  # add what the main way did not take
        on, G, idx = N.weights([(t, s.strip()), (t, k)]); ns = [N.near(c, on) for c in p]; cur = []; parts = []
        for e in (e for a, b in zip(ns, ns[1:]) if a != b for e in N.path(G, idx, a, b)):
            if e[1] in used and e[2] in used:
                if cur: parts.append(cur); cur = []
            else: cur.append(e)
        near = cKDTree(xy(N.P[sorted(used)]))  # not the other carriageway of a stretch that is there already
        parts = [w for w in parts + [cur] if w and near.query(xy(N.P[[b for _, _, b in w]]))[0].max() > 3]; ways += parts; used |= {n for w in parts for _, a, b in w for n in (a, b)}
    return ways


# ---------- output
def add_via(learn, key, via, towns, P):
    """via = {layer: {road: [towns it passes, in order]}}: extra field that quizlib does not write. towns = {name: (lon, lat, people)}: added to the cities of the map"""
    f = os.path.join(learn, "data", key + ".js"); s = open(f, encoding="utf-8").read(); D = json.loads(s[s.index("{"):s.rindex("}") + 1])
    for lay, v in via.items():
        for k, names in v.items():
            if names: D["layers"][lay]["items"][k]["via"] = names
    c = D["base"]["cities"]; have = {x[0] for x in c}; c += [[n, *(round(float(v), 1) for v in P(x, y)), max(1, round(w / 1000))] for n, (x, y, w) in sorted(towns.items(), key=lambda t: -t[1][2]) if n not in have]
    q.write_js(f, "window.LEARN_DATA", D)


def towns(line, places, reach=11):
    """2 to 4 big places on the way, in order, away from the ends and from each other. places = [(name, lon, lat, people)]"""
    c = xy(np.array(line)); d = np.r_[0, np.cumsum(np.hypot(*np.diff(c, axis=0).T))]; dist, i = cKDTree(c).query(xy(np.array([p[1:3] for p in places])), distance_upper_bound=reach); got = []
    for _, at, n in sorted((-p[3], d[j], p[0]) for p, x, j in zip(places, dist, i) if np.isfinite(x)):
        if len(got) < 4 and min(at, d[-1] - at) > min(60, d[-1] / 6) and all(abs(at - g[0]) > min(120, d[-1] / 7) for g in got): got.append((at, n))
    return [n for _, n in sorted(got)]


def simplify(roads, P, tol):
    """Douglas-Peucker on the pieces between junctions: roads that share a stretch stay exactly on top of each other"""
    def flat(c): return ((c[0] - P.lon0) * P.s, (P.y0 - math.degrees(math.log(math.tan(math.pi / 4 + math.radians(c[1]) / 2)))) * P.s)
    nb = {}; stop = set(); memo = {}
    for l in (l for ls in roads.values() for l in ls):
        stop |= {l[0], l[-1]}
        for a, b in zip(l, l[1:]): nb.setdefault(a, set()).add(b); nb.setdefault(b, set()).add(a)
    stop |= {k for k, v in nb.items() if len(v) > 2}

    def dp(a):
        turn = (a[0], a[1]) > (a[-1], a[-2]); key = tuple(a[::-1] if turn else a)
        if key not in memo:
            p = np.array([flat(c) for c in key]); keep = {0, len(p) - 1}; st = [(0, len(p) - 1)]
            while st:
                i, j = st.pop()
                if j - i < 2: continue
                d = p[j] - p[i]; n = np.hypot(*d); r = p[i + 1:j] - p[i]; h = np.hypot(*r.T) if n < 1e-9 else np.abs(r[:, 0] * d[1] - r[:, 1] * d[0]) / n; x = i + 1 + int(h.argmax())
                if h.max() > tol: keep.add(x); st += [(i, x), (x, j)]
            memo[key] = [key[i] for i in sorted(keep)]
        return memo[key][::-1] if turn else memo[key]
    out = {}
    for k, ls in roads.items():
        out[k] = []
        for l in ls:
            o = [l[0]]; s = 0
            for i in range(1, len(l)):
                if l[i] in stop: o += dp(l[s:i + 1])[1:]; s = i
            out[k].append(o)
    return out


def build(W, learn):
    P = q.Proj(-125, 49.5, 14); N = Net(links(W)); layers = {}; log = {}; print("network:", N.n, "nodes")
    for lay, text in (("is", IS), ("us", US)):
        rows = [r.split("|") for r in text.strip().split("\n")]; R = {}
        for k, *_ in rows:
            ways = road(N, lay, k); R[k] = [[(float(x), float(y)) for x, y in N.coords(w)] for w in ways]; log[lay + k] = dict(km=[round(float(sum(N.L[e] for e, _, _ in w)), 1) for w in ways], line=R[k]); print(lay, k, log[lay + k]["km"], flush=True)
        S = simplify(R, P, TOL); layers[lay] = []
        for k, g, a, b in rows:
            a, b = a.split(" / "), b.split(" / "); more = [["Also", f"{x} to {y}"] for x, y in zip(a[1:], b[1:])] + ([["Also", ALSO[lay, k]]] if (lay, k) in ALSO else [])
            layers[lay].append(dict(key=k, n=("Interstate " if lay == "is" else "US Highway ") + k, a=("I-" if lay == "is" else "US ") + k, g=g, geom=MultiLineString(S[k]) if len(S[k]) > 1 else LineString(S[k][0]), from_=a[0], to=b[0], more=more))
    json.dump(log, open(W + "/roads.json", "w"))
    ms = os.environ.get("MAPSHAPER") or "mapshaper"; w = W.replace("\\", "/")
    subprocess.run([ms, "-i", w + "/dl/ne_10m_admin_1_states_provinces_lakes.geojson", "-filter", "adm0_a3=='USA' && postal!='AK' && postal!='HI'", "-filter-fields", "postal", "-simplify", "22%", "weighted", "keep-shapes", "-clean", "-o", w + "/states.json", "format=geojson",
                    "-innerlines", "-o", w + "/inner.json", "format=geojson"], check=True, shell=os.name == "nt")
    st = {f["properties"]["postal"]: shape(f["geometry"]).buffer(0) for f in q.rd(w + "/states.json")["features"]}; inner = q.rd(w + "/inner.json"); inner = [shape(g) for g in (inner.get("geometries") or [f["geometry"] for f in inner["features"]])]
    land = q.unary_union(list(st.values())); names = [[s, *(AT.get(s) or q.polylabel(max(q._polys(g), key=lambda p: p.area), .05).coords[0])] for s, g in st.items() if s != "DC"] + [["Canada", -86.2, 49.15], ["Mexico", -104.6, 27.4]]; pp = {}
    for f in q.rd(W + "/dl/ne_10m_populated_places_simple.geojson")["features"]:
        p = f["properties"]
        if p["adm0_a3"] == "USA": pp.setdefault(re.sub(r",? +", " ", p["name"]).replace("Washington D.C.", "Washington"), []).append((f["geometry"]["coordinates"], p["pop_max"]))
    cities = []
    for c in CITIES.split("|"):
        n, s = c[:-3], c[-2:]; hit = [x for x in pp.get(n, []) if st[s].buffer(.1).contains(Point(x[0]))]; assert hit, c; hit.sort(key=lambda x: -x[1]); cities.append((n + ", ME" if c == "Portland ME" else n, *hit[0][0][:2], hit[0][1] / 1000))
    f = land.bounds; a, b = P(f[0], f[3]), P(f[2], f[1])
    q.write("usa-highways", learn, P, layers, base=dict(land=land, lines=MultiLineString([l for g in inner for l in q._lines(g)]), names=names, cities=cities), fit=[*a, *b], minarea=.15)
    main = {(c[:-3], c[-2:]) for c in CITIES.split("|")}; places = []; near = {}
    for n, hit in pp.items():
        for c, w in hit:
            s = min(st, key=lambda k: st[k].distance(Point(c))); label = n if (n, s) in main or (n, s) in PLAIN or len(hit) == 1 and all(m[0] != n for m in main) else n + ", " + s
            near.setdefault(FULL.get(n, n), []).append((FULL.get(n, n) + label[len(n):], *c[:2], w))
            if w > 25000: places.append(near[FULL.get(n, n)][-1])
    hand = {lay: {k: v.split(", ") for k, v in (x.split("|") for x in s.split("\n"))} for lay, s in VIA.items()}; via = {}; used = {}
    for lay, v in layers.items():
        via[lay] = {}
        for i in v:
            k = i["key"]; first = log[lay + k]["line"][0]; l = MultiLineString(log[lay + k]["line"]); ends = (i["from_"].split(",")[0], i["to"].split(",")[0])  # "from" and "to" belong to the first stretch
            names = hand[lay].get(k) or [n.split(",")[0] for n in towns(first, places) if n.split(",")[0] not in ends]; got = []
            for n in names:
                c = min(near.get(n, []) + [(n, *t, 9000) for t in [TOWNS.get(n)] if t], key=lambda c: (l.distance(Point(c[1:3])) > .25, -c[3]), default=None)
                if c and l.distance(Point(c[1:3])) < .25: got.append(c[0]); used[c[0]] = c[1:]
                else: print("town not found at the road:", lay, k, n)
            via[lay][k] = got
    add_via(learn, "usa-highways", via, used, P)


if __name__ == "__main__":
    if sys.argv[1] == "fetch": fetch(sys.argv[2])
    else: build(sys.argv[2], os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")))
