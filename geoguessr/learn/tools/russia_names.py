"""German names of the Russian towns: de/russia_cities.txt, read by translate.js. After russia_codes.py and state_roads.py.
python russia_names.py <GeoNames cities500.txt> <codes.json of russia_codes.py> <learn dir>
The Russian name comes from codes.json or GeoNames (the spelling that fits the English one best) and is written the German way (Duden)."""
import sys, os, re, json, difflib, unicodedata
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from quizlib import ru_town
sys.stdout.reconfigure(encoding="utf-8")
GN, CODES, OUT = sys.argv[1:4]; HERE = os.path.dirname(os.path.abspath(__file__))
OWN = {"Moscow": "Moskau", "Novosibirsk": "Nowosibirsk", "Saint Petersburg": "Sankt Petersburg", "Rostov-on-Don": "Rostow am Don", "Komsomolsk-on-Amur": "Komsomolsk am Amur", "Nikolayevsk-on-Amur": "Nikolajewsk am Amur", "Cheboksary": "Tscheboksary", "Novocheboksarsk": "Nowotscheboksarsk"}
L = dict(zip("абвгдежзийклмнопрстуфхцчшщъыьэюя", "a b w g d e sch s i i k l m n o p r s t u f ch z tsch sch schtsch  y  e ju ja".split(" "))); V = "аеёиоуыэюяъь"


def german(ru):
    s = ru.lower(); s = re.sub(r"(?<=[а-я])(ого|его)\b", lambda m: m[0].replace("г", "в"), s); s = re.sub(r"кс", "x", s); s = re.sub(r"ий\b", "и", s); s = re.sub(r"ый\b", "ы", s); o = ""
    for i, c in enumerate(s):
        p, n = s[i - 1] if i else "-", s[i + 1] if i + 1 < len(s) else ""
        if c == "е": o += "je" if p in V or not p.isalpha() else "e"
        elif c == "ё": o += "o" if p in "жчшщ" else "jo"
        elif c == "и": o += "ji" if p == "ь" else "i"
        elif c == "о": o += "jo" if p == "ь" else "o"
        elif c == "с": o += "ss" if p in V[:-2] and n and n in V[:-2] else "s"
        elif c == "й": o += "j" if n and n in "аоу" else "i"
        else: o += L.get(c, c)
    return re.sub(r"(^|[ \-])(\w)", lambda m: m[1] + m[2].upper(), o).replace("-Na-", "-na-")


latin = lambda s: unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
EN = dict(zip("абвгдежзийклмнопрстуфхцчшщъыьэюяё", "a b v g d e zh z i y k l m n o p r s t u f kh ts ch sh shch  y  e yu ya yo".split(" ")))
plain = lambda s: "".join(EN.get(c, c) for c in s.lower())
def js(p): t = open(os.path.join(OUT, p, "russia-phone.js"), encoding="utf-8").read(); return json.JSONDecoder().raw_decode(t, t.index("{"))[0]
D, G = js("data"), js("geo"); names = {c[0] for c in D["base"]["cities"]} | {c[0] for k in ("cities", "towns") for c in G[k]} | {v["city"][0] for l in D["layers"].values() for v in l["items"].values()}
RU = {c["name"]: c["name_ru"] for r in json.load(open(CODES, encoding="utf-8"))["regions"] for x in r["codes"] for c in x["cities"]}; RU.update({r["admin_center"]["name"]: r["admin_center"]["name_ru"] for r in json.load(open(CODES, encoding="utf-8"))["regions"]})
names |= set(RU)
for l in open(GN, encoding="utf-8"):
    f = l.split("\t")
    if f[8] != "RU": continue
    f[1] = ru_town(f[1])
    if f[1] not in names or f[1] in RU: continue
    c = [a for a in f[3].split(",") if re.fullmatch(r"[А-ЯЁа-яё \-]+", a)]; c = [(difflib.SequenceMatcher(None, plain(a), latin(f[1])).ratio(), a) for a in c]
    if c and max(c)[0] > .72: RU[f[1]] = max(c)[1]
    else: print("no Russian name:", f[1], c[:2])
T = {n: OWN.get(n) or german(RU[n]) for n in sorted(names) if n in RU}; diff = {n: g for n, g in T.items() if g != n}
with open(os.path.join(HERE, "de", "russia_cities.txt"), "w", encoding="utf-8", newline="") as f:
    f.write("# German names of the Russian towns. Written by tools/russia_names.py\n\n## phone-codes-russia\n\n" + "".join(f"{n}\n= {g}\n" for n, g in diff.items()))
print(len(names), "towns,", len(diff), "with a German name,", len(names - set(RU)), "without a Russian one"); print({n: T.get(n) for n in sorted(names & {c for r in json.load(open(CODES, encoding='utf-8'))["regions"] for c in [r["admin_center"]["name"]]})})
