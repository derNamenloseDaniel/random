"""Towns of a country from Natural Earth, written like cities500.txt of GeoNames, for state_roads.py and mentions.py where GeoNames cannot be loaded. Fewer small towns.
  python natural_earth_towns.py <ne_10m_populated_places.geojson> <file to write> AU [CL ...]
Natural Earth 1:10m populated places, https://www.naturalearthdata.com, public domain."""
import json, sys


def rows(src, codes, names={}, more={}):
    """names = {name there: name here}, more = {name: (lon, lat)} small places that Natural Earth does not have"""
    out, have = [], set()
    def add(name, plain, lon, lat, cc, pop):
        r = [""] * 19; have.add(name); r[0], r[1], r[2], r[4], r[5], r[6], r[7], r[8], r[14] = str(len(out) + 1), name, plain, str(lat), str(lon), "P", "PPL", cc, str(pop); out.append("\t".join(r) + "\n")
    for x in json.load(open(src, encoding="utf-8"))["features"]:
        p = x["properties"]; p = {k.upper(): v for k, v in p.items()}
        if p["ISO_A2"] not in codes or p["NAME"] == "Cranbourne": continue  # a suburb of Melbourne with the people of half the city
        lon, lat = x["geometry"]["coordinates"][:2]; add(names.get(p["NAME"], p["NAME"]), p["NAMEASCII"] or p["NAME"], lon, lat, p["ISO_A2"], max(0, int(p["POP_MAX"] or 0)))
    for n, (lon, lat) in more.items():
        if names.get(n, n) not in have: add(names.get(n, n), n, lon, lat, codes[0], 0)
    return out


def towns_of(text):
    """"Name lon lat thousand-people; ..." as a list"""
    return [(n, float(x), float(y), float(w)) for n, x, y, w in (t.strip().rsplit(" ", 3) for t in text.split(";") if t.strip())]


def map_towns(path, code, towns):
    """a list of towns by hand, written like the others"""
    with open(path, "w", encoding="utf-8", newline="\n") as f: f.writelines("\t".join([str(i), n, n, "", str(y), str(x), "P", "PPL", code, "", "", "", "", "", str(round(w * 1000)), "", "", "", ""]) + "\n" for i, (n, x, y, w) in enumerate(towns))


if __name__ == "__main__":
    src, dst, *codes = sys.argv[1:]; o = rows(src, codes); open(dst, "w", encoding="utf-8", newline="\n").writelines(o); print(len(o), "towns")
