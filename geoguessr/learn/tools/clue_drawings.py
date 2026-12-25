"""Own drawings for clues without a free photo, used by clues.py. One list of shapes gives the SVG and the small picture.

R = rectangle, P = polygon, C = circle, L = line. The canvas is 240 x 180."""
from PIL import Image, ImageDraw

W, H = 240, 180
R = lambda x, y, w, h, f: ("P", [(x, y), (x + w, y), (x + w, y + h), (x, y + h)], f)
P = lambda f, *pts: ("P", list(pts), f)
C = lambda x, y, r, f: ("C", (x, y, r), f)
L = lambda f, w, *pts: ("L", list(pts), f, w)
SKY, GRASS, ROAD, DIRT, WHITE, DARK, GRAY = "#dfeaf3", "#9dbb7c", "#7d838b", "#c9ab82", "#f7f7f4", "#2b3038", "#aab0b6"
RED, BLUE, YELLOW, GREEN, WOOD = "#d23c32", "#2f6fc4", "#f2c230", "#3f9b52", "#8a5a36"
scene = lambda *s, ground=GRASS, at=120: [R(0, 0, W, H, SKY), R(0, at, W, H - at, ground), *s]


def fence():
    s = scene(R(40, 40, 120, 72, "#ead9bd"), P("#a5503a", (28, 44), (100, 12), (172, 44)), R(86, 68, 26, 44, WOOD), R(54, 66, 20, 20, "#6d8ba6"), R(126, 66, 20, 20, "#6d8ba6"), R(0, 156, W, 24, ROAD))
    s += [R(0, 106, W, 7, BLUE), R(0, 138, W, 7, BLUE)]
    for i in range(12):
        x = 4 + i * 20; s += [R(x, 96, 12, 56, WHITE), P(RED if i % 2 else BLUE, (x, 96), (x + 6, 86), (x + 12, 96)), R(x, 96, 12, 8, RED if i % 2 else BLUE)]
    return s


def bollard():
    s = scene(P(ROAD, (90, 180), (128, 104), (150, 104), (240, 180)), at=104)
    for x, y, k in ((104, 84, .45), (78, 74, .8), (28, 48, 1.4)): w = 26 * k; h = 26 * k; s += [R(x, y, w, h, YELLOW), R(x, y + h, w, h, WHITE), R(x, y + 2 * h, w, h, DARK)]
    return s


def sticks():
    s = scene(P(ROAD, (110, 180), (150, 96), (166, 96), (240, 180)), at=96)
    for i in range(8):
        k = 1 - i * .105; x = 14 + i * 17.5; y = 168 - i * 9.5; h = 62 * k; w = 8 * k
        for j in range(5): s.append(R(x, y - h + j * h / 5, w, h / 5 + .3, RED if j % 2 == 0 else WHITE))
    return s


def quadpod():
    return scene(L(GRAY, 5, (92, 92), (66, 158)), L(GRAY, 5, (112, 92), (100, 164)), L(GRAY, 5, (126, 92), (140, 164)), L(GRAY, 5, (142, 92), (172, 158)), L(GRAY, 4, (74, 138), (164, 138)), P("#d7dbe0", (54, 34), (76, 82), (118, 100), (162, 82), (184, 34)), P("#b6bcc4", (54, 34), (118, 48), (184, 34), (118, 24)), L(DARK, 2, (70, 38), (118, 6), (168, 38)), C(118, 8, 5, DARK), at=128)


def herringbone():
    s = [R(0, 0, W, H, "#7c5a4c")]; a = 17
    for i in range(-14, 24):
        for j in range(-14, 24):  # bricks of 2 x 1 laid in a zigzag, seen from above
            if (i - j) % 4 == 0: q = [(0, 0), (2, 0), (2, 1), (0, 1)]
            elif (i - j) % 4 == 3: q = [(0, 0), (1, 0), (1, 2), (0, 2)]
            else: continue
            m = .06; pts = [(i + min(max(x, m), (2 if q[1][0] == 2 else 1) - m), j + min(max(y, m), (1 if q[1][0] == 2 else 2) - m)) for x, y in q]
            s.append(P("#c98a6c" if q[1][0] == 2 else "#b87659", *[((x - y) * a + 100, (x + y) * a - 20) for x, y in pts]))
    return s


def strips():
    return scene(P("#c9ccd0", (52, 180), (108, 84), (113, 84), (94, 180)), P("#c9ccd0", (146, 180), (127, 84), (132, 84), (188, 180)), *[L("#6f9652", 2, (x, y), (x + 2, y - 7)) for x, y in ((118, 170), (108, 160), (124, 150), (116, 136), (122, 122), (117, 110), (30, 160), (212, 158), (196, 130), (44, 128))], at=84)


