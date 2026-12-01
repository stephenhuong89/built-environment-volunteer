"""Data for the election page (election.html): Singapore's Wild Neighbour of the Year.

  candidates   twelve native animals. Ten are the natives most often among the three most-logged animals beside a building
               project (from assets/data/sites.json); the otter and the pangolin are added because their locations are hidden
               and they cannot be counted that way. Each gets an openly licensed (CC0 or CC BY), verified photograph.
  teams        firms backing an animal, from election_teams.json (edited by hand: name, animal, Giving.sg page).
  totals       each team's Giving.sg page is opened in a headless browser and its public "raised" figure and donor count read.
               Giving.sg has no open data feed for this, so the page itself is read, once a day. Needs the playwright package;
               without it the previous totals are kept.

    python build_election.py
"""
import datetime, json, os, re, time, urllib.parse, urllib.request

SITE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(SITE, "assets", "data")
API = "https://api.inaturalist.org/v1/"
PLACE = 6734
REFERENCE = "https://www.giving.sg/donate/campaign/together-for-wildlife-acres-wildlife-sanctuary-expansion"   # ACRES' own closed campaign: proves the reader works
ZOO = re.compile(r"zoo|bird park|bird paradise|river wonders|night safari|safari|mandai wildlife|aquarium", re.I)
# key, name on the page, scientific name, name used in sites.json, slogan (CVC's wording)
CANDIDATES = [
    ("squirrel", "Plantain Squirrel", "Callosciurus notatus", "Plantain Squirrel", "The original scaffolder."),
    ("monitor", "Malayan Water Monitor", "Varanus salvator", "Indomalayan Water Monitor", "Every drain is my constituency."),
    ("toad", "Asian Common Toad", "Duttaphrynus melanostictus", "Asian Common Toad", "I work the night shift too."),
    ("clouded", "Clouded Monitor", "Varanus nebulosus", "Clouded Monitor", "I was climbing before you had a harness."),
    ("bat", "Lesser Short-nosed Fruit Bat", "Cynopterus brachyotis", "Lesser Short-nosed Fruit Bat", "I replant your forest while you sleep."),
    ("colugo", "Sunda Colugo", "Galeopterus variegatus", "Sunda Colugo", "Leave me a tree and I will glide."),
    ("draco", "Common Gliding Lizard", "Draco sumatranus", "Common Gliding Lizard", "Small. Winged. Underestimated."),
    ("civet", "Common Palm Civet", "Paradoxurus musangus", "Southern Palm Civet", "Your roof was my forest."),
    ("viper", "Wagler's Pit Viper", "Tropidolaemus wagleri", "Wagler's Pit Viper", "I do not move. Please look up."),
    ("python", "Reticulated Python", "Malayopython reticulatus", "Reticulated Python", "Free rat control. No contract needed."),
    ("otter", "Smooth-coated Otter", "Lutrogale perspicillata", "", "One family. Every canal."),
    ("pangolin", "Sunda Pangolin", "Manis javanica", "", "No scales left behind."),
]


def get(path):
    for wait in (0, 8, 30):
        time.sleep(1.1 + wait)
        try:
            with urllib.request.urlopen(urllib.request.Request(API + path, headers={"User-Agent": "Mozilla/5.0 (data snapshot script)", "Accept": "application/json"}), timeout=60) as r:
                return json.loads(r.read())
        except Exception as e:
            err = e
    raise SystemExit("iNaturalist did not answer: %s" % err)


def optout():
    m = re.search(r"BEV_OPTOUT\s*=\s*(\[.*?\])", open(os.path.join(SITE, "assets", "optout.js"), encoding="utf-8").read(), re.S)
    return set(json.loads(m.group(1).replace("'", '"'))) if m else set()


