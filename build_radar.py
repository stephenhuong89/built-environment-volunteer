"""Build the clearing radar (radar.html): which projects that have not started yet sit at the forest's edge.

    python build_radar.py "<path to>/tender-radar/data/map_points.json"

Inputs
  - the Tender Radar's project points (public tender, budget and planning records)
  - forest and woodland outlines from OpenStreetMap (fetched through the Overpass API; cached in assets/data/_forest_raw.json)
  - assets/data/sites.json (a year of mammal, reptile and amphibian sightings within 500 m of each project, from build_tendency.py)
  - month-by-month sighting counts from iNaturalist, for the season strip
Outputs
  - assets/data/radar.json   anonymous: no project titles, agencies or firms
  - assets/data/forest.json  simplified forest outlines for the map
  - ../acres-clearing-radar-named-list.csv   the same ranking WITH titles and firms, kept OUTSIDE the site folder so it is never published
"""
import csv, datetime, json, math, os, re, sys, time, urllib.parse, urllib.request
from pathlib import Path

HERE = Path(__file__).parent
DATA = HERE / "assets" / "data"
UA = {"User-Agent": "Mozilla/5.0 (data snapshot script)", "Accept": "application/json"}
LAT0, LNG0 = 1.35, 103.82
KX, KY = 111320 * math.cos(math.radians(LAT0)), 110574
MIN_HA = 2.0          # ignore tree clumps smaller than this
GROUND = re.compile(r"erection|reconstruction|redevelopment|\bdevelopment of\b|demolition|\bconstruction of\b|infrastructure|land preparation|earthworks|site clearance|viaduct|\broad\b|\bdrain|canal|tunnel|\bmrt\b|station|reclamation|flats|condominium|dormitory|nursing home|polyclinic|hospital|school|cemetery|park connector|reservoir|water reclamation", re.I)
NOT_GROUND = re.compile(r"renovation|interior|fit[- ]?out|reinstatement|supply and delivery|spare parts|repainting|\blift\b|air[- ]?con|variable air volume|maintenance|term contract|survey|consultancy|accredited checker|qualified person|registered inspector|expression of interest|\beoi\b|mezzanine|canopy|signage|upgrading programme|estate upgrading", re.I)
AA = re.compile(r"additions? and alterations?|addition & alteration|\ba&a\b|additions?/alterations?", re.I)
SECTOR = {"housing": "Housing", "building": "Building", "water": "Water and drainage", "health": "Healthcare", "road": "Road", "school": "School", "park": "Park and public space", "land": "Land preparation", "rail": "Rail"}
SEASON_TAXA = ["Sunda Pangolin", "Reticulated Python", "Common Palm Civet", "Sunda Colugo", "Owls", "Bats", "Monitor Lizards", "Snakes", "Otters", "Wild Boar"]
SEASON_QUERY = {"Owls": "Strigiformes", "Bats": "Chiroptera", "Monitor Lizards": "Varanus", "Snakes": "Serpentes", "Otters": "Lutrinae", "Wild Boar": "Sus scrofa", "Reticulated Python": "Malayopython reticulatus",
                "Common Palm Civet": "Paradoxurus", "Sunda Colugo": "Galeopterus variegatus", "Sunda Pangolin": "Manis javanica"}


def xy(lng, lat): return ((lng - LNG0) * KX, (lat - LAT0) * KY)


def get(url, data=None, timeout=180):
    hdr = {"User-Agent": "clearing-radar-build/1.0 (static site data script)", "Accept": "*/*"} if data else UA   # Overpass rejects a JSON-only Accept header
    req = urllib.request.Request(url, data=data, headers=hdr)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read())


