"""Link previews of the quiz of the day, one for each number of points: preview/<lang>/daily-<points>.jpg
  python daily_previews.py <learn dir>          only after a change here, needs Pillow, fontTools and brotli

Whoever copies the result on a computer pastes one text, and the picture comes with its link: learnable-daily.html?day=2026-12-28&got=12.
tools/cloudflare/worker.js puts the right one into the tags of the page. The words are the ones of BOAST in daily.js."""
import io, sys
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont
LEARN = sys.argv[1]; W, H, Z = 1200, 630, 2
def load(f): t = TTFont(f"{LEARN}/fonts/{f}.woff2"); t.flavor = None; b = io.BytesIO(); t.save(b); return b.getvalue()
FONT = {"i": load("nunito-latin-italic"), "n": load("nunito-latin")}
def font(size, weight, kind="i"): f = ImageFont.truetype(io.BytesIO(FONT[kind]), size * Z); f.set_variation_by_axes([weight]); return f
MEDAL = [(30, "platinum", "#8fe3e8"), (27, "gold", "#ffc628"), (21, "silver", "#cdd3e4"), (12, "bronze", "#e0995c"), (0, "none", "#8d84c9")]
SAY = {
    "en": {"head": "Quiz of the day", "of": "of 30 points", "platinum": ("Platinum", "Can you match that?"), "gold": ("Gold", "Can you get gold, too?"), "silver": ("Silver", "Can you get gold?"), "bronze": ("Bronze", "Can you beat it?"), "none": ("", "Will you save my honor?")},
    "de": {"head": "Quiz des Tages", "of": "von 30 Punkten", "platinum": ("Platin", "Kommst du da ran?"), "gold": ("Gold", "Holst du auch Gold?"), "silver": ("Silber", "Holst du Gold?"), "bronze": ("Bronze", "Schaffst du mehr?"), "none": ("", "Rettest du meine Ehre?")},
}
def back():  # violet, lighter on the right like the other previews
    s = Image.new("RGB", (60, 32)); mix = lambda a, b, t: tuple(round(x + (y - x) * t) for x, y in zip(a, b))
    for y in range(32):
        for x in range(60): s.putpixel((x, y), mix((66, 48, 150), (27, 20, 68), min(1, (((x - 42) / 40) ** 2 + ((y - 12) / 26) ** 2) ** .5)))
    return s.resize((W * Z, H * Z), Image.BICUBIC)
BACK = back(); P = lambda *a: [v * Z for v in a]
def star(cx, cy, r):
    from math import sin, cos, pi
    return [((cx + (r if i % 2 == 0 else r * .46) * sin(i * pi / 5)) * Z, (cy - (r if i % 2 == 0 else r * .46) * cos(i * pi / 5)) * Z) for i in range(10)]
def card(lang, p):
    t = SAY[lang]; _, m, color = next(x for x in MEDAL if p >= x[0]); im = BACK.copy(); d = ImageDraw.Draw(im); name, dare = t[m]; cy = 270 if name else 315
    d.rounded_rectangle(P(50, 60, 450, 570), 28 * Z, fill="#2c2266"); d.polygon([(x * Z, y * Z) for x, y in [(250, cy - 150), (380, cy - 75), (380, cy + 75), (250, cy + 150), (120, cy + 75), (120, cy - 75)]], fill=color); d.polygon(star(250, cy, 78), fill="#1b1444")
    if name: d.text(P(250, 490), name, color, font(50, 900), anchor="mm")
    f = font(190, 900); x = 502 + d.textlength(str(p), f) / Z + 28; d.text(P(510, 128), t["head"], "#f7f5ff", font(66, 900), anchor="lm"); d.text(P(502, 385), str(p), "#7bd347", f, anchor="ls"); d.text(P(x, 385), t["of"], "#cdc7f2", font(46, 700, "n"), anchor="ls")
    d.text(P(510, 480), dare, "#ffc628", font(52, 900), anchor="lm"); d.text(P(1150, 580), "learnablemaps.com", "#bcb5ea", font(26, 700, "n"), anchor="rs")
    return im.resize((W, H), Image.LANCZOS)
if __name__ == "__main__":
    for lang in SAY:
        for p in range(31): card(lang, p).save(f"{LEARN}/preview/{lang}/daily-{p}.jpg", quality=86, optimize=True, progressive=True)
