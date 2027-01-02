"""Curve arrows (the signs with arrows in sharp bends) of the whole world: data, index and drawings of learnable-chevrons-world.html
  python world_chevrons.py <learn dir>          after world.py
SIGNS: every country with solid evidence: the types in use, the common one first, and the source. What is seen on the street counts more than the law.
A type is a short code, `draw` reads it: shape, background, arrow, options.
  shape       s square, t taller than wide, l long board (with the number of arrows at the end, 3 if there is none)
  background, arrow   W white, K black, R red, Y yellow, B blue, O orange-yellow
  options     k thin black border, b thick black border, n black line inside the edge, r thin red border, w white rim, i the arrow stops before the edge, v speed in front of the arrows, f bright yellow-green frame
Three layers: EASY = signs few countries have, PAIRS = two countries that are often confused, and all countries with three answers"""
import os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import world_clues as wc
from maplib import write_js
LEARN = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# UY: the source names the two colors only, that the arrow is the black part was checked with https://www.plonkit.net/uruguay
# country | types | source: wiki/<page>, commons/<file> or name = address | how it is there (at most 110 characters)
SIGNS = """
NO | sKO lKO | wiki/Road signs in Norway | The yellow is almost orange.
SE | sBYi lBYi | wiki/Road signs in Sweden | The arrow does not reach the edge. At road works: yellow on red.
FI | sKY | wiki/Road signs in Finland |
DK | sWR lWR | Vejdirektoratet: Kant- og baggrundsafmærkning = https://api.vejdirektoratet.dk/sites/default/files/2025-03/08%20F%C3%A6rdselstavler%20Kant-%20og%20baggrundsafm%C3%A6rkning%20Marts2025.pdf |
IS | sKY | Vegagerðin: Önnur merki = https://www.vegagerdin.is/media/2023/06/handbok-um-umferdarmerki-900-onnur-merki-3.pdf |
EE | lRW | wiki/Road signs in Estonia | White arrows on red. Latvia and Lithuania have red arrows on white.
LV | sWRr lWRr | wiki/Road signs in Latvia | The thin border is red. The signs of Lithuania look the same.
LT | sWRr lWRr | wiki/Road signs in Lithuania | The thin border is red. The signs of Latvia look the same.
GB | lKW | wiki/Road signs in the United Kingdom |
IE | sKY lKY2 lKY | wiki/Road signs in the Republic of Ireland | One arrow, or several on a long board.
FR | sBWw | wiki/Road signs in France | One arrow per sign, always several signs in a row.
AD | sBWw lWB | wiki/Road signs in Andorra |
ES | lBW sBW lKW2 | BOE: Norma 8.1-IC = https://www.boe.es/buscar/act.php?id=BOE-A-2014-3654 | More arrows mean a sharper curve.
PT | sKYi lKYi4 | wiki/Road signs in Portugal |
LU | lKY5 sKY lBY5 sBYw | commons/Luxembourg road sign E,24b (right).JPG | Mostly black and yellow. New ones since 2018 are blue and yellow, but still rare.
BE | lWR | wiki/Road signs in Belgium |
NL | sWR lWR2 | CROW: BB12 = https://kennisbank.crow.nl |
DE | sWRk lWRk | commons/Zeichen 625-20 - Richtungstafel in Kurven (Aufstellung links), 500x500; StVO 1992.svg |
CH | tKW sWKk | SSV, Art. 82 = https://www.fedlex.admin.ch/eli/cc/1979/1961_1961_1961/de | Black on white is rare, for example in Valais.
LI | tKW | SSV = https://www.gesetze.li/konso/html/1980065000 | The same signs as in Switzerland.
AT | sWR lWR | Forster: Leitwinkel = https://shop.forster.at |
IT | sKW lKW4 | wiki/Road signs in Italy | At road works: white on red.
GR | sKW | wiki/Road signs in Greece |
AL | sKW | wiki/Road signs in Albania |
SI | sWR sWKk | Plonk It: Slovenia = https://www.plonkit.net/slovenia | Red on white is common, black on white is less common.
RS | sWKk lWKk | wiki/Road signs in Serbia |
ME | sWKk lWKk | wiki/Road signs in Montenegro |
MK | sWKk lWKk | wiki/Road signs in North Macedonia |
HR | sWRk | commons/Ploča za označavanje zavoja na cesti.JPG |
BA | sWRk lWRk | wiki/Road signs in Bosnia and Herzegovina |
PL | sWRk lWRk5 | wiki/Road signs in Poland |
CZ | sWR lWR2 lWR | wiki/Road signs in the Czech Republic | One, two or three arrows.
SK | sWRk lWRk | wiki/Road signs in Slovakia |
HU | sRW lRW | wiki/Road signs in Hungary |
RO | lWR sWR | wiki/Road signs in Romania |
CY | lWR | wiki/Road signs in Cyprus |
RU | lRW sRW | wiki/Road signs in Russia |
UA | lRWf lRW sRW | wiki/Road signs in Ukraine | Often in a frame of bright yellow-green.
GE | lRW sRW | wiki/Road signs in Georgia (country) |
KZ | sYK lRW | wiki/Road signs in Kazakhstan | The long red board stands where a road ends.
TR | sWRi lWRi | wiki/Road signs in Turkey | The arrow does not reach the edge.
IL | lKW | wiki/Road signs in Israel |
AE | sWRki lWRki | wiki/Road signs in the United Arab Emirates | The same signs as in South Africa.
QA | lBW2 lRW2 sRW | wiki/Road signs in Qatar | Blue in normal curves, red in dangerous ones.
OM | tYK lYK | wiki/Road signs in Oman |
ZA | sWRki lWRki | wiki/Road signs in South Africa |
BW | sWRki lWRki | wiki/Road signs in Botswana |
NA | sWRki lWRki | wiki/Road signs in Namibia |
LS | sWRki lWRki | wiki/Road signs in Lesotho |
SZ | sWRki lWRki | wiki/Road signs in Eswatini |
UG | sYK lYK | wiki/Road signs in Uganda | Yellow, unlike the red signs of southern Africa.
IN | tYK lKY2 lKY | wiki/Road signs in India | One arrow: black on yellow. Two or three: yellow on black.
NP | sKW lKW lKY | wiki/Road signs in Nepal |
BD | sKW lKW sKY | wiki/Road signs in Bangladesh |
KR | tYK | wiki/Road signs in South Korea |
JP | lWR2 tYK | commons/Two red left shevrons on white board, Otsu.jpg |
TW | tYK lYK | wiki/Road signs in Taiwan |
TH | tYK lYK4 | wiki/Road signs in Thailand |
KH | lKY sKY lWR | wiki/Road signs in Cambodia | Yellow on black. Thailand and Vietnam have black on yellow.
VN | tYK sRW lRW | wiki/Road signs in Vietnam |
MY | tYKb | wiki/Road signs in Malaysia |
SG | tYK lKW | wiki/Road signs in Singapore |
ID | tYKb | wiki/Road signs in Indonesia |
PH | tWR lKW4 | wiki/Road signs in the Philippines | The only country in Southeast Asia where most are red and white.
US | tYK | wiki/Road signs in the United States |
CA | tYK lRW4 | wiki/Road signs in Canada | In Québec: white arrows on a long red board.
MX | tYK | wiki/Road signs in Mexico |
GT | tYK | compare |
CR | tYK | compare |
CO | tYK | wiki/Road signs in Colombia |
EC | tYK | wiki/Road signs in Ecuador |
PE | tYK | wiki/Road signs in Peru |
BR | tKY | wiki/Road signs in Brazil | Yellow on black. The neighbors have it the other way round, or red.
AR | tWRk | wiki/Road signs in Argentina | The only country in the Americas where one red arrow is normal.
CL | tYK lYK2 | Meganoticias = https://www.meganoticias.cl/dato-util/531661-flechas-curva-carretera-significado-senales.html |
UY | tYK | Academia del Molino = https://www.academiadelmolino.com.uy/manual-conduccion/senales-transito/curva-contracurva/ |
AU | sKWi tYK lKW4 | wiki/Road signs in Australia | Both are common. The yellow one has no border.
NZ | tYKn lYKnv2 lKWv2 | wiki/Road signs in New Zealand | Often with the speed. White on black is old.
"""
# evidence was not good enough: asked nowhere, gray on the map
UNKNOWN = "BG MT MC SM XK MN KG LK BT LA JO LB PS TN SN GH NG ST KE RW PA DO BO PY"