def candidates():
    sites = json.load(open(os.path.join(DATA, "sites.json"), encoding="utf-8"))
    beside = {}
    for s in sites["pts"]:
        for i in (s[6] or []): beside[sites["species"][i]] = beside.get(sites["species"][i], 0) + 1
    out, skip, d1 = [], optout(), (datetime.date.today() - datetime.timedelta(days=365)).isoformat()
    for key, name, sci, site_name, slogan in CANDIDATES:
        t = get("taxa?q=%s&per_page=5" % urllib.parse.quote(sci))["results"]
        t = next((x for x in t if x["name"].lower() == sci.lower()), t[0] if t else None)
        if not t: print("  no taxon for", sci); continue
        q = "place_id=%d&taxon_id=%d&captive=false" % (PLACE, t["id"])
        year = get("observations?%s&verifiable=true&d1=%s&per_page=0" % (q, d1))["total_results"]
        ph = None
        for o in get("observations?%s&quality_grade=research&photo_license=cc0,cc-by&order_by=votes&order=desc&per_page=30" % q).get("results", []):
            p, u = (o.get("photos") or [None])[0], o.get("user") or {}
            dim = (p or {}).get("original_dimensions") or {}
            if not p or p.get("license_code") not in ("cc0", "cc-by") or (dim.get("width") or 0) < 1400 or ZOO.search(o.get("place_guess") or "") or u.get("login") in skip: continue
            base, ext = p["url"].rsplit("/", 1)[0] + "/", p["url"].rsplit(".", 1)[1]
            ph = {"id": o["id"], "by": u.get("name") or u.get("login"), "lic": p["license_code"], "img": base + "medium." + ext, "large": base + "large." + ext, "orig": base + "original." + ext,
                  "date": o.get("observed_on"), "agree": o.get("num_identification_agreements") or 0}
            break
        cs = (t.get("conservation_status") or {}).get("status_name") or ""
        out.append({"key": key, "name": name, "sci": t["name"], "tid": t["id"], "slogan": slogan, "beside": beside.get(site_name, 0) if site_name else None, "year": year, "status": cs, "photo": ph})
        print("  %-30s beside %-5s | %5d sightings a year | photo %s" % (name, out[-1]["beside"], year, "yes" if ph else "NO"), flush=True)
    return out


def read_totals(urls):
    """Open each Giving.sg page and read its public total. Returns {url: {raised, goal, donors, ended}}; empty if playwright is missing."""
    try:
        from playwright.sync_api import sync_playwright
    except Exception:
        print("  playwright is not installed: totals kept as they were"); return {}
    out = {}
    with sync_playwright() as pw:
        b = pw.chromium.launch(); page = b.new_page()
        for u in urls:
            try:
                page.goto(u, wait_until="domcontentloaded", timeout=60000)
                page.wait_for_function("document.body && /raised of/i.test(document.body.innerText)", timeout=45000)
                t = page.inner_text("body")
                m = re.search(r"\$\s*([\d,]+(?:\.\d+)?)\s*raised of\s*\$\s*([\d,]+(?:\.\d+)?)", t, re.I)
                dn = re.search(r"([\d,]+)\s*donors?", t, re.I)
                if m: out[u] = {"raised": float(m.group(1).replace(",", "")), "goal": float(m.group(2).replace(",", "")), "donors": int(dn.group(1).replace(",", "")) if dn else None, "ended": bool(re.search(r"campaign has ended", t, re.I))}
                print("  read", u.rsplit("/", 1)[-1][:50], out.get(u), flush=True)
            except Exception as e:
                print("  could not read", u, str(e)[:80])
            time.sleep(2)
        b.close()
    return out


def main():
    f = os.path.join(DATA, "election.json")
    old = json.load(open(f, encoding="utf-8")) if os.path.exists(f) else {}
    teams = json.load(open(os.path.join(SITE, "election_teams.json"), encoding="utf-8")).get("teams", [])
    cands = candidates()
    seen = {t.get("url"): t for t in old.get("teams", [])}
    got = read_totals([REFERENCE] + [t["url"] for t in teams if t.get("url")])
    today = datetime.date.today().isoformat()
    rows = []
    for t in teams:
        prev = seen.get(t.get("url"), {})
        g = got.get(t.get("url"))
        rows.append({"team": t["team"], "animal": t["animal"], "url": t.get("url", ""), "raised": g["raised"] if g else prev.get("raised", 0), "donors": g["donors"] if g else prev.get("donors"),
                     "read": today if g else prev.get("read", "")})
    ref = got.get(REFERENCE) or (old.get("reference") or {})
    if got.get(REFERENCE): ref = dict(ref, read=today, url=REFERENCE)
    json.dump({"built": today, "candidates": cands, "teams": rows, "reference": ref}, open(f, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print("election: %d candidates, %d teams, reference %s" % (len(cands), len(rows), ref))


if __name__ == "__main__":
    main()
