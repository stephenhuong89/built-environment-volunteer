"""A week-ahead wildlife forecast for every building project, and a public scorecard that marks it.

    python build_forecast.py full   # two years of sightings: tune the method, test it on weeks it never saw, name the sites.
                                    # Takes about five minutes. Run by hand, monthly.
    python build_forecast.py        # daily (GitHub Action): mark forecasts whose week has closed, and issue a new
                                    # forecast every seventh day. A few requests on most days, about a hundred on issue day.

WHAT IS FORECAST. For each project in sites.json: the chance that at least one mammal, reptile or amphibian is LOGGED on
iNaturalist within 500 m during the seven days after the forecast is issued. It is a forecast of records, not of animals:
sightings follow where people look, and threatened species are missing because their locations are hidden at source.

HOW IT IS KEPT HONEST.
  - A forecast only uses sightings that had been uploaded before it was issued (the back-test obeys this too).
  - The blend weight is tuned on the older half of the test weeks and the published scores come from the newer half only.
  - A week is marked when it closes (provisional) and again seven days later (final), because people upload late.
  - Nothing already issued is ever recomputed: the ledger in forecast.json is append-only.
"""
import collections, datetime, json, math, re, sys, time, urllib.request, zlib
from pathlib import Path

DATA = Path(__file__).parent / "assets" / "data"
OUT = DATA / "forecast.json"
# the v2 endpoint with a field list: the same records, a fiftieth of the download
API = "https://api.inaturalist.org/v2/observations?place_id=6734&verifiable=true&iconic_taxa=Mammalia,Reptilia,Amphibia&per_page=200&order_by=id&order=asc&fields=(id:!t,observed_on:!t,created_at:!t,location:!t,obscured:!t,place_guess:!t)"
UA = {"User-Agent": "Mozilla/5.0 (data snapshot script)", "Accept": "application/json"}
RADIUS, CELL, WEEKS, GRACE = 500, 0.005, 52, 7
# the US intelligence community's words of estimative probability (ICD 203): label, lower bound, upper bound
BANDS = [["Almost no chance", 0, .05], ["Very unlikely", .05, .20], ["Unlikely", .20, .45], ["Roughly even chance", .45, .55],
         ["Likely", .55, .80], ["Very likely", .80, .95], ["Almost certain", .95, 1.01]]
SGT = datetime.timezone(datetime.timedelta(hours=8))


def band(p):
    for i, b in enumerate(BANDS):
        if b[1] <= p < b[2]:
            return i
    return len(BANDS) - 1


def get(url):
    for attempt in range(5):
        try:
            time.sleep(1.0)
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                return json.loads(r.read())
        except Exception:
            if attempt == 4:
                raise
            time.sleep(10)


def pull(d1, d2):
    """Every placed, unobscured sighting observed from d1 to d2: (observed day, uploaded day, lng, lat, place)."""
    q = API + "&d1=%s&d2=%s" % (d1.isoformat(), d2.isoformat())
    total = get(q.replace("per_page=200", "per_page=0"))["total_results"]
    print("sightings to read:", total, "from", d1, "to", d2, flush=True)
    out, last, seen = [], None, 0
    cache = Path(__file__).parent / "_work" / ("_pull_%s_%s.json" % (d1, d2))        # a long pull can be resumed (local runs only)
    if cache.exists():
        c = json.load(open(cache)); out, last, seen = [tuple(r) for r in c["out"]], c["last"], c["seen"]
        print("  resuming at", seen, flush=True)
    while True:
        if seen and seen % 2000 == 0 and cache.parent.exists():
            json.dump({"out": out, "last": last, "seen": seen}, open(cache, "w"))
        res = get(q + (f"&id_above={last}" if last else "")).get("results", [])
        if not res:
            break
        for o in res:
            last = o["id"]; seen += 1
            if o.get("obscured") or not o.get("location") or not o.get("observed_on") or not o.get("created_at"):
                continue
            y, x = map(float, o["location"].split(","))
            try:
                od = datetime.date.fromisoformat(o["observed_on"]).toordinal()
                cd = datetime.datetime.fromisoformat(o["created_at"]).astimezone(SGT).date().toordinal()
            except ValueError:
                continue
            out.append((od, max(cd, od), x, y, (o.get("place_guess") or "")[:60]))
        if seen % 4000 < 200:
            print("  read", seen, "of", total, flush=True)
    return out


