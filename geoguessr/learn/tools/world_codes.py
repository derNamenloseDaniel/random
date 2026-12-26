"""Internet endings and calling codes of the countries: data, index and drawings of learnable-country-codes-world.html
  FONTS=<folder with NotoSans.ttf> python -X utf8 world_codes.py <learn dir>          after world.py

CALL = calling code of every country and territory. Compared: libphonenumber (Google, resources/PhoneNumberMetadata.xml) and Wikipedia "List of telephone country codes", both after the list of the ITU (E.164).
Endings: the ISO code in small letters, only the United Kingdom has uk. Compared: Public Suffix List (publicsuffix.org, links to IANA) and Wikipedia "Country code top-level domain". NONE has no ending in use.
HINT and CHINT: one short sentence. The second levels in them (.co.uk) are in the Public Suffix List.
Layer mix: one item per country with both pictures, each question shows another one, and the hint is the pair (.ch = +41). A code of several countries is an item of its own."""
import os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import glyphs, world_clues as wc
from maplib import write_js
LEARN = sys.argv[1]; sys.stdout.reconfigure(encoding="utf-8")
CALL = {}
for l in """1 US CA DO BS BB AI AG VG VI KY BM GD TC JM MS MP GU AS SX LC DM VC PR TT KN
7 RU KZ
20 EG|211 SS|212 MA|213 DZ|216 TN|218 LY|220 GM|221 SN|222 MR|223 ML|224 GN|225 CI|226 BF|227 NE|228 TG|229 BJ|230 MU|231 LR|232 SL|233 GH|234 NG|235 TD|236 CF|237 CM|238 CV|239 ST|240 GQ|241 GA|242 CG|243 CD|244 AO|245 GW|248 SC|249 SD|250 RW|251 ET|252 SO|253 DJ|254 KE|255 TZ|256 UG|257 BI|258 MZ|260 ZM|261 MG|262 RE YT|263 ZW|264 NA|265 MW|266 LS|267 BW|268 SZ|269 KM|27 ZA|290 SH|291 ER|297 AW|298 FO|299 GL
30 GR|31 NL|32 BE|33 FR|34 ES|350 GI|351 PT|352 LU|353 IE|354 IS|355 AL|356 MT|357 CY|358 FI AX|359 BG|36 HU|370 LT|371 LV|372 EE|373 MD|374 AM|375 BY|376 AD|377 MC|378 SM|380 UA|381 RS|382 ME|383 XK|385 HR|386 SI|387 BA|389 MK|39 IT VA
40 RO|41 CH|420 CZ|421 SK|423 LI|43 AT|44 GB GG IM JE|45 DK|46 SE|47 NO SJ|48 PL|49 DE
500 FK GS|501 BZ|502 GT|503 SV|504 HN|505 NI|506 CR|507 PA|508 PM|509 HT|51 PE|52 MX|53 CU|54 AR|55 BR|56 CL|57 CO|58 VE|590 GP BL MF|591 BO|592 GY|593 EC|594 GF|595 PY|596 MQ|597 SR|598 UY|599 CW BQ
60 MY|61 AU CX CC|62 ID|63 PH|64 NZ PN|65 SG|66 TH|670 TL|672 NF|673 BN|674 NR|675 PG|676 TO|677 SB|678 VU|679 FJ|680 PW|681 WF|682 CK|683 NU|685 WS|686 KI|687 NC|688 TV|689 PF|690 TK|691 FM|692 MH
81 JP|82 KR|84 VN|850 KP|852 HK|853 MO|855 KH|856 LA|86 CN|880 BD|886 TW
90 TR|91 IN|92 PK|93 AF|94 LK|95 MM|960 MV|961 LB|962 JO|963 SY|964 IQ|965 KW|966 SA|967 YE|968 OM|970 PS|971 AE|972 IL|973 BH|974 QA|975 BT|976 MN|977 NP|98 IR|992 TJ|993 TM|994 AZ|995 GE|996 KG|998 UZ""".replace("\n", "|").split("|"): c, *ks = l.split(); CALL[c] = ks
MAIN = {"1": "US CA DO", "44": "GB", "47": "NO", "61": "AU", "39": "IT", "358": "FI", "500": "FK", "599": "CW", "590": "GP", "64": "NZ", "262": "RE"}  # where a code of several countries is asked for, the others are no mistake
NONE = {"XK", "BL", "MF", "BQ", "SJ"}  # .xk, .bl, .mf and .bq are not in the root zone, .sj takes no registrations
TLD = lambda k: "uk" if k == "GB" else k.lower()