# id | group | name | typical in | also in | how to recognize it | picture
EASY = """
se | blue | Yellow arrow on blue | SE | LU | The only blue signs with yellow arrows. | sBYi
fr | blue | White arrow on blue, white rim | FR AD | | One arrow on each sign, and a thin white rim. | sBWw
es | blue | White arrows on a blue board | ES QA | | Up to four arrows on one board: the more, the sharper the curve. | lBW
zared | red | Red arrow on white with a gap | ZA BW NA LS SZ AE TR | | The tip stops before the edge. | sWRki
arred | red | Tall, red arrow, dark border | AR | | The countries around it use yellow and black. | tWRk
phred | red | Tall, red arrow, no border | PH | | The countries around it have black arrows on yellow. | tWR
ltred | red | Red arrow with a thin red border | LV LT | | Other countries have a black border or none. | sWRr
hured | red | White arrow on red | HU GE RU UA | QA EE VN | Most countries have a red arrow on white. | sRW
siblack | black | Black arrow on white | RS ME MK | SI CH | Croatia and Bosnia use red, and mostly Slovenia, too. | sWKk
uaframe | red | Red board in a bright frame | UA | RU | The frame is bright yellow-green. | lRWf
chblack | black | White arrow on black | CH LI IT AL GR | ES AU NP BD | Tall in Switzerland, square in Italy. | sKW
gbblack | black | White arrows on a long black board | GB IL | IT ES NP BD SG PH AU | Never one arrow alone: always a long board. | lKW
nzspeed | yellow | Yellow board with arrows and speed | NZ | | The number is the safe speed for the curve. | lYKnv2
brblack | yellow | Tall, yellow arrow on black | BR | | Most of the Americas have it the other way round: black on yellow. | tKY
ieblack | yellow | Square, yellow arrow on black | IE NO FI IS PT LU | KH BD | The west and north edge of Europe, and Luxembourg. | sKY
kzyellow | yellow | Square, black arrow on yellow | KZ UG | | In most other countries this sign is taller than wide. | sYK
myborder | yellow | Yellow with a black border | MY ID | NZ | Next door in Thailand and Singapore there is no border. | tYKb
"""

