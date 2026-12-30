"""The numbers of the national roads of Spain (rule of 1939, "Plan Peña"), checked with the real roads of OpenStreetMap. Used by spain.py.
N-abc: a = sector between two motorways from Madrid where the road starts (1 = between A-1 and A-2, clockwise), b = distance of the start from Madrid in 100 km, c = odd: toward Madrid, even: across.
The start is the end nearer to Madrid for odd numbers and the end further clockwise for even ones."""
import collections, glob, json, math, os, re
from shapely.geometry import LineString, MultiLineString, Point

LA, LO = 40.4169, -3.7035  # Puerta del Sol


def polar(la, lo):
    x = (lo - LO) * math.cos(math.radians((la + LA) / 2)) * 111.32; y = (la - LA) * 110.95
    return math.hypot(x, y), math.degrees(math.atan2(x, y)) % 360


def circle(km, n=120):
    """a circle around Madrid as (lon, lat)"""
    out = []
    for i in range(n + 1):
        a = 2 * math.pi * i / n; la = LA + km * math.cos(a) / 110.95; out.append((LO + km * math.sin(a) / (math.cos(math.radians((la + LA) / 2)) * 111.32), la))
    return LineString(out)


def pieces(src):
    """road: {id of the piece: (province, lat, lon)}"""
    W = collections.defaultdict(dict)
    for f in sorted(glob.glob(src + "/raw/*.json")):
        p = os.path.basename(f)[:-5]
        for w in json.load(open(f, encoding="utf-8")):
            if "c" not in w: continue
            for r in re.split(r"[;,/]", w["t"].get("ref", "")):
                m = re.fullmatch(r"(N-\d{3}|AP?-\d{1,2})", r.strip().replace(" ", ""))
                if m: W[m[1]].setdefault(w["id"], (p, w["c"]["lat"], w["c"]["lon"]))
    return {r: list(v.values()) for r, v in W.items()}


def way(ps, cell=.03, gap=.3):
    """one line through the pieces of a road: the mean of every small square, joined to the nearest ones, only the longest way of each part"""
    G = collections.defaultdict(list)
    for _, la, lo in ps: G[(round(la / cell), round(lo / cell / 1.3))].append((lo, la))
    P = [(sum(x for x, _ in v) / len(v), sum(y for _, y in v) / len(v)) for v in G.values()]; n = len(P); far = lambda a, b: math.hypot((P[a][0] - P[b][0]) * .77, P[a][1] - P[b][1])
    if n < 2: return None
    E = sorted((d, a, b) for a in range(n) for b in range(a) if (d := far(a, b)) < gap); root = list(range(n)); N = collections.defaultdict(list)
    def top(a):
        while root[a] != a: root[a] = root[root[a]]; a = root[a]
        return a
    for d, a, b in E:
        if top(a) != top(b): root[top(a)] = top(b); N[a].append((b, d)); N[b].append((a, d))
    def last(s):  # the point furthest along the lines, and the way there
        D = {s: (0, None)}; todo = [s]
        while todo:
            a = todo.pop()
            for b, d in N[a]:
                if b not in D: D[b] = (D[a][0] + d, a); todo.append(b)
        e = max(D, key=lambda k: D[k][0]); w = [e]
        while D[w[-1]][1] is not None: w.append(D[w[-1]][1])
        return e, w
    out = [last(last(s)[0])[1] for s in {top(a) for a in range(n)}]; return MultiLineString([[P[a] for a in w] for w in out if len(w) > 1])


class Rule:
    def __init__(self, src):
        self.W = pieces(src); self.rad = {}
        for i in range(1, 7):  # the direction of the six motorways, every 25 km
            b = collections.defaultdict(list)
            for _, la, lo in self.W[f"A-{i}"]:
                d, a = polar(la, lo)
                if d > 12: b[int(d // 25)].append((a + 180) % 360 - 180 if i in (1, 6) else a)
            self.rad[i] = {k: sorted(v)[len(v) // 2] % 360 for k, v in b.items()}

    def bearing(self, i, d): R = self.rad[i]; return R[min(R, key=lambda q: abs(q - int(d // 25)))]

    def sector(self, d, a): return next(i for i in range(1, 7) if (a - self.bearing(i, d)) % 360 < (self.bearing(i % 6 + 1, d) - self.bearing(i, d)) % 360)

    def start(self, r):
        """(distance, sector, province) of the start"""
        q = [(p, *polar(la, lo)) for p, la, lo in self.W[r]]; xy = lambda e: (e[1] * math.sin(math.radians(e[2])), e[1] * math.cos(math.radians(e[2])))
        far = lambda a: max(q, key=lambda e: math.dist(xy(e), xy(a))); a = far(q[0]); b = far(a); turn = (b[2] - a[2]) % 360 < 180
        s = min(a, b, key=lambda e: e[1]) if int(r[-1]) % 2 else b if turn else a; self.at = s[2]; return s[1], self.sector(s[1], s[2]), s[0]

    def across(self, r):
        """the share of the road that does not go toward Madrid"""
        t = n = 0
        for l in getattr(way(self.W[r]), "geoms", []):
            c = list(l.coords)
            for (x, y), (u, v) in zip(c, c[1:]):
                d0, _ = polar(y, x); d1, _ = polar(v, u); k = math.hypot((u - x) * 85, (v - y) * 111); t += k; n += abs(d1 - d0) < .7 * k and k
        return n / t if t else 0

    def roads(self, least=90, most=5, also=()):
        """per sector the longest roads that keep to the rule with both digits"""
        out = {}
        for a in range(1, 7):
            ok = []
            for r, ps in self.W.items():
                if not re.fullmatch(rf"N-{a}\d\d", r) or len(ps) < least: continue
                d = self.start(r)[0]; s = {self.sector(d, self.at + x) for x in (-7, 0, 7)}  # a start right beside a motorway, like A Coruña, belongs to both sides
                if a in s and int(d // 100) == int(r[3]): ok.append((len(ps), r))
            out[a] = [r for _, r in sorted(ok, reverse=True)[:most]]; out[a] += [r for _, r in ok if r in also and r not in out[a]]
        return out

    def report(self):
        N = [r for r, v in self.W.items() if r[0] == "N" and len(v) >= 8]; S = {r: self.start(r) for r in N}; s = sum(S[r][1] == int(r[2]) for r in N); d = [abs(int(S[r][0] // 100) - int(r[3])) for r in N]
        o = [self.across(r) for r in N if int(r[-1]) % 2]; e = [self.across(r) for r in N if not int(r[-1]) % 2]
        print(f"rule: {len(N)} roads, sector {s}, ring {d.count(0)}, at most one off {sum(x < 2 for x in d)}; toward Madrid: odd {sum(x < .5 for x in o)} of {len(o)}, even {sum(x < .5 for x in e)} of {len(e)}")