GROUP = {"own": "de es ch hr ee is za kh", "sea": "th la vn my sg ph bn mm tl nz pg fj sb vu ws to ki tv nr mh fm pw ck nu tk nf cx cc gu mp as nc pf wf pn", "twin": "at au si sk lt lv lu li ie il in id ro rs ru pl pt"}  # groups of the endings, all others: the continent
HINT = {
    "de": "Deutschland.", "es": "España.", "ch": "Confoederatio Helvetica, the Latin name.", "hr": "Hrvatska.", "ee": "Eesti.", "is": "Ísland.", "za": "Zuid-Afrika, the Dutch name. Often .co.za.", "kh": "From Khmer, the people and their language.",
    "at": "The country in the Alps. Australia is .au.", "au": "Often .com.au. Austria is .at.", "si": "South of Austria. Slovakia is .sk.", "sk": "East of Austria. Slovenia is .si.", "lt": "The south of the three Baltic states. Latvia is .lv.", "lv": "The middle of the three Baltic states. Lithuania is .lt.",
    "lu": "Small, next to Belgium, Germany and France.", "li": "Tiny, between Switzerland and Austria.", "ie": "The island west of Great Britain. Iceland is .is.", "il": "Often .co.il. The Middle East, not Italy.", "in": "Also .co.in. Indonesia is .id.", "id": "Also .co.id. India is .in.",
    "ro": "Southeastern Europe. Serbia is .rs, Russia .ru.", "rs": "Republika Srbija. Russia is .ru, Romania .ro.", "ru": "The largest country. Serbia is .rs, Romania .ro.", "pl": "Between Germany and Ukraine. Portugal is .pt.", "pt": "The west of the Iberian Peninsula. Poland is .pl.",
    "uk": "Often .co.uk. Ireland is .ie.", "tr": "Often .com.tr.", "ua": "Also .com.ua.", "mk": "From Makedonija. Montenegro is .me.", "cy": "Also .com.cy.", "me": "Montenegro. North Macedonia is .mk.",
    "jp": "Often .co.jp.", "kr": "Often .co.kr.", "tw": "Often .com.tw.", "th": "Often .co.th.", "my": "Often .com.my.", "sg": "Often .com.sg.", "ph": "Often .com.ph.", "bd": "Often .com.bd.", "np": "Often .com.np.", "lb": "Often .com.lb.",
    "ng": "Often .com.ng.", "ke": "Often .co.ke.", "ug": "Often .co.ug.", "gh": "Also .com.gh.", "na": "Also .com.na.", "bw": "Often .co.bw.", "ls": "Often .co.ls.", "sz": "Often .co.sz.",
    "mx": "Often .com.mx.", "gt": "Often .com.gt.", "cr": "Also .co.cr.", "do": "Also .com.do.", "co": "Often .com.co.", "ec": "Also .com.ec.", "pe": "Often .com.pe.", "bo": "Also .com.bo.", "br": "Mostly .com.br.", "py": "Often .com.py.", "uy": "Often .com.uy.", "ar": "Mostly .com.ar.",
    "nz": "Often .co.nz.", "pk": "Often .com.pk.", "eg": "Often .com.eg.", "tz": "Often .co.tz.", "zw": "Often .co.zw.", "ve": "Often .com.ve.", "sv": "Often .com.sv.", "ni": "Often .com.ni.", "hk": "Often .com.hk.", "sa": "Also .com.sa.", "cn": "Also .com.cn.",
}
BUT = {"co": "Companies all over the world use .co as a short .com.", "me": "Also used all over the world, for personal pages.", "la": "Los Angeles uses it, too.", "tv": "Used by TV channels all over the world.", "ai": "Used by companies for artificial intelligence.", "fm": "Used by radio stations.", "es": "In Catalunya many addresses end in .cat."}
CHINT = {
    "1": "The three digits behind it tell the state, province or island.", "7": "Two countries. In Kazakhstan the next digit is 6 or 7.", "27": "Two digits. Nearly all of Africa has three.", "20": "Two digits. Nearly all of Africa has three.",
    "39": "The Vatican has it, too.", "370": "+370, +371, +372: the Baltic states from south to north.", "371": "+370, +371, +372: the Baltic states from south to north.", "372": "+370, +371, +372: the Baltic states from south to north.",
    "380": "The only +38 that was never a part of Yugoslavia.", "420": "+42 was Czechoslovakia, now it is +420 and +421.", "421": "+42 was Czechoslovakia, now it is +420 and +421.", "423": "Between +41 and +43, on the map and by number.",
    "84": "Its two neighbors in the west are +855 and +856.", "855": "+855 and +856 are neighbors, and both border on +84.", "856": "+855 and +856 are neighbors, and both border on +84.", "970": "Next to +972, on the map and by number.", "972": "Next to +970, on the map and by number.",
    "45": "+45, +46, +47: Scandinavia.", "46": "+45, +46, +47: Scandinavia.", "47": "+45, +46, +47: Scandinavia.", "65": "Next to +60, only one city.",
}
for c in "381 382 383 385 386 387 389".split(): CHINT[c] = "+381 to +389 were all Yugoslavia once."
fam = lambda c: "one" if c in "17" else "f2" if c[0] == "2" else "f3" if c[0] == "3" and len(c) == 2 else "f35" if c[:2] == "35" else "f37" if c[0] == "3" else "f" + c[0]