# id | group | two countries, each with its own types. A type both have is not asked
PAIRS = """
nose | nordic | NO: sKO lKO | SE: sBYi lBYi
sefi | nordic | SE: sBYi lBYi | FI: sKY
nodk | nordic | NO: sKO lKO | DK: sWR lWR
eelv | baltic | EE: lRW | LV: sWRr lWRr
eelt | baltic | EE: lRW | LT: sWRr lWRr
gbie | west | GB: lKW | IE: sKY lKY
ptes | west | PT: sKYi lKYi4 | ES: lBW sBW
fres | west | FR: sBWw | ES: lBW
frit | west | FR: sBWw | IT: sKW lKW4
belu | west | BE: lWR | LU: lKY5 sBYw
chde | middle | CH: tKW | DE: sWRk lWRk
chat | middle | CH: tKW | AT: sWR lWR
itsi | middle | IT: sKW | SI: sWR sWKk
huro | middle | HU: sRW lRW | RO: sWR lWR
hrrs | middle | HR: sWRk | RS: sWKk lWKk
grmk | middle | GR: sKW | MK: sWKk lWKk
clar | america | CL: tYK lYK2 | AR: tWRk
aruy | america | AR: tWRk | UY: tYK
brar | america | BR: tKY | AR: tWRk
aunz | south | AU: sKWi tYK | NZ: tYKn lYKnv2
mysg | south | MY: tYKb | SG: tYK lKW
idph | south | ID: tYKb | PH: tWR
thkh | south | TH: tYK lYK4 | KH: lKY sKY
"""
COLOR = {"W": "white", "K": "black", "R": "red", "Y": "yellow", "B": "blue", "O": "yellow"}
HEX = {"W": "#fbfbf8", "K": "#1b1c20", "R": "#dc2626", "Y": "#f9c900", "B": "#1c56a6", "O": "#f2a500"}
W, H = 200, 130