def events(pts, obs):
    """For each project, the (observed day, uploaded day) of every sighting within 500 m."""
    grid = collections.defaultdict(list)
    for i, p in enumerate(pts):
        grid[(int(p[1] / CELL), int(p[0] / CELL))].append(i)
    ev, k = [[] for _ in pts], 111320 * math.cos(math.radians(1.35))
    for od, cd, x, y, _ in obs:
        cy, cx = int(y / CELL), int(x / CELL)
        for gy in (cy - 1, cy, cy + 1):
            for gx in (cx - 1, cx, cx + 1):
                for i in grid.get((gy, gx), ()):
                    p = pts[i]
                    if math.hypot((y - p[1]) * 110574, (x - p[0]) * k) <= RADIUS:
                        ev[i].append((od, cd))
    return ev


def feats(e, issue):
    """What was knowable on the morning of `issue`: of the 52 weeks ending the day before, how many had a sighting;
    the same for the last 8; and the raw count. Only sightings uploaded before the issue day count."""
    last = issue - 1
    wk, n = set(), 0
    for od, cd in e:
        if od <= last and cd <= last:
            w = (last - od) // 7
            if w < WEEKS:
                wk.add(w); n += 1
    return len(wk), sum(1 for w in wk if w < 8), n, (0 in wk)


def outcome(e, issue, known_by):
    return any(issue + 1 <= od <= issue + 7 and cd <= known_by for od, cd in e)


def prob(method, h52, h8):
    w = method["w"]
    p = w * (h8 + .25) / 8.5 + (1 - w) * (h52 + .5) / 53
    return min(.99, max(.01, p))


def brier(ps, ys):
    return sum((p - y) ** 2 for p, y in zip(ps, ys)) / len(ps)


def sig(pts):
    return "%d:%08x" % (len(pts), zlib.crc32(json.dumps([[p[0], p[1]] for p in pts]).encode()))


def name_sites(pts, obs):
    """An anonymous label for each project: the nearest place name that sightings themselves carry (as the radar does)."""
    grid = collections.defaultdict(list)
    k = 111320 * math.cos(math.radians(1.35))
    for od, cd, x, y, pl in obs:
        nm = re.sub(r",?\s*(Singapore|SG)\b.*$", "", pl, flags=re.I).strip()
        nm = re.sub(r"\s+\d{6}$", "", nm).split(",")[0].strip()
        nm = re.sub(r"^(Bef|Aft|Opp|Blk \d+\w?)\s+", "", nm)
        if 4 < len(nm) < 34 and not re.match(r"^(east|west|north|south|central|north[- ]?east|central region|\d+)$", nm, re.I) and not re.search(r"\d{4,}", nm):
            grid[(int(y / 0.01), int(x / 0.01))].append((x, y, nm))
    vocab, near = {}, []
    for p in pts:
        cy, cx, best, name = int(p[1] / 0.01), int(p[0] / 0.01), 1500, ""
        for gy in (cy - 1, cy, cy + 1):
            for gx in (cx - 1, cx, cx + 1):
                for x, y, nm in grid.get((gy, gx), ()):
                    d = math.hypot((y - p[1]) * 110574, (x - p[0]) * k)
                    if d < best:
                        best, name = d, nm
        near.append(vocab.setdefault(name, len(vocab)) if name else -1)
    return list(vocab), near