W, H = 240, 110
rect = lambda x, y, w, h, f, r=0, more="": f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{f}"{more}/>'
PLATE = rect(3, 3, W - 6, H - 6, "#fff", 9, ' stroke="#39424f" stroke-width="3"')
GLOBE = '<g fill="none" stroke="#8a94a3" stroke-width="3.5"><circle cx="31" cy="55" r="15"/><ellipse cx="31" cy="55" rx="6.5" ry="15"/><path d="M16 55h30"/></g>'
PHONE = '<path fill="#8a94a3" d="M21.5 40.500c2.500-1.800 5.500-1.200 6.800 1.200l2.600 4.900c1 2 .5 3.900-1.200 5.200l-1.900 1.400c1.900 4 4.900 7.300 8.700 9.500l1.600-1.700c1.400-1.600 3.400-1.900 5.300-.8l4.600 2.900c2.300 1.500 2.700 4.500.8 6.800-3.300 4-8.500 4.900-13.300 2.300-8-4.200-14-11-17-19.500-1.700-4.900-1.200-9.500 3-12.200z"/>'.replace(".500", ".5")


def wide(t, size): # width of a text in NotoSans
    f = glyphs._font("NotoSans", 700); b = glyphs.hb.Buffer(); b.add_str(t); b.guess_segment_properties(); glyphs.hb.shape(f, b); return sum(p.x_advance for p in b.glyph_positions) / f.face.upem * size
def ending(t):
    s = min(58, 58 * 118 / wide("." + t, 58)); w = wide("." + t, s); x = W - 16 - w; return glyphs.svg(W, H, PLATE + GLOBE + rect(54, 58, round(x - 60, 1), 15, "#c9cfd7", 4) + glyphs.text("." + t, x, 73, s, "start", 700, "#1b2330"))
