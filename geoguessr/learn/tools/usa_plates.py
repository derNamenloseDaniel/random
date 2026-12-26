"""License plates of the USA: data, index and drawings of learnable-plates-usa.html
  python usa_plates.py <us-atlas folder> <learn dir>          after north_america_states.py (shapes: data/usa-states.js)

Google blurs the numbers, so the drawings show smudges for number, name and slogan: colors, bars and pictures are what is left in the game.
All drawings are our own. They keep only what is still visible from some distance. Look and dates: see SRC in the page (about).
PLATES: one per state, the current plate. If it started in 2023 or later it is hardly in Street View yet, then it is the one before (OTHER has the new one).
New York is the exception: the gold plate of 2010 to 2020 tells more than the white one."""
import json, os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
W, H = 200, 100
NAVY, INK, WH, RED, BLUE, GOLD = "#1c2a5e", "#1b1d22", "#f8f8f4", "#c62a2f", "#2447a5", "#f5c21b"
_n = [0]


def r(x, y, w, h, f, rx=0, o=1, more=""): return f'<rect x="{x:g}" y="{y:g}" width="{w:g}" height="{h:g}" fill="{f}"' + (f' rx="{rx:g}"' if rx else "") + (f' opacity="{o:g}"' if o != 1 else "") + more + "/>"
def p(d, f, o=1, more=""): return f'<path d="{d}" fill="{f}"' + (f' opacity="{o:g}"' if o != 1 else "") + more + "/>"
def line(d, c, w, o=1): return p(d, "none", o, f' stroke="{c}" stroke-width="{w:g}" stroke-linecap="round" stroke-linejoin="round"')
def c(x, y, rad, f, o=1): return f'<circle cx="{x:g}" cy="{y:g}" r="{rad:g}" fill="{f}"' + (f' opacity="{o:g}"' if o != 1 else "") + "/>"
def bg(f): return r(0, 0, W, H, f)


def fade(*stops, x=0):
    """Color fade from top to bottom (x=1: left to right): (position 0-1, color), ..."""
    _n[0] += 1; i = f"g{_n[0]}"
    return f'<linearGradient id="{i}" x1="0" y1="0" x2="{x}" y2="{1 - x}">' + "".join(f'<stop offset="{a:g}" stop-color="{b}"/>' for a, b in stops) + f"</linearGradient>{bg(f'url(#{i})')}"


def num(f, gap=0, x0=16, x1=184, y=31, h=41, n=7, o=.92, at=None):
    """The number, blurred like in the game. gap: free space for a symbol in the middle (or around at)"""
    mid = at or (x0 + x1) / 2; spans = [(x0, mid - gap / 2), (mid + gap / 2, x1)] if gap else [(x0, x1)]; out = ""
    for a, b in spans:
        k = max(2, round(n * (b - a) / (x1 - x0))); q = (b - a) / k; out += "".join(r(a + j * q + q * .13, y + (j % 3 == 1) * 1.5, q * .74, h - (j % 2) * 1.5, f, 4) for j in range(k))
    return f'<g filter="url(#b)" opacity="{o:g}">{out}</g>'