def blueyellow():
    s = scene(P(ROAD, (90, 180), (128, 104), (150, 104), (240, 180)), R(0, 96, 118, 5, YELLOW), R(0, 110, 112, 5, BLUE), *[R(4 + i * 19, 88, 8, 34, BLUE if i % 2 else YELLOW) for i in range(6)], at=104)
    for x, y, k in ((106, 92, .42), (76, 86, .75), (22, 66, 1.3)): w = 26 * k; h = 17 * k; s += [R(x, y + i * h, w, h + .4, BLUE if i % 2 else YELLOW) for i in range(5)]
    return s


def indent():
    s = scene(at=150)
    return s + [P("#c4c7c9", (94, 180), (100, 0), (140, 0), (146, 180)), P("#e0e2e3", (94, 180), (100, 0), (107, 0), (103, 180)), P("#8f9498", (110, 164), (113, 18), (127, 18), (130, 164)), P("#a9adb0", (114, 160), (116, 22), (127, 22), (129, 160))]


def bangka():
    return scene(R(48, 92, 144, 52, "#ecdfc6"), R(106, 104, 26, 40, WOOD), R(64, 104, 26, 22, "#6d8ba6"), R(148, 104, 26, 22, "#6d8ba6"), P("#a9afb6", (30, 94), (74, 34), (166, 34), (210, 94)), *[L("#8d949c", 1.5, (74 + i * 11.5, 34), (30 + i * 22.5, 94)) for i in range(1, 8)], L("#b8402e", 8, (74, 34), (166, 34)), L("#b8402e", 8, (74, 34), (30, 94)), L("#b8402e", 8, (166, 34), (210, 94)), at=136)


def salt():
    s = scene(at=70, ground="#8a7f6e")
    for y, h, n in ((76, 20, 5), (102, 30, 4), (138, 40, 3)):
        for i in range(n): w = W / n; s.append(R(i * w + 3, y, w - 6, h - 4, "#b9d3de"))
    for x, y, k in ((40, 96, .7), (98, 95, .7), (30, 134, 1), (150, 134, 1), (206, 134, 1), (70, 176, 1.5), (190, 176, 1.5)): s.append(P(WHITE, (x - 16 * k, y), (x, y - 16 * k), (x + 16 * k, y)))
    return s


def terraces():
    s = scene(at=60)
    for i, y in enumerate((60, 86, 114, 144)): s += [R(0, y, W, 22 + i * 2, "#8fae6d")] + [P("#4c4f52" if j % 2 else "#64686b", (j * 20 - 4, y + 26), (j * 20 - 1, y + 13), (j * 20 + 9, y + 9), (j * 20 + 17, y + 14), (j * 20 + 19, y + 26)) for j in range(13)]
    return s


def treered():
    s = scene(P(ROAD, (120, 180), (160, 100), (172, 100), (240, 180)), at=100)
    for x, y, k in ((128, 118, .5), (86, 138, .8), (26, 172, 1.4)):
        w = 22 * k; s += [R(x, y - 110 * k, w, 110 * k, WOOD), C(x + w / 2, y - 122 * k, 34 * k, GREEN)] + [R(x, y - (i + 1) * 13 * k, w, 13 * k + .3, WHITE if i % 2 else RED) for i in range(4)]
    return s


def meter():
    return scene(R(100, 0, 26, 180, "#b9bdc0"), *[x for a, b in ((62, 28), (118, 28), (62, 88), (118, 88)) for x in (R(a, b, 50, 54, "#9fdcc4"), R(a + 9, b + 9, 32, 18, "#e9f3f6"), R(a + 14, b + 14, 22, 6, DARK), L("#6fb79c", 2, (a, b + 36), (a + 50, b + 36)))], L(DARK, 2, (88, 142), (88, 180)), L(DARK, 2, (144, 142), (144, 180)), at=150)


def nagatuk():
    return scene(R(0, 140, W, 40, ROAD), P(YELLOW, (56, 62), (74, 34), (168, 34), (188, 62)), P(DARK, (44, 136), (48, 100), (62, 92), (62, 62), (70, 62), (82, 96), (176, 96), (180, 62), (190, 62), (194, 136)), P("#bfd3df", (70, 62), (82, 96), (116, 96), (116, 62)), R(124, 62, 50, 34, "#59626c"), C(72, 142, 15, "#15181c"), C(168, 142, 15, "#15181c"), C(72, 142, 6, GRAY), C(168, 142, 6, GRAY), C(50, 112, 5, "#fff3c0"), at=130)


def dmk():
    return scene(R(62, 14, 7, 166, "#b9bdc0"), R(69, 20, 132, 42, "#15181c"), R(69, 62, 132, 42, "#dd2a22"), at=150)


