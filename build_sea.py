"""Data for the Sea page (sea.html): sea animals logged in Singapore's waters, and marine and coastal works.

  animals   public sightings of eight kinds of sea animal over the past three years (iNaturalist). Sightings whose
            location the observer or iNaturalist has hidden (most turtles, dugongs and other threatened animals) are
            counted but not mapped.
  works     projects whose public title describes reclamation, sea walls, jetties, dredging, port or other marine works,
            from the tender-radar project list. Shown without names.

Run by hand:

    python build_sea.py "<path to>/tender-radar/data/map_points.json"
"""
import datetime, json, os, re, sys, time, urllib.parse, urllib.request

SITE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(SITE, "assets", "data")
API = "https://api.inaturalist.org/v1/"
PLACE = 6734
# name on the page, scientific group asked for, colour family on the map (m = mammals and reptiles, f = fish, i = animals without a backbone)
KINDS = [("Dolphins and whales", "Cetacea", "m"), ("Dugong", "Dugong dugon", "m"), ("Sea turtles", "Chelonioidea", "m"), ("Otters", "Lutrinae", "m"),
         ("Sharks and rays", "Elasmobranchii", "f"), ("Seahorses and pipefish", "Syngnathidae", "f"),
         ("Horseshoe crabs", "Limulidae", "i"), ("Giant clams", "Tridacna", "i"), ("Hard corals", "Scleractinia", "i")]
MARINE = re.compile(r"reclamation|coastal protection|coastal works|sea ?wall|shore protection|breakwater|jetty|jetties|wharf|wharves|\\bberths?\\b|dredg|marine (?:works|structure|facilit)|\\bpier\\b|\\bport\\b|offshore|polder|ferry terminal|foreshore", re.I)   # not "marine" alone: Marine Parade is a road
NOT = re.compile(r"water reclamation|consultan|survey|maintenance|term contract|supply|software|system|catering|cleaning|security|transport services|study|audit", re.I)
KIND = {"land": "Land and reclamation", "water": "Water and drainage", "road": "Road", "rail": "Rail", "park": "Park and public space", "building": "Building", "housing": "Housing", "school": "School", "health": "Healthcare"}


def get(path):
    for wait in (0, 8, 30):
        time.sleep(1.1 + wait)
        try:
            with urllib.request.urlopen(urllib.request.Request(API + path, headers={"User-Agent": "Mozilla/5.0 (data snapshot script)", "Accept": "application/json"}), timeout=60) as r:
                return json.loads(r.read())
        except Exception as e:
            err = e
    raise SystemExit("iNaturalist did not answer: %s" % err)


def main(src):
    d1 = (datetime.date.today() - datetime.timedelta(days=3 * 365)).isoformat()
    kinds, pts = [], []
    for gi, (name, sci, fam) in enumerate(KINDS):
        t = get("taxa?q=%s&per_page=5" % urllib.parse.quote(sci))["results"]
        t = next((x for x in t if x["name"].lower() == sci.lower()), t[0] if t else None)
        if not t: print("  no taxon for", sci); kinds.append([name, fam, 0, 0, ""]); continue
        last, total, mapped, top = None, 0, 0, {}
        for _ in range(40):
            r = get("observations?place_id=%d&verifiable=true&taxon_id=%d&d1=%s&per_page=200&order_by=id&order=asc" % (PLACE, t["id"], d1) + ("&id_above=%s" % last if last else ""))
            res = r.get("results", [])
            if not res: break
            for o in res:
                last = o["id"]
                if re.search("river (sting)?ray", (o.get("taxon") or {}).get("preferred_common_name") or "", re.I): continue   # freshwater aquarium rays, not sea animals
                total += 1
                nm = (o.get("taxon") or {}).get("preferred_common_name") or (o.get("taxon") or {}).get("name") or name
                top[nm] = top.get(nm, 0) + 1
                if not o.get("location") or o.get("obscured") or o.get("geoprivacy"): continue
                lat, lng = map(float, o["location"].split(","))
                pts.append([round(lng, 4), round(lat, 4), gi, nm, (o.get("observed_on") or "")[:7]]); mapped += 1
        best = sorted(top.items(), key=lambda kv: -kv[1])[:2]
        kinds.append([name, fam, total, mapped, ", ".join(k for k, _ in best)])
        print("  %-24s total %5d | on the map %5d | %s" % (name, total, mapped, kinds[-1][4]), flush=True)

    raw = json.load(open(src, encoding="utf-8"))
    points = [v for v in raw.values() if isinstance(v, list) and v and isinstance(v[0], dict) and "lat" in v[0]][0]
    works, seen = [], set()
    for p in points:
        t = p.get("t", "")
        if not MARINE.search(t) or NOT.search(t) or p.get("lv") not in ("exact", "street"): continue
        try: lng, lat = float(p["lng"]), float(p["lat"])
        except Exception: continue
        key = (round(lng, 3), round(lat, 3))
        if key in seen: continue
        seen.add(key)
        m = MARINE.search(t).group(0).lower()
        what = ("Reclamation" if "reclam" in m or "polder" in m else "Dredging" if "dredg" in m else "Jetty, wharf or berth" if re.search("jett|whar|berth|pier|ferry", m) else
                "Sea wall or shore protection" if re.search("wall|shore|breakwater|coastal|foreshore|seafront", m) else "Port works" if "port" in m else "Island or marine works")
        works.append([round(lng, 5), round(lat, 5), what, "started" if p.get("s") == "now" else "planned", KIND.get(p.get("k"), "Building")])
    print("marine and coastal works:", len(works))
    json.dump({"built": datetime.date.today().isoformat(), "since": d1, "kinds": kinds, "pts": pts, "works": works},
              open(os.path.join(DATA, "sea.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))


if __name__ == "__main__":
    main(sys.argv[1])
