"""Build assets/data/beyond.json for the 'Beyond Singapore' globe view.

    python build_beyond.py

For each place on the globe: an openly licensed photograph of its flagship animal (the story itself is written in assets/map.js),
how many threatened animal species the public has logged there on iNaturalist, and the three most-logged with a usable photo.
"""
import datetime, json, re, time, urllib.parse, urllib.request
from pathlib import Path

DATA = Path(__file__).parent / "assets" / "data"
API = "https://api.inaturalist.org/v1/"
UA = {"User-Agent": "Mozilla/5.0 (data snapshot script)", "Accept": "application/json"}
# key on the globe: (iNaturalist place to count in, flagship animal's scientific name, which of its photos to use)
PLACES = {
    "Singapore": ("Singapore", "Manis javanica", 0), "Peninsular Malaysia": ("Peninsular Malaysia", "Panthera tigris", 0), "Sarawak": ("Sarawak", "Rhinoplax vigil", 0),
    "Sabah": ("Sabah", "Dicerorhinus sumatrensis", 0), "Brunei": ("Brunei", "Nasalis larvatus", 0), "Kalimantan": ("Kalimantan", "Pongo pygmaeus", 0),
    "Sumatra": ("Sumatra", "Pongo tapanuliensis", 0), "Thailand": ("Thailand", "Panthera tigris", 1), "Vietnam": ("Vietnam", "Pseudoryx nghetinhensis", 0),
    "Cambodia": ("Cambodia", "Orcaella brevirostris", 0), "Laos": ("Laos", "Elephas maximus", 0), "Philippines": ("Philippines", "Pithecophaga jefferyi", 0),
    "Myanmar": ("Myanmar", "Geochelone platynota", 0), "India": ("India", "Panthera tigris", 2), "Bangladesh": ("Bangladesh", "Panthera tigris", 3),
}
FALLBACK_PLACE = {"Sumatra": "Indonesia"}
# iNaturalist has no single place for these two, so they are put together from its own places:
# the five Kalimantan provinces; and Malaysia with Sarawak, Sabah and Labuan taken out.
QUERY = {"Kalimantan": ("place_id=96894,13048,13046,13047,13049", "Kalimantan"),
         "Peninsular Malaysia": ("place_id=7155&not_in_place=13135,13134,53821", "Peninsular Malaysia")}


def get(path):
    time.sleep(1.1)
    with urllib.request.urlopen(urllib.request.Request(API + path, headers=UA), timeout=60) as r:
        return json.loads(r.read())


def clean(a): return re.sub(r",?\s*uploaded by.*$", "", (a or "").replace("some rights reserved ", ""))


def place_id(name):
    res = get("places/autocomplete?per_page=15&q=" + urllib.parse.quote(name)).get("results", [])
    exact = [p for p in res if p.get("name", "").lower() == name.lower()]
    for pool in (exact, res):
        for p in sorted(pool, key=lambda p: p.get("admin_level") if p.get("admin_level") is not None else 99):
            if p.get("admin_level") in (0, 10) or pool is exact:
                return p["id"], p.get("display_name") or p["name"]
    return None, None


def flagship(sci, k):
    t = (get("taxa?per_page=1&rank=species&q=" + urllib.parse.quote(sci)).get("results") or [None])[0]
    if not t:
        return None
    full = (get("taxa/%d" % t["id"]).get("results") or [t])[0]
    ok = [p["photo"] for p in full.get("taxon_photos", []) if (p.get("photo") or {}).get("license_code") and (p["photo"].get("medium_url") or p["photo"].get("url"))]
    if not ok:
        return {"name": t.get("preferred_common_name") or t["name"], "sci": t["name"], "id": t["id"]}
    ph = ok[k % len(ok)]
    return {"name": t.get("preferred_common_name") or t["name"], "sci": t["name"], "id": t["id"],
            "photo": ph.get("medium_url") or ph["url"].replace("square", "medium"), "large": ph.get("large_url") or ph.get("medium_url"), "cr": clean(ph.get("attribution"))}


def main():
    out = {}
    for key, (pname, sci, k) in PLACES.items():
        if key in QUERY:
            q, shown = QUERY[key]; pid = q
        else:
            pid, shown = place_id(pname)
            if not pid and key in FALLBACK_PLACE:
                pid, shown = place_id(FALLBACK_PLACE[key])
            q = "place_id=%d" % pid if pid else None
            shown = (shown or "").split(",")[0]
        row = {"flag": flagship(sci, k)}
        if pid:
            r = get("observations/species_counts?%s&threatened=true&verifiable=true&taxon_id=1&per_page=12" % q)
            row.update(place=pid, place_name=shown, threatened=r.get("total_results", 0),
                       species=get("observations/species_counts?%s&verifiable=true&taxon_id=1&per_page=0" % q).get("total_results", 0), top=[])
            for x in r.get("results", []):
                t = x["taxon"]; ph = t.get("default_photo") or {}
                if ph.get("license_code") and (ph.get("medium_url") or ph.get("url")):
                    row["top"].append({"name": t.get("preferred_common_name") or t["name"], "n": x["count"], "photo": ph.get("medium_url") or ph["url"].replace("square", "medium"), "cr": clean(ph.get("attribution"))})
                if len(row["top"]) == 3:
                    break
        out[key] = row
        f = row["flag"] or {}
        print("  %-20s %-34s photo %-3s | place %-28s threatened %s" % (key, f.get("name", "?"), "yes" if f.get("photo") else "NO", (shown or "none")[:28], row.get("threatened", "-")))
    json.dump({"built": datetime.date.today().isoformat(), "countries": out}, open(DATA / "beyond.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print("beyond.json written:", len(out), "places")


if __name__ == "__main__":
    main()