def calling(c):
    s = 58 if len(c) < 3 else 50; w = wide("+" + c, s); x = 56 + w + 9; r = W - 16 - x; return glyphs.svg(W, H, PLATE + PHONE + glyphs.text("+" + c, 54, 74, s, "start", 700, "#1b2330") + (rect(round(x, 1), 59, round(r * .4, 1), 15, "#c9cfd7", 4) + rect(round(x + r * .4 + 6, 1), 59, round(r * .6 - 6, 1), 15, "#c9cfd7", 4)))


def put(name, svg):
    f = f"img/world-codes/{name}.svg"; open(f"{LEARN}/{f}", "w", encoding="utf-8", newline="\n").write(svg); return f


if __name__ == "__main__":
    os.makedirs(f"{LEARN}/img/world-codes", exist_ok=True)
    A = wc.read(f"{LEARN}/data/world.js")["layers"]["country"]["items"]; code = {k: c for c, ks in CALL.items() for k in ks}; assert set(code) == set(A), set(code) ^ set(A)
    near = lambda k: A[k]["sv"] == 2 and not A[k].get("t"); has = lambda ks: any(near(k) for k in ks); star = lambda ks: "" if has(ks) else "*"; SRC = {"itu": ("Wikipedia: country calling codes", "https://en.wikipedia.org/wiki/List_of_telephone_country_codes")}
    pic = {}; group = {t: g for g, v in GROUP.items() for t in v.split()}; E, C, M = [], [], []; shared = set()
    for k in A:
        if k in NONE: continue
        t = TLD(k); pic["." + t] = put(t, ending(t)); SRC["i" + t] = (f"IANA: .{t}", f"https://www.iana.org/domains/root/db/{t}.html")
        E.append(dict(id=star([k]) + t, g=group.get(t) or A[k]["g"], n="." + t, on=k, also="", hint=HINT.get(t, ""), src="i" + t, but=BUT.get(t, ""), img=pic["." + t]))
    for c, ks in CALL.items():
        pic["+" + c] = put("c" + c, calling(c)); on = MAIN.get(c, " ".join(ks)).split(); also = [k for k in ks if k not in on and A[k].get("t") not in on] + (["PS"] if c == "972" else [])  # a territory of the country counts as right anyway
        r = dict(id=star(on) + "c" + c, g=fam(c), n="+" + c, on=" ".join(on), also=" ".join(also), hint=CHINT.get(c, ""), src="itu", but="", img=pic["+" + c]); C.append(r)
        if len(on) > 1: M.append({**r, "g": A[on[0]]["g"]}); shared |= set(ks)
    for k in A:
        t, c = TLD(k), code[k]; own = [x for x in ([] if k in NONE else ["." + t]) + ([] if k in shared or k not in MAIN.get(c, k).split() else ["+" + c])]
        if own: M.append(dict(id=star([k]) + "m" + k, g=A[k]["g"], n=" ".join(own), on=k, also="", hint="" if k in NONE else f".{t} = +{c}", src="i" + t if own[0][0] == "." else "itu", but="", img=pic[own[0]], pics=[pic[x] for x in own[1:]]))
    for T in (E, C, M): T.sort(key=lambda r: ("*" in r["id"], r["n"] if T is not C else int(r["n"])))
    def extra(k, v): v["e"] = "" if k in NONE else "." + TLD(k); v["cc"] = "+" + code[k]; v["f"] = fam(code[k])
    wc.build(LEARN, "world-codes", {"end": E, "call": C, "mix": M}, SRC, lambda lid, r: r["img"], extra=extra)
    psl = os.environ.get("PSL")  # check: every ending and second level is in the Public Suffix List
    if psl:
        P = set(l.strip().replace("*.", "") for l in open(psl, encoding="utf-8")); print("not in the list:", [r["n"] for r in E if r["n"][1:] not in P], [x for h in HINT.values() for x in re.findall(r"\.(com?\.\w\w)", h) if x not in P])
