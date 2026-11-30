"""Rate every building project for how likely a crew is to meet wildlife there.

    python build_tendency.py

Reads assets/data/sites.json, pulls one year of mammal, reptile and amphibian sightings in Singapore from
iNaturalist (the groups ACRES is most often called for on the ground), counts those within 500 m of each
project, and writes the count and the three most-logged animals back into sites.json.

This is an index, not a probability: sightings follow where people look. Threatened species are missing
because their locations are hidden at source. Takes a few minutes; run it monthly, not daily.
"""
import collections, datetime, json, math, time, urllib.request
from pathlib import Path

P = Path(__file__).parent / "assets" / "data" / "sites.json"
API = "https://api.inaturalist.org/v1/observations?place_id=6734&verifiable=true&iconic_taxa=Mammalia,Reptilia,Amphibia&per_page=200&order_by=id&order=asc"
UA = {"User-Agent": "Mozilla/5.0 (data snapshot script)", "Accept": "application/json"}
RADIUS, CELL = 500, 0.005


def get(url):
    for attempt in range(4):
        try:
            time.sleep(1.1)
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                return json.loads(r.read())
        except Exception as e:          # brief network trouble: wait and retry
            if attempt == 3:
                raise
            time.sleep(8)


def main():
    d = json.load(open(P, encoding="utf-8"))
    pts = [p[:5] for p in d["pts"]]
    grid = collections.defaultdict(list)
    for i, p in enumerate(pts):
        grid[(int(p[1] / CELL), int(p[0] / CELL))].append(i)
    d1 = (datetime.date.today() - datetime.timedelta(days=365)).isoformat()
    total = get(API.replace("per_page=200", "per_page=0") + "&d1=" + d1)["total_results"]
    print("sightings to read:", total, "since", d1, flush=True)
    counts = [0] * len(pts)
    species = [collections.Counter() for _ in pts]
    names, last, used, hidden = {}, None, 0, 0
    while True:
        res = get(API + "&d1=" + d1 + (f"&id_above={last}" if last else "")).get("results", [])
        if not res:
            break
        for o in res:
            last = o["id"]
            if o.get("obscured") or not o.get("location"):
                hidden += 1
                continue
            t = o.get("taxon") or {}
            name = t.get("preferred_common_name") or t.get("name")
            if not name or t.get("rank") not in ("species", "subspecies", "hybrid", "form", "variety"):
                name = None
            y, x = map(float, o["location"].split(","))
            used += 1
            cy, cx = int(y / CELL), int(x / CELL)
            for gy in (cy - 1, cy, cy + 1):
                for gx in (cx - 1, cx, cx + 1):
                    for i in grid.get((gy, gx), ()):
                        p = pts[i]
                        if math.hypot((y - p[1]) * 110574, (x - p[0]) * 111320 * math.cos(math.radians(1.35))) <= RADIUS:
                            counts[i] += 1
                            if name:
                                species[i][name] += 1
        if used % 2000 < 200:
            print("  read", used + hidden, "of", total, flush=True)
    vocab = {}
    for i, p in enumerate(pts):
        top = [vocab.setdefault(n, len(vocab)) for n, _ in species[i].most_common(3)]
        p += [counts[i], top]
    srt = sorted(counts)
    q = lambda f: srt[int(f * (len(srt) - 1))]
    d.update({"pts": pts, "species": list(vocab), "year_from": d1, "year_used": used, "year_hidden": hidden,
              "quantiles": {"p50": q(.5), "p75": q(.75), "p90": q(.9), "max": srt[-1]}})
    json.dump(d, open(P, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print("used", used, "| hidden or unplaced", hidden, "| projects with none:", counts.count(0), "of", len(pts))
    print("quantiles of sightings within 500 m:", d["quantiles"])


if __name__ == "__main__":
    main()