def bridge(a, b):
    s = scene(P(ROAD, (0, 180), (0, 150), (240, 128), (240, 180)), ground="#7fa9bd", at=90)
    for i in range(6): s.append(R(6 + i * 40, 66 - i * 1.5, 34, 84 - i * 2.4, a)); s.append(R(12 + i * 40, 78 - i * 1.5, 22, 58 - i * 2, b))
    return s


def pinkbridge():
    s = scene(P(ROAD, (0, 180), (0, 150), (240, 150), (240, 180)), ground="#7fa9bd", at=90)
    for y in (76, 102, 128): s.append(R(0, y, W, 13, WHITE))
    return s + [R(8 + i * 56, 62, 20, 92, "#e0574f") for i in range(5)]


def pavers():
    s = scene(P("#6c7177", (30, 180), (104, 60), (136, 60), (210, 180)), at=60); y = 60; h = 5; i = 0
    x = lambda t, y: 104 - (y - 60) * 74 / 120 + t * (32 + (y - 60) * 148 / 120)
    while y < 180:
        z = min(180, y + h); n = 6
        for j in range(-1, n):
            a, b = max(0, (j + (i % 2) * .5) / n + .008), min(1, (j + 1 + (i % 2) * .5) / n - .008)
            if b > a: s.append(P("#b9bec3" if (i + j) % 3 else "#a7adb3", (x(a, y), y), (x(b, y), y), (x(b, z - .6 - h * .06), z - .6 - h * .06), (x(a, z - .6 - h * .06), z - .6 - h * .06)))
        y = z; h *= 1.17; i += 1
    return s


def monolith():
    return scene(P("#8d7f74", (40, 116), (56, 62), (88, 26), (124, 20), (152, 48), (170, 92), (178, 116)), P("#a09187", (56, 62), (88, 26), (124, 20), (104, 60), (84, 116), (40, 116)), P("#8d7f74", (186, 116), (196, 88), (212, 78), (226, 92), (234, 116)), *[C(x, 118, 7, GREEN) for x in (14, 30, 182, 60, 150)], at=112)


def sikkimtaxi():
    return scene(R(0, 140, W, 40, ROAD), P(WHITE, (30, 138), (32, 104), (72, 94), (96, 62), (176, 62), (202, 96), (212, 138)), P(YELLOW, (32, 104), (72, 94), (80, 104), (36, 114)), P("#7f95a6", (82, 92), (102, 68), (134, 68), (134, 92)), P("#7f95a6", (140, 68), (172, 68), (190, 92), (140, 92)), C(72, 140, 17, "#15181c"), C(176, 140, 17, "#15181c"), C(72, 140, 7, GRAY), C(176, 140, 7, GRAY), at=126)


DRAW = {"indonesia-clues": dict(fence=fence, bollard=bollard, sticks=sticks, quadpod=quadpod, herringbone=herringbone, strips=strips, blueyellow=blueyellow, indent=indent, bangka=bangka, salt=salt, terraces=terraces),
        "india-clues": dict(treered=treered, meter=meter, nagatuk=nagatuk, dmk=dmk, bluebridge=lambda: bridge(BLUE, WHITE), pinkbridge=pinkbridge, pavers=pavers, monolith=monolith, sikkimtaxi=sikkimtaxi)}


def svg(shapes):
    n = lambda v: f"{v:.1f}".rstrip("0").rstrip("."); at = lambda pts: " ".join(f"{n(x)},{n(y)}" for x, y in pts); o = []
    for s in shapes:
        if s[0] == "P": o.append(f'<polygon points="{at(s[1])}" fill="{s[2]}"/>')
        elif s[0] == "C": o.append(f'<circle cx="{n(s[1][0])}" cy="{n(s[1][1])}" r="{n(s[1][2])}" fill="{s[2]}"/>')
        else: o.append(f'<polyline points="{at(s[1])}" fill="none" stroke="{s[2]}" stroke-width="{n(s[3])}" stroke-linejoin="round"/>')
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">{"".join(o)}</svg>\n'


def picture(shapes, k=4):  # the same as a picture, drawn large first so that the edges get smooth
    im = Image.new("RGB", (W * k, H * k), SKY); d = ImageDraw.Draw(im); z = lambda pts: [(x * k, y * k) for x, y in pts]
    for s in shapes:
        if s[0] == "P": d.polygon(z(s[1]), fill=s[2])
        elif s[0] == "C": x, y, r = (v * k for v in s[1]); d.ellipse((x - r, y - r, x + r, y + r), fill=s[2])
        else: d.line(z(s[1]), fill=s[2], width=round(s[3] * k), joint="curve")
    return im.resize((W * 2, H * 2), Image.LANCZOS)