def mark(entry, ev, today):
    """Mark an issued forecast against what was logged. Provisional when its week closes, final seven days later."""
    issue = datetime.date.fromisoformat(entry["issued"]).toordinal()
    if today <= issue + 7:
        return
    ps = [v / 100 for v in entry["p"]]
    ys = [1 if outcome(e, issue, today - 1) else 0 for e in ev]
    by = [[0, 0] for _ in BANDS]
    for p, y in zip(ps, ys):
        b = by[band(p)]; b[0] += 1; b[1] += y
    entry.update({"state": "final" if today >= issue + 7 + GRACE + 1 else "provisional", "marked": datetime.date.fromordinal(today).isoformat(),
                  "by": by, "hits": sum(ys), "brier": round(brier(ps, ys), 4), "brier_flat": round(brier([sum(ys) / len(ys)] * len(ys), ys), 4)})
    if entry["state"] == "final":
        entry.pop("p", None)          # the marks are kept; the per-site numbers are no longer needed


def issue_forecast(method, ev, today, pts):
    ps = []
    for e in ev:
        h52, h8, n, _ = feats(e, today)
        ps.append(round(prob(method, h52, h8) * 100))
    return {"issued": datetime.date.fromordinal(today).isoformat(), "from": datetime.date.fromordinal(today + 1).isoformat(),
            "to": datetime.date.fromordinal(today + 7).isoformat(), "state": "open", "sig": sig(pts), "n": len(pts), "p": ps}