def forest_raw():
    cache = DATA / "_forest_raw.json"
    if cache.exists() and time.time() - cache.stat().st_mtime < 90 * 86400:
        return json.load(open(cache, encoding="utf-8"))
    q = """[out:json][timeout:170];
(way["natural"="wood"](1.15,103.59,1.48,104.10);relation["natural"="wood"](1.15,103.59,1.48,104.10);
 way["landuse"="forest"](1.15,103.59,1.48,104.10);relation["landuse"="forest"](1.15,103.59,1.48,104.10);
 way["leisure"="nature_reserve"](1.15,103.59,1.48,104.10);relation["leisure"="nature_reserve"](1.15,103.59,1.48,104.10););
out geom;"""
    last = None
    for host in ("https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter"):
        try:
            d = get(host, data=urllib.parse.urlencode({"data": q}).encode(), timeout=200)
            json.dump(d, open(cache, "w", encoding="utf-8"))
            return d
        except Exception as e:
            last = e
            print("  overpass host failed:", host, str(e)[:80])
    raise SystemExit("Could not fetch forest outlines: %s" % last)


def rings_of(el):
    """Outer rings of an OSM way or multipolygon relation, as lists of (lng, lat)."""
    if el["type"] == "way":
        g = [(p["lon"], p["lat"]) for p in el.get("geometry", [])]
        return [g] if len(g) >= 4 and g[0] == g[-1] else []
    segs = [[(p["lon"], p["lat"]) for p in m.get("geometry", [])] for m in el.get("members", []) if m.get("type") == "way" and m.get("role") != "inner" and m.get("geometry")]
    rings = []
    while segs:
        cur = segs.pop()
        grew = True
        while cur[0] != cur[-1] and grew:
            grew = False
            for i, s in enumerate(segs):
                if s[0] == cur[-1]: cur += s[1:]; segs.pop(i); grew = True; break
                if s[-1] == cur[-1]: cur += s[-2::-1]; segs.pop(i); grew = True; break
                if s[-1] == cur[0]: cur = s[:-1] + cur; segs.pop(i); grew = True; break
                if s[0] == cur[0]: cur = s[:0:-1] + cur; segs.pop(i); grew = True; break
        if len(cur) >= 4 and cur[0] == cur[-1]:
            rings.append(cur)
    return rings


def area_ha(ring):
    p = [xy(*c) for c in ring]
    return abs(sum(p[i][0] * p[i + 1][1] - p[i + 1][0] * p[i][1] for i in range(len(p) - 1))) / 2 / 10000


def inside(pt, ring):
    x, y = pt; c = False
    for i in range(len(ring) - 1):
        (x1, y1), (x2, y2) = ring[i], ring[i + 1]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
            c = not c
    return c


def simplify(ring, tol):
    """Douglas-Peucker in metres, on (lng, lat) points."""
    pts = [xy(*c) for c in ring]
    keep = [False] * len(pts); keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        a, b = stack.pop()
        (x1, y1), (x2, y2) = pts[a], pts[b]
        dx, dy = x2 - x1, y2 - y1; L = math.hypot(dx, dy) or 1e-9
        best, bi = 0, None
        closed = L < 1e-6                                 # a closed ring starts and ends on one point: measure from that point instead
        for i in range(a + 1, b):
            d = math.hypot(pts[i][0] - x1, pts[i][1] - y1) if closed else abs(dy * (pts[i][0] - x1) - dx * (pts[i][1] - y1)) / L
            if d > best: best, bi = d, i
        if bi is not None and best > tol:
            keep[bi] = True; stack += [(a, bi), (bi, b)]
    return [ring[i] for i in range(len(ring)) if keep[i]]


