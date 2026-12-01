"""Catalogue for the print room (shop.html): real photographs of wild animals in Singapore that may lawfully be shared and sold.

A photo qualifies only if all of these hold:
  - it is on iNaturalist as a sighting in Singapore, marked wild (not captive), and not taken at a zoo or bird park;
  - the species has been confirmed by other naturalists ("research grade"), which is the proof that it is a real sighting;
  - the photographer has released it under CC0 or CC BY, the two licences that allow commercial use (CC BY needs credit);
  - the original is at least 1,600 pixels wide.
The most favourited come first, one photo per species, thirty in all. Runs in the daily refresh.

    python build_shop.py
"""
import datetime, json, os, re, time, urllib.request

SITE = os.path.dirname(os.path.abspath(__file__))
API = "https://api.inaturalist.org/v1/"
PLACE, WANT = 6734, 30
ZOO = re.compile(r"zoo|bird park|bird paradise|river wonders|night safari|safari|mandai wildlife|aquarium|s\.e\.a\.|jurong bird", re.I)
LIC = {"cc0": "CC0, no rights reserved", "cc-by": "CC BY 4.0"}
# photographers who asked to be left out, whatever their licence says (assets/optout.js, shared with the page)
_m = re.search(r"BEV_OPTOUT\s*=\s*(\[.*?\])", open(os.path.join(SITE, "assets", "optout.js"), encoding="utf-8").read(), re.S)
OPTOUT = set(json.loads(_m.group(1).replace("'", '"'))) if _m else set()


def get(path):
    for wait in (0, 8, 30):
        time.sleep(1.1 + wait)
        try:
            with urllib.request.urlopen(urllib.request.Request(API + path, headers={"User-Agent": "Mozilla/5.0 (data snapshot script)", "Accept": "application/json"}), timeout=60) as r:
                return json.loads(r.read())
        except Exception as e:
            err = e
    raise SystemExit("iNaturalist did not answer: %s" % err)


def main():
    out, seen = [], set()
    for page in range(1, 6):
        r = get("observations?place_id=%d&quality_grade=research&captive=false&photo_license=cc0,cc-by&iconic_taxa=Mammalia,Aves,Reptilia,Amphibia&order_by=votes&order=desc&per_page=200&page=%d" % (PLACE, page))
        for o in r.get("results", []):
            t, p = o.get("taxon") or {}, (o.get("photos") or [None])[0]
            name = t.get("preferred_common_name") or t.get("name") or ""
            if not p or p.get("license_code") not in LIC or t.get("rank_level", 99) > 10: continue
            if "domestic" in name.lower() or ZOO.search(o.get("place_guess") or "") or t.get("id") in seen or (o.get("user") or {}).get("login") in OPTOUT: continue
            dim = p.get("original_dimensions") or {}
            if (dim.get("width") or 0) < 1600: continue
            seen.add(t["id"])
            u = o.get("user") or {}
            cs = (t.get("conservation_status") or {}).get("status_name") or ""
            base = p["url"].rsplit("/", 1)[0] + "/"; ext = p["url"].rsplit(".", 1)[1]
            out.append({"id": o["id"], "name": name, "sci": t.get("name"), "g": (t.get("iconic_taxon_name") or "")[:3], "status": cs,
                        "date": o.get("observed_on"), "place": "" if o.get("obscured") else (o.get("place_guess") or "")[:60], "hidden": 1 if o.get("obscured") else 0,
                        "by": u.get("name") or u.get("login"), "login": u.get("login"), "lic": p["license_code"], "agree": o.get("num_identification_agreements") or 0,
                        "faves": o.get("faves_count") or 0, "w": dim.get("width"), "h": dim.get("height"),
                        "img": base + "medium." + ext, "large": base + "large." + ext, "orig": base + "original." + ext})
            if len(out) >= WANT: break
        if len(out) >= WANT or not r.get("results"): break
    json.dump({"built": datetime.date.today().isoformat(), "pool": r.get("total_results"), "items": out},
              open(os.path.join(SITE, "assets", "data", "shop.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print("print room:", len(out), "photographs from a pool of", r.get("total_results"))
    for x in out[:8]: print("  %-30s %-22s %s  %dx%d  agreed by %d" % (x["name"][:30], (x["by"] or "")[:22], x["lic"], x["w"], x["h"], x["agree"]))


if __name__ == "__main__":
    main()
