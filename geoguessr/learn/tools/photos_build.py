"""Takes chosen photos over into the pages: python photos_build.py <folder with *_picks.json and the crops> <learn folder> [key ...]

Every entry of a *_picks.json names file, page_key, layer, key (the area), by, lic, licurl, page (link to the source).
Optional: d (one short sentence: what is different here) and m (rings, [[x, y, width, height, "what to look at"], ...] in percent of the photo), both without names of places. Their German goes into tools/de/data.txt.
Writes img/<page>/photo/<layer>-<area>-<n>.jpg and data/<page>-photos.js, both are replaced completely.
Only free licenses are accepted: CC BY, CC BY-SA, CC0, public domain."""
import glob, json, os, re, shutil, sys
from PIL import Image

src, learn, *only = sys.argv[1:]; pages = {}
for f in sorted(glob.glob(os.path.join(src, "*_picks.json"))):
    for p in json.load(open(f, encoding="utf-8")): pages.setdefault(p["page_key"], []).append(p)
for page, picks in pages.items():
    if only and page not in only: continue
    out = os.path.join(learn, "img", page, "photo"); shutil.rmtree(out, ignore_errors=True); os.makedirs(out); data, total = {}, 0
    for p in picks:
        assert re.match(r"(CC BY(-SA)? \d|CC0|Public domain)", p["lic"]), (p["file"], p["lic"])
        a = data.setdefault(p["layer"], {}).setdefault(p["key"], []); name = f"{p['layer']}-{p['key']}-{len(a) + 1}.jpg"; im = Image.open(os.path.join(src, p["file"])).convert("RGB")
        im.thumbnail((480, 480), Image.LANCZOS); im.save(os.path.join(out, name), quality=80, optimize=True, progressive=True); total += os.path.getsize(os.path.join(out, name))
        e = {"f": f"img/{page}/photo/{name}", "by": p["by"].strip(), "lic": p["lic"], "lu": p["licurl"] or "https://creativecommons.org/publicdomain/", "url": p["page"], **({"ed": 1} if p.get("edited") else {}), **{k: p[k] for k in ("m", "d") if p.get(k)}}; a.append(e)
        for l, k in p.get("also", []): data.setdefault(l, {}).setdefault(k, []).append(e)  # the same photo in another layer
    with open(os.path.join(learn, "data", page + "-photos.js"), "w", encoding="utf-8", newline="\n") as f:
        f.write("// real photos with a free license, made by tools/photos_build.py\nwindow.LEARN_PHOTOS = {\n" + ",\n".join(f'"{l}":{{\n' + ",\n".join(f'  "{k}":{json.dumps(v, ensure_ascii=False)}' for k, v in sorted(o.items())) + "\n}" for l, o in data.items()) + "\n};\n")
    print(page, {l: len(o) for l, o in data.items()}, "areas,", sum(len(v) for o in data.values() for v in o.values()), "photos,", total // 1024, "KB")
