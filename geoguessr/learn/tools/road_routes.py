"""Real courses of numbered roads where only the lines without numbers can be had: Natural Earth 1:10m has the roads of New Zealand and Iceland, but no numbers.
A road is the shortest way in that net from its start over the towns in between to its end, as the list of roads gives them (see new_zealand_roads.py and iceland_roads.py).

    from road_routes import Net
    N = Net("ne_10m_roads.geojson", (166, -48, 179.5, -34))      # west, south, east, north
    line, km, off = N.way([(173.9, -35.36), (173.25, -35.04)])   # LineString in lon/lat, its length, the largest distance of a given place to the net in km

The length is the check: it has to fit the one in the list. A line drawn for a scale of 1:10 million is a little shorter than the road."""
import heapq, json, math
import numpy as np
from shapely.geometry import LineString
try: from scipy.spatial import cKDTree
except ImportError:
    class cKDTree:  # the two questions that are asked here, slower
        def __init__(self, P): self.P = P
        def query(self, p): d = np.hypot(*(self.P - p).T); i = int(d.argmin()); return d[i], i
        def query_ball_point(self, p, r): return np.flatnonzero(np.hypot(*(self.P - p).T) < r).tolist()


def km(a, b): return math.hypot((a[0] - b[0]) * math.cos(math.radians((a[1] + b[1]) / 2)) * 111.32, (a[1] - b[1]) * 110.95)


class Net:
    def __init__(self, src, view, join=.6, extra=()):
        """join = ends closer than this (km) to another line are connected, extra = lines that Natural Earth does not have"""
        w, s, e, n = view; L = []
        for f in json.load(open(src, encoding="utf-8"))["features"]:
            g = f["geometry"]
            if not g or "Ferry" in (f["properties"]["type"] or ""): continue
            for l in g["coordinates"] if g["type"] == "MultiLineString" else [g["coordinates"]]:
                if any(w < x < e and s < y < n for x, y, *_ in l): L.append([(round(x, 5), round(y, 5)) for x, y, *_ in l])
        L += [list(map(tuple, l)) for l in extra]; self.lines = L; self.G = {}
        for l in L:
            for a, b in zip(l, l[1:]):
                if a != b: self._edge(a, b)
        self.P = list(self.G); self.k = math.cos(math.radians((s + n) / 2)) * 111.32; self.T = cKDTree(np.array([(x * self.k, y * 110.95) for x, y in self.P]))
        for l in L:
            for end in (l[0], l[-1]):
                for i in self.T.query_ball_point((end[0] * self.k, end[1] * 110.95), join):
                    if self.P[i] != end: self._edge(end, self.P[i])

    def _edge(self, a, b): d = km(a, b); self.G.setdefault(a, {})[b] = d; self.G.setdefault(b, {})[a] = d

    def near(self, p): d, i = self.T.query((p[0] * self.k, p[1] * 110.95)); return self.P[i], float(d)

    def _short(self, a, b):
        D = {a: 0}; back = {}; Q = [(0, a)]
        while Q:
            d, v = heapq.heappop(Q)
            if v == b: break
            if d > D[v]: continue
            for u, w in self.G[v].items():
                if d + w < D.get(u, 1e9): D[u] = d + w; back[u] = v; heapq.heappush(Q, (d + w, u))
        assert b in D, f"no way from {a} to {b}"
        o = [b]
        while o[-1] != a: o.append(back[o[-1]])
        return o[::-1]

    def way(self, places):
        S = [self.near(p) for p in places]; o = [S[0][0]]
        for (a, _), (b, _) in zip(S, S[1:]): o += self._short(a, b)[1:] if a != b else []
        return LineString(o), sum(km(a, b) for a, b in zip(o, o[1:])), max(d for _, d in S)
