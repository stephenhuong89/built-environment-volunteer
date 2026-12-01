"""Cut Singapore into one-kilometre squares and count, for each, the kinds of wild bird, mammal, reptile and frog
recorded there on iNaturalist (research grade, not captive). Feeds square.html ("Own your square").

    python build_squares.py            # about 30 minutes at roughly one request a second; --fresh starts again

Writes assets/data/squares.json as it goes, so a stopped run still leaves a usable file.
Counts follow where people look as much as where animals live: a quiet square may simply be unvisited.
"""
import json, os, sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone, timedelta

API = "https://api.inaturalist.org/v1/observations/species_counts"
BASE = {"place_id": 6734, "quality_grade": "research", "captive": "false", "iconic_taxa": "Mammalia,Aves,Reptilia,Amphibia",
        "locale": "en", "preferred_place_id": 6734}
LAT0, LNG0, DLAT, DLNG, ROWS, COLS, BLOCK = 1.155, 103.600, 0.009044, 0.008986, 37, 51, 4
GROUPS = ["Mammalia", "Aves", "Reptilia", "Amphibia"]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "assets", "data", "squares.json")


def get(params, tries=10):
    """One read. A refusal (rate limit) or a passing fault waits longer each time; after ten tries the run stops,
    so a cell that could not be read is never mistaken for a cell with no animals. Run it again to carry on."""
    url = API + "?" + urllib.parse.urlencode({**BASE, **params})
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "wild-neighbours-squares/1.0", "Accept": "application/json"})
            with urllib.request.urlopen(req, timeout=40) as r:
                return json.load(r)
        except Exception:
            time.sleep(min(90, 8 * (i + 1)))
    raise RuntimeError("iNaturalist is not answering; run again later to carry on")


def box(r, c, nr=1, nc=1):
    return {"swlat": round(LAT0 + r * DLAT, 6), "swlng": round(LNG0 + c * DLNG, 6),
            "nelat": round(LAT0 + (r + nr) * DLAT, 6), "nelng": round(LNG0 + (c + nc) * DLNG, 6)}


def save(rows, done):
    sg = datetime.now(timezone(timedelta(hours=8)))
    d = {"built": sg.strftime("%d %B %Y").lstrip("0"), "complete": done, "lat0": LAT0, "lng0": LNG0, "dlat": DLAT, "dlng": DLNG,
         "rows": ROWS, "cols": COLS, "groups": ["mammals", "birds", "reptiles", "frogs"],
         "note": "row, column, kinds, sightings, [mammals, birds, reptiles, frogs], three most-recorded animals", "cells": rows}
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(d, f, ensure_ascii=False, separators=(",", ":"))


def main():
    """Reads every cell in order. A stopped run picks up where it left off (assets/data/_squares_progress.json)."""
    prog = os.path.join(os.path.dirname(OUT), "_squares_progress.json")
    cells = [(r, c) for r in range(ROWS) for c in range(COLS)]
    start, rows = 0, []
    if os.path.exists(prog) and "--fresh" not in sys.argv:
        p = json.load(open(prog, encoding="utf-8")); start, rows = p["next"], p["rows"]
        print("resuming at", start, "of", len(cells), flush=True)
    def read(rc):
        r, c = rc
        d = get({**box(r, c), "per_page": 500})
        time.sleep(1.0)                              # two readers, about two seconds a turn each: 60 requests a minute
        if not d.get("total_results"):
            return None
        res = d["results"]
        g = [sum(1 for x in res if (x["taxon"].get("iconic_taxon_name") == k)) for k in GROUPS]
        top = [x["taxon"].get("preferred_common_name") or x["taxon"]["name"] for x in res[:3]]
        return [r, c, d["total_results"], sum(x["count"] for x in res), g, top]
    with ThreadPoolExecutor(2) as pool:           # two at a time: about one request a second in all
        for n in range(start, len(cells), 30):
            rows += [x for x in pool.map(read, cells[n:n + 30]) if x]
            done = min(n + 30, len(cells))
            save(rows, False); json.dump({"next": done, "rows": rows}, open(prog, "w", encoding="utf-8"))
            print(done, "of", len(cells), "·", len(rows), "squares", flush=True)
    save(rows, True)
    if os.path.exists(prog): os.remove(prog)
    print("done:", len(rows), "squares")


if __name__ == "__main__":
    main()
