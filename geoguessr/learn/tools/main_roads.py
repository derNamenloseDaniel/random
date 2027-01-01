"""Lines of main roads from a list of their towns: along the roads of Natural Earth, and straight where it has none.

    from main_roads import net, snap, km
    G = net("ne_roads.geojson", (lon0, lat0, lon1, lat1)); line, straight = snap(G, [(lon, lat), ...])      # straight = km that are not on a road of Natural Earth
Natural Earth has no road numbers in most countries, and it draws the roads roughly: some km off is normal."""
import heapq, json, math


def km(a, b): return math.hypot((a[0] - b[0]) * math.cos(math.radians((a[1] + b[1]) / 2)) * 111.3, (a[1] - b[1]) * 111.1)
def net(path, bb):
    G = {}
    for f in json.load(open(path, encoding="utf-8"))["features"]:
        g = f["geometry"]
        if not g or "Ferry" in (f["properties"]["type"] or ""): continue
        for l in (g["coordinates"] if g["type"] == "MultiLineString" else [g["coordinates"]]):
            l = [(round(c[0], 3), round(c[1], 3)) for c in l]
            if not any(bb[0] < c[0] < bb[2] and bb[1] < c[1] < bb[3] for c in l): continue
            p = [l[0]]
            for a, b in zip(l, l[1:]): n = max(1, int(km(a, b) // 2)); p += [(round(a[0] + (b[0] - a[0]) * i / n, 4), round(a[1] + (b[1] - a[1]) * i / n, 4)) for i in range(1, n)] + [b]
            for a, b in zip(p, p[1:]):
                if a != b: G.setdefault(a, {})[b] = G.setdefault(b, {})[a] = km(a, b)
    return G
def snap(G, chain, reach=7, slack=1.35):
    """slack: a way on the net may be that much longer than the straight one. reach: km from a town to the net"""
    def near(p): v = min(((km(p, k), k) for k in G if abs(k[0] - p[0]) < .2 and abs(k[1] - p[1]) < .2), default=None); return v[1] if v and v[0] < reach else None
    N = [near(p) for p in chain]; out = [N[0] or tuple(chain[0])]; i = 0; straight = 0
    while i < len(chain) - 1:
        for j in range(i + 1, min(len(chain), i + 4)):
            if not N[i] or not N[j] or N[i] == N[j]: continue
            D, back, h = {N[i]: 0}, {}, [(0, N[i])]; most = sum(km(a, b) for a, b in zip(chain[i:j], chain[i + 1:j + 1])) * slack + 6
            while h:
                d, u = heapq.heappop(h)
                if u == N[j]: break
                if d > D[u]: continue
                for v, w in G[u].items():
                    if d + w < min(D.get(v, 1e9), most): D[v] = d + w; back[v] = u; heapq.heappush(h, (d + w, v))
            if N[j] in D:
                way = [N[j]]
                while way[-1] != N[i]: way.append(back[way[-1]])
                out += way[-2::-1]; i = j; break
        else: straight += km(chain[i], chain[i + 1]); i += 1; out.append(N[i] or tuple(chain[i]))
    return out, straight
