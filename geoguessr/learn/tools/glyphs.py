"""Text as SVG paths, shaped with HarfBuzz: Indian and Japanese writing looks the same on every device, whatever fonts it has. Needs uharfbuzz and fonttools.

Fonts: Noto, https://github.com/google/fonts/tree/main/ofl (SIL Open Font License 1.1), one file per script in the folder FONTS (environment), named like NotoSansBengali.ttf"""
import os, re
import uharfbuzz as hb
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
_F = {}
RANGES = [(0x900, 0x97F, "NotoSansDevanagari"), (0x980, 0x9FF, "NotoSansBengali"), (0xA00, 0xA7F, "NotoSansGurmukhi"), (0xA80, 0xAFF, "NotoSansGujarati"), (0xB00, 0xB7F, "NotoSansOriya"), (0xB80, 0xBFF, "NotoSansTamil"),
          (0xC00, 0xC7F, "NotoSansTelugu"), (0xC80, 0xCFF, "NotoSansKannada"), (0xD00, 0xD7F, "NotoSansMalayalam"), (0xABC0, 0xABFF, "NotoSansMeeteiMayek"), (0xF00, 0xFFF, "NotoSerifTibetan"), (0x600, 0x6FF, "NotoNastaliqUrdu"), (0x3000, 0x9FFF, "NotoSansJP")]


def _font(name, wght):
    if (name, wght) not in _F:
        f = hb.Font(hb.Face(hb.Blob.from_file_path(os.path.join(os.environ["FONTS"], name + ".ttf")))); f.set_variations({"wght": wght}); _F[name, wght] = f
    return _F[name, wght]


def script(t):
    return next((n for c in t for a, b, n in RANGES if a <= ord(c) <= b), "NotoSans")


def _runs(t):  # the Noto fonts of a script do not all have Latin letters
    out = []
    for w in re.findall(r"[\x20-\x7e]+|[^\x20-\x7e]+(?: [^\x20-\x7e]+)*", t):
        out.append(("NotoSans" if ord(w[0]) < 127 and w.strip() else script(w), w))
    return out


def text(t, x, y, size, anchor="middle", wght=600, fill="#1b2330", width=None, vertical=0):
    """SVG path of one line. y = baseline, width = the text is made smaller to fit in. vertical = step from letter to letter, for writing from top to bottom"""
    if vertical: return "".join(text(c, x, y + i * vertical, size, anchor, wght, fill) for i, c in enumerate(t))
    out, at = [], 0
    for name, w in _runs(t):
        f = _font(name, wght); b = hb.Buffer(); b.add_str(w); b.guess_segment_properties(); hb.shape(f, b); s = 1 / f.face.upem
        for g, p in zip(b.glyph_infos, b.glyph_positions):
            assert g.codepoint, f"{name} has no letter for {w!r}"; out.append((f, g.codepoint, at + p.x_offset * s, p.y_offset * s, s)); at += p.x_advance * s
    k = min(size, width / at) if width else size; x0 = x - {"start": 0, "middle": at / 2, "end": at}[anchor] * k; pen = SVGPathPen(None, lambda v: f"{v:.1f}".rstrip("0").rstrip(".") if "." in f"{v:.1f}" else str(v))
    for f, g, gx, gy, s in out: f.draw_glyph_with_pen(g, TransformPen(pen, (s * k, 0, 0, -s * k, x0 + gx * k, y - gy * k)))
    return f'<path fill="{fill}" d="{pen.getCommands()}"/>'


def svg(w, h, body): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">{body}</svg>\n'