def code(t):
    m = re.fullmatch(r"([stl])([WKRYB])([WKRYBO])([kbnrwivf]*)(\d?)", t); assert m, t
    return m[1], m[2], m[3], m[4], int(m[5] or (3 if m[1] == "l" else 1))


def name(t):
    s, b, a, o, n = code(t); say = f"{COLOR[a]} arrow{'s' if n > 1 else ''} on {COLOR[b]}"
    edge = ", white rim" if "w" in o else ", thin red border" if "r" in o else ", black border" if set("bn") & set(o) or t == "tWRk" else ""
    return ((say + ", with the speed" if "v" in o else say + ", bright frame" if "f" in o else say + ", long" if s == "l" else "tall, " + say if s == "t" else say) + edge * ("v" not in o)).capitalize()


def sign(t, x, y, w, h, z=1):
    """one sign. z: how large it is, for the lines"""
    s, b, a, o, n = code(t); r = 0 if "r" in o else 3 * z; m = (8 if "n" in o else 6 if "b" in o else 9 if "f" in o else 5 if "w" in o else 5 if "i" in o else 3 if s == "t" else 1.5 if set("kr") & set(o) else 0) * z; f = lambda v: f"{v:.1f}".rstrip("0").rstrip(".")
    out = f'<rect x="{f(x)}" y="{f(y)}" width="{f(w)}" height="{f(h)}" rx="{f(r)}" fill="{"#d6ee1c" if "f" in o else HEX["W" if "w" in o else b]}" stroke="#4a5058" stroke-width="{f(1.2 * z)}"/>'
    if "w" in o: out += f'<rect x="{f(x + 3.5 * z)}" y="{f(y + 3.5 * z)}" width="{f(w - 7 * z)}" height="{f(h - 7 * z)}" rx="{f(2 * z)}" fill="{HEX[b]}"/>'
    if "f" in o: out += f'<rect x="{f(x + 7 * z)}" y="{f(y + 7 * z)}" width="{f(w - 14 * z)}" height="{f(h - 14 * z)}" rx="{f(2 * z)}" fill="{HEX[b]}"/>'
    X, Y, w2, h2 = x + m, y + m, w - 2 * m, h - 2 * m; room = 0
    if "v" in o: room = w2 * .46; out += f'<text x="{f(X + room / 2 - 1)}" y="{f(y + h / 2 + 15 * z)}" font-size="{f(42 * z)}" font-family="Arial,Helvetica,sans-serif" font-weight="700" fill="{HEX[a]}" text-anchor="middle">35</text>'
    p = (w2 - room) / n; thick = w2 / 2 if s != "l" else p * (.3 if a == "O" else .5); deep = h2 / 2 if s == "l" else w2 - thick
    for i in range(n):
        q = X + w2 - deep - thick - (n - 1 - i) * p; pts = [(q, Y), (q + thick, Y), (q + thick + deep, Y + h2 / 2), (q + thick, Y + h2), (q, Y + h2), (q + deep, Y + h2 / 2)]
        lo = X + room; pts = [(max(u, lo), v) for u, v in pts]; out += '<path d="M' + "L".join(f"{f(u)} {f(v)}" for u, v in pts) + f'Z" fill="{HEX[a]}"/>'
    line = lambda d, c, k: f'<rect x="{f(x + d)}" y="{f(y + d)}" width="{f(w - 2 * d)}" height="{f(h - 2 * d)}" rx="{f(max(r - d, 0))}" fill="none" stroke="{c}" stroke-width="{f(k)}"/>'
    return out + ("k" in o and line(.8 * z, HEX["K"], 1.8 * z) or "b" in o and line(2 * z, HEX["K"], 4 * z) or "n" in o and line(4 * z, HEX["K"], 1.8 * z) or "r" in o and line(1 * z, HEX["R"], 2 * z) or "")


