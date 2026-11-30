"""Stack six independent signals on every planned site, to find where they overlap.

For each not-yet-started ground-breaking site on the radar (assets/data/radar.json):
  F  forest edge      the site is within 200 m of a forest or woodland patch of 2 ha or more        (radar, OpenStreetMap)
  X  crossing         within 150 m of a gap of 400 m or less between two forest patches             (build_corridors.py)
  W  water            within 100 m of a river, canal, stream, large drain, pond or reservoir        (OpenStreetMap)
  R  major road       within 100 m of an expressway, trunk or primary road                          (OpenStreetMap)
  S  wildlife logged  a mammal, reptile or frog is logged within 500 m about monthly or more often   (iNaturalist, a year)
  D  recorded dead    an animal was recorded dead within 500 m in the past year                      (iNaturalist, "Alive or Dead")

Each signal comes from a different source or a different reading of it, so a site where four or more agree is worth a
closer look. A screening on public data, not a survey. Needs shapely; run by hand after build_radar.py and build_corridors.py:

    python build_layers.py
"""
import datetime, json, math, os, time, urllib.parse, urllib.request
from shapely.geometry import LineString, Point, Polygon
from shapely.strtree import STRtree

SITE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(SITE, "assets", "data")
BOX = "(1.15,103.59,1.48,104.10)"
LAT0, LNG0 = 1.35, 103.82
KY, KX = 110574.0, 111320.0 * math.cos(math.radians(LAT0))
def xy(lng, lat): return ((lng - LNG0) * KX, (lat - LAT0) * KY)
UA = {"User-Agent": "clearing-radar-build/1.0 (static site data script)", "Accept": "*/*"}


def overpass(name, q):
    cache = os.path.join(DATA, "_%s_raw.json" % name)
    if os.path.exists(cache) and time.time() - os.path.getmtime(cache) < 90 * 86400:
        return json.load(open(cache, encoding="utf-8"))
    last = None
    for host in ("https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter"):
        try:
            req = urllib.request.Request(host, data=urllib.parse.urlencode({"data": q}).encode(), headers=UA)
            with urllib.request.urlopen(req, timeout=200) as r: d = json.loads(r.read())
            json.dump(d, open(cache, "w", encoding="utf-8")); return d
        except Exception as e:
            last = e; print("  overpass host failed:", host, str(e)[:80])
    raise SystemExit("Could not fetch %s: %s" % (name, last))


def shapes(d, closed_as_area=False):
    out = []
    for el in d.get("elements", []):
        g = el.get("geometry")
        if not g or len(g) < 2: continue
        pts = [xy(p["lon"], p["lat"]) for p in g]
        if closed_as_area and len(pts) >= 4 and pts[0] == pts[-1]:
            p = Polygon(pts)
            if not p.is_valid: p = p.buffer(0)
            if not p.is_empty and p.area >= 2000: out.append(p)      # ponds and reservoirs of 0.2 ha or more
        else:
            out.append(LineString(pts))
    return out


def inat(path):
    time.sleep(1.1)
    with urllib.request.urlopen(urllib.request.Request("https://api.inaturalist.org/v1/" + path, headers={"User-Agent": "Mozilla/5.0 (data snapshot script)", "Accept": "application/json"}), timeout=60) as r:
        return json.loads(r.read())


def dead_records():
    d1 = (datetime.date.today() - datetime.timedelta(days=365)).isoformat()
    out, last = [], None
    for _ in range(30):
        r = inat("observations?place_id=6734&verifiable=true&term_id=17&term_value_id=19&iconic_taxa=Mammalia,Reptilia,Amphibia,Aves&d1=%s&per_page=200&order_by=id&order=asc" % d1 + ("&id_above=%s" % last if last else ""))
        res = r.get("results", [])
        if not res: break
        for o in res:
            last = o["id"]
            if o.get("location") and not o.get("obscured"):
                lat, lng = map(float, o["location"].split(","))
                out.append(xy(lng, lat))
    return out


