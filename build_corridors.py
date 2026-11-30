"""Which planned sites sit on a crossing between two forest patches?

Forest patches of 2 ha or more (OpenStreetMap, from the site's forest.json) are joined into a network: two patches are linked
when the gap between their edges is 400 m or less. The link is drawn as the shortest line across the gap. A link matters more
when it is the ONLY link holding a block of forest to the rest (a "bridge" in the network): cut it and that block is an island.
Planned, not-yet-started ground-breaking projects (the site's radar.json) within 150 m of a link are listed against it.

A screening exercise on public map data. Straight-line gaps ignore roads, canals and buildings; it is not an ecological survey.

Needs the shapely and networkx packages, so it is run by hand after build_radar.py, not by the daily refresh:

    python build_corridors.py
"""
import json, math, os, sys
import networkx as nx
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import nearest_points
from shapely.strtree import STRtree

SITE = os.path.dirname(os.path.abspath(__file__))
GAP, NEAR = 400, 150
LAT0, LNG0 = 1.35, 103.82
KY, KX = 110574.0, 111320.0 * math.cos(math.radians(LAT0))
def xy(lng, lat): return ((lng - LNG0) * KX, (lat - LAT0) * KY)
def ll(x, y): return (round(x / KX + LNG0, 5), round(y / KY + LAT0, 5))

forest = json.load(open(os.path.join(SITE, "assets/data/forest.json"), encoding="utf-8"))["features"]
polys = []
for f in forest:
    ring = [xy(*c[:2]) for c in f["geometry"]["coordinates"][0]]
    p = Polygon(ring)
    if not p.is_valid: p = p.buffer(0)
    if p.is_empty: continue
    polys.append(p)
areas = [p.area / 1e4 for p in polys]
tree = STRtree(polys)

G = nx.Graph()
for i, a in enumerate(areas): G.add_node(i, ha=a)
links = {}
for i, p in enumerate(polys):
    for j in tree.query(p.buffer(GAP)):
        j = int(j)
        if j <= i: continue
        d = p.distance(polys[j])
        if d <= GAP:
            a, b = nearest_points(p, polys[j])
            G.add_edge(i, j, gap=d)
            links[(i, j)] = (LineString([a, b]) if d > 0 else LineString([a, Point(a.x + 1, a.y)]), d)

comps = list(nx.connected_components(G))
comp_of = {n: k for k, c in enumerate(comps) for n in c}
comp_ha = [sum(areas[n] for n in c) for c in comps]
# for every bridge: how much forest is left hanging on the smaller side if this one link goes
hang = {}
for u, v in nx.bridges(G):
    H = G.subgraph(comps[comp_of[u]]).copy(); H.remove_edge(u, v)
    side = min((sum(areas[n] for n in c) for c in nx.connected_components(H)))
    hang[(min(u, v), max(u, v))] = side

radar = json.load(open(os.path.join(SITE, "assets/data/radar.json"), encoding="utf-8"))
rows = radar["rows"]
hits = []
for key, (line, gap) in links.items():
    zone = line.buffer(NEAR)
    on = [r for r in rows if zone.contains(Point(xy(r[0], r[1])))]
    if not on or gap < 20: continue          # patches that touch are one forest already
    hits.append({"key": key, "gap": round(gap), "a_ha": round(areas[key[0]], 1), "b_ha": round(areas[key[1]], 1),
                 "bridge": key in hang, "hang_ha": round(hang.get(key, 0), 1), "mid": ll(*line.interpolate(.5, normalized=True).coords[0]),
                 "line": [ll(*c) for c in line.coords], "sites": [[r[8], r[2], r[3], r[6]] for r in on]})
# rank: only-links first (by forest left hanging), then by the smaller patch joined
hits.sort(key=lambda h: (-(h["hang_ha"] if h["bridge"] else 0), -min(h["a_ha"], h["b_ha"]), h["gap"]))


out = {"built": radar.get("built"), "gap_m": GAP, "near_m": NEAR, "patches": len(polys), "links": sum(1 for _, g in links.values() if g >= 20),
       "sites": len(rows), "rows": [[h["line"], h["gap"], h["a_ha"], h["b_ha"], 1 if h["bridge"] else 0, h["hang_ha"], h["sites"]] for h in hits]}
json.dump(out, open(os.path.join(SITE, "assets/data/corridors.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print("forest patches: %d | links across a gap of %d m or less: %d | with a planned site within %d m: %d (only links: %d)" % (
    len(polys), GAP, out["links"], NEAR, len(hits), sum(h["bridge"] for h in hits)))