def word(f, w=70, y=9, h=11, x=100, o=.85):
    """Name or slogan: only a smudge, it cannot be read in the game either"""
    k = max(2, round(w / 9)); q = w / k
    return f'<g filter="url(#s)" opacity="{o:g}">' + "".join(r(x - w / 2 + j * q + .6, y + (0 if j in (0, k // 2) else h * .18), q - 1.6, h * (1 if j in (0, k // 2) else .82), f, 1.5) for j in range(k)) + "</g>"


def script(f, w, x=100, y=14, a=5.5): return line("M" + "L".join(f"{x - w / 2 + w * j / 60:.1f},{y - a * math.sin(j * .84) * (1.15 if j < 9 else .62 if j % 15 < 8 else .85):.1f}" for j in range(61)), f, 3.2, .9)  # a name in handwriting


def star(x, y, s, f, o=1): return p("M" + "L".join(f"{x + (s if j % 2 == 0 else s * .4) * math.sin(j * math.pi / 5):.1f},{y - (s if j % 2 == 0 else s * .4) * math.cos(j * math.pi / 5):.1f}" for j in range(10)) + "Z", f, o)
def tree(x, y, s, f, o=1): return p("M" + f"{x},{y - s} " + "L".join(["", *(f"{x + a * s:.1f},{y + b * s:.1f}" for a, b in ((.2, -.62), (.1, -.62), (.3, -.24), (.16, -.24), (.42, .2), (.07, .2), (.07, .42), (-.07, .42), (-.07, .2), (-.42, .2), (-.16, -.24), (-.3, -.24), (-.1, -.62), (-.2, -.62)))]) + "Z", f, o)
def palm(x, y, s, f): return line(f"M{x},{y + s}Q{x - s * .08},{y + s * .4} {x},{y}", f, s * .16) + "".join(line(f"M{x},{y}Q{x + a * s * .5},{y - b * s} {x + a * s * .8},{y + e * s}", f, s * .17) for a, b, e in ((-1, .45, .15), (1, .45, .15), (-.8, .75, -.25), (.8, .75, -.25), (-.55, .1, .42), (.55, .1, .42)))
def petals(x, y, s, f, n=6): return "".join(f'<ellipse cx="{x}" cy="{y - s * .55:.1f}" rx="{s * .3:.1f}" ry="{s * .5:.1f}" fill="{f}" stroke="#8d99ad" stroke-width=".7" transform="rotate({j * 360 / n:g} {x} {y})"/>' for j in range(n))
FLORIDA = "M78,29L97,28 113,30 119,45 127,60 125,71 119,70 111,56 107,45 101,38 92,37 88,35 79,35Z"
def zia(x, y, s, f, ring): return "".join(line(f"M{x + a * s * .45 + b * q:.1f},{y + b * s * .45 + a * q:.1f}L{x + a * s * (1 if abs(q) < 3 else .84):.1f},{y + b * s * (1 if abs(q) < 3 else .84):.1f}".replace("+-", "-"), f, 1.7) if 0 else line(f"M{x + a * s * .42 + (q if b else 0):.1f},{y + b * s * .42 + (q if a else 0):.1f}l{a * s * (.58 if abs(q) < 2.5 else .42):.1f},{b * s * (.58 if abs(q) < 2.5 else .42):.1f}", f, 1.7) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)) for q in (-3.9, -1.3, 1.3, 3.9)) + c(x, y, s * .4, f) + c(x, y, s * .25, ring)
HILL = lambda y, a, f, o=1: p(f"M0,{y}C40,{y - a} 70,{y - a} 105,{y}S170,{y + a * .3} 200,{y - a * .6}V100H0Z", f, o)

PLATES = {
    # yellow and gold
    "AK": bg(GOLD) + word(NAVY, 66) + num(NAVY, 26) + p("M89,40L111,45V63L89,58Z", BLUE) + "".join(c(x, y, 1.2, GOLD) for x, y in ((93, 47), (97, 49), (101, 51), (105, 54), (104, 58), (108, 59), (106, 48))) + word(NAVY, 84, 83, 8),
    "NJ": fade((0, "#eee13f"), (.45, "#f3ec86"), (1, "#fbfbf0")) + word(INK, 92, 8, 12) + num(INK, 14) + p("M98,46l5,2-2,5 2,5-3,6-4-3 1-4-2-4Z", INK) + word(INK, 78, 82, 9),
    "NY": bg("#f6b81f") + p("M0,0H200V21Q100,31 0,21Z", NAVY) + word("#f6b81f", 88, 7, 12) + num(NAVY, 20, y=36, h=38) + p("M91,58l7-9 8-1 1,9 4,5-7-1-6-2Z", NAVY) + word(NAVY, 76, 83, 9),
    # dark, with light numbers
    "DE": bg("#17244f") + word("#e7bd4c", 74, 8, 9) + num("#e7bd4c", y=27, h=45, n=6) + word("#e7bd4c", 80, 81, 11) + line("M5,5H195V95H5Z", "#e7bd4c", 1.4),
    "MT": bg("#23419a") + line("M6,28C14,34 20,44 24,54L30,72 40,80 44,92H190V12H10Z", WH, 2.4) + word(WH, 76, 7, 8) + num(WH, x0=34, y=28, h=42) + word(WH, 84, 79, 9),
    "VT": bg("#137a47") + r(6, 25, 188, 52, "none", 5, 1, f' stroke="{WH}" stroke-width="2"') + word(WH, 66, 7, 13) + num(WH, y=30, h=42, n=6) + word(WH, 100, 83, 8) + tree(18, 15, 9, WH),
    "TN": bg("#1b2454") + line("M48,20L56,6H150L144,20Z", WH, 2) + word(WH, 66, 8.5, 8) + num(WH, 34, y=30, h=42) + c(100, 51, 14, WH) + c(100, 51, 12, RED) + star(100, 45, 5, WH) + star(94, 55, 5, WH) + star(106, 55, 5, WH) + r(60, 82, 80, 11, "#dfe3ee", 2),
    "NM": bg("#1d9aa6") + word("#f7dc4d", 96, 8, 8) + num("#f7dc4d", 44, y=28, h=42) + zia(100, 49, 21, "#f7dc4d", RED) + zia(100, 49, 21, "#f7dc4d", "#d8342c") + word(WH, 90, 80, 11),
    # bright pictures
    "AZ": fade((0, "#b9a6d3"), (.3, "#f6d9b8"), (.55, "#f8b65a"), (.8, "#ef8a4a")) + p("M0,72L18,64 34,70 52,56 70,66 88,60 104,70 124,54 142,66 160,58 178,68 200,60V100H0Z", "#6c4a96") + p("M0,86Q60,78 110,85T200,82V100H0Z", "#4b2f74") + line("M170,82V46M170,66H161V55M170,62H179V51", "#3f5a3b", 5) + line("M28,86V66M28,78H22V71M28,75H34V68", "#3f5a3b", 3) + word("#4b2f74", 76, 8, 12) + num("#1d4a40", x0=20, x1=156) + word(WH, 90, 87, 7),
    "UT": bg("#8fcbe8") + p("M8,30q8-9 18-3 12-6 16,4 9,1 6,7H12q-9-2-4-8Z", WH, .8) + p("M150,20q8-8 17-2 11-4 14,4 8,2 4,7h-32q-7-3-3-9Z", WH, .8) + p("M0,68L40,60 90,66 200,58V100H0Z", "#e98a4c") + p("M76,86L84,40Q90,14 114,14 142,14 146,44L152,86H128L126,52Q122,32 110,34 100,36 98,54L100,86Z", "#cf5a32") + word(INK, 60, 6, 13) + num(NAVY, o=.86) + p("M0,80Q100,72 200,80V100H0Z", "#c8552f", .75) + word(WH, 76, 87, 7),
    "HI": bg(WH) + "".join(f'<path d="M{8 + j * 5},84Q100,{-32 + j * 8} {192 - j * 5},84" fill="none" stroke="{k}" stroke-width="5.4" opacity=".75"/>' for j, k in enumerate(("#e2574c", "#f0a13a", "#f4dd4b", "#69b567", "#5c9ed6", "#8d78bd"))) + word(INK, 56, 7, 10) + num(INK, 12) + word(INK, 80, 84, 9),
    "NV": fade((0, "#4f8fd6"), (.7, "#a9cdee")) + p("M0,76L22,62 44,74 68,58 92,74 116,64 140,76 166,56 200,72V100H0Z", "#e9973a") + p("M0,76L22,62 30,84 0,92ZM68,58L60,86 92,74ZM166,56L158,84 188,86Z", "#f3cf52") + p("M44,74L60,86 40,100H10ZM116,64L108,90 140,76Z", "#c8543a") + p("M92,74L108,90 90,100H60ZM140,76L158,84 150,100H118Z", "#5f9b57") + word(INK, 84, 7, 13) + num(NAVY, 16, y=27, h=38) + word(INK, 96, 86, 8),
    "OK": bg("#38a5d8") + p("M200,8C168,18 146,22 128,32 112,24 96,24 86,34L66,40 84,44C82,58 60,70 0,74V96C64,98 108,92 130,68 156,64 180,50 200,30Z", WH) + word(INK, 84, 8, 12) + num(INK, 18, y=30, h=40) + r(92, 46, 16, 9, INK, 1) + word(RED, 70, 84, 8),
    "CO": bg("#e9efee") + p("M0,0H200V26L186,18 172,28 158,16 146,26 132,14 118,25 104,12 88,24 74,14 58,27 44,16 28,28 14,18 0,27Z", "#1c5a3f") + p("M104,12L118,25 110,24 104,30 98,22 88,24ZM132,14L146,26 138,25 132,31 126,22 118,25ZM44,16L58,27 50,26 44,32 38,24 28,28ZM74,14L88,24 80,24 74,30 68,22 58,27ZM158,16L172,28 164,26 158,32 152,24 146,26Z", "#fff") + num("#1c4f3a", 12, y=36, h=39) + word("#1c4f3a", 80, 82, 11),
    "WY": fade((0, "#5f9fd4"), (.5, "#cfe3f0")) + p("M70,64L92,26H120L132,44 150,40 200,62V74H0L30,52 52,58Z", "#7d8da3") + p("M92,26H120L112,44 100,38Z", "#f0f4f7", .8) + p("M0,68Q60,60 110,70T200,66V84H0Z", "#4c7f55") + p("M0,80Q100,72 200,80V100H0Z", "#3f7fae") + word(INK, 88, 6, 11) + num(INK, 26, at=64) + p("M56,62l3-9-5-6 7,2 5-7 8-2-4,6 3,6-3,10-4-7-5,1Z", INK) + word(WH, 60, 87, 7),
    "ID": fade((0, "#d23b3f"), (.16, "#e98d86"), (.4, "#fbf6f3"), (1, "#f4f6fa")) + p("M0,80L20,68 38,78 58,64 80,78 98,68 118,80 140,66 160,78 180,70 200,80V100H0Z", "#5b7fbd") + "".join(tree(x, 94, 13 + x % 5, "#1f3a7d") for x in range(8, 200, 15)) + r(0, 93, 200, 7, "#1f3a7d") + word("#a2262b", 66, 7, 12) + num(INK, x0=18, y=30, h=40) + word(WH, 90, 90, 6),
    # pale landscapes
    "SD": fade((0, "#8fbfe6"), (1, "#eef4f9")) + p("M40,78L44,40Q48,26 60,28 70,28 72,38 78,24 90,27 100,29 101,40 108,30 118,33 126,36 127,46 133,34 145,36 156,40 156,54L164,78Z", "#aeb6bf") + "".join(p(f"M{x},{y}q5-4 9,1M{x + 4},{y + 3}l-2,9 4,1M{x},{y + 18}q5,2 9,0", "none", .8, ' stroke="#737d89" stroke-width="1.5"') for x, y in ((53, 38), (83, 37), (111, 44), (139, 47))) + p("M0,84Q100,72 200,84V100H0Z", "#c3cdd6") + word("#27457f", 104, 6, 12) + num("#27457f", o=.74) + word(RED, 100, 86, 7),
    "ND": fade((0, "#5b9bd3"), (.45, "#bcd8ea"), (.68, "#f3c06a"), (.8, "#e0873d")) + p("M0,82Q90,74 200,80V100H0Z", "#c79a4a") + p("M158,82q-2-12 8-14 8-8 18-3 10,2 9,13l-2,8h-4l-2-7h-9l-3,7h-4l-1-7-6,2-3-1Z", "#4a2f23") + word(INK, 90, 7, 11) + num(NAVY, y=26, h=40) + word("#5a3a1c", 76, 87, 7, 80),
    "IA": bg("#f5f6ef") + r(0, 0, 200, 25, "#8ec2e4") + p("M0,26V18H12V10H22V20H34V13H46V22H58V16H70V26ZM126,26V15H136V20H146V8H152V20H164V12H176V21H188V15H200V26Z", WH) + line("M160,22V6M160,6l-6-3M160,6l6-3M160,6v7", WH, 1.6) + p("M0,84Q60,76 120,82T200,79V100H0Z", "#b7cf4e") + word(WH, 48, 8, 12) + word("#2c6ba5", 48, 8, 12, 100, .7) + num(INK, 12, y=30, h=42) + word(INK, 60, 86, 8),
    "OH": fade((0, "#f7d9a0"), (1, "#f9efd6")) + "".join(p(f"M100,58L{a},0H{a + 14}Z", "#f5b65c", .75) for a in range(-20, 220, 32)) + p("M0,44H8V34H16V28H24V40H34V32H42V60H0Z", "#8c9cbb", .8) + p("M0,60Q50,48 100,58T200,52V80H0Z", "#8fb96a") + c(172, 44, 15, "#5f9655") + r(169, 52, 6, 16, "#7a5a3a") + p("M0,74Q100,66 200,74V100H0Z", "#dfa63a") + "".join(line(f"M{x},98V82", "#b87d1f", 1.5, .8) for x in range(4, 200, 9)) + p("M88,8h8l5,3 6-4h6v11l-6,8-7-2-12-1Z", RED) + num(NAVY, y=32, h=38),
    "IN": fade((0, "#8fc3e8"), (.6, "#eaf3f3")) + p("M0,70Q60,58 120,66T200,60V100H0Z", "#8cb866") + r(48, 48, 104, 25, "#b5443a") + p("M40,50L52,36H148L160,50Z", "#6d3b34") + r(52, 53, 12, 20, "#3c2320", 5) + p("M70,73H130V80H70Z", "#8d8378") + p("M84,80Q90,90 60,100H150Q112,92 120,80Z", "#4f93c8") + word("#22407c", 74, 6, 13) + num("#22407c", y=28, h=42, o=.84),
    "AL": fade((0, "#5aa7dc"), (.42, "#e6f3f9"), (.44, "#e6f3f9")) + p("M0,62Q50,54 100,60T200,58V84H0Z", "#3b8fc2") + p("M0,70Q60,64 120,70T200,68V72Q100,78 0,74Z", WH, .7) + p("M0,84Q80,72 200,80V100H0Z", "#ecd9a6") + "".join(line(f"M{x},96Q{x + a},84 {x + a * 2},78", "#6f9b4b", 1.8) for x, a in ((12, -3), (16, 1), (21, 4), (180, -3), (185, 1), (190, 3))) + word(NAVY, 90, 7, 12) + num(NAVY, o=.88) + word(NAVY, 90, 87, 7),
    # bars and stripes
    "PA": bg(WH) + r(0, 0, 200, 24, "#24509e") + r(0, 77, 200, 23, "#f7d23c") + word(WH, 92, 7, 10) + num("#24509e", 16, y=31, h=39) + p("M93,48h14v10h-14Z", "#24509e") + word("#24509e", 68, 84, 9),
    "WV": bg(WH) + r(0, 0, 200, 22, "#1f3470") + r(0, 22, 200, 3, "#e3a92f") + word("#e9b43a", 96, 6, 11) + num("#1f3470", 14, y=32, h=40) + "".join(r(x, y, 42, 2.4, k) for x in (5, 153) for y, k in ((83, "#1f3470"), (88, "#e3a92f"))) + word("#1f3470", 88, 82, 9),
    "MI": bg(WH) + p("M0,80Q60,92 110,86T200,72V100H0Z", "#1f56b0") + word("#1f56b0", 80, 8, 11) + num("#1d3f8f", 14) + word(WH, 62, 89, 7),
    "SC": fade((0, "#8b93a0"), (.5, "#e9ebee"), (.75, "#eef0f2")) + r(0, 76, 200, 24, "#1f3566") + word(WH, 100, 8, 7) + num("#33383f", 34, y=28, h=41) + palm(101, 34, 38, "#1f3566") + p("M88,20a6,6 0 1 0 6,8 7,7 0 0 1-6-8Z", "#1f3566") + word(WH, 104, 82, 11),
    "MD": bg(WH) + "".join(p(f"M{x},{82 - (x % 40) / 9}h13v9h-13Z", k) for x, k in zip(range(0, 104, 13), (INK, GOLD) * 4)) + "".join(p(f"M{x},{91 - (x % 40) / 9}h13v14h-13Z", k) for x, k in zip(range(0, 104, 13), (GOLD, INK) * 4)) + p("M104,78Q150,70 200,82V100H104Z", RED) + p("M104,88Q150,80 200,90V96Q150,88 104,96Z", WH) + word("#b02a2e", 66, 7, 13) + num(INK, y=28, h=42),
    "MO": bg(WH) + p("M0,0H200V8Q170,22 135,13T70,14 0,12Z", RED) + p("M0,84Q34,76 66,84T132,84 200,80V100H0Z", "#5d86c4") + p("M0,92Q34,84 66,92T132,92 200,88V100H0Z", "#2f5ba3") + word("#27447f", 84, 17, 8) + num("#27447f", 22, y=31, h=42),
    "DC": bg(WH) + r(6, 24, 188, 2.6, RED) + r(6, 77, 188, 2.6, RED) + word("#2447a5", 118, 8, 10) + num("#2447a5", 38, y=32, h=40) + "".join(star(x, 38, 4.4, RED) for x in (90, 100, 110)) + r(86, 46, 28, 6, RED) + r(86, 57, 28, 6, RED) + word("#2447a5", 176, 84, 9),
    "WI": bg(WH) + word(RED, 92, 8, 13, 58) + c(116, 14, 7, "#f0912d") + p("M124,22Q140,10 156,17T196,12V23H124Z", "#4c9a4f") + p("M168,18V9l7-5 7,5v9Z", RED) + r(183, 6, 4, 12, "#9aa3ad") + num(INK, 12) + word(RED, 100, 83, 9),
    # light blue
    "CT": fade((0, "#5f95d3"), (.55, "#cfe0f2"), (1, "#fafbfc")) + word("#1c3564", 82, 8, 11) + num("#1c3564", 12) + p("M9,8h17v9l-12,1-6,4Z", "#1c3564") + word("#1c3564", 88, 83, 8),
    "KS": fade((0, "#b8d5f0"), (1, "#dfebf6")) + c(132, 62, 33, "#fff", .75) + f'<circle cx="132" cy="62" r="25" fill="none" stroke="#86aedb" stroke-width="3"/>' + line("M110,72Q132,58 154,72", "#86aedb", 3) + star(132, 52, 6, "#86aedb") + word("#1c2b52", 74, 7, 13) + num(INK, 12),
    "KY": fade((0, "#fbfcfd"), (.45, "#d6e6f4"), (1, "#6fa6d9")) + word("#1d3f86", 86, 7, 13) + num("#1d3f86", y=28, h=42) + r(62, 80, 76, 12, WH, 2) + word(INK, 50, 83, 6),
    "IL": fade((0, "#6fa8dc"), (.5, "#e4eef7"), (1, "#f9fafb")) + p("M60,34V24H70V14H78V30H90V20H98V8H104V22H114V28H126V16H136V32H150V22H160V34H184V26H200V46H50Z", WH, .85) + p("M10,96V74Q4,66 7,52 6,36 22,33 38,33 39,48L42,58 38,62Q38,72 30,74L44,84V96Z", "#a3abb5") + p("M8,52Q8,36 22,34 34,34 37,42 26,40 22,50L20,66Q28,64 34,66L30,74 18,76Q9,68 8,52Z", "#6e7782") + word(INK, 68, 7, 13, 112) + num(RED, x0=48) + word("#5c6c80", 88, 85, 7, 118),
    "RI": bg(WH) + p("M0,34Q30,26 56,40 72,49 86,42 78,60 54,58 26,56 0,72Z", "#8dbfe6") + p("M0,58Q40,48 80,62T200,60V72Q160,80 110,74T0,80Z", "#b9d9f0") + word("#1f3b78", 88, 7, 12) + num("#1f3b78", o=.88) + word("#1f3b78", 70, 84, 9) + line("M14,8V22M9,17Q14,25 19,17M11,11H17", "#1f3b78", 1.8),
    "WA": bg("#f3f6fa") + p("M0,78L46,60 78,36 96,24 112,26 132,42 160,62 200,76V100H0Z", "#b9d6ea") + p("M78,36L96,24 112,26 132,42 122,46 112,40 104,50 94,42 84,50Z", "#fff") + p("M0,86Q100,74 200,86V100H0Z", "#9cc4df") + word(RED, 94, 8, 12, 76) + num("#1f3566", 10) + word(RED, 90, 86, 8),
    "MN": fade((0, "#6fb1e0"), (.28, "#e5f1f8"), (.36, WH)) + p("M118,22" + "".join(f"l3,-{7 + j % 3 * 3} 3,{7 + j % 3 * 3}" for j in range(13)) + "V24H118Z", "#2d5a7c") + r(0, 78, 200, 22, "#3f86c4") + p("M0,78Q50,72 100,78T200,77V83H0Z", "#8cbfe3") + word("#1f4f8f", 108, 7, 10, 76) + num(INK, 26, y=30, h=42) + p("M91,40h7l2-2v3l11,3-8,9v7l5,6H93l-1-14Z", "#1f4f8f") + word(WH, 66, 87, 7),
    # white with something in the middle
    "FL": bg("#f6f8f2") + p(FLORIDA, "#9fcfae") + word("#2c6b4d", 78, 7, 11) + num("#2c6b4d", 40, y=30, h=41) + c(93, 53, 11, "#ef7f22") + c(108, 60, 11, "#f28f2c") + p("M95,42q7-10 15-4-6,8-15,4Z", "#2d7a46") + petals(112, 47, 6, "#fff", 5) + word("#2c6b4d", 90, 83, 9),
    "GA": bg(WH) + word(INK, 82, 7, 13) + num(INK, 38, y=30, h=41) + c(94, 54, 15, "#f6a765") + c(106, 54, 15, "#ef8f56") + line("M100,42Q95,54 100,68", "#c96a3a", 1.6) + p("M100,38q8-13 20-6-8,11-20,6Z", "#3d8a4c") + word(INK, 56, 83, 9),
    "OR": bg("#e9eef5") + p("M0,66L30,42 54,28 70,22 88,36 108,44 134,26 154,34 176,48 200,62V88H0Z", "#c5bfdb") + p("M54,28L70,22 88,36 78,40 68,34 60,40ZM134,26L154,34 146,40 136,36 126,40 122,35Z", "#fff") + "".join(tree(x, 90, 9, "#6b6fa3") for x in (8, 20, 30, 150, 164, 178, 190)) + word("#4a5790", 60, 6, 13) + num("#2b3a6c", 36) + tree(100, 72, 48, "#2f9a55"),
    "MS": fade((0, "#e3cfa0"), (.5, "#c9ab6c"), (1, "#e2cd9c")) + word("#22315c", 104, 7, 13) + num(INK, 42, y=31, h=40) + c(100, 51, 20, "#b98e34") + f'<circle cx="100" cy="51" r="15.500" fill="#f0dfae" stroke="#8a6a22" stroke-width="1.6"/>' + p("M89,46q6-6 11,1 5-7 11-1-1,9-7,10l2,6H94l2-6q-6-1-7-10Z", "#8a6a22") + word(INK, 60, 84, 8),
    "AR": bg("#f1f2f3") + p("M100,24L138,51 100,78 62,51Z", "#c5ccd5") + p("M100,24L112,51 100,78 88,51ZM62,51L88,51 100,24ZM138,51L112,51 100,78Z", "#fff", .6) + word(RED, 100, 7, 13) + num(INK, 28) + word(RED, 86, 83, 8),
    "NE": bg(WH) + c(100, 52, 40, "#c8d6e4") + "".join(line(f"M100,52L{100 + 40 * math.cos(j * math.pi / 8):.1f},{52 + 40 * math.sin(j * math.pi / 8):.1f}", "#f4f7fa", 2.2) for j in range(16)) + f'<circle cx="100" cy="52" r="29" fill="none" stroke="#8ba6c2" stroke-width="3"/>' + p("M100,30q6,0 5,7l10,8-4,3-6-3 5,28H90l5-28-6,3-4-3 10-8q-1-7 5-7Z", "#7f9ab8") + word("#1e3a70", 92, 6, 12) + num("#1e3a70", 18, o=.86),
    "ME": bg(WH) + word("#1f3b6e", 66, 7, 13) + line("M4,80Q28,72 52,80", "#7a5a3a", 3) + "".join(line(f"M{x},{77 - abs(28 - x) / 9}l{a},9M{x},{77 - abs(28 - x) / 9}l{a},-9", "#3c7f4b", 1.8) for x, a in ((8, -4), (15, -3), (44, 4), (51, 4), (57, 4))) + p("M12,60Q14,42 32,42 48,44 46,58 40,74 24,73 14,71 12,60Z", "#e9e2d4", 1, ' stroke="#8b8f96" stroke-width="1"') + p("M12,60Q10,68 2,74L14,72Q24,66 28,54 18,52 12,60Z", "#8b929c") + c(39, 42, 10, "#fff") + p("M29,40Q31,29 41,31 50,33 49,40Z", INK) + p("M37,48h9l-4,6Z", INK) + p("M49,40l6,2-6,2Z", INK) + p("M34,71h10l-3,13h-4Z", "#8a5a35") + num("#1f3b6e", x0=64) + word("#1f3b6e", 84, 84, 8, 118),
    # white, only the letters are colored
    "MA": bg(WH) + word("#2f5fae", 104, 7, 12) + num(RED) + word("#2f5fae", 104, 83, 9),
    "NH": bg("#edf3ec") + p("M104,30q14-2 15,10l5,7-5,2 1,5-4,1 1,6-10,1-2,12H86q6-14 2-26Z", "#b9cfbd") + word("#1e6545", 94, 8, 8) + num("#1e6545", 12) + word("#1e6545", 88, 82, 11),
    "CA": bg(WH) + script(RED, 84) + num("#25408f", y=30, h=43) + word(RED, 66, 85, 6),
    "VA": bg(WH) + word("#27508f", 82, 7, 13) + num("#1f3f7d", 10) + word(INK, 96, 84, 7),
    "NC": bg("#fbfbf8") + "".join(line(d, "#8fb2dc", 2.4) for d in ("M80,16L140,8", "M78,25L138,17", "M88,15V24M102,13V22M116,11V20M130,9V18", "M70,21L82,19", "M138,14L150,12")) + p("M0,78Q30,68 60,76T120,74 200,72V84H0Z", "#a9c6e6", .8) + word(RED, 92, 5, 8, 100, .75) + num("#2a56a8", 10, y=29, h=41) + word(RED, 122, 82, 12),
    "LA": bg(WH) + script(RED, 80) + num("#27417f", 32, y=29, h=42) + p("M88,62Q86,48 98,44 100,36 106,37 110,38 109,43L98,51 108,54Q112,60 104,65H92Z", "#7d6a55") + p("M108,41l13,7-11,0Z", "#e2902f") + word(RED, 98, 83, 9),
    "TX": bg(WH) + star(23, 18, 12, INK) + word(INK, 70, 6, 15) + num(INK, 14, y=31, h=42) + word(INK, 88, 85, 7),
}
OTHER = {
    # new since 2020: more of them every year
    "NY": bg(WH) + word(NAVY, 90, 7, 12) + num(NAVY, 18, y=28, h=40) + p("M0,84L22,78 40,83 56,75 74,83 92,80V72H98V80H106V68H112V78H122V74H128V82H150L156,70 160,82H200V100H0Z", "#2f62ae") + r(0, 92, 200, 8, NAVY) + r(0, 76, 200, 1.6, GOLD) + word(WH, 56, 93, 5),
    "PA": bg("#f4eddc") + p("M84,34Q86,24 100,24 114,24 116,34L122,62Q124,70 130,74H70Q76,70 78,62Z", "#c4b9a5") + line("M104,74L107,62 103,56 106,46", "#8d8069", 1.8) + c(100, 78, 5, "#b0a48e") + r(88, 18, 24, 6, "#a89a80", 2) + word(RED, 96, 6, 11) + num("#23448f", o=.86) + word(RED, 104, 85, 8),
    "SC": bg(WH) + r(6, 24, 50, 50, "#1f3566", 3) + palm(32, 40, 26, WH) + p("M16,29a6,6 0 1 0 7,8 7,7 0 0 1-7-8Z", WH) + word(INK, 104, 7, 11) + num(INK, x0=62, x1=192, n=6) + word(INK, 128, 84, 7),
    "OK": bg("#b3262e") + p("M0,100V90L10,82 16,90 24,84V78H28V90L40,86 52,92 64,86 74,94H126L136,84 146,92V78H152V90L164,84 176,92 188,84 200,90V100Z", "#1f2a55") + word(WH, 92, 7, 12) + num(WH, 36, y=29, h=40) + c(100, 49, 6, WH) + star(100, 50, 18, "#1f2a55") + star(100, 50, 15, WH) + word(WH, 70, 83, 7),
    "WY": bg("#1d2b55") + line("M3,3H197V97H3Z", RED, 5) + line("M7,7H193V93H7Z", WH, 2) + p("M46,70q-6-20 14-26 12-14 34-10 26,0 44,14 10,2 12,12l-4,16-8-2-2-10-20,2-4,12h-10l-2-12q-18,2-26,0l-6,12h-8l-2-12Z", "#4c5b85") + word(WH, 92, 12, 11) + num(WH, 28, y=33, h=36) + p("M90,64l4-12-6-7 9,2 6-9 10-2-5,7 4,8-4,12-5-9-6,2Z", WH) + word(WH, 62, 80, 7),
    "KS": fade((0, "#7fb2e2"), (.5, "#fbfbf6"), (1, "#f3c74b")) + line("M8,8H180L186,16 184,22 192,34V92H8Z", "#4c5058", 3) + p("M86,76V62H92V52Q92,38 100,34 108,38 108,52V62H114V76Z", "#c9ccd0") + word(INK, 70, 12, 10) + num(INK, o=.88) + word(INK, 74, 81, 7),
    "ME": bg(WH) + tree(32, 64, 40, "#1f6a43") + star(32, 13, 8, "#1f3b78") + word("#1f3b78", 66, 7, 13, 112) + num("#1f3b78", x0=62, x1=190, n=6) + word("#1f3b78", 88, 84, 8, 118),
    "MS": bg("#eef0f1") + word("#2a3140", 108, 7, 13) + num("#2f3642", 46, y=31, h=40) + c(100, 51, 21, "#3b4d6e") + petals(100, 51, 18, "#fff") + c(100, 51, 3.6, "#e7cf73") + word(INK, 50, 84, 8),
    "RI": fade((0, "#b5dff3"), (1, "#d9eef8")) + "".join(p(f"M0,{y}Q25,{y - 9} 50,{y}T100,{y} 150,{y} 200,{y}V{y + 8}H0Z", k, .8) for y, k in ((66, "#8fcbe8"), (74, "#a6d8f0"), (82, "#7fc0e2"), (90, "#9bd1ec"))) + word("#1c3f73", 86, 7, 11) + num("#1c3f73", 16, y=27, h=42) + word("#1c3f73", 70, 83, 9) + line("M20,8V22M15,17Q20,25 25,17M17,11H23", "#1c3f73", 1.8),
    # older or in the old style, still on the road
    "TN": fade((0, "#fafbf7"), (.45, "#e9f0dd"), (1, "#a9c886")) + HILL(66, 18, "#a7c98a") + HILL(76, 14, "#78ab64", .9) + HILL(88, 10, "#4b8a4f", .95) + word("#2b3f77", 96, 7, 13) + num("#2b3f77", 12, y=28, h=40) + word(WH, 80, 86, 7),
    "CO": bg("#1b5a3e") + p("M0,0H200V22L184,14 168,25 152,12 138,22 122,10 106,23 92,12 74,24 58,13 40,25 22,14 0,24Z", "#f1f4f1") + num(WH, 12, y=32, h=41) + word(WH, 80, 82, 10),
    "IL": fade((0, "#8dbbe4"), (.5, "#e9f1f8"), (1, "#f7f9fb")) + p("M72,96V82L88,72Q80,64 81,48 82,30 100,29 118,30 119,48 120,64 112,72L128,82V96Z", "#b9c2cc") + p("M80,48Q80,28 100,27 120,28 120,48 114,38 100,38 86,38 80,48ZM84,60Q90,68 100,66 110,68 116,60 114,76 100,78 86,76 84,60Z", "#7f8a97") + word("#20407c", 70, 6, 13) + num(RED, o=.84) + word("#20407c", 100, 84, 8),
    "IA": fade((0, "#6f9fd3"), (.45, "#dfe9f2"), (.7, "#eef2f5")) + p("M120,76V38H132V30H142V42H152V34H166V76Z", "#c7d3df") + p("M0,78L40,72 80,77 130,73 200,77V100H0Z", "#d5dbe0") + p("M20,76V64l9-7 9,7v12ZM44,76V60q5-6 10,0v16Z", "#6b747e") + word("#22407c", 44, 7, 13) + num("#22407c", y=30, h=40, o=.85) + word("#22407c", 70, 85, 8),
    "MI": bg("#f1f2f6") + r(0, 0, 200, 23, "#2446b0") + word(WH, 80, 6, 11) + num("#2446b0", 14) + word("#2446b0", 90, 84, 8),
    "MD": bg("#f3f4f4") + word(INK, 66, 7, 13) + num(INK, 28) + p("M89,40H111V54Q111,64 100,68 89,64 89,54Z", "#fff", 1, ' stroke="#444" stroke-width="1"') + p("M89,40H100V53H89Z", GOLD) + p("M89,53H100V68Q89,64 89,54ZM100,40H111V53H100Z", RED) + p("M89,40l5,0 6,13h-5Z", INK) + p("M100,53H111V54Q111,64 100,68Z", INK) + word(INK, 92, 84, 8),
    "NV": fade((0, "#f7c64a"), (.24, "#fbe6a8"), (.36, "#e9eef4"), (.62, "#a9bfdd"), (1, "#4a6ba6")) + p("M0,28L16,18 32,27 50,14 70,28 90,20 108,29 128,16 146,27 166,15 184,26 200,19V38Q100,46 0,38Z", "#f4f7fa") + p("M50,14L70,28 58,27 50,33 42,26ZM166,15L184,26 174,26 166,32 158,25Z", "#9db2d1") + word(NAVY, 84, 6, 13) + num(NAVY, 16, y=34, h=40) + word(WH, 80, 86, 7),
    "OH": bg(WH) + r(0, 0, 200, 21, RED) + r(0, 80, 200, 20, "#2a4fae") + "".join(line(f"M100,58L{100 + 90 * math.cos(math.pi * j / 9):.0f},{76 - 48 * math.sin(math.pi * j / 9):.0f}", "#d5dcea", 3) for j in range(10)) + p("M70,3H130Q138,14 126,20H76Q62,14 70,3Z", WH) + word("#2a4fae", 44, 4, 11) + num("#1f3f8d", y=30, h=42),
    "TX": fade((0, "#5e8fc7"), (.4, "#a9c8e6"), (.75, "#dbe7f1")) + p("M0,84L24,72 46,80 70,68 96,80 126,70 150,80 176,70 200,80V100H0Z", "#48689a") + p("M0,0H70L52,14 40,10 26,30 0,40Z", "#c33a3f", .75) + star(20, 18, 14, WH) + word(WH, 76, 6, 15, 108) + num("#1d2740", 18) + word(WH, 90, 86, 8),
    "NM": bg("#f3d53a") + p("M0,0H200V10L190,20 180,10 170,20 160,10 40,10 30,20 20,10 10,20 0,10Z", "#2f8f80") + num("#b5262b", 32, y=29, h=42) + zia(100, 50, 16, "#b5262b", "#f3d53a") + word("#b5262b", 96, 82, 10),
    "CA": bg("#15171c") + line("M4,4H196V96H4Z", "#3b3e46", 1.6) + word("#f0b92d", 76, 8, 10) + num("#f0b92d", y=30, h=46),
}
GROUPS = {"gold": "AK NJ NY", "dark": "DE MT NM TN VT", "bright": "AZ CO HI ID NV OK UT WY", "land": "AL IA IN ND OH SD", "bar": "DC MD MI MO PA SC WI WV", "blue": "CT IL KS KY MN RI WA", "mid": "AR FL GA ME MS NE OR", "white": "CA LA MA NC NH TX VA"}
GROUPS2 = {"new": "KS ME MS NY OK PA RI SC WY", "old": "CA CO IA IL MD MI NM NV OH TN TX"}
REAR = "AL AK AZ AR DE FL GA IN KS KY LA MI MS NM NC OH OK PA SC TN UT WV".split()  # no front plate, checked against the law of every state in December 2026


def draw(art): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}"><filter id="b" x="-10%" y="-20%" width="120%" height="140%"><feGaussianBlur stdDeviation="1.9"/></filter><filter id="s" x="-10%" y="-40%" width="120%" height="180%"><feGaussianBlur stdDeviation="1.1"/></filter><clipPath id="p"><rect x="1" y="1" width="198" height="98" rx="8"/></clipPath><g clip-path="url(#p)">{art}</g><rect x="1" y="1" width="198" height="98" rx="8" fill="none" stroke="#0007" stroke-width="1.6"/></svg>\n'


def write(learn):
    out = f"{learn}/img/usa-plates"; os.makedirs(out, exist_ok=True)
    for d, x in ((PLATES, ""), (OTHER, "-2")):
        for k, art in d.items(): open(f"{out}/{k}{x}.svg", "w", encoding="utf-8", newline="\n").write(draw(art))


def data(atlas, learn):
    """Outlines, regions and capitals as in usa-states, Washington, D.C. from us-atlas"""
    import re, shapely.geometry as sg, quizlib as q, north_america_states as na, usa_phone
    t = open(f"{learn}/data/usa-states.js", encoding="utf-8").read(); S = json.loads(t[t.index("{", t.index("=")):t.rindex("}") + 1])["layers"]["state"]["items"]; same = lambda x, y: (x, y)
    def geom(d): return sg.MultiPolygon([sg.Polygon([tuple(map(float, v.split(","))) for v in r.split("L")]) for r in re.findall(r"M([^MZ]+)Z", d)]).buffer(0)
    dc = next(g for fid, _, g in usa_phone.topo(os.path.join(atlas, "states-10m.json"), "states") if str(fid).zfill(2) == "11")
    base = {k: dict(key=k, a=k, n=v["n"], geom=geom(v["d"]), city=v["city"], region=v["g"]) for k, v in S.items()}; base["DC"] = dict(key="DC", a="DC", n="Washington, D.C.", geom=q.project(dc, na.US_P), region="midatlantic")
    def layer(groups, x=""):
        of = {k: g for g, ks in groups.items() for k in ks.split()}
        return [{**v, "g": of[k], "img": f"img/usa-plates/{k}{x}.svg"} for k, v in sorted(base.items(), key=lambda i: i[1]["n"]) if k in of]
    D = q.write("usa-plates", learn, same, {"plate": layer(GROUPS), "second": layer(GROUPS2, "-2")}, fit=[1.0, 2.7, 867.3, 481.7])
    for k, v in D["layers"]["plate"]["items"].items(): v.update(r=base[k]["region"], f="R" if k in REAR else "B")  # r: groups of the layer "front", the page makes it from these. f: plate only at the rear or at both ends
    q.write_js(f"{learn}/data/usa-plates.js", "window.LEARN_DATA", D); return D


if __name__ == "__main__":
    atlas, learn = sys.argv[1:3]; assert len(PLATES) == 51 and sorted(PLATES) == sorted(" ".join(GROUPS.values()).split()) and sorted(OTHER) == sorted(" ".join(GROUPS2.values()).split()) and len(REAR) == 22
    write(learn); D = data(atlas, learn); print({k: len(v["items"]) for k, v in D["layers"].items()})
