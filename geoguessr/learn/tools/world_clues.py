"""Shared by the clue maps of the whole world (writing on signs, ...): the countries come from data/world.js, the clues from a table in the tool of the map.

A line of the table: id | group | name | typical in | sometimes in | how to recognize it (at most 110 characters) | source | exceptions, may be empty | picture (for the tool)
An id with * is a clue of countries without Street View: asked only when all countries are chosen. SRC: short name of a source -> (name, address)"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from maplib import write_js

PLONKIT = "https://www.plonkit.net/"


def read(p):
    t = open(p, encoding="utf-8").read(); return json.loads(t[t.index("{", t.index(" = ")):t.rindex("}") + 1])


def table(text):
    return [dict(zip("id g n on also hint src but pic".split(), [x.strip() for x in l.split("|")])) for l in text.strip().split("\n") if l.strip()]


def source(s, SRC, names):
    if s in SRC: return list(SRC[s])
    assert s.startswith("plonkit/"), s; k = s[8:]; return ["Plonk It: " + names.get(k, k.replace("-", " ").title()), PLONKIT + k]


def build(learn, key, layers, SRC, img, names={}, extra=None):
    """layers = {layer id: table}, img(layer id, clue) -> address of the picture. extra(country key, item) may change a country. The countries stand in the first layer, the page copies them to the others"""
    D, IX = read(f"{learn}/data/world.js"), read(f"{learn}/index/world.js"); A = D["layers"]["country"]["items"]; out, ix = {}, {}
    for lid, T in layers.items():
        o = out[lid] = {"items": {}}; assert len({r["id"].strip("*") for r in T}) == len(T), "an id is there twice"
        for r in T:
            k = r["id"].strip("*"); far = "*" in r["id"]; on, also = r["on"].split(), r["also"].split(); assert len(r["hint"]) <= 110, (k, len(r["hint"])); assert k not in A
            assert on and not set(on) & set(also) and not (set(on) | set(also)) - set(A), (k, (set(on) | set(also)) - set(A), set(on) & set(also)); assert len(set(on)) == len(on) and len(set(also)) == len(also), k
            if not far: assert all(A[c]["sv"] == 2 and not A[c].get("t") for c in on), (k, [c for c in on if A[c]["sv"] != 2 or A[c].get("t")])
            v = dict(n=r["n"], g=r["g"], on=on, img=img(lid, r), hint=r["hint"], src=source(r["src"], SRC, names), sv=0 if far else 2)
            if also: v["also"] = also
            if r.get("but"): v["but"] = r["but"]
            if r.get("pics"): v["pics"] = r["pics"]  # more pictures of the same clue, each question another one
            o["items"][k] = v
        ix[lid] = [[k, v["n"], "", v["g"]] for k, v in o["items"].items() if v["sv"] == 2]
    for k, v in A.items():
        v = {a: b for a, b in v.items() if a not in ("img", "fh", "city", "aka", "once", "hint")}; v["skip"] = v.get("skip") or 1
        if extra: extra(k, v)
        next(iter(out.values()))["items"][k] = v
    write_js(f"{learn}/data/{key}.js", "window.LEARN_DATA", {"fit": D["fit"], "layers": out, "base": D["base"]})
    write_js(f"{learn}/index/{key}.js", f'(window.LEARN_INDEX ||= {{}})["{key}"]', {"w": IX["w"], "h": IX["h"], "thumb": IX["thumb"], "items": ix})
    for lid, T in layers.items():
        have = {c for r in T for c in r["on"].split()}; print(lid, len(ix[lid]), "clues,", len(T) - len(ix[lid]), "more without Street View; no clue:", " ".join(k for k, v in A.items() if v["sv"] == 2 and not v.get("t") and k not in have))
