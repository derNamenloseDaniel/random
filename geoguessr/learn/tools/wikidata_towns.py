"""Towns of a country from Wikidata (CC0), written like cities500.txt of GeoNames, for state_roads.py where GeoNames cannot be loaded. Many more towns than natural_earth_towns.py.
  python wikidata_towns.py <towns.csv> <file to write> CZ [{"name there": "name here"}]
towns.csv: https://query.wikidata.org/sparql with "Accept: text/csv", columns i, n, pop, co (item, name, people, place):
  SELECT ?i ?n (MAX(?p) AS ?pop) (SAMPLE(?c) AS ?co) WHERE { ?i wdt:P31/wdt:P279* wd:Q5153359; wdt:P17 wd:Q213; wdt:P1082 ?p; wdt:P625 ?c; rdfs:label ?n FILTER(lang(?n) = "cs") FILTER(?p > 1500) } GROUP BY ?i ?n
Q5153359 = municipality of Czechia, Q213 = Czechia. Slovakia: Q6784672, Q214, "sk". Colombia: Q2555896, "es". Ukraine: every item with a code of a settlement (wdt:P1077 ?code) and more than 5000 people, "en"."""
import csv, json, re, sys

if __name__ == "__main__":
    src, dst, cc, *rest = sys.argv[1:]; names = json.loads(rest[0]) if rest else {}; out = {}
    for r in csv.DictReader(open(src, encoding="utf-8")):
        lon, lat = re.findall(r"-?[\d.]+", r["co"])[:2]; f = [""] * 19
        f[0], f[1], f[2], f[4], f[5], f[6], f[7], f[8], f[14] = r["i"].split("/Q")[-1], names.get(r["n"], r["n"]), r["n"], lat, lon, "P", "PPL", cc, str(int(float(r["pop"]))); out[f[0]] = "\t".join(f) + "\n"
    open(dst, "w", encoding="utf-8", newline="\n").writelines(out.values()); print(len(out), "towns")