def draw(t):
    s, b, a, o, n = code(t); post = lambda x, y, y2, w: f'<rect x="{x - w / 2:g}" y="{y:g}" width="{w:g}" height="{y2 - y:g}" fill="#8b949c"/>'
    back = f'<rect width="{W}" height="{H}" rx="10" fill="#a9cfe2"/><path d="M0 98H{W}V120a10 10 0 0 1-10 10H10a10 10 0 0 1-10-10Z" fill="#86b266"/><path d="M0 130V127Q120 121 {W} 103V113Q150 126 100 130H10Z" fill="#5c636b"/>'
    if s == "l":
        w = 184 if n > 3 else 176 if n == 3 or "v" in o else 132; h = {2: 66, 3: 60, 4: 48, 5: 42}[n]; y = 22 if n < 4 else 30; x = (W - w) / 2
        return back, post(x + w * .22, y + h - 2, 118, 7) + post(x + w * .78, y + h - 2, 116, 7) + sign(t, x, y, w, h), (x, y, w, h)
    k = .76 if s == "t" else 1; out = ""
    for cx, y, h, foot in ((178, 63, 28, 105), (134, 44, 46, 110), (56, 10, 80, 121)): z = h / 80; w = h * k; out += post(cx, y + h - 1, foot, 7 * z) + sign(t, cx - w / 2, y, w, h, z)
    return back, out, (56 - 40 * k, 10, 80 * k, 80)


def source(s, names):
    if s == "compare": return ["Wikipedia", "https://en.wikipedia.org/wiki/Comparison_of_MUTCD-influenced_traffic_signs"]
    a, _, b = s.partition("/"); from urllib.parse import quote
    if a == "wiki": return ["Wikipedia", "https://en.wikipedia.org/wiki/" + quote(b.replace(" ", "_"), safe="()_")]
    if a == "commons": return ["Wikimedia Commons", "https://commons.wikimedia.org/wiki/File:" + quote(b.replace(" ", "_"), safe="()_,;")]
    n, u = s.split(" = "); return [n, u]


def signs(names):
    S = {}
    for l in SIGNS.strip().split("\n"):
        c, t, src, hint = [x.strip() for x in l.split("|")]; assert c not in S and len(hint) <= 110, c; S[c] = (t.split(), source(src, names), hint)
    return S


def near(t): return re.sub(r"[ik\d]", "", t)  # what a player sees from the car: a thin black border, a gap and the number of arrows do not count


