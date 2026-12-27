"""Towns of a country from Natural Earth, written like cities500.txt of GeoNames, for state_roads.py and mentions.py where GeoNames cannot be loaded. Fewer small towns.
  python natural_earth_towns.py <ne_10m_populated_places.geojson> <file to write> AU [CL ...]
Natural Earth 1:10m populated places, https://www.naturalearthdata.com, public domain."""
import json, sys
src, out, *codes = sys.argv[1:]; n = 0
with open(out, "w", encoding="utf-8", newline="\n") as f:
    for x in json.load(open(src, encoding="utf-8"))["features"]:
        p = x["properties"]; p = {k.upper(): v for k, v in p.items()}
        if p["ISO_A2"] not in codes or p["NAME"] == "Cranbourne": continue  # a suburb of Melbourne with the people of half the city
        r = [""] * 19; lon, lat = x["geometry"]["coordinates"][:2]; n += 1
        r[0], r[1], r[2], r[4], r[5], r[6], r[7], r[8], r[14] = str(n), p["NAME"], p["NAMEASCII"] or p["NAME"], str(lat), str(lon), "P", "PPL", p["ISO_A2"], str(max(0, int(p["POP_MAX"] or 0))); f.write("\t".join(r) + "\n")
print(n, "towns")
