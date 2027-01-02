"""Own drawings of the signs in tools/plan/clues.json that none of the other maps shows: img/world-clues/*.svg. Nothing is taken from a photo, a guide or the game.
  python clue_signs.py <learn dir>"""
import os, sys
W, H = 200, 130; RED, GREEN, BLUE, YEL, WH, INK, POST = "#c4262e", "#1d7a4c", "#1f57a8", "#f5c518", "#fbfbf8", "#1b1f26", "#8b949c"
r = lambda x, y, w, h, f, rx=0, more="": f'<rect x="{x:g}" y="{y:g}" width="{w:g}" height="{h:g}" fill="{f}"' + (f' rx="{rx:g}"' if rx else "") + f'{more}/>'
p = lambda d, f="none", more="": f'<path d="{d}" fill="{f}"{more}/>'
c = lambda x, y, q, f, more="": f'<circle cx="{x:g}" cy="{y:g}" r="{q:g}" fill="{f}"{more}/>'
e = lambda x, y, a, b, f, more="": f'<ellipse cx="{x:g}" cy="{y:g}" rx="{a:g}" ry="{b:g}" fill="{f}"{more}/>'
st = lambda col, w=2: f' stroke="{col}" stroke-width="{w:g}"'
def t(x, y, s, text, f=INK, w=0, anchor="middle"): return f'<text x="{x:g}" y="{y:g}" font-family="Arial,Helvetica,sans-serif" font-weight="700" font-size="{s:g}" text-anchor="{anchor}" fill="{f}"' + (f' textLength="{w:g}" lengthAdjust="spacingAndGlyphs"' if w else "") + f'>{text}</text>'
SKY, GRASS = r(0, 0, W, H, "#a9cfe2"), p("M0 98H200V130H0Z", "#86b266")
BLUR = '<filter id="b" x="-20%" y="-30%" width="140%" height="160%"><feGaussianBlur stdDeviation="2.2"/></filter>'
def svg(body, defs=""): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}"><defs><clipPath id="a"><rect width="{W}" height="{H}" rx="10"/></clipPath>{defs}</defs><g clip-path="url(#a)">{body}</g></svg>\n'
def stop(word): return svg(SKY + GRASS + r(97, 92, 6, 38, POST) + p("M82 8H118L144 34V70L118 96H82L56 70V34Z", RED, st("#fff", 4)) + t(100, 52 + 9 * (len(word) < 6), 24 if len(word) < 6 else 15, word, "#fff", 78 if len(word) > 5 else 0).replace('y="52"', 'y="57"'))
def board(rows, bg=GREEN, ink="#fff", edge="#fff", x=22, w=156, y=14, h=72):
    return svg(SKY + GRASS + r(x + 24, y + h, 6, 60, POST) + r(x + w - 30, y + h, 6, 60, POST) + r(x, y, w, h, bg, 5, st(edge, 2.5)) + "".join(rows))
def plate(w=150, h=52, ink=INK, bg=WH, left="", more="", gap=0, y=39):
    """A plate as in Street View: the number is a blur, the colors stay"""
    x = (W - w) / 2; a, b = x + 10 + (16 if left else 0), x + w - 10; n = [(a, (a + b - 10) / 2), ((a + b + 10) / 2, b)] if gap else [(a, b)]
    return svg(r(0, 0, W, H, "#7b8a99") + r(x, y, w, h, bg, 4, st("#0006", 1.5)) + (r(x + 1, y + 1, 15, h - 2, left, 3) if left else "") + f'<g filter="url(#b)" opacity=".8">' + "".join(r(u, y + 12, v - u, h - 24, ink, 3) for u, v in n) + "</g>" + more, BLUR)
ROAD = SKY + p("M0 62H200V130H0Z", "#9db56f") + p("M88 62H112L190 130H10Z", "#6b7178") + p("M99 66H101L102.500 78H97.500ZM97 86H103L105 104H95ZM94 110H106L109 130H91Z".replace(".500", ".5"), "#f4f1e6")
def car(body): return svg(ROAD + body)
HOOD = lambda f, top="#0002": p("M22 130Q24 108 46 104H154Q176 108 178 130Z", f) + p("M46 104H154Q160 105 164 108H36Q40 105 46 104Z", top)
def side(x, y, f, win="#54626f", s=1.0, more=""): return f'<g transform="translate({x:g} {y:g}) scale({s:g})">' + p("M4 44V30Q5 24 14 23L30 21L46 6Q49 3 54 3H92Q98 3 102 7L116 21L130 24Q136 26 136 32V44Z", f) + p("M37 21L50 9H68V21ZM73 21V9H92L106 21Z", win) + more + c(34, 44, 10, INK) + c(34, 44, 4.5, "#aeb6bd") + c(106, 44, 10, INK) + c(106, 44, 4.5, "#aeb6bd") + "</g>"
STREET = SKY + r(0, 88, 200, 42, "#8b9096") + r(0, 84, 200, 5, "#c9c6bd")
def house(x, y, w, h, wall, roof): return r(x, y, w, h, wall) + p(f"M{x - 5} {y}L{x + w / 2} {y - h * .7:g}L{x + w + 5} {y}Z", roof) + r(x + w * .2, y + h * .3, w * .2, h * .3, "#eef4f8") + r(x + w * .6, y + h * .3, w * .2, h * .7, "#5b4634")
def hut(x, y, s): return f'<g transform="translate({x:g} {y:g}) scale({s:g})">' + p("M-20 0V-18H20V0Z", "#a98b68") + p("M-27 -16Q-12 -30 0 -44Q12 -30 27 -16Q0 -10 -27 -16Z", "#8a7443") + r(-5, -14, 10, 14, "#4a3a2b") + "</g>"
def crab(x, y, s, f): return f'<g transform="translate({x:g} {y:g}) scale({s:g})">' + "".join(p(f"M{d * 14} {j * 5 - 2}q{d * 9} {-5 + j * 3} {d * 15} {j * 6 + 3}", "none", st(f, 3)) for d in (-1, 1) for j in (0, 1, 2)) + e(0, 0, 17, 12, f) + "".join(p(f"M{d * 12} -8q{d * 12} -6 {d * 9} -16", "none", st(f, 4)) + p(f"M{d * 21} -20q{d * -9} -4 {d * -3} -14q{d * 2} 6 {d * 6} 5q{d * 4} 5 {d * -3} 9Z", f) + c(d * 5, -12, 2.5, f) for d in (-1, 1)) + "</g>"
zebra = lambda x, y, n, w=9, h=10: "".join(r(x, y + i * h, w, h, INK if i % 2 else WH) for i in range(n))
checks = lambda x, y, n, s, f: "".join(r(x + i * s, y + j * s, s, s, f if (i + j) % 2 else "#fff") for i in range(n) for j in range(2))
num = lambda text, bg, ink, edge, note="": svg(SKY + GRASS + r(97, 80, 6, 50, POST) + r(48, 24, 104, 58, bg, 7, st(edge, 3)) + t(100, 66, 38, text, ink) + note)
PIC = {
    "pare": stop("PARE"), "alto": stop("ALTO"), "stop": stop("STOP"), "berhenti": stop("BERHENTI"), "zogs": stop("ЗОГС"),
    "striped": svg(SKY + GRASS + zebra(96, 58, 8) + p("M100 6L134 40L100 74L66 40Z", YEL, st(INK, 3)) + p("M96 58V42Q96 32 108 32", "none", st(INK, 6)) + p("M106 23L119 32L106 41Z", INK)),
    "bluetext": plate(112, 54, "#2b57a8"), "greentext": plate(150, 42, "#1c7a45", y=44), "mcplate": plate(92, 40, "#2b57a8", left="#e8e3d6", y=45), "smplate": plate(150, 40, "#2b57a8", left="#dfe9f2", y=45),
    "andplate": plate(150, 44, INK, y=43, left="#e5e1d2", more=p("M31 54h10v9q0 5 -5 7q-5 -2 -5 -7Z", "#c5a03a") + r(31, 54, 5, 8, RED) + r(36, 62, 5, 5, YEL)),
    "axplate": plate(118, 42, "#2b57a8", y=46, more=t(100, 56, 8, "ÅLAND", "#2b57a8")), "greenstrip": plate(150, 42, INK, left="#16853f", y=44),
    "pynum": svg(SKY + GRASS + r(97, 100, 6, 30, POST) + p("M58 4H142Q148 4 148 10V78L100 104L52 78V10Q52 4 58 4Z", WH, st(INK, 3)) + r(102, 6, 44, 8, "#d52b1e") + r(102, 22, 44, 8, "#0038a8") + p("M52 31H148M101 4V31", "none", st(INK, 3)) + t(76, 26, 19, "PY") + t(100, 76, 44, "02")), "numNR": svg(SKY + GRASS + r(97, 92, 6, 38, POST) + r(40, 14, 120, 80, GREEN, 6, st("#fff", 3)) + t(100, 47, 28, "N2", YEL) + t(100, 82, 28, "R61", YEL)),
    "numA": num("A2", GREEN, YEL, "#fff"), "mr": num("MR3", GREEN, YEL, "#fff"),
    "guam": svg(SKY + GRASS + r(97, 100, 6, 30, POST) + r(64, 3, 72, 99, WH, 7, st(INK, 1.5)) + p("M100 7Q132 30 132 52Q132 76 100 98Q68 76 68 52Q68 30 100 7Z", "#123a7a") + p("M100 12Q128 32 128 52Q128 74 100 93Q72 74 72 52Q72 32 100 12Z", "none", st("#fff", 2)) + t(100, 58, 38, "1", "#fff") + t(100, 76, 14, "GUAM", "#fff")),
    "american": svg(SKY + GRASS + r(52, 92, 5, 38, POST) + r(146, 88, 5, 42, POST) + r(28, 12, 54, 80, WH, 5, st(INK, 2.5)) + t(55, 30, 12, "SPEED") + t(55, 43, 12, "LIMIT") + t(55, 80, 34, "35") + p("M148 12L186 50L148 88L110 50Z", YEL, st(INK, 3)) + p("M141 74V54Q141 44 152 44", "none", st(INK, 6)) + p("M150 34L164 44L150 54Z", INK)),
    "bluestreet": svg(SKY + p("M0 104Q50 78 110 98T200 92V130H0Z", "#5f9c56") + r(160, 6, 7, 124, "#7b5a3a") + r(142, 18, 43, 5, "#7b5a3a") + "".join(r(q, 11, 3, 8, "#dfe4e8") for q in (145, 155, 170, 180)) + r(68, 62, 5, 68, POST) + r(14, 34, 118, 30, BLUE, 4, st("#fff", 2.5)) + t(73, 55, 15, "Coral Tree St", "#fff", 100)),
    "greenstreet": svg(SKY + p("M0 104Q50 78 110 98T200 92V130H0Z", "#5f9c56") + p("M154 4H170L174 130H150Z", "#c4bfb4") + r(140, 18, 44, 5, "#a8a399") + "".join(r(q, 11, 3, 8, "#dfe4e8") for q in (143, 153, 168, 178)) + r(68, 62, 5, 68, POST) + r(14, 34, 118, 30, GREEN, 4, st("#fff", 2.5)) + t(73, 55, 15, "Coral Tree St", "#fff", 100)),
    "yellowtown": board([t(100, 44, 21, "Neustadt"), t(100, 70, 13, "Kreis Musterland")], YEL, INK, INK), "miles": svg(SKY + GRASS + r(97, 92, 6, 38, POST) + c(100, 42, 34, WH, st(RED, 9)) + t(100, 55, 36, "40") + r(70, 84, 60, 24, WH, 4, st(INK, 2)) + t(100, 101, 15, "½ mile")),
    "papia": svg(SKY + GRASS + r(96, 40, 8, 90, YEL) + r(30, 22, 140, 38, BLUE, 4, st("#fff", 2.5)) + t(100, 48, 21, "Kaya Flor", "#fff", 112)), "greenland": svg(SKY + GRASS + p("M22 130V44Q22 34 32 34H168Q178 34 178 44V130", "none", st(POST, 8)) + r(30, 42, 140, 38, WH, 2) + t(100, 68, 20, "Aqqusinersuaq", RED, 126)),
    "barehouses": svg(SKY + p("M0 66L40 30L70 58L120 20L200 74V130H0Z", "#dfe6ea") + p("M0 82Q50 62 100 78T200 72V130H0Z", "#8d8a84") + p("M0 108Q60 92 120 106T200 100V130H0Z", "#77746e") + house(22, 78, 34, 24, "#c4302b", "#3a3f45") + house(84, 68, 30, 22, "#2f6fb0", "#3a3f45") + house(140, 82, 36, 25, "#e0b02a", "#3a3f45")),
    "bothscripts": board([t(34, 44, 18, "Novi Grad", INK, 96, "start"), t(34, 70, 18, "Нови Град", INK, 96, "start"), p("M140 50H158M151 42L160 50L151 58", "none", st(INK, 5))], YEL, INK, INK),
    "samoan": board([t(100, 46, 19, "Fa'afetai", "#fff"), t(100, 72, 15, "Afio mai", "#fff")], GREEN), "english": board([t(100, 46, 19, "TOWN CENTRE", "#fff", 128), t(100, 72, 15, "Keep right", "#fff")], GREEN),
    "swedish": board([t(100, 46, 19, "Skola", "#fff"), t(100, 72, 15, "Kyrkvägen", "#fff")], BLUE), "frenchnames": board([t(100, 58, 18, "Rue de la Mer", INK, 132)], WH, INK, INK, h=62),
    "crabs": svg(SKY + GRASS + r(97, 96, 6, 34, POST) + p("M100 4L148 51L100 98L52 51Z", YEL, st(INK, 3)) + crab(100, 58, 1.15, "#c9302c")),
    "stepped": svg(SKY + p("M0 96H200V130H0Z", "#7fae63") + r(44, 72, 112, 40, "#f0b7a8") + "".join(r(36 + i * 8, 66 - i * 8, 128 - i * 16, 8.5, "#fff" if i % 2 else "#eef1f2") + r(36 + i * 8, 73 - i * 8, 128 - i * 16, 1.5, "#b9c2c8") for i in range(6)) + r(132, 16, 12, 30, "#fff") + r(58, 84, 16, 18, "#5d7f8f") + r(92, 82, 16, 30, "#f7f7f4") + r(126, 84, 16, 18, "#5d7f8f")),
    "huts": svg(SKY + p("M0 78L30 52H74L96 70L128 38H172L200 62V130H0Z", "#a59a6c") + p("M30 52H74L80 57H24ZM128 38H172L180 45H121Z", "#8b7f56") + p("M0 92Q70 78 200 90V130H0Z", "#b7ad72") + hut(50, 116, 1) + hut(104, 112, .85) + hut(154, 120, 1.05)),
    "hdb": svg(SKY + "".join(r(x, y, w, 104 - y, f) + "".join(r(x + 3, y + 7 + j * 9, w - 6, 4, "#8fa1ae") for j in range(int((96 - y) // 9))) for x, y, w, f in ((8, 22, 50, "#efe6d4"), (66, 12, 62, "#f6f2ea"), (138, 26, 54, "#e9dcc8"))) + r(108, 12, 20, 92, "#c9593f") + t(118, 32, 12, "207", "#fff") + r(0, 104, 200, 26, "#7fae63") + "".join(c(x, 104, 10, "#4f8f4b") for x in (20, 62, 134, 180))),
    "greenisland": svg(SKY + p("M0 92L34 40L52 58L84 14L112 52L132 30L168 72L200 60V104H0Z", "#3f8a4a") + p("M84 14L96 60L76 92ZM34 40L42 76L22 92ZM132 30L142 70L122 92Z", "#33743e") + r(0, 102, 200, 28, "#3a86b0") + p("M0 104Q60 94 130 104T200 102V108H0Z", "#dccfa4")),
    "redtaxi": svg(STREET + side(32, 62, "#cf2b2b", more=r(66, -3, 18, 6, YEL, 2) + p("M84 33L90 27L96 33L90 39Z", YEL))), "fenders": svg(STREET + side(32, 62, "#f4f4f0", more=p("M4 44V30Q5 24 14 23L30 21L46 21L48 44Z", "#ef8a1c") + p("M92 21L116 21L130 24Q136 26 136 32V44H92Z", "#ef8a1c") + r(66, -3, 18, 6, "#fff", 2))),
    "minibus": svg(STREET + '<g transform="translate(26 36)">' + p("M4 70V20Q5 8 18 7H112Q126 8 134 24L144 46V70Z", "#f6f6f2") + p("M12 16H38V36H12ZM43 16H70V36H43ZM75 16H100V36H75ZM105 16H114Q121 17 126 28L129 36H105Z", "#54626f") + checks(4, 44, 23, 6, "#2455a4") + c(34, 70, 11, INK) + c(34, 70, 5, "#aeb6bd") + c(116, 70, 11, INK) + c(116, 70, 5, "#aeb6bd") + "</g>"),
    "jeepney": svg(STREET + '<g transform="translate(18 34)">' + p("M4 72V14H120V34L150 38Q160 40 160 50V72Z", "#d9dde0") + r(0, 8, 124, 8, "#c9302c", 3) + r(8, 22, 84, 16, "#33404b") + "".join(r(x, 22, 3, 16, "#d9dde0") for x in (28, 50, 72)) + p("M98 20H114V36H98Z", "#54626f") + r(4, 44, 116, 9, "#1f8a5b") + r(4, 53, 116, 8, "#f5c518") + p("M20 61l5 -14l5 14l-13 -9h16ZM60 61l5 -14l5 14l-13 -9h16ZM100 61l5 -14l5 14l-13 -9h16Z", "#c9302c") + r(122, 44, 36, 12, "#2455a4", 3) + c(34, 72, 11, INK) + c(34, 72, 5, "#aeb6bd") + c(132, 72, 11, INK) + c(132, 72, 5, "#aeb6bd") + "</g>"),
    "roofbars": car(HOOD("#9aa1a8") + r(16, 96, 168, 6, "#3a4148", 3) + r(16, 114, 168, 7, "#3a4148", 3) + r(34, 92, 5, 34, "#3a4148") + r(161, 92, 5, 34, "#3a4148") + r(2, 106, 14, 12, "#9aa1a8", 4) + r(184, 106, 14, 12, "#9aa1a8", 4)),
    "tape": car(HOOD("#eceeef") + r(16, 104, 168, 7, "#b9c0c6", 3) + r(140, 102, 26, 11, "#15181c", 2)), "snorkel": car(HOOD("#8f969c") + p("M158 130V84Q158 76 166 76H174V86H168V130Z", "#15181c")),
    "blackcar": car(HOOD("#1a1d21", "#fff2") + r(2, 108, 16, 12, "#1a1d21", 4) + r(182, 108, 16, 12, "#1a1d21", 4)),
    "tent": car(p("M18 130V112H182V130Z", "#70777d") + r(14, 106, 172, 6, "#33393f", 3) + p("M36 106Q40 84 62 82H118Q140 84 144 106Z", "#4d6b52") + p("M70 82V106M110 82V106", "none", st("#2c3f30", 3)) + c(163, 96, 13, "#22262a") + c(163, 96, 6, "#8c949b")),
    "police": svg(ROAD + '<g transform="translate(62 46)">' + p("M4 52V30Q5 24 12 22L20 6Q22 2 28 2H48Q54 2 56 6L64 22Q72 24 72 30V52Z", "#f4f4f0") + p("M19 22L26 8H50L57 22Z", "#54626f") + r(4, 34, 68, 8, "#1f3f7a") + r(26, -4, 12, 6, "#d22", 2) + r(38, -4, 12, 6, "#2457d8", 2) + c(13, 29, 4, "#fff3c4") + c(63, 29, 4, "#fff3c4") + r(10, 50, 12, 9, INK, 2) + r(54, 50, 12, 9, INK, 2) + "</g>"),
}
if __name__ == "__main__":
    out = os.path.join(sys.argv[1], "img", "world-clues"); os.makedirs(out, exist_ok=True); sys.stdout.reconfigure(encoding="utf-8")
    for k, s in PIC.items(): open(os.path.join(out, k + ".svg"), "w", encoding="utf-8", newline="\n").write(s)
    print(len(PIC), "drawings")
