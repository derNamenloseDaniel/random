"""Countries that are easily mixed up, two at a time: data, index and a few drawings of learnable-pairs-world.html
  python world_pairs.py <learn dir>          after world.py and all world_*.py: most clues are taken from their maps

PAIRS: one line per pair: id | group | first country: clues | second country: clues
A clue is <map>/<id>, for example lines/orange, or one of OWN, which is drawn here. A clue of one country must not be found in the other one, not even sometimes: checked below."""
import os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import world_clues as wc, world_chevrons as arrows
LEARN = sys.argv[1] if len(sys.argv) > 1 else ""; sys.stdout.reconfigure(encoding="utf-8")
COMPARE = "https://geomastr.com/compare/"

EUROPE = """
nose | nordic | NO: lines/orange lines/longdash bollards/no own/warnwhite arrows/sKO | SE: lines/shortdash bollards/se own/warnyellow arrows/sBYi
sefi | nordic | SE: bollards/se own/onename arrows/sBYi | FI: writing/tie bollards/fi own/twonames arrows/sKY
nodk | nordic | NO: lines/orange writing/vei arrows/sKO | DK: bollards/dk writing/vej lines/squares arrows/sWR
eelv | nordic | EE: writing/ee writing/tee bollards/ee arrows/lRW | LV: writing/lv writing/iela bollards/lv arrows/lWRr
lvlt | nordic | LV: writing/lv writing/iela bollards/lv | LT: writing/lt writing/gatve bollards/lt
czsk | central | CZ: writing/cz own/housered writing/ulice | SK: writing/sk own/housewhite writing/ul
czpl | central | CZ: writing/cz poles/czsk bollards/czsk | PL: writing/pl poles/pl bollards/pl
deat | central | DE: bollards/de poles/de | AT: bollards/at plates/redlines
chat | central | CH: writing/schweiz plates/nostrip bollards/ch arrows/tKW | AT: plates/redlines bollards/at arrows/sWR
huro | central | HU: writing/hu writing/utca bollards/hu arrows/lRW | RO: writing/ro writing/strada arrows/lWR
sihr | central | SI: plates/greenframe bollards/sime arrows/sWKk | HR: writing/hr bollards/hr
gbie | west | IE: lines/yellowdash own/warndiamond arrows/lKY | GB: plates/rear lines/reflect bollards/gb arrows/lKW
nlbe | west | BE: plates/redfont bollards/be poles/be | NL: plates/yellowstrip lines/green bollards/nl
frbe | west | FR: lines/verylong bollards/fr poles/fr arrows/sBWw | BE: plates/redfont bollards/be poles/be arrows/lWR
ptes | west | PT: writing/pt plates/yellowright poles/pt arrows/sKYi | ES: writing/es writing/calle poles/esfr arrows/lBW
uaru | east | UA: writing/ua plates/uastrip writing/vul | RU: writing/ru plates/nostrip writing/ulcyr
rukz | east | RU: plates/nostrip | KZ: writing/kz bollards/kz writing/koshesi arrows/sYK
rsbg | east | RS: writing/rs bollards/rs | BG: writing/bg poles/bg
mkbg | east | MK: writing/mk plates/redblock | BG: writing/bg poles/bg
grcy | east | GR: own/right bollards/gr arrows/sKW | CY: own/left bollards/cy arrows/lWR
"""
ASIA = """
thla | southeast | TH: writing/thai own/left | LA: writing/lao own/right plates/yellow
thkh | southeast | TH: writing/thai own/left poles/thla arrows/tYK | KH: writing/khmer own/right poles/kh arrows/lKY
myid | southeast | MY: plates/blocks2 lines/bars poles/my | ID: plates/blocks3 poles/id
krjp | eastasia | KR: writing/korean poles/kr own/right | JP: writing/japanese poles/jp own/left arrows/lWR2
twkr | eastasia | TW: writing/chinese poles/tw lines/rededge | KR: writing/korean poles/kr bollards/kr
kgmn | eastasia | KG: bollards/kg plates/redstrip writing/kochosu | MN: bollards/mn poles/mn writing/gudamj
inbd | southasia | IN: writing/devanagari poles/in | BD: plates/turquoise bollards/bd arrows/sKW
inlk | southasia | IN: writing/devanagari poles/in | LK: writing/sinhala poles/lk bollards/lk
npbt | southasia | NP: writing/devanagari poles/np | BT: writing/lam poles/bt
iljo | dry | IL: writing/hebrew plates/yellowstrip | JO: own/nohebrew
ghke | dry | GH: own/right | KE: own/left plates/square
rwug | dry | RW: own/right writing/kn | UG: own/left
"""
AMERICA = """
usca | north | US: own/speedlimit | CA: own/maximum own/arret
mxgt | north | MX: bollards/mx poles/mx | GT: bollards/gt poles/gt
crpa | north | CR: own/redtaxi poles/crnum | PA: own/yellowtaxi plates/turqbar
coec | andes | EC: plates/orange poles/ec bollards/ec | CO: plates/yellow poles/co writing/carrera
ecpe | andes | EC: plates/orange bollards/ec | PE: lines/nomiddle bollards/pe
pebo | andes | PE: lines/nomiddle bollards/pe | BO: lines/mix poles/bo
clar | south | CL: lines/allyellow plates/orange poles/cl arrows/tYK | AR: plates/dot poles/ar arrows/tWRk
aruy | south | AR: plates/dot poles/ar arrows/tWRk | UY: lines/triple poles/uy bollards/uy arrows/tYK
brpt | south | BR: lines/double plates/bluebar poles/br | PT: plates/yellowright poles/pt bollards/pt
aunz | oceania | AU: bollards/au poles/au arrows/sKWi | NZ: bollards/nz poles/nz arrows/tYKn
"""
# drawn here: name | how to recognize it | source, empty: the comparison of the two countries on Geomastr
OWN = {
    "warnwhite": ("White warning sign", "Triangle with a red edge, white inside.", ""), "warnyellow": ("Yellow warning sign", "Triangle with a red edge, yellow inside.", ""), "warndiamond": ("Yellow diamond", "Warning signs stand on their tip and are yellow, as in America.", "plonkit/ireland"),
    "onename": ("Place names in one language", "Swedish only.", ""), "twonames": ("Place names in two languages", "Finnish and Swedish, on the coast in the south and west.", ""), "nohebrew": ("Arabic and English only", "Road signs without Hebrew.", ""),
    "left": ("They drive on the left", "Look at the other cars and at the parked ones.", ""), "right": ("They drive on the right", "Look at the other cars and at the parked ones.", ""),
    "housered": ("House number on red or blue", "The number is white on a colored plate.", "plonkit/czechia"), "housewhite": ("House number on white", "Dark number, with a thin red or black border.", "plonkit/slovakia"),
    "speedlimit": ("SPEED LIMIT", "In miles, on a tall white sign.", "plonkit/united-states"), "maximum": ("MAXIMUM", "In kilometers, on a tall white sign.", "plonkit/canada"), "arret": ("Stop sign with ARRÊT", "Only in the parts that speak French, most of all in Quebec.", "plonkit/canada"),
    "redtaxi": ("Red taxis", "With a yellow triangle on the door.", "plonkit/costa-rica"), "yellowtaxi": ("Yellow taxis", "With a checkered stripe along the side.", "plonkit/panama"),
}
SLUG = {"US": "united-states", "GB": "united-kingdom", "CZ": "czech-republic"}
W, H = 200, 130


