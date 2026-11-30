"""Data for the 'What the data says' page (insights.html).

Four readings of public records, each one a different join:
  hours    sightings by hour of the day, for mammals, birds, reptiles and frogs      (iNaturalist, all years)
  months   sightings by month of the year, same four groups                          (iNaturalist, all years)
  years    animal sightings logged each year, and how many people logged them        (iNaturalist)
  forest   how far from forest each mammal, reptile and frog sighting of the past year was logged
           (iNaturalist points against OpenStreetMap forest patches of 2 ha or more, the site's forest.json)

Needs shapely for the last one; run by hand:

    python build_insights.py
"""
import datetime, json, math, os, time, urllib.request
from shapely.geometry import Point, Polygon
from shapely.strtree import STRtree

SITE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(SITE, "assets", "data")
API = "https://api.inaturalist.org/v1/"
PLACE = 6734
GROUPS = [("Mammalia", "Mammals"), ("Aves", "Birds"), ("Reptilia", "Reptiles"), ("Amphibia", "Frogs and toads")]
LAT0, LNG0 = 1.35, 103.82
KY, KX = 110574.0, 111320.0 * math.cos(math.radians(LAT0))
def xy(lng, lat): return ((lng - LNG0) * KX, (lat - LAT0) * KY)


def get(path):
    for wait in (0, 8, 30):
        time.sleep(1.1 + wait)
        try:
            with urllib.request.urlopen(urllib.request.Request(API + path, headers={"User-Agent": "Mozilla/5.0 (data snapshot script)", "Accept": "application/json"}), timeout=60) as r:
                return json.loads(r.read())
        except Exception as e:
            err = e
    raise SystemExit("iNaturalist did not answer: %s" % err)


def hist(taxa, interval):
    q = "place_id=%d&verifiable=true&iconic_taxa=%s" % (PLACE, taxa)
    if interval == "hour":      # the source has no hour-of-day histogram, so each hour of the clock is counted by itself
        return [get("observations?%s&hour=%d&per_page=0" % (q, h))["total_results"] for h in range(24)]
    r = get("observations/histogram?%s&date_field=observed&interval=%s" % (q, interval))["results"][interval]
    return [r.get(str(k), 0) for k in range(1, 13)]


def hours_only():
    """Fill in just the hour-of-day counts in an existing insights.json."""
    f = os.path.join(DATA, "insights.json"); out = json.load(open(f, encoding="utf-8"))
    out["hours"] = []
    for taxa, name in GROUPS:
        out["hours"].append(hist(taxa, "hour")); print(name, "by hour:", out["hours"][-1], flush=True)
    json.dump(out, open(f, "w", encoding="utf-8"), separators=(",", ":"))


def main():
    out = {"built": datetime.date.today().isoformat(), "groups": [g[1] for g in GROUPS], "hours": [], "months": []}
    for taxa, name in GROUPS:
        out["hours"].append(hist(taxa, "hour")); out["months"].append(hist(taxa, "month_of_year"))
        print(name, "by hour:", sum(out["hours"][-1]), "| by month:", sum(out["months"][-1]), flush=True)
    yr = get("observations/histogram?place_id=%d&verifiable=true&date_field=observed&interval=year&taxon_id=1&d1=2012-01-01" % PLACE)["results"]["year"]
    this = datetime.date.today().year
    years = [[int(k[:4]), v] for k, v in sorted(yr.items()) if 2014 <= int(k[:4]) <= this]
    people = []
    for y, _ in years:
        people.append(get("observations/observers?place_id=%d&verifiable=true&taxon_id=1&per_page=0&d1=%d-01-01&d2=%d-12-31" % (PLACE, y, y))["total_results"])
    out["years"] = [[y, n, p] for (y, n), p in zip(years, people)]
    print("years:", out["years"], flush=True)

    forest = json.load(open(os.path.join(DATA, "forest.json"), encoding="utf-8"))["features"]
    polys = []
    for f in forest:
        p = Polygon([xy(*c[:2]) for c in f["geometry"]["coordinates"][0]])
        if not p.is_valid: p = p.buffer(0)
        if not p.is_empty: polys.append(p)
    tree = STRtree(polys)
    EDGES = [0, 100, 250, 500, 1000]                     # inside; to 100 m; to 250 m; to 500 m; to 1 km; beyond
    bands = {g: [0] * 6 for g in ("Mammalia", "Reptilia", "Amphibia")}
    d1 = (datetime.date.today() - datetime.timedelta(days=365)).isoformat()
    last, n = None, 0
    for _ in range(200):
        r = get("observations?place_id=%d&verifiable=true&iconic_taxa=Mammalia,Reptilia,Amphibia&d1=%s&per_page=200&order_by=id&order=asc" % (PLACE, d1) + ("&id_above=%s" % last if last else ""))
        res = r.get("results", [])
        if not res: break
        for o in res:
            last = o["id"]
            g = (o.get("taxon") or {}).get("iconic_taxon_name")
            if g not in bands or not o.get("location") or o.get("obscured"): continue
            if "domestic" in ((o.get("taxon") or {}).get("preferred_common_name") or "").lower(): continue
            lat, lng = map(float, o["location"].split(","))
            pt = Point(xy(lng, lat))
            d = polys[int(tree.nearest(pt))].distance(pt)
            k = 0 if d == 0 else next((i + 1 for i, e in enumerate(EDGES[1:]) if d <= e), 5)
            bands[g][k] += 1; n += 1
        if n and n % 2000 < 200: print("  placed", n, flush=True)
    out["forest"] = {"labels": ["Inside forest", "Within 100 m", "100 to 250 m", "250 to 500 m", "500 m to 1 km", "More than 1 km"],
                     "groups": ["Mammals", "Reptiles", "Frogs and toads"], "counts": [bands["Mammalia"], bands["Reptilia"], bands["Amphibia"]], "since": d1}
    print("forest bands:", out["forest"]["counts"], "| placed", n)
    json.dump(out, open(os.path.join(DATA, "insights.json"), "w", encoding="utf-8"), separators=(",", ":"))


if __name__ == "__main__":
    import sys
    hours_only() if sys.argv[1:] == ["hours"] else main()
