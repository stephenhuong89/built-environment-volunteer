"""Rebuild the data snapshot for the live map banner (assets/map.js).

    python build_data.py "<path to>/tender-radar/data/map_points.json"

Writes assets/data/sightings.json (7 days of open-licensed animal sightings in Singapore, iNaturalist),
assets/data/sites.json (slim, anonymous project points from the Tender Radar) and assets/data/rare.json
(threatened native animals recorded in Singapore). The page tops the sightings up live.
"""
import collections, datetime, json, math, sys, time, urllib.request
from pathlib import Path

OUT = Path(__file__).parent / "assets" / "data"
OUT.mkdir(parents=True, exist_ok=True)
API = "https://api.inaturalist.org/v1/"
PLACE = 6734  # Singapore
UA = {"User-Agent": "Mozilla/5.0 (data snapshot script)", "Accept": "application/json"}
ANIMAL = {"Insecta", "Animalia", "Aves", "Mollusca", "Arachnida", "Reptilia", "Actinopterygii", "Mammalia", "Amphibia"}


def get(path):
    time.sleep(1.1)  # stay well inside iNaturalist's rate limit
    with urllib.request.urlopen(urllib.request.Request(API + path, headers=UA), timeout=40) as r:
        return json.loads(r.read())


def sightings():
    d1 = (datetime.date.today() - datetime.timedelta(days=7)).isoformat()
    rows, last, dropped = [], None, collections.Counter()
    for _ in range(60):
        r = get(f"observations?place_id={PLACE}&verifiable=true&taxon_id=1&d1={d1}&per_page=200&order_by=id&order=asc" + (f"&id_above={last}" if last else ""))
        res = r.get("results", [])
        if not res:
            break
        for o in res:
            last = o["id"]
            t = o.get("taxon") or {}
            if not o.get("location"):
                dropped["no location"] += 1
            elif o.get("obscured"):
                dropped["location hidden"] += 1
            elif not o.get("license_code"):
                dropped["no open licence"] += 1
            elif (t.get("iconic_taxon_name") or "Animalia") not in ANIMAL:
                dropped["not an animal"] += 1
            elif "domestic" in (t.get("preferred_common_name") or "").lower():
                dropped["pet or farm animal"] += 1   # pet cats, dogs and chickens that were logged as if wild
            else:
                # the species this sighting belongs to (0 when it was only named to a broader group such as "Mammals"),
                # so the page counts true species and not every distinct label
                sp = 0
                if t.get("rank_level") is not None and t["rank_level"] <= 10:
                    sp = t.get("min_species_taxon_id") or int((t.get("min_species_ancestry") or str(t.get("id") or 0)).split(",")[-1])
                y, x = map(float, o["location"].split(","))
                ph = None
                p = (o.get("photos") or [None])[0]
                if p and p.get("license_code") and p.get("url"):
                    ph = [p["url"].replace("square", "small"), p.get("attribution", "")]
                rows.append([o["id"], round(x, 5), round(y, 5), (t.get("iconic_taxon_name") or "Animalia")[:3],
                             t.get("preferred_common_name") or t.get("name") or "Unidentified",
                             o.get("time_observed_at") or o.get("observed_on"), (o.get("place_guess") or "")[:60],
                             1 if o.get("quality_grade") == "research" else 0, ph or 0, sp])
    # keep photo cards only for the newest mammals, birds, reptiles and amphibians
    keep = {r[0] for r in [r for r in rows if r[3] in ("Mam", "Ave", "Rep", "Amp") and r[8]][-90:]}
    rows = [r if r[0] in keep else r[:8] + [0, r[9]] for r in rows]
    json.dump({"built": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"), "since": d1,
               "last_id": last, "dropped": dropped, "obs": rows},
              open(OUT / "sightings.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print("sightings:", len(rows), "| species confirmed:", sum(r[7] for r in rows), "| true species:", len({r[9] for r in rows if r[9]}), "| left off:", dict(dropped))


def sites(radar):
    pts = json.load(open(radar, encoding="utf-8"))["points"]
    slim = [[round(p["lng"], 5), round(p["lat"], 5), p.get("k"), p.get("s"), round(math.log10(max(p.get("v") or 0, 1e5)), 2)]
            for p in pts if p.get("lat") and p.get("lng")]
    json.dump({"n": len(slim), "pts": slim}, open(OUT / "sites.json", "w", encoding="utf-8"), separators=(",", ":"))
    print("sites:", len(slim))


RANK = {"cr": 0, "en": 1, "vu": 2}
STATUS = {"cr": "Critically endangered", "en": "Endangered", "vu": "Vulnerable"}
# iNaturalist lists these as native to Singapore, but the animals seen here are released pets or escapes
ESCAPED_PETS = ["Hermann's Tortoise", 'Tricolor Sharkminnow', 'Siamese Fighting Fish', 'Giant Red Tail Gourami']   # pets and aquarium fish logged once or twice; listed as threatened elsewhere, not wildlife here
NOT_NATIVE_HERE = {39950, 112325}  # Chinese stripe-necked turtle, Asian arowana


def photo(t):
    cands = [t.get("default_photo") or {}]
    if not cands[0].get("license_code"):
        cands = [tp.get("photo") or {} for tp in (get(f"taxa/{t['id']}").get("results") or [{}])[0].get("taxon_photos", [])]
    for p in cands:
        if p.get("license_code") and (p.get("medium_url") or p.get("url")):
            return [p.get("medium_url") or p["url"].replace("square", "medium"), p.get("attribution", ""), p["license_code"]]
    return None


def rare(n=36, per_group=10):   # the page shows twelve and unfolds the rest
    year = datetime.date.today().year
    d7 = (datetime.date.today() - datetime.timedelta(days=7)).isoformat()
    base = f"place_id={PLACE}&threatened=true&native=true&verifiable=true&taxon_id=1"  # native only: leaves out introduced birds such as the Javan myna
    r = get(f"observations/species_counts?{base}&per_page=200")
    cand = []
    for x in r["results"]:
        t = x["taxon"]
        cs = t.get("conservation_status") or {}
        st = (cs.get("status") or "").lower()
        if st in RANK and cs.get("authority"):
            cand.append((RANK[st], -x["count"], x, st, cs["authority"]))
    cand.sort(key=lambda c: c[:2])
    out, used = [], collections.Counter()
    for _, _, x, st, auth in cand:
        t = x["taxon"]
        g = t.get("iconic_taxon_name") or "Animalia"
        if used[g] >= per_group or t["id"] in NOT_NATIVE_HERE or (t.get("preferred_common_name") or "") in ESCAPED_PETS:
            continue
        ph = photo(t)
        if not ph:
            continue
        q = f"observations?place_id={PLACE}&verifiable=true&taxon_id={t['id']}"
        latest = (get(q + "&per_page=1&order_by=observed_on").get("results") or [{}])[0].get("observed_on")
        this_year = get(q + f"&per_page=0&d1={year}-01-01")["total_results"]
        used[g] += 1
        out.append({"id": t["id"], "name": t.get("preferred_common_name") or t["name"], "sci": t["name"], "g": g[:3],
                    "status": STATUS[st], "st": st, "auth": auth.replace(" (RDB3)", ""), "all": x["count"],
                    "year": this_year, "last": latest, "photo": ph})
        print(f"  {STATUS[st]:<22} {out[-1]['name']:<28} all {x['count']:>5} | {year}: {this_year:>4} | last {latest}")
        if len(out) >= n:
            break
    week = get(f"observations?{base}&per_page=0&d1={d7}")["total_results"]
    ytd = get(f"observations?{base}&per_page=0&d1={year}-01-01")["total_results"]
    json.dump({"built": datetime.date.today().isoformat(), "year": year, "species_total": r["total_results"],
               "week": week, "ytd": ytd, "species": out},
              open(OUT / "rare.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print("rare species cards:", len(out), "| threatened native species on record:", r["total_results"], "| this week:", week, "| this year:", ytd)


if __name__ == "__main__":
    if len(sys.argv) > 1:
        sites(sys.argv[1])
    sightings()
    rare()