def main():
    radar = json.load(open(os.path.join(DATA, "radar.json"), encoding="utf-8")); rows = radar["rows"]
    cross = json.load(open(os.path.join(DATA, "corridors.json"), encoding="utf-8"))
    roads = shapes(overpass("roads", '[out:json][timeout:170];way["highway"~"^(motorway|trunk|primary)$"]%s;out geom;' % BOX))
    water = shapes(overpass("water", '[out:json][timeout:170];(way["waterway"~"^(river|canal|stream|drain)$"]%s;way["natural"="water"]%s;way["landuse"="reservoir"]%s;);out geom;' % (BOX, BOX, BOX)), closed_as_area=True)
    dead = dead_records()
    print("major road pieces: %d | water features: %d | animals recorded dead in a year (with a location): %d" % (len(roads), len(water), len(dead)))
    rt, wt = STRtree(roads), STRtree(water)
    # every gap of 400 m or less, not only the ones already matched to a site: rebuild them from the forest patches
    forest = json.load(open(os.path.join(DATA, "forest.json"), encoding="utf-8"))["features"]
    polys = []
    for f in forest:
        p = Polygon([xy(*c[:2]) for c in f["geometry"]["coordinates"][0]])
        if not p.is_valid: p = p.buffer(0)
        if not p.is_empty: polys.append(p)
    ft = STRtree(polys); gaps = []
    from shapely.ops import nearest_points
    for i, p in enumerate(polys):
        for j in ft.query(p.buffer(cross["gap_m"])):
            j = int(j)
            if j <= i: continue
            d = p.distance(polys[j])
            if 20 <= d <= cross["gap_m"]:
                a, b = nearest_points(p, polys[j]); gaps.append(LineString([a, b]))
    gt = STRtree(gaps)

    def near(tree, geoms, pt, reach): return any(geoms[int(k)].distance(pt) <= reach for k in tree.query(pt.buffer(reach)))
    out, tally = [], {k: 0 for k in "FXWRSD"}
    for r in rows:
        pt = Point(xy(r[0], r[1]))
        flags = ""
        if r[9] >= 2: flags += "F"
        if near(gt, gaps, pt, cross["near_m"]): flags += "X"
        if near(wt, water, pt, 100): flags += "W"
        if near(rt, roads, pt, 100): flags += "R"
        if (r[6] or 0) >= 12: flags += "S"
        if any((pt.x - x) ** 2 + (pt.y - y) ** 2 <= 250000 for x, y in dead): flags += "D"
        for k in flags: tally[k] += 1
        out.append(flags)
    dist = {n: sum(1 for f in out if len(f) == n) for n in range(7)}
    json.dump({"built": datetime.date.today().isoformat(), "sites": len(rows), "tally": tally, "by_count": dist, "flags": out, "dead_year": len(dead)},
              open(os.path.join(DATA, "layers.json"), "w", encoding="utf-8"), separators=(",", ":"))
    print("sites:", len(rows), "| each signal:", tally)
    print("sites by number of signals:", dist)
    # do the signals travel together, or is each telling us something of its own?
    ks = "FXWRSD"
    print("share of sites with the row signal that also have the column signal:")
    print("     " + "".join("%6s" % k for k in ks))
    for a in ks:
        na = [f for f in out if a in f]
        print("  %s  " % a + "".join("%5.0f%%" % (100 * sum(1 for f in na if b in f) / max(1, len(na))) for b in ks))
    top = sorted(range(len(rows)), key=lambda i: (-len(out[i]), rows[i][4]))[:15]
    for i in top: print("  %s | %-28s | %s, %s | %d m from forest | %d sightings a year" % (out[i].ljust(6), rows[i][8], rows[i][2], rows[i][3], rows[i][4], rows[i][6]))


if __name__ == "__main__":
    main()
