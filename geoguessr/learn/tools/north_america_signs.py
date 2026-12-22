"""Pictures and data for "Learnable Highway Signs USA" (usa-signs) and "Learnable Highway Signs Canada" (canada-signs).

Reads one route marker per state or province from Wikimedia Commons, https://commons.wikimedia.org/wiki/File:<name in US or CA below>,
all public domain (checked through the API, anything else stops the script; title, author and licence go to <work>/signs.json),
and the shapes of north_america_states.py, see there for the sources.
Run: python north_america_signs.py <folder of north_america_states.py> <work folder>          needs shapely and mapshaper (env MAPSHAPER)
The markers are kept in <work>/raw and only loaded once, slowly: Commons blocks fast clients.
"""
import html, json, math, os, re, sys, time, urllib.error, urllib.parse, urllib.request
import xml.etree.ElementTree as ET
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import north_america_states as na, quizlib as q

US = dict(AL="Alabama 21", AK="Alaska 3 shield", AZ="Arizona 87", AR="Arkansas 7", CA="California 1", CO="Colorado 82", CT="Connecticut Highway 9", DE="Circle sign 1", FL="Florida 60", GA="Georgia 20",
          HI="HI-11", ID="Idaho 55", IL="Illinois 64", IN="Indiana 37", IA="Circle sign 14", KS="K-96", KY="Circle sign 80", LA="Louisiana 1 (2008)", ME="Maine 9", MD="MD Route 2", MA="MA Route 9", MI="M-28", MN="MN-61",
          MS="Circle sign 25", MO="MO-13", MT="MT-200", NE="N-2", NV="Nevada 28", NH="NH Route 16", NJ="Circle sign 17", NM="New Mexico 14", NY="NY-17", NC="NC 12", ND="ND-200 (2015)", OH="OH-32",
          OK="Oklahoma State Highway 9", OR="OR 22", PA="PA-28", RI="Rhode Island 4", SC="South Carolina 9", SD="SD 44", TN="Tennessee 1", TX="Texas 71", UT="Utah 24", VT="Vermont 100", VA="Virginia 7",
          WA="WA-20", WV="WV-2", WI="WIS 29", WY="WY-22")
CA = dict(BC="BC-97", AB="Alberta Highway 22", SK="Saskatchewan Highway 7", MB="Manitoba Highway 10", ON="Ontario 17", QC="Qc132", NB="NB 11", NS="Nova Scotia 7", PE="PEI Highway 2", NL="NL Route 430",
          YT="Yukon Highway 1", NT="NWT-3")
US_LOOK = {"outline": "AL AZ AR FL GA ID LA MO NV ND OH OK SD", "square": "CT MA ME WV RI MT TX IL IN MD TN", "round": "DE IA KY MS NJ MI NC", "shape": "HI NY OR PA VA WI",
           "picture": "AK NE NH UT WA", "colour": "CA CO KS MN NM SC VT WY"}
CA_LOOK = {"white": "BC AB MB ON NS", "colour": "SK QC NB PE NL YT NT"}
US_MORE = {"VA": ("Smaller roads", "Plain circle, numbers from 600 up"), "TX": ("Smaller roads", "White shape of Texas with FARM ROAD or RANCH ROAD"), "TN": ("Smaller roads", "White triangle pointing down"),
           "MO": ("Smaller roads", "Square with one or two letters, no number"), "WI": ("County roads", "Square with one to three letters")}
CA_MORE = {"ON": ("Smaller roads", "White trapezoid, wide at the bottom"), "QC": ("Motorways", "Blue shield with a red top"), "NB": ("Smaller roads", "The same in blue, the smallest in black"),
           "NS": ("Other roads", "100 to 199: blue with the flag on top. 200 and up: brown rectangle"), "MB": ("Smaller roads", "Number in a black oval")}
EXTRA = {"usa-signs": {"interstate": "I-90", "usroute": "US 20"}, "canada-signs": {"autoroute": "Quebec Autoroute 20"}}  # for the intro of the page
US_LESS, CA_LESS = {"NE": 2}, {"ON": 2}  # fewer decimals for the long paths (wagon, crown)

UA = {"User-Agent": "map-data-script/1.0"}
SVG, XL = "{http://www.w3.org/2000/svg}", "{http://www.w3.org/1999/xlink}"
NUM = re.compile(r"[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?")