if __name__ == "__main__":
    A = wc.read(f"{LEARN}/data/world.js")["layers"]["country"]["items"]; names = {k: v["n"] for k, v in A.items()}; out = f"{LEARN}/img/world-chevrons"; os.makedirs(out, exist_ok=True)
    S = signs(names)
    cover = {k for k, v in A.items() if v["sv"] == 2 and not v.get("t")}; assert set(S) | set(UNKNOWN.split()) == cover and not set(S) & set(UNKNOWN.split()), cover ^ (set(S) | set(UNKNOWN.split()))
    used = {t for v in S.values() for t in v[0]}
    for f in os.listdir(out):
        if f.endswith(".svg") and f[:-4] not in used: os.remove(f"{out}/{f}")
    for t in used:
        back, s, _ = draw(t); open(f"{out}/{t}.svg", "w", encoding="utf-8", newline="\n").write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}">{back}{s}</svg>')
    assert len({t.lower() for t in used}) == len(used), "two pictures with the same name on Windows"; img = lambda t: f"img/world-chevrons/{t}.svg"
    easy = []
    for l in EASY.strip().split("\n"):
        k, g, n, on, also, hint, t = [x.strip() for x in l.split("|")]; assert t in used, t; easy.append(dict(id=k, g=g, n=n, on=on, also=also, hint=hint, src="x", but="", pic=t))
        have = {c for c, v in S.items() if any(x[1:3] == t[1:3] or {x[2], t[2]} == {"Y", "O"} and x[1] == t[1] for x in v[0])}; assert set(on.split()) | set(also.split()) <= have, (k, (set(on.split()) | set(also.split())) - have)
    pairs, more, mid = [], {}, {c: v["l"][0][0] for c, v in A.items()}
    for l in PAIRS.strip().split("\n"):
        p, g, *sides = [x.strip() for x in l.split("|")]; sides = [(x.split(":")[0], x.split(":")[1].split()) for x in sides]; vs = sorted((x[0] for x in sides), key=lambda c: mid[c])  # the button on the left is the country in the west
        for c, ts in sides:
            o = vs[1 - vs.index(c)]
            for t in ts:
                assert t in S[c][0], (p, c, t); assert near(t) not in {near(x) for x in S[o][0]}, (p, t, "is also found in", o)
                i = f"{p}{c}{t}"; pairs.append(dict(id=i, g=g, n=name(t), on=c, also="", hint="", src="x", but="", pic=t)); more[i] = (vs, S[c][1])
    wc.build(LEARN, "world-chevrons", {"easy": easy, "pairs": pairs}, {"x": ("", "")}, lambda lid, r: img(r["pic"]), names)
    D = wc.read(f"{LEARN}/data/world-chevrons.js"); L = D["layers"]
    for k, v in L["easy"]["items"].items():
        if v.get("on"): v["src"] = S[v["on"][0]][1]
    for k, v in L["pairs"]["items"].items(): v["vs"], v["src"] = more[k]; v.pop("hint")
    group = lambda ts: {"YK": "Y", "KY": "Y", "KO": "Y", "WR": "R", "RW": "R"}.get(ts[0][1:3], "O")
    al = L["all"] = {"items": {}}
    for k, v in A.items():
        v = {a: b for a, b in v.items() if a not in ("img", "fh", "city", "aka", "once", "hint", "alt")} | ({"alt": v["alt"]} if v.get("alt") else {})
        if k in S:
            ts, src, hint = S[k]; v |= {"m": group(ts) if k not in ("AU", "JP") else "O", "types": ts, "img": img(ts[0]), "src": src}
            if len(ts) > 1: v["pics"] = [img(t) for t in ts[1:]]
            if hint: v["hint"] = hint
        else: v["skip"] = 2
        al["items"][k] = v
    # the countries stand here with their outlines, the page copies them to the two other layers
    L["easy"]["items"] = {k: v for k, v in L["easy"]["items"].items() if v.get("on")}
    write_js(f"{LEARN}/data/world-chevrons.js", "window.LEARN_DATA", D)
    IX = wc.read(f"{LEARN}/index/world-chevrons.js"); IX["items"]["all"] = [r for r in wc.read(f"{LEARN}/index/world.js")["items"]["country"] if r[0] in S]; write_js(f"{LEARN}/index/world-chevrons.js", '(window.LEARN_INDEX ||= {})["world-chevrons"]', IX)
    print(len(S), "countries:", {c: sum(v.get("m") == c for v in al["items"].values()) for c in "YRO"}, "|", len(easy), "signs,", len(PAIRS.strip().split("\n")), "pairs with", len(pairs), "signs,", len(used), "drawings | gray:", ", ".join(names[c] for c in UNKNOWN.split()))