def main():
    src = sys.argv[1]
    raw = json.load(open(src, encoding="utf-8"))
    pts = raw["all"] if isinstance(raw, dict) and isinstance(raw.get("all"), list) else [p for v in raw.values() if isinstance(v, list) for p in v if isinstance(p, dict) and "lat" in p]
    sites = json.load(open(DATA / "sites.json", encoding="utf-8"))
    spt, species = sites["pts"], sites.get("species", [])
    near = {}
    for s in spt:
        near[(round(s[0], 5), round(s[1], 5))] = (s[5] if len(s) > 5 else 0, s[6] if len(s) > 6 else [])

    print("forest outlines …")
    fr = forest_raw()
    polys = []
    for el in fr.get("elements", []):
        for r in rings_of(el):
            ha = area_ha(r)
            if ha >= MIN_HA:
                polys.append((ha, r))
    polys.sort(key=lambda p: -p[0])
    print("  forest patches of %.0f ha or more: %d | largest %.0f ha" % (MIN_HA, len(polys), polys[0][0]))
    # boundary points every ~25 m, in a 150 m grid
    CELL, grid, pm = 150, {}, []
    for pi, (ha, r) in enumerate(polys):
        m = [xy(*c) for c in r]; pm.append(m)
        for i in range(len(m) - 1):
            (x1, y1), (x2, y2) = m[i], m[i + 1]
            n = max(1, int(math.hypot(x2 - x1, y2 - y1) // 25))
            for k in range(n):
                x, y = x1 + (x2 - x1) * k / n, y1 + (y2 - y1) * k / n
                grid.setdefault((int(x // CELL), int(y // CELL)), []).append((x, y, pi))
    bbox = [(min(p[0] for p in m), min(p[1] for p in m), max(p[0] for p in m), max(p[1] for p in m)) for m in pm]

    def edge(lng, lat, reach=600):
        x, y = xy(lng, lat)
        for pi, m in enumerate(pm):                       # inside a patch: distance 0
            b = bbox[pi]
            if b[0] <= x <= b[2] and b[1] <= y <= b[3] and inside((x, y), m):
                return 0, polys[pi][0]
        best, bp = None, None
        cx, cy, n = int(x // CELL), int(y // CELL), reach // CELL + 1
        for i in range(cx - n, cx + n + 1):
            for j in range(cy - n, cy + n + 1):
                for (px, py, pi) in grid.get((i, j), ()):
                    d = math.hypot(px - x, py - y)
                    if best is None or d < best: best, bp = d, pi
        return (int(best), polys[bp][0]) if best is not None and best <= reach else (None, None)

    # place names for anonymous labels: OSM suburbs would be another download, so use the sightings' own place names
    sg = json.load(open(DATA / "sightings.json", encoding="utf-8"))["obs"]
    places = [(xy(o[1], o[2]), re.split(r",| Singapore", o[6])[0].strip()) for o in sg if len(o) > 6 and o[6] and not re.match(r"^(Singapore|SG|\d)", o[6])]

    def place(lng, lat):
        x, y = xy(lng, lat); best, name = 1500, ""
        for (px, py), nm in places:
            d = math.hypot(px - x, py - y)
            if d < best and 4 < len(nm) < 34 and nm.lower() not in ("east", "west", "north", "south", "central"): best, name = d, nm
        return re.sub(r"^(Bef|Aft|Opp|Blk \d+\w?)\s+", "", name)

    out, named, counts = [], [], {"upcoming": 0, "ground": 0, "placed": 0}
    seen = {}
    for p in pts:
        try: lng, lat = float(p["lng"]), float(p["lat"])
        except Exception: continue
        if p.get("s") == "now": continue
        counts["upcoming"] += 1
        t = p.get("t", "")
        ground = bool(GROUND.search(t)) and not NOT_GROUND.search(t) and not (AA.search(t) and not re.search(r"erection|extension|new block", t, re.I))
        if not ground: continue
        counts["ground"] += 1
        if p.get("lv") not in ("exact", "street"): continue
        counts["placed"] += 1
        d, ha = edge(lng, lat)
        if d is None: continue
        n, sp = near.get((round(lng, 5), round(lat, 5)), (0, []))
        cls = 3 if d <= 50 else (2 if d <= 200 else 1)
        score = (3 - cls) * 1000 + d - min(n, 400) * 0.6 - min(ha, 300) * 0.5      # lower is more urgent
        small = 1 if re.search(r"dwelling house|terrace|semi-detached|bungalow|detached house", t, re.I) else 0
        score += 400 * small                                                         # single houses after larger works in the same band
        key = (round(lng, 4), round(lat, 4))
        if key in seen:                                                              # several records for one site: keep one row, count them
            seen[key][11] += 1; seen[key][10] = min(seen[key][10], small)
            named.append((score, [p.get("t", ""), p.get("a", ""), p.get("who", ""), SECTOR.get(p.get("k"), p.get("k")), p.get("s"), p.get("w", ""), d, round(ha, 1), n,
                                  "; ".join(species[i] for i in sp[:3] if i < len(species)), "%.5f,%.5f" % (lat, lng), p.get("url", "")]))
            continue
        row = [round(lng, 5), round(lat, 5), p.get("k", "building"), p.get("s"), d, round(ha, 1), n, sp[:3], place(lng, lat), cls, small, 1]
        seen[key] = row
        out.append((score, row))
        named.append((score, [p.get("t", ""), p.get("a", ""), p.get("who", ""), SECTOR.get(p.get("k"), p.get("k")), p.get("s"), p.get("w", ""), d, round(ha, 1), n,
                              "; ".join(species[i] for i in sp[:3] if i < len(species)), "%.5f,%.5f" % (lat, lng), p.get("url", "")]))
    out.sort(key=lambda r: r[0]); named.sort(key=lambda r: r[0])
    out.sort(key=lambda r: (-(r[1][9]), r[1][10], r[0]))
    rows = [r for _, r in out]
    print("  not yet started: %(upcoming)d | break ground (by title): %(ground)d | placed to the street or better: %(placed)d" % counts)
    print("  within 600 m of forest: %d | within 200 m: %d | within 50 m or inside: %d" % (len(rows), sum(r[9] >= 2 for r in rows), sum(r[9] == 3 for r in rows)))

    # season strip: is each animal logged more or less than usual in each month, after allowing for how busy observers are?
    print("season …")
    season = []
    try:
        def hist(extra):
            time.sleep(1.1)
            h = get("https://api.inaturalist.org/v1/observations/histogram?place_id=6734&verifiable=true&date_field=observed&interval=month_of_year" + extra, timeout=60)
            return [h["results"]["month_of_year"].get(str(m), 0) for m in range(1, 13)]
        allm = hist("&taxon_id=1")
        for name in SEASON_TAXA:
            time.sleep(1.1)
            t = (get("https://api.inaturalist.org/v1/taxa/autocomplete?per_page=1&q=" + urllib.parse.quote(SEASON_QUERY[name]), timeout=60).get("results") or [None])[0]
            if not t: continue
            m = hist("&taxon_id=%d" % t["id"])
            tot = sum(m)
            if tot < 60: continue
            idx = [round((m[i] / allm[i]) / (tot / sum(allm)), 2) if allm[i] else 1 for i in range(12)]
            season.append({"name": name, "total": tot, "idx": idx})
            print("  %-20s %5d  %s" % (name, tot, " ".join("%.1f" % v for v in idx)))
    except Exception as ex:
        print("  season data skipped:", str(ex)[:100])

    json.dump({"built": datetime.date.today().isoformat(), "min_ha": MIN_HA, "counts": counts, "patches": len(polys), "species": species, "rows": rows, "season": season},
              open(DATA / "radar.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    feats = [{"type": "Feature", "properties": {"ha": round(ha, 1)}, "geometry": {"type": "Polygon", "coordinates": [[[round(x, 5), round(y, 5)] for x, y in simplify(r, 12)]]}} for ha, r in polys]
    json.dump({"type": "FeatureCollection", "features": feats}, open(DATA / "forest.json", "w", encoding="utf-8"), separators=(",", ":"))
    dst = HERE.parent / "acres-clearing-radar-named-list.csv"
    with open(dst, "w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f)
        w.writerow(["Project (public record)", "Agency", "Awarded to / status note", "Sector", "Stage", "Date on record", "Metres to forest edge", "Forest patch (ha)", "Sightings within 500 m, past year", "Most logged nearby", "Lat,Lng", "Record"])
        for _, r in named: w.writerow(r)
    print("radar.json %d KB | forest.json %d KB | named list (not published): %s" % (os.path.getsize(DATA / "radar.json") // 1024, os.path.getsize(DATA / "forest.json") // 1024, dst))


if __name__ == "__main__":
    main()
