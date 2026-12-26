"""Pictures for the pole pages of Japan, Indonesia and India and for the Indian languages. All of them are own drawings, no photos are used.

    FONTS=<folder with the Noto fonts, see glyphs.py> python asia_pictures.py <learn dir> [japan-poles|indonesia-poles|india-poles|india-languages ...]

What they show comes from (texts and example photos, only looked at):
  Japan      https://note.com/91rp0jno/n/n21c29e7d3d0a (plates and guy wire covers, with photos), https://wikiwiki.jp/geoguessr/電柱/日本
  Indonesia  https://www.youtube.com/watch?v=-mgoi9gJh-g (Azuryne), https://www.plonkit.net/indonesia, pole chart by bullfrogggy on geodummy.com
  India      https://www.plonkit.net/india (texts), https://www.youtube.com/watch?v=X8z58YidC18, https://www.youtube.com/watch?v=tcoOflz5yiw
On pole tops the part to look at is orange."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from glyphs import svg, text as T
OUT = os.path.abspath(sys.argv[1]); WANT = sys.argv[2:]
HOT, STEEL, POLE, SKY, INK = "#e8590c", "#4c5663", "#a9b0b8", "#e6eef5", "#1b2330"
f = lambda v: f"{v:.1f}".rstrip("0").rstrip(".") if isinstance(v, float) else str(v)


def save(key, name, w, h, body):
    if WANT and key not in WANT: return
    d = os.path.join(OUT, "img", key); os.makedirs(d, exist_ok=True); open(os.path.join(d, name + ".svg"), "w", encoding="utf-8", newline="\n").write(svg(w, h, body))


def rect(x, y, w, h, c, r=0, more=""):
    round_ = f' rx="{r}"' if r else ""
    return f'<rect x="{f(x)}" y="{f(y)}" width="{f(w)}" height="{f(h)}"{round_} fill="{c}"{more}/>'


pts = lambda p: "L".join(f"{f(x)} {f(y)}" for x, y in p)
def line(p, c=STEEL, w=7, close=False): return f'<path d="M{pts(p)}{"Z" if close else ""}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round"/>'
def poly(p, c): return f'<path d="M{pts(p)}Z" fill="{c}"/>'
def ins(x, y, c="#6b3f2a"): return "".join(rect(x - w / 2, y - t, w, 6, c, 2) for w, t in ((13, 6), (17, 13), (17, 20), (11, 27)))  # an insulator that stands on y
def card(w, h, body, bg=SKY): return rect(0, 0, w, h, bg, 12) + body
def pole(x, top, w=17, c=POLE, h=180): return rect(x - w / 2, top, w, h - top, c)


# ---------------------------------------------------------------- pole tops, 200 x 180
def top(key, name, *parts): save(key, name, 200, 180, card(200, 180, "".join(parts)))
BAR = lambda y=66, a=20, b=180, c=STEEL: rect(a, y, b - a, 10, c, 2)
three = lambda y, *x: "".join(ins(v, y) for v in x)

K = "indonesia-poles"
EVEN = lambda: pole(100, 66) + BAR() + three(66, 30, 100, 170)
UNEVEN = lambda x=66: pole(x, 60) + BAR() + three(66, 30, 108, 170)
top(K, "triangle", EVEN(), poly([(80, 76), (120, 76), (109, 104), (91, 104)], HOT))
top(K, "trident", pole(100, 44), rect(20, 84, 160, 10, STEEL, 2), three(84, 30, 170), line([(66, 92), (100, 130), (134, 92)], STEEL, 5), ins(100, 44, HOT), rect(91.5, 44, 17, 40, HOT))
top(K, "extended", rect(56, 16, 20, 58, HOT, 3), pole(66, 74), BAR(), three(66, 30, 108, 170), line([(128, 74), (68, 128)], STEEL, 5))
top(K, "box", EVEN(), rect(82, 76, 36, 32, HOT, 3), rect(91.5, 108, 17, 72, POLE))
top(K, "long", EVEN(), line([(174, 74), (102, 152)], HOT, 9))
top(K, "even", EVEN(), line([(56, 74), (98, 116)], HOT, 7), line([(144, 74), (102, 116)], HOT, 7))
top(K, "uneven", UNEVEN(), line([(120, 74), (68, 122)], HOT, 8))
top(K, "channel", EVEN(), line([(48, 74), (80, 108)], STEEL, 5), line([(152, 74), (120, 108)], STEEL, 5), line([(74, 110), (126, 110)], HOT, 10))
top(K, "two", UNEVEN(), line([(26, 74), (64, 118)], HOT, 8), line([(120, 74), (68, 118)], HOT, 8))
top(K, "unevenlong", UNEVEN(), line([(174, 74), (68, 154)], HOT, 9))
top(K, "onetwo", pole(100, 60), BAR(), ins(34, 66, HOT), ins(140, 66, HOT), ins(172, 66, HOT), line([(58, 74), (98, 114)], STEEL, 5), line([(142, 74), (102, 114)], STEEL, 5))
top(K, "steep", EVEN(), line([(58, 74), (82, 122)], STEEL, 6), line([(142, 74), (118, 122)], STEEL, 6), line([(70, 122), (130, 122)], HOT, 9))


def band(name, *b, own=None):  # the upper part of a thin black pole beside the normal one
    save(K, name, 120, 180, card(120, 180, own or rect(20, 0, 22, 180, POLE) + rect(72, 14, 20, 166, "#23272e") + "".join(rect(71, y, 22, h, c) for y, h, c in b)))


LILAC, GREEN, PINK, GRAY, YEL = "#a9b8f0", "#5fd038", "#ef7fb0", "#c2c7cd", "#f7cf1c"
band("bandsgap", (44, 24, LILAC), (84, 24, GREEN)); band("bandstouch", (44, 26, "#b79aea"), (70, 26, GREEN)); band("bandspink", (44, 26, PINK), (70, 26, GRAY))
band("yellow", (80, 24, YEL)); band("yellowtop", (14, 20, YEL), (80, 24, YEL))
band("bluetext", own=rect(36, 0, 48, 180, POLE) + rect(36, 62, 48, 50, "#1d3f94") + "".join(T(t, 60, y, 15, fill="#fff", width=42) for t, y in (("KD 104", 84), ("PLN 27", 104))))

K = "india-poles"
CON = "#b9b5aa"
con = lambda y, x=100, w=26: pole(x, y, w, CON) + rect(x + w / 2 - 6, y, 6, 180 - y, "#a29d91")
arm = lambda y, a, b, c=STEEL: rect(a, y, b - a, 8, c, 2)
top(K, "trident", con(48), ins(100, 48, HOT), arm(98, 34, 166, HOT), ins(44, 98, HOT), ins(156, 98, HOT))
top(K, "metaltrident", pole(100, 40, 11, "#6d747d"), line([(36, 62), (36, 96), (164, 96), (164, 62)], HOT, 8), rect(95, 40, 10, 58, HOT), ins(36, 62), ins(100, 40), ins(164, 62))
top(K, "bent", con(82), line([(34, 84), (72, 104), (128, 104), (166, 84)], STEEL, 7), ins(34, 82), ins(166, 82), line([(100, 90), (100, 44), (114, 44)], HOT, 8), ins(114, 42, HOT))
top(K, "triangle", con(44), ins(100, 44), line([(30, 72), (170, 72), (100, 132)], HOT, 9, True), ins(30, 68), ins(170, 68))
top(K, "letter", con(20), "".join(line([(44, y), (92, y + 34), (108, y + 34), (156, y)], HOT, 8) + line([(68, y + 17), (132, y + 17)], HOT, 6) + ins(44, y - 2) + ins(156, y - 2) for y in (44, 104)))
top(K, "trapezoid", con(44), ins(100, 44), arm(66, 24, 176), ins(34, 66), ins(166, 66), line([(56, 76), (88, 122), (112, 122), (144, 76)], HOT, 8, True))
top(K, "rectangle", con(136), line([(44, 88), (84, 142)], STEEL, 5), line([(156, 88), (116, 142)], STEEL, 5), rect(82, 34, 8, 112, HOT, 2), rect(110, 34, 8, 112, HOT, 2), rect(82, 34, 36, 8, HOT, 2), line([(44, 46), (84, 72), (116, 72), (156, 46)], STEEL, 6), arm(82, 22, 178), ins(44, 44), ins(100, 34), ins(156, 44))
top(K, "linked", con(134), rect(88, 44, 7, 94, STEEL), rect(105, 44, 7, 94, STEEL), arm(44, 36, 164, HOT), arm(88, 18, 182, HOT), line([(46, 48), (46, 92)], HOT, 6), line([(154, 48), (154, 92)], HOT, 6), line([(44, 96), (88, 140)], STEEL, 5), line([(156, 96), (112, 140)], STEEL, 5), ins(42, 44), ins(100, 44), ins(158, 44))
top(K, "arrow", con(40), arm(108, 26, 174), line([(62, 110), (100, 42), (138, 110)], HOT, 9), ins(36, 108), ins(100, 38), ins(164, 108))
top(K, "bars", con(24), "".join(arm(y, 40, 160, HOT) + ins(50, y) + ins(150, y) for y in (50, 94, 138)))
top(K, "shortlong", con(48), arm(56, 66, 134, HOT), arm(94, 26, 174, HOT), ins(74, 56), ins(126, 56), ins(34, 94), ins(68, 94), ins(132, 94), ins(166, 94))
top(K, "window", con(72), line([(38, 72), (72, 104), (128, 104), (162, 72)], STEEL, 7), ins(38, 70), ins(162, 70), rect(84, 34, 32, 40, HOT, 2), "".join(rect(x, y, 10, 13, SKY) for x in (88, 102) for y in (39, 56)), ins(100, 34))


def body(name, *b): save(K, name, 120, 180, card(120, 180, "".join(b)))
WIDE = rect(38, 0, 44, 180, CON) + rect(74, 0, 8, 180, "#a29d91")
body("holes", WIDE, "".join(rect(51, y, 18, 70, SKY, 9) for y in (-40, 46, 132)))
body("ladder", rect(36, 0, 48, 180, CON), "".join(rect(48, y, 24, 72, "#8d887c", 3) + rect(51, y + 4, 21, 68, "#a19c90", 2) for y in (-44, 44, 132)))
body("mesh", line([(38, 0), (38, 180)], STEEL, 6), line([(82, 0), (82, 180)], STEEL, 6), line([(38 if i % 2 else 82, -10 + i * 25) for i in range(9)], STEEL, 4), line([(82 if i % 2 else 38, -10 + i * 25) for i in range(9)], STEEL, 4))
body("metalholes", rect(44, 0, 32, 180, "#858d97"), rect(44, 0, 6, 180, "#6b737d"), "".join(f'<circle cx="63" cy="{y}" r="7" fill="{SKY}"/>' for y in range(14, 180, 30)))
body("marking", rect(40, 0, 40, 180, "#858d97"), rect(40, 0, 7, 180, "#6b737d"), rect(45, 62, 34, 36, "#f5a313", 2), T("K", 62, 73, 10, width=24), T("EA", 62, 84, 10, width=24), T("25", 62, 95, 10, width=24))
body("thin", rect(34, 0, 13, 180, "#8f979f"), rect(72, 0, 13, 180, "#8f979f"), rect(34, 0, 4, 180, "#737b84"), rect(72, 0, 4, 180, "#737b84"))
body("wbw", WIDE, rect(38, 52, 44, 26, "#fff"), rect(38, 78, 44, 26, "#15181d"), rect(38, 104, 44, 26, "#fff"))
body("thinstripes", WIDE, "".join(rect(38, 34 + i * 12, 44, 12, "#15181d" if i % 2 else YEL) for i in range(11)))
body("fourstripes", WIDE, "".join(rect(38, 40 + i * 26, 44, 26, YEL if i % 2 else "#15181d") for i in range(4)))
body("tree", '<path d="M42 0Q48 90 34 180H86Q74 90 80 0Z" fill="#7b5b3e"/>', "".join(f'<path d="M{43 - i * .8:.1f} {62 + i * 25}H{78 + i * .9:.1f}V{87 + i * 25}H{42.4 - i:.1f}Z" fill="{"#fff" if i % 2 else "#cf2a27"}"/>' for i in range(4)))
body("sticker", WIDE, rect(40, 44, 34, 92, "#15181d", 2), T("214", 57, 66, 17, fill="#fff", width=28), line([(57, 74), (57, 98)], "#fff", 5), poly([(47, 94), (67, 94), (57, 108)], "#fff"), T("0378", 57, 127, 17, fill="#fff", width=28))

# ---------------------------------------------------------------- Japan: plates on a pole, 150 x 220
K = "japan-poles"
CONC = rect(0, 0, 150, 220, "#8b8a86", 12) + rect(0, 0, 16, 220, "#7b7a76", 12) + rect(134, 0, 16, 220, "#7b7a76", 12)
WHITE = "#f5f5f1"
plate = lambda x, y, w, h, r=4, c=WHITE: rect(x + 1.5, y + 2, w, h, "#5e5d5a", r) + rect(x, y, w, h, c, r)
hole = lambda x, y, c="#3c3f45": f'<circle cx="{f(x)}" cy="{f(y)}" r="2.6" fill="{c}"/>'
def jp(name, *b): save(K, name, 150, 220, CONC + "".join(b))


jp("hokkaido", plate(48, 10, 54, 200), hole(75, 18), T("41 区", 75, 40, 15), T("23 画", 75, 58, 15), "".join(T(t, 75, 88 + i * 33, 31) for i, t in enumerate(("32", "07", "77", "27"))), hole(75, 203))
jp("tohoku", plate(25, 66, 100, 88), hole(33, 108), hole(117, 108), f'<circle cx="42" cy="81" r="6" fill="none" stroke="{INK}" stroke-width="2"/>', T("東新田線", 82, 86, 14, width=58), T("14", 75, 141, 50))
jp("tokyo", plate(40, 10, 70, 200), hole(75, 18), T("富久", 75, 62, 28), T("4", 75, 130, 48), T("67年15M", 75, 192, 16, width=60), hole(75, 203))
jp("tokyodark", plate(40, 10, 70, 200, 3, "#6d8297"), hole(75, 18), T("大手", 75, 60, 28, wght=400), T("6", 75, 96, 34, wght=400), T("2", 75, 131, 34, wght=400), T("A", 75, 166, 34, wght=400), T("工事", 75, 194, 15, wght=400))
jp("chubu", plate(48, 10, 54, 200, 27, "#efeeda"), hole(75, 21), "".join(f'<path d="M{75 + i * 4.5} {52 - abs(i) * 2}Q{75 + i * 8} {42 - abs(i)} {75 + i * 7} {33 + abs(i) * 3}" fill="none" stroke="{INK}" stroke-width="3" stroke-linecap="round"/>' for i in (-1.5, -.5, .5, 1.5)), T("59 カ", 75, 75, 15), "".join(T(t, 75, 113 + i * 34, 33) for i, t in enumerate("272")), hole(75, 199))
jp("chubukana", plate(48, 10, 54, 200, 27), hole(75, 24), "".join(T(t, 75, 60 + i * 36, 30) for i, t in enumerate("タツ44")), hole(75, 196))
jp("hokuriku", plate(14, 30, 122, 66), T("4321", 46, 54, 20), T("イ2500", 75, 88, 33, width=108), plate(14, 116, 122, 50), T("003-00-4", 75, 150, 24, width=104))
jp("kansai", plate(46, 10, 58, 200), hole(75, 18), T("北中環東", 75, 48, 25, vertical=29), T("11", 75, 170, 30), T("68  15", 75, 198, 15), hole(75, 204))
jp("kansaikana", plate(46, 10, 58, 200), hole(75, 18), T("ヤマノイ", 75, 48, 25, vertical=29), T("20W", 75, 170, 26, width=48), T("75  15", 75, 198, 15), hole(75, 204))
jp("chugoku", poly([(75, 2), (97, 24), (86, 24), (86, 44), (64, 44), (64, 24), (53, 24)], "#f08c1a"), plate(38, 50, 74, 160), hole(75, 58), T("ホンゴウ", 107, 92, 20, "end", width=62), T("カン", 107, 118, 20, "end"), T("29", 107, 158, 32, "end"), hole(75, 203))
jp("shikoku", plate(38, 10, 74, 200), f'<path d="M75 14l9 10-9 10-9-10z" fill="none" stroke="{INK}" stroke-width="2.4"/>', T("カリヨウ", 44, 66, 20, "start", width=62), T("カン", 44, 94, 20, "start"), T("29", 44, 136, 32, "start"), T("96 7 16", 75, 192, 15), hole(75, 203))
jp("kyushu", plate(36, 10, 78, 200), hole(75, 17), T("212", 75, 42, 18), T("カ", 86, 82, 36), "".join(T(t, 86, 118 + i * 34, 36) for i, t in enumerate("171")), T("1", 52, 126, 20), T("5", 52, 150, 20), T("17  1", 75, 205, 13))
jp("okinawa", plate(44, 6, 62, 98), "".join(T(t, 75, 24 + i * 19, 16) + (rect(54, 27 + i * 19, 42, 1.8, INK) if i < 4 else "") for i, t in enumerate(("2", "1M", "24", "7", "74"))), plate(48, 110, 54, 48), T("石嶺", 75, 141, 20), plate(48, 164, 54, 48), T("右1", 75, 187, 17), rect(56, 191, 38, 1.8, INK), T("4", 75, 207, 14))


# covers of guy wires, 110 x 220, a bit tilted
def guy(name, *b): save(K, name, 110, 220, card(110, 220, f'<g transform="rotate(9 55 110)">{line([(55, -20), (55, 236)], "#59616b", 3)}{"".join(b)}</g>' + rect(0, 206, 110, 14, "#8fae6c")))
YE, OR, BL = "#ffd21a", "#f5a51d", "#17191d"


def spiral(x, y, w, h, step):  # yellow with a black tape wound around it
    i, n = f"c{x:.0f}{y:.0f}{h:.0f}", int(h // step) + 2
    tape = "".join(poly([(x, y + k * step), (x + w, y + k * step - w * .45), (x + w, y + k * step - w * .45 + step / 2), (x, y + k * step + step / 2)], BL) for k in range(n))
    return f'<clipPath id="{i}"><rect x="{f(x)}" y="{f(y)}" width="{f(w)}" height="{f(h)}" rx="3"/></clipPath><g clip-path="url(#{i})">{rect(x, y, w, h, YE)}{tape}</g>'


guy("wound", spiral(47., 18., 16, 176, 22)); guy("plain", rect(49, 18, 12, 90, YE, 2), poly([(49, 100), (61, 100), (66, 126), (44, 126)], BL), rect(44, 122, 22, 74, YE, 3))
guy("blocks", rect(49, 18, 12, 56, BL, 2), rect(49, 70, 12, 38, YE), rect(44, 106, 22, 44, BL, 2), rect(44, 148, 22, 48, YE, 2))
guy("bottle", spiral(49., 18., 12, 84, 18), poly([(48, 96), (62, 96), (69, 114), (41, 114)], BL), spiral(41., 112., 28, 84, 24))
guy("bulb", rect(50, 14, 10, 124, OR, 2), '<path d="M50 128Q36 138 38 160Q40 180 49 184V200H61V184Q70 180 72 160Q74 138 60 128Z" fill="#f5a51d"/>')
guy("socket", rect(50, 14, 10, 14, OR, 2), rect(49, 28, 12, 10, BL, 2), rect(50, 38, 10, 62, OR), rect(38, 98, 34, 100, OR, 3), rect(38, 98, 34, 5, "#c47e0c", 2))

# ---------------------------------------------------------------- languages: signs, 260 x 120, and short letters for the map, 100 x 64
K = "india-languages"
board = lambda b, bg="#fff": rect(0, 0, 260, 120, "#5b6470", 10) + rect(4, 4, 252, 112, bg, 7) + b


def sign(name, *t):  # one to three lines
    size, y = {1: ((38,), (82,)) if name[:2] in ("ur", "bo") else ((46,), (76,)), 2: ((36, 24), (56, 96)), 3: ((27, 22, 22), (42, 73, 103))}[len(t)]
    save(K, name, 260, 120, board("".join(T(s, 130, b, z, width=228) for s, z, b in zip(t, size, y))))


def letters(name, t, size=44, y=46): save(K, name, 100, 64, rect(0, 0, 100, 64, "#fff", 9) + T(t, 50, y, size, wght=700, width=84))
def indian(name, t): save(K, name, 260, 120, rect(0, 26, 260, 68, "#23272e", 9) + rect(4, 30, 252, 60, "#fff", 6) + rect(4, 30, 26, 60, "#1c50a8", 6) + T("IND", 17, 82, 9, fill="#fff") + T(t, 142, 75, 40, width=210))
def bangla(name, a, b): save(K, name, 260, 120, rect(0, 0, 260, 120, "#23272e", 9) + rect(4, 4, 252, 112, "#fff", 6) + T(a, 130, 52, 36, width=228) + T(b, 130, 104, 40, width=228))


LANG = {"hi": ("कखग", "प्राथमिक विद्यालय", "राष्ट्रीय राजमार्ग", "पेयजल"), "mr": ("ळ", "प्राथमिक शाळा", "जिल्हा परिषद शाळा", "तळेगाव"), "pa": ("ਅਨਲ", "ਪ੍ਰਾਇਮਰੀ ਸਕੂਲ", "ਅੰਮ੍ਰਿਤਸਰ", "ਪੰਜਾਬ ਸਰਕਾਰ"),
        "gu": ("કખગ", "પ્રાથમિક શાળા", "અમદાવાદ", "ગુજરાત સરકાર"), "bn": ("অকর", "প্রাথমিক বিদ্যালয়", "পানীয় জল", "মিষ্টান্ন ভাণ্ডার"), "as": ("ৰৱ", "চৰকাৰী বিদ্যালয়", "গুৱাহাটী", "অসম চৰকাৰ"),
        "or": ("ଓଡ଼ିଆ", "ପ୍ରାଥମିକ ବିଦ୍ୟାଳୟ", "ଭୁବନେଶ୍ୱର", "ଓଡ଼ିଶା ସରକାର"), "te": ("కతప", "ప్రాథమిక పాఠశాల", "హైదరాబాద్", "విజయవాడ"), "kn": ("ಕನ್ನಡ", "ಪ್ರಾಥಮಿಕ ಶಾಲೆ", "ಬೆಂಗಳೂರು", "ಕರ್ನಾಟಕ ಸರ್ಕಾರ"),
        "ta": ("தமிழ்", "தொடக்கப் பள்ளி", "சென்னை", "தமிழ்நாடு அரசு"), "ml": ("മലയ", "പ്രാഥമിക വിദ്യാലയം", "കൊച്ചി", "കേരള സർക്കാർ"), "mni": ("ꯀꯈꯒ", "ꯃꯅꯤꯄꯨꯔ", "ꯏꯝꯐꯥꯜ"), "lus": ("Abc", "Dawrpui Veng", "Chanmari Veng"),
        "ur": ("اردو", "پرائمری اسکول", "سری نگر"), "bo": ("ལེ", "ལ་དྭགས", "གླེ")}
for k, (a, *s) in LANG.items():
    letters(k, a, *{"ur": (32, 44), "bo": (34, 50)}.get(k, (44, 46)))
    for i, t in enumerate(s): sign(f"{k}{i + 1}", t)
letters("b-in", "জল"); letters("b-bd", "পানি"); letters("b-tr", "TR"); letters("b-bk", "788"); letters("b-as", "ৰৱ")
sign("b-wb1", "পশ্চিমবঙ্গ সরকার", "GOVT. OF WEST BENGAL"); sign("b-wb2", "মা তারা স্টোর্স", "নদিয়া - 741101", "Mob: 98765 43210"); indian("b-wb3", "WB 24 A 0000")
sign("b-tr1", "ত্রিপুরা সরকার", "GOVT. OF TRIPURA"); sign("b-tr2", "মা কালী স্টোর্স", "আগরতলা - 799001", "Mob: 98765 43210"); indian("b-tr3", "TR 01 A 0000")
sign("b-bk1", "মা দুর্গা স্টোর্স", "শিলচর - 788001", "Mob: 98765 43210"); sign("b-bk2", "কাছাড় জেলা", "CACHAR, ASSAM"); indian("b-bk3", "AS 11 A 0000")
sign("b-as1", "অসম চৰকাৰ", "GOVT. OF ASSAM"); sign("b-as2", "ৰাষ্ট্ৰীয় ঘাইপথ"); sign("b-as3", "গুৱাহাটী - 781001", "Mob: 98765 43210")
sign("b-bd1", "উপজেলা পরিষদ"); sign("b-bd2", "রহমান স্টোর", "মোবাইল: ০১৭০০-০০০০০০"); sign("b-bd3", "বিশুদ্ধ পানি"); bangla("b-bd4", "ঢাকা মেট্রো-গ", "১১-০০০০")
print("pictures written")
