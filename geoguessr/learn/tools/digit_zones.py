"""Areas from points: every point has a digit (first digit of a road number or of a phone number), the map is divided by what most points nearby have.

    from digit_zones import zones
    Z, right = zones(points, land, step=4)      # points = [(digit, lon, lat)], land = shapely geometry in lon/lat
    Z = {digit: geometry in lon/lat}, right = {digit: share of the points in the area that have this digit}

One vote per cell (the points of a road through it), then the 14 nearest cells decide. Small pieces go to what is around them, borders are simplified together, so they stay common."""
import collections, json, math, os, subprocess, sys, tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, shapely
import quizlib as q
from scipy.ndimage import label as parts_of
from scipy.spatial import cKDTree
from shapely.geometry import box
from shapely.ops import unary_union


def ms(*a): subprocess.run([os.environ.get("MAPSHAPER") or "mapshaper", *a], check=True, shell=os.name == "nt")


def zones(points, land, step=4, near=14, crumb=.12, smooth=2.2, cell=None, fixed=None):
    """step = km of the grid, crumb = pieces smaller than this share of the whole digit disappear, smooth = simplification in steps, cell = km of a voting cell, fixed = {digit: geometry} that is known"""
    x0, y0, x1, y1 = land.bounds; K, KY = math.cos(math.radians((y0 + y1) / 2)) * 111.32, 110.9; cell = cell or step * 1.5
    V = collections.defaultdict(collections.Counter)
    for d, lo, la in points: V[round(lo * K / cell), round(la * KY / cell)][d] += 1
    D = sorted({d for d, _, _ in points}); XY = np.array([(a * cell, b * cell) for a, b in V]); W = np.array([[v[d] / sum(v.values()) for d in D] for v in V.values()]); tree = cKDTree(XY)
    gx, gy = np.arange(x0 * K - 4 * step, x1 * K + 4 * step, step), np.arange(y0 * KY - 4 * step, y1 * KY + 4 * step, step); X, Y = np.meshgrid(gx, gy); xy = np.c_[X.ravel(), Y.ravel()]
    dist, i = tree.query(xy, k=near); w = 1 / (dist + 2 * step) ** 2; A = (W[i] * w[..., None]).sum(1).argmax(1).reshape(X.shape)
    I = shapely.contains_xy(land, xy[:, 0] / K, xy[:, 1] / KY).reshape(X.shape)
    for _ in range(4):
        keep = np.zeros_like(I)
        for k in range(len(D)):
            whole = ((A == k) & I).sum(); L, n = parts_of(A == k)
            for j in range(1, n + 1):
                m = L == j
                if (m & I).sum() >= max(crumb * whole, 25): keep |= m
        if not (~keep & I).any(): break
        src = np.argwhere(keep); bad = np.argwhere(~keep); f = cKDTree(src).query(bad)[1]; A[tuple(bad.T)] = A[tuple(src[f].T)]
    for d, g in (fixed or {}).items(): A[shapely.contains_xy(g, xy[:, 0] / K, xy[:, 1] / KY).reshape(X.shape)] = D.index(d)
    EX, EY = [[round((g[0] + (i - .5) * step) / k, 7) for i in range(len(g) + 2)] for g, k in ((gx, K), (gy, KY))]  # the same numbers for both sides of a line, or the areas do not touch
    feats = []
    for k in range(len(D)):
        runs = []
        for j in range(len(gy)):
            row = np.flatnonzero(np.diff(np.r_[0, A[j] == k, 0].astype(int)))
            runs += [box(EX[a], EY[j], EX[b], EY[j + 1]) for a, b in zip(row[::2], row[1::2])]
        if runs: feats.append(dict(type="Feature", properties=dict(k=k), geometry=q.mapping(unary_union(runs))))
    with tempfile.TemporaryDirectory() as t:
        a, b = (os.path.join(t, n).replace("\\", "/") for n in ("a.json", "b.json")); json.dump(dict(type="FeatureCollection", features=feats), open(a, "w"))
        ms(a, "-snap", "interval=0.0001", "-clean", "-simplify", "weighted", f"interval={smooth * step * 1000:.0f}", "keep-shapes", "-clean", "-o", b, "format=geojson", "precision=0.0001"); fs = q.rd(b)["features"]
    raw = {D[f["properties"]["k"]]: shapely.make_valid(q.shape(f["geometry"])) for f in fs}; Z = {d: q.MultiPolygon([p for p in q._polys(g.intersection(land)) if p.area * K * KY > 3]) for d, g in raw.items()}
    hit = {}
    P = np.array([(lo, la) for _, lo, la in points]); E = np.array([d for d, _, _ in points])
    for d, g in Z.items(): m = shapely.contains_xy(g, P[:, 0], P[:, 1]); hit[d] = (E[m] == d).mean() if m.any() else 0
    return Z, hit