def get(url):
    for _ in range(12):
        try: b = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read(); time.sleep(20); return b
        except urllib.error.HTTPError as e:
            if e.code != 429: raise
            time.sleep(max(60, int(e.headers.get("retry-after") or 0) + 5))
    raise SystemExit("Commons is busy, try again later")


def load(names, work):
    """raw files and signs.json"""
    os.makedirs(os.path.join(work, "raw"), exist_ok=True); log = os.path.join(work, "signs.json"); S = q.rd(log) if os.path.exists(log) else {}; miss = [n for n in names if n not in S]
    for i in range(0, len(miss), 40):
        d = json.loads(get("https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(dict(action="query", format="json", prop="imageinfo", iiprop="url|user|extmetadata", titles="|".join(f"File:{n}.svg" for n in miss[i:i + 40])))))
        for p in d["query"]["pages"].values():
            m = p["imageinfo"][0]; e = lambda k: " ".join(html.unescape(re.sub("<[^>]*>", "", m["extmetadata"].get(k, {}).get("value", ""))).split())
            S[p["title"][5:-4]] = dict(file=p["title"], page=m["descriptionurl"].split("?")[0], author=e("Artist") or m["user"], licence=e("LicenseShortName"), description=e("ImageDescription")[:200], url=m["url"].split("?")[0])
    for n in names:
        assert S[n]["licence"].lower() in ("public domain", "cc0"), f"{n}: {S[n]['licence']}"; p = os.path.join(work, "raw", n + ".svg")
        if not os.path.exists(p): b = get(S[n]["url"]); open(p, "wb").write(b)
    json.dump(S, open(log, "w", encoding="utf-8"), ensure_ascii=False, indent=1); return S


def short(v, n):
    s = f"{v:.{n}f}"; s = s.rstrip("0").rstrip(".") if "." in s else s
    return re.sub(r"^(-?)0\.", r"\1.", "0" if s in ("-0", "") else s)


SIZE = dict(M=2, L=2, H=1, V=1, C=6, S=4, Q=4, T=2, A=7, Z=0)


def path(d, n):
    """rounds the numbers of a path. Relative steps start from the rounded point before, so nothing drifts"""
    out = ""; cur, pen, start, pstart = [0, 0], [0, 0], [0, 0], [0, 0]
    for c, a in re.findall(r"([MmLlHhVvCcSsQqTtAaZz])([^MmLlHhVvCcSsQqTtAaZz]*)", d):
        C, rel, z, v, s = c.upper(), c.islower(), SIZE[c.upper()], [], a.strip(" ,\n\t\r")
        while s:  # the two flags of an arc may be written without spaces
            if C == "A" and len(v) % 7 in (3, 4): v.append(float(s[0])); s = s[1:]
            else: m = NUM.match(s); v.append(float(m[0])); s = s[m.end():]
            s = s.lstrip(" ,\n\t\r")
        if C == "Z": out += c; cur, pen = start[:], pstart[:]; continue
        w = []
        for i in range(0, len(v), z):
            q = v[i:i + z]; o = [round(x, n + 1) for x in q]; first = 5 if C == "A" else 0
            for j in range(first, z):  # j % 2 = x or y
                k = 1 if C == "V" else 0 if C == "H" else (j - first) % 2; o[j] = round(cur[k] + q[j] - pen[k], n) if rel else round(q[j], n)
            for k, j in ((0, z - 2), (1, z - 1)) if z > 1 else ((1 if C == "V" else 0, 0),):
                cur[k] = cur[k] + q[j] if rel else q[j]; pen[k] = pen[k] + o[j] if rel else o[j]
            if C == "M" and not i: start, pstart = cur[:], pen[:]
            w += o
        t = ""
        for x in w: y = short(x, n + 1); t += ("" if not t or y[0] == "-" else " ") + y
        out += c + t
    return out


def clean(raw, dst, pre, less=0):
    """no scripts, links, editor data, titles; ids get a prefix; size comes from the viewBox"""
    root = ET.fromstring(raw); box = root.get("viewBox"); size = float(NUM.findall(box)[2] if box else NUM.match(root.get("width"))[0]); digits = max(1, math.ceil(math.log10(16000 / size)))
    for p in list(root.iter()):  # text without letters, left over from the editor
        for c in list(p):
            if c.tag == SVG + "text" and not "".join(c.itertext()).strip(): p.remove(c)
    par = {c: p for p in root.iter() for c in p}
    for e in list(root.iter()):
        if not isinstance(e.tag, str) or not e.tag.startswith(SVG) or e.tag[len(SVG):] in ("title", "desc", "metadata", "script", "foreignObject", "a", "image"):
            assert not isinstance(e.tag, str) or e.tag[len(SVG):] not in ("a", "image"), dst + " has links or bitmaps"
            if e in par: par[e].remove(e)
    used = set(re.findall(r"url\(['\"]?#([^)'\"]+)", ET.tostring(root, encoding="unicode"))) | {e.get(XL + "href", "")[1:] or e.get("href", "")[1:] for e in root.iter()}
    for e in root.iter():
        assert e.tag != SVG + "text", dst + " has text that needs a font"
        for k in list(e.attrib):
            v = e.attrib[k]; ln = k.split("}")[-1]
            if ln == "href": assert v.startswith("#"), dst; del e.attrib[k]; e.set(XL + "href", "#" + pre + v[1:]); continue
            if k.startswith("{") or ln.startswith("on") or (ln == "id" and v not in used) or ln in ("version", "enable-background"): del e.attrib[k]; continue
            if ln == "id": v = pre + v
            if ln == "d": v = path(v, digits - (less if len(v) > 3000 else 0))
            if ln == "points": v = " ".join(short(float(x), digits) for x in NUM.findall(v))
            if ln == "style":
                v = ";".join(s.strip() for s in v.split(";") if s.strip() and not re.match(r"\s*(-inkscape|font|text|line-height|letter|word|writing|baseline|direction|block|marker|enable-background|overflow|visibility:visible|display:inline|color:|color-|solid-|isolation|mix-blend|paint-order|shape-|image-|clip-rule|stop-color:#000000;?$)", s))
            v = re.sub(r"url\((['\"]?)#", lambda m: f"url({m[1]}#{pre}", v); e.set(k, v)
            if ln == "style" and not v: del e.attrib[k]
    if root.get("viewBox"): root.attrib.pop("width", 0); root.attrib.pop("height", 0)
    else:
        w, h = (float(NUM.match(root.get(k))[0]) for k in ("width", "height")); del root.attrib["width"], root.attrib["height"]; root.set("viewBox", f"0 0 {short(w, 3)} {short(h, 3)}")
    ch = True
    while ch:  # empty groups and definitions
        ch = False
        for p in list(root.iter()):
            for c in list(p):
                if c.tag in (SVG + "g", SVG + "defs") and not len(c): p.remove(c); ch = True
    for e in root.iter(): e.tail = None; e.text = e.text if e.tag == SVG + "style" else None
    ET.register_namespace("", SVG[1:-1]); ET.register_namespace("xlink", XL[1:-1]); s = ET.tostring(root, encoding="unicode").replace(" />", "/>")
    open(dst, "w", encoding="utf-8", newline="\n").write(s); return len(s.encode())


def signs(key, names, look, more, items, work, less={}):
    out = os.path.join(na.LEARN, "img", key); os.makedirs(out, exist_ok=True); G = na.group(look); R = []
    for i in items:
        k = i["key"]
        if k not in names: continue
        n = clean(open(os.path.join(work, "raw", names[k] + ".svg"), "rb").read(), os.path.join(out, k + ".svg"), k, less.get(k, 0)); assert n < 40000, f"{k}: {n} bytes"
        R.append(dict(key=k, n=i["n"], a=k, g=G[k], geom=i["geom"], city=i["city"], img=f"img/{key}/{k}.svg", more=[list(more[k])] if k in more else None)); print(k, n, end="  ")
    for k, n in EXTRA[key].items(): clean(open(os.path.join(work, "raw", n + ".svg"), "rb").read(), os.path.join(out, k + ".svg"), k)
    print(); return R


if __name__ == "__main__":
    src, work = sys.argv[1:3]; load([*US.values(), *CA.values(), *(n for e in EXTRA.values() for n in e.values())], work)
    I, base = na.usa(src, work); q.write("usa-signs", na.LEARN, na.US_P, {"sign": signs("usa-signs", US, US_LOOK, US_MORE, I, work, US_LESS)}, place=na.US_PLACE, base=base)
    I = na.canada(src, work); D = na.canada_write("canada-signs", "sign", signs("canada-signs", CA, CA_LOOK, CA_MORE, I, work, CA_LESS), base=dict(land=[i["geom"] for i in I if i["key"] == "NU"][0]))