def draw(k):
    bg = f'<rect width="{W}" height="{H}" rx="10" fill="#a9cfe2"/><path d="M0 100H{W}V120a10 10 0 0 1-10 10H10a10 10 0 0 1-10-10Z" fill="#86b266"/>'; pole = '<rect x="96" y="60" width="8" height="58" fill="#8b949c"/>'
    T = lambda x, y, s, t, c="#1b1c20", w=700: f'<text x="{x}" y="{y}" font-size="{s}" font-family="Arial,Helvetica,sans-serif" font-weight="{w}" fill="{c}" text-anchor="middle">{t}</text>'
    if k in ("warnwhite", "warnyellow"): s = pole + f'<path d="M100 16L144 90H56Z" fill="{"#fff" if k == "warnwhite" else "#f9c900"}" stroke="#d92c2c" stroke-width="11" stroke-linejoin="round"/><path d="M96 80V66q0-8 8-12l-2-4 12 1-5 11-3-4q-4 3-4 8v14Z" fill="#1b1c20"/>'
    elif k == "warndiamond": s = pole + '<path d="M100 10L142 52 100 94 58 52Z" fill="#f9c900" stroke="#1b1c20" stroke-width="4" stroke-linejoin="round"/><path d="M95 74V54q0-9 9-13l-2-5 14 1-6 13-3-4q-5 3-5 9v19Z" fill="#1b1c20"/>'
    elif k in ("left", "right"):
        x, back = (66, 134) if k == "left" else (134, 66); s = '<path d="M28 130L78 26H122L172 130Z" fill="#5c636b"/>' + "".join(f'<rect x="{100 - w / 2}" y="{y}" width="{w}" height="{h}" fill="#fff"/>' for y, w, h in ((34, 2, 10), (54, 3, 14), (80, 4, 18), (110, 5, 20)))
        car = lambda x, y, z, c, l: f'<g transform="translate({x} {y}) scale({z})"><rect x="-19" y="-14" width="38" height="26" rx="6" fill="{c}"/><path d="M-14 -14l5 -13h18l5 13Z" fill="#dbe7ee" stroke="{c}" stroke-width="3"/><rect x="-16" y="10" width="8" height="7" rx="2" fill="#1b1c20"/><rect x="8" y="10" width="8" height="7" rx="2" fill="#1b1c20"/><rect x="-16" y="-6" width="8" height="5" rx="2" fill="{l}"/><rect x="8" y="-6" width="8" height="5" rx="2" fill="{l}"/></g>'
        s += car(100 + (x - 100) * .42, 52, .55, "#2f6fc4", "#fff3b0" if 0 else "#ff5a4d") + car(100 + (back - 100) * .5, 64, .72, "#d8dde2", "#fff3b0") + f'<path d="M{x} 124V98M{x - 9} 107L{x} 96L{x + 9} 107" fill="none" stroke="#f4c430" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>'
    elif k in ("onename", "twonames"):
        a = k == "onename"; s = '<rect x="38" y="60" width="7" height="58" fill="#8b949c"/><rect x="155" y="60" width="7" height="58" fill="#8b949c"/><rect x="16" y="16" width="168" height="70" rx="6" fill="#1f5fae" stroke="#fff" stroke-width="4"/>' + (T(100, 60, 26, "Göteborg", "#fff") if a else T(100, 47, 23, "Turku", "#fff") + T(100, 74, 23, "Åbo", "#fff"))
    elif k == "nohebrew":
        import glyphs; glyphs.RANGES.insert(0, (0x600, 0x6FF, "NotoSansArabic")); s = '<rect x="38" y="60" width="7" height="58" fill="#8b949c"/><rect x="155" y="60" width="7" height="58" fill="#8b949c"/><rect x="16" y="12" width="168" height="78" rx="6" fill="#1b7a48" stroke="#fff" stroke-width="4"/>' + glyphs.text("عمان", 100, 46, 28, fill="#fff", width=130) + T(100, 78, 23, "Amman", "#fff")
    elif k in ("housered", "housewhite"):
        bg = f'<rect width="{W}" height="{H}" rx="10" fill="#e3d5bd"/><path d="M0 40H{W}M0 85H{W}" stroke="#d3c3a6" stroke-width="2"/>'; a = k == "housered"
        s = f'<rect x="{20 if a else 52}" y="34" width="{74 if a else 96}" height="62" rx="5" fill="{"#c4262e" if a else "#fff"}" stroke="{"#fff" if a else "#c4262e"}" stroke-width="3"/>' + T(57 if a else 100, 80, 42, "27" if a else "148", "#fff" if a else "#1b1c20") + ('<rect x="106" y="34" width="74" height="62" rx="5" fill="#1f4f9c" stroke="#fff" stroke-width="3"/>' + T(143, 80, 42, "8", "#fff") if a else "")
    elif k in ("speedlimit", "maximum"):
        a = k == "speedlimit"; s = pole + f'<rect x="64" y="8" width="72" height="92" rx="6" fill="#fff" stroke="#1b1c20" stroke-width="3"/>' + (T(100, 28, 15, "SPEED") + T(100, 44, 15, "LIMIT") + T(100, 88, 46, "55") if a else T(100, 27, 12.5, "MAXIMUM") + T(100, 72, 46, "80") + T(100, 91, 15, "km/h"))
    elif k == "arret": s = pole + '<path d="M82 8H118L144 34V70L118 96H82L56 70V34Z" fill="#c4262e" stroke="#fff" stroke-width="4"/>' + T(100, 61, 24, "ARRÊT", "#fff")
    elif k in ("redtaxi", "yellowtaxi"):
        a = k == "redtaxi"; c = "#cf2b2b" if a else "#f5c518"; bg = f'<rect width="{W}" height="{H}" rx="10" fill="#a9cfe2"/><path d="M0 84H{W}V120a10 10 0 0 1-10 10H10a10 10 0 0 1-10-10Z" fill="#8b9096"/>'
        s = f'<path d="M20 98V78Q21 70 34 68L56 65 78 43Q82 39 90 39H134Q142 39 148 44L166 65 182 69Q190 71 190 80V98Z" fill="{c}"/><path d="M66 65L84 47H108V65ZM114 65V47H134L151 65Z" fill="#54626f"/><rect x="99" y="31" width="24" height="8" rx="2" fill="{"#f5c518" if a else "#fff"}"/>'
        s += '<path d="M111 72L122 90H100Z" fill="#f5c518"/>' if a else "".join(f'<rect x="{58 + i * 6}" y="{76 + j * 6}" width="6" height="6" fill="{"#1b1c20" if (i + j) % 2 else "#fff"}"/>' for i in range(16) for j in range(2))
        s += "".join(f'<circle cx="{x}" cy="98" r="14" fill="#1b1c20"/><circle cx="{x}" cy="98" r="6" fill="#aeb6bd"/>' for x in (56, 156))
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}">{bg}{s}</svg>'