def full(pts, today):
    S = today - 8 - 7 * 2 * WEEKS            # two years of whole weeks, ending eight days ago so the last week has had its late uploads
    obs = pull(datetime.date.fromordinal(S - 2), datetime.date.fromordinal(today))
    ev = events(pts, obs)
    issues = [S + 7 * (WEEKS + t) - 1 for t in range(WEEKS)]          # 52 weekly issue days, each with a full year behind it
    rows = []                                                         # (test week, h52, h8, n52, last week hit, outcome)
    for t, I in enumerate(issues):
        for e in ev:
            h52, h8, n, l1 = feats(e, I)
            rows.append((t, h52, h8, n, l1, 1 if outcome(e, I, I + 7 + GRACE) else 0))
    tune, test = [r for r in rows if r[0] < WEEKS // 2], [r for r in rows if r[0] >= WEEKS // 2]
    grid = [0, .1, .2, .3, .4, .5, .6, .7]
    scores = {w: brier([prob({"w": w}, r[1], r[2]) for r in tune], [r[5] for r in tune]) for w in grid}
    w = min(scores, key=scores.get)
    method = {"name": "blend", "w": w, "tuned": {str(k): round(v, 5) for k, v in scores.items()}}
    ys = [r[5] for r in test]
    ps = [prob(method, r[1], r[2]) for r in test]
    base = sum(r[5] for r in tune) / len(tune)                        # the flat guess: the same chance for every site
    hit1 = [r[5] for r in tune if r[4]]; miss1 = [r[5] for r in tune if not r[4]]
    pers = (sum(hit1) / max(1, len(hit1)), sum(miss1) / max(1, len(miss1)))   # "same as last week"
    B = {"model": brier(ps, ys), "flat": brier([base] * len(ys), ys), "persist": brier([pers[0] if r[4] else pers[1] for r in test], ys),
         "poisson": brier([1 - math.exp(-r[3] / 52) for r in test], ys), "year_only": brier([prob({"w": 0}, r[1], r[2]) for r in test], ys)}
    cal = [[0, 0, 0.0] for _ in BANDS]
    for p, y in zip(ps, ys):
        c = cal[band(p)]; c[0] += 1; c[1] += y; c[2] += p
    # the old map figure (Poisson from the yearly count), marked the same way, to show why the method changed
    calp = [[0, 0, 0.0] for _ in BANDS]
    for r in test:
        p = 1 - math.exp(-r[3] / 52); c = calp[band(p)]; c[0] += 1; c[1] += r[5]; c[2] += p
    # the 20 sites named each week: how many logged an animal, against 20 picked blind
    top = []
    for t in range(WEEKS // 2, WEEKS):
        wk = sorted(((prob(method, r[1], r[2]), r[5]) for r in test if r[0] == t), reverse=True)
        top.append([sum(y for _, y in wk[:20]), round(20 * sum(y for _, y in wk) / len(wk), 2)])
    d = lambda o: datetime.date.fromordinal(o).isoformat()
    back = {"weeks": WEEKS // 2, "from": d(issues[WEEKS // 2] + 1), "to": d(issues[-1] + 7), "tuned_from": d(issues[0] + 1), "tuned_to": d(issues[WEEKS // 2 - 1] + 7),
            "n": len(test), "rate": round(sum(ys) / len(ys), 4), "brier": {k: round(v, 4) for k, v in B.items()},
            "cal": [[c[0], c[1], round(c[2] / c[0], 4) if c[0] else None] for c in cal],
            "cal_poisson": [[c[0], c[1], round(c[2] / c[0], 4) if c[0] else None] for c in calp], "top20": top}
    print("blend weight on the last 8 weeks:", w, "| tune scores:", method["tuned"])
    print("test weeks %s to %s, %d forecasts, base rate %.3f" % (back["from"], back["to"], len(test), back["rate"]))
    print("Brier:", back["brier"])
    for b, c, cp in zip(BANDS, back["cal"], back["cal_poisson"]):
        print("  %-20s said %s n=%6d happened %s   | old Poisson: n=%6d happened %s" % (b[0], c[2], c[0], round(c[1] / c[0], 3) if c[0] else "-", cp[0], round(cp[1] / cp[0], 3) if cp[0] else "-"))
    print("top 20 named each week: mean hits %.1f, blind pick %.1f" % (sum(t[0] for t in top) / len(top), sum(t[1] for t in top) / len(top)))
    names, near = name_sites(pts, obs)
    return method, back, names, near, ev


def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else ""
    pts = json.load(open(DATA / "sites.json", encoding="utf-8"))["pts"]
    now = datetime.datetime.now(SGT)
    today = now.date().toordinal()
    doc = json.load(open(OUT, encoding="utf-8")) if OUT.exists() else {}
    ledger = doc.get("ledger", [])
    if mode == "full":
        method, back, names, near, ev = full(pts, today)
        doc.update({"method": method, "back": back, "names": names, "near": near, "bands": BANDS})
    else:
        if not doc.get("method"):
            sys.exit("run `python build_forecast.py full` once first")
        live = [e for e in ledger if e.get("state") != "final" and e.get("sig") == sig(pts)]
        due = not ledger or today >= datetime.date.fromisoformat(ledger[-1]["issued"]).toordinal() + 7
        if not due and not any(today > datetime.date.fromisoformat(e["issued"]).toordinal() + 7 for e in live):
            print("nothing to mark or issue today"); return
        start = today - 7 * WEEKS - 2 if due else min(datetime.date.fromisoformat(e["issued"]).toordinal() for e in live)
        ev = events(pts, pull(datetime.date.fromordinal(start), datetime.date.fromordinal(today)))
    for e in ledger:
        if e.get("state") != "final":
            if e.get("sig") != sig(pts):
                e.update({"state": "void", "note": "the list of projects changed before this week could be marked"}); e.pop("p", None)
            else:
                mark(e, ev, today)
    if not ledger or today >= datetime.date.fromisoformat(ledger[-1]["issued"]).toordinal() + 7:
        ledger.append(issue_forecast(doc["method"], ev, today, pts))
        print("issued", ledger[-1]["issued"], "for", ledger[-1]["from"], "to", ledger[-1]["to"])
    doc.update({"built": now.strftime("%Y-%m-%dT%H:%M+08:00"), "ledger": ledger[-60:]})
    json.dump(doc, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print("forecast.json", OUT.stat().st_size // 1024, "KB | ledger entries:", len(ledger))


if __name__ == "__main__":
    main()