if __name__ == "__main__":
    os.makedirs(f"{LEARN}/img/world-pairs", exist_ok=True); names = {k: v["n"] for k, v in wc.read(f"{LEARN}/data/world.js")["layers"]["country"]["items"].items()}; at = {k: v["l"][0][0] for k, v in wc.read(f"{LEARN}/data/world.js")["layers"]["country"]["items"].items()}
    M = {m: {k: v for l in wc.read(f"{LEARN}/data/world-{m}.js")["layers"].values() for k, v in l["items"].items() if v.get("on") and not v.get("two")} for m in "lines writing plates bollards poles".split()}
    SIGNS = arrows.signs(names)
    STREET = {k: v for k, v in wc.read(f"{LEARN}/data/world-writing.js")["layers"]["street"]["items"].items() if v.get("on")}; LETTER = {k: v for k, v in wc.read(f"{LEARN}/data/world-writing.js")["layers"]["letter"]["items"].items() if v.get("on")}
    assert not set(STREET) & set(LETTER); layers, extra = {}, {}
    for lid, text in (("europe", EUROPE), ("asia", ASIA), ("america", AMERICA)):
        T = layers[lid] = []
        for line in text.strip().split("\n"):
            p, g, *sides = [x.strip() for x in line.split("|")]; S = [(s.split(":")[0], s.split(":")[1].split()) for s in sides]; vs = sorted((S[0][0], S[1][0]), key=lambda c: at[c])  # the button on the left is the country in the west
            slug = "-vs-".join(sorted(SLUG.get(c, re.sub(r"[ .]+", "-", names[c].lower())) for c in vs))
            for me, clues in S:
                other = vs[1 - vs.index(me)]
                for c in clues:
                    m, k = c.split("/"); assert len(p) == 4; i = f"{p}{m[:2].title()}{k}"
                    if m == "own":
                        n, hint, src = OWN[k]; img = f"img/world-pairs/{k}.svg"; open(f"{LEARN}/{img}", "w", encoding="utf-8", newline="\n").write(draw(k)); src = wc.source(src, {}, names) if src else [f"Geomastr: {names[vs[0]]} and {names[vs[1]]}", COMPARE + slug]
                    elif m == "arrows":  # signs of world_chevrons.py, only if the other country has none like it
                        assert k in SIGNS[me][0], (i, k); assert arrows.near(k) not in {arrows.near(t) for t in SIGNS[other][0]}, (i, "is also found in", other)
                        n, hint, src, img = arrows.name(k), "The arrow signs in sharp curves.", SIGNS[me][1], f"img/world-chevrons/{k}.svg"
                    else:
                        v = M[m][k]; assert me in v["on"], (i, me, v["on"]); assert other not in v["on"] + v.get("also", []), (i, "is also found in", other); n, hint, src, img = v["n"], v.get("hint", ""), v.get("src"), v["img"]
                    T.append(dict(id=i, g=g, n=n, on=me, also="", hint=hint if len(hint) <= 110 else "", src="x", but="", pic="")); extra[i] = (vs, src, img)
    wc.build(LEARN, "world-pairs", layers, {"x": ("", "")}, lambda lid, r: extra[r["id"]][2], names)
    # which two countries, and the source of the clue
    D = wc.read(f"{LEARN}/data/world-pairs.js")
    for l in D["layers"].values():
        for k, v in l["items"].items():
            if k in extra:
                v["vs"] = extra[k][0]
                if extra[k][1]: v["src"] = extra[k][1]
                else: v.pop("src")
                if not v["hint"]: v.pop("hint")
    wc.write_js(f"{LEARN}/data/world-pairs.js", "window.LEARN_DATA", D); print({l: (len({r["id"][:4] for r in t}), len(t)) for l, t in layers.items()})
