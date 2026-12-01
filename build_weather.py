"""Does rain change what gets logged? Run by hand, a few times a year: python build_weather.py (about ten minutes).
Writes assets/data/weather.json, which the homepage weather strip reads.
  A. day by day, two years: records per day (frogs, snakes, all reptiles, mammals) on dry, wet and heavy-rain days,
     compared inside the same month and the same weekday/weekend so season and weekends do not fake an effect.
  B. week by week: does knowing the week's rain lower the forecast's error on weeks it has not seen?
Rain: Meteorological Service Singapore daily records, six stations, island mean. Run from the site folder."""
import csv, datetime, io, json, math, os, random, sys, time, urllib.request
sys.path.insert(0, os.getcwd())
import build_forecast as bf

ST = {"S24": "Changi", "S109": "Ang Mo Kio", "S50": "Clementi", "S104": "Admiralty", "S44": "Jurong West", "S111": "Newton"}
RAIN = "_work/rain_daily.json"
random.seed(7)


def rain_daily(d1, d2):
    if os.path.exists(RAIN):
        return json.load(open(RAIN))
    out = {}
    y, m = d1.year, d1.month
    while (y, m) <= (d2.year, d2.month):
        for code in ST:
            u = "https://www.weather.gov.sg/files/dailydata/DAILYDATA_%s_%d%02d.csv" % (code, y, m)
            try:
                time.sleep(.35)
                raw = urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0 (data snapshot script)"}), timeout=40).read().decode("latin1")
            except Exception as e:
                print("  no file", code, y, m, str(e)[:40]); continue
            for row in list(csv.reader(io.StringIO(raw)))[1:]:
                try:
                    k = "%04d-%02d-%02d" % (int(row[1]), int(row[2]), int(row[3])); v = float(row[4])
                except (ValueError, IndexError):
                    continue
                out.setdefault(k, []).append(v)
        m += 1
        if m == 13: y, m = y + 1, 1
    out = {k: [round(sum(v) / len(v), 2), len(v), round(max(v), 1)] for k, v in sorted(out.items())}
    json.dump(out, open(RAIN, "w"))
    return out


def hist(extra, d1, d2):
    u = "https://api.inaturalist.org/v1/observations/histogram?place_id=6734&verifiable=true&date_field=observed&interval=day&d1=%s&d2=%s&%s" % (d1, d2, extra)
    return bf.get(u)["results"]["day"]


def klass(mm):
    return 0 if mm < 1 else (1 if mm < 20 else 2)


def ratio(counts, rain, days, lag=0):
    """Records per day on wet and heavy days over dry days, inside the same month and weekday/weekend."""
    strata = {}
    for d in days:
        r = rain.get((d - datetime.timedelta(days=lag)).isoformat())
        if not r: continue
        strata.setdefault((d.year, d.month, d.weekday() >= 5), []).append((klass(r[0]), counts.get(d.isoformat(), 0)))
    def est(st):
        o = [0, 0, 0]; e = [0, 0, 0]
        for rows in st:
            dry = [c for k, c in rows if k == 0]
            if len(dry) < 2: continue
            mu = sum(dry) / len(dry)
            for k in (1, 2):
                xs = [c for kk, c in rows if kk == k]
                o[k] += sum(xs); e[k] += mu * len(xs)
        return [o[k] / e[k] if e[k] else None for k in (1, 2)]
    vals = list(strata.values()); point = est(vals); boot = [[], []]
    for _ in range(400):
        b = est([[random.choice(rows) for _ in rows] for rows in vals])
        for k in (0, 1):
            if b[k] is not None: boot[k].append(b[k])
    ci = [(sorted(x)[int(.025 * len(x))], sorted(x)[int(.975 * len(x))]) if x else (None, None) for x in boot]
    n = [sum(1 for rows in vals for k, _ in rows if k == j) for j in (0, 1, 2)]
    return point, ci, n


def main():
    today = datetime.datetime.now(bf.SGT).date()
    S = today.toordinal() - 8 - 7 * 2 * bf.WEEKS
    d1, d2 = datetime.date.fromordinal(S - 2), today
    rain = rain_daily(d1, d2)
    last = max(rain); print("rain days:", len(rain), "from", min(rain), "to", last, "| stations per day:", sorted(set(v[1] for v in rain.values())))
    days = [datetime.date.fromordinal(o) for o in range(S, datetime.date.fromisoformat(last).toordinal() + 1)]
    ks = [klass(rain[d.isoformat()][0]) for d in days if d.isoformat() in rain]
    print("dry / wet / heavy days:", ks.count(0), ks.count(1), ks.count(2))
    out = {"rain_from": min(rain), "rain_to": last, "stations": list(ST.values()), "days": [ks.count(0), ks.count(1), ks.count(2)], "groups": []}
    for name, q in [("Frogs and toads", "iconic_taxa=Amphibia"), ("Snakes", "taxon_id=85553"), ("All reptiles", "iconic_taxa=Reptilia"), ("Mammals", "iconic_taxa=Mammalia"), ("Birds", "iconic_taxa=Aves")]:
        h = hist(q, d1, d2)
        for lag, lab in ((0, "same day"), (1, "day after")):
            p, ci, n = ratio(h, rain, days, lag)
            print("  %-16s %-9s wet x%.2f (%.2f-%.2f)  heavy x%.2f (%.2f-%.2f)   total %d" % (name, lab, p[0], ci[0][0], ci[0][1], p[1], ci[1][0], ci[1][1], sum(h.values())))
            out["groups"].append({"name": name, "lag": lag, "wet": [round(p[0], 3), round(ci[0][0], 3), round(ci[0][1], 3)], "heavy": [round(p[1], 3), round(ci[1][0], 3), round(ci[1][1], 3)], "total": sum(h.values())})

    # B. the weekly forecast, with and without the week's rain
    pts = json.load(open("assets/data/sites.json", encoding="utf-8"))["pts"]
    method = json.load(open("assets/data/forecast.json", encoding="utf-8"))["method"]
    obs = bf.pull(d1, d2); ev = bf.events(pts, obs)
    issues = [S + 7 * (bf.WEEKS + t) - 1 for t in range(bf.WEEKS)]
    def wk(I, a, b):
        v = [rain.get(datetime.date.fromordinal(o).isoformat(), [None])[0] for o in range(I + a, I + b + 1)]
        v = [x for x in v if x is not None]
        return sum(v) / len(v) * 7 if len(v) >= 5 else None
    rows = []
    for t, I in enumerate(issues):
        r_now, r_prev = wk(I, 1, 7), wk(I, -7, -1)
        if r_now is None or r_prev is None: continue
        for e in ev:
            h52, h8, n, l1 = bf.feats(e, I)
            rows.append((t, bf.prob(method, h52, h8), 1 if bf.outcome(e, I, I + 7 + bf.GRACE) else 0, r_now, r_prev))
    tune, test = [r for r in rows if r[0] < 26], [r for r in rows if r[0] >= 26]
    def fit(col):
        mu = sum(r[col] for r in tune) / len(tune); sd = (sum((r[col] - mu) ** 2 for r in tune) / len(tune)) ** .5 or 1
        a = b = 0.0
        for _ in range(60):                                   # Newton steps on the two-parameter logistic adjustment
            ga = gb = haa = hab = hbb = 0.0
            for r in tune:
                z = (r[col] - mu) / sd; l = math.log(r[1] / (1 - r[1])) + a + b * z; q = 1 / (1 + math.exp(-l)); w = q * (1 - q)
                ga += r[2] - q; gb += (r[2] - q) * z; haa += w; hab += w * z; hbb += w * z * z
            det = haa * hbb - hab * hab
            if abs(det) < 1e-9: break
            a += (hbb * ga - hab * gb) / det; b += (haa * gb - hab * ga) / det
        def pr(r):
            return 1 / (1 + math.exp(-(math.log(r[1] / (1 - r[1])) + a + b * (r[col] - mu) / sd)))
        return a, b, pr
    base = bf.brier([r[1] for r in test], [r[2] for r in test])
    print("weekly test: %d forecasts over %d weeks, baseline Brier %.5f" % (len(test), len(set(r[0] for r in test)), base))
    out["weekly"] = {"n": len(test), "weeks": len(set(r[0] for r in test)), "base": round(base, 5), "tries": []}
    for col, lab in ((3, "rain in the week itself (hindsight: the best a perfect rain forecast could do)"), (4, "rain in the week before (known at issue)")):
        a, b, pr = fit(col)
        new = bf.brier([pr(r) for r in test], [r[2] for r in test])
        wks = sorted(set(r[0] for r in test)); byw = {w: [r for r in test if r[0] == w] for w in wks}; diffs = []
        for _ in range(300):
            sm = [x for w in (random.choice(wks) for _ in wks) for x in byw[w]]
            diffs.append(bf.brier([pr(r) for r in sm], [r[2] for r in sm]) - bf.brier([r[1] for r in sm], [r[2] for r in sm]))
        diffs.sort(); lo, hi = diffs[7], diffs[292]
        print("  + %s: slope %.3f, Brier %.5f (change %+.5f, 95%% range %+.5f to %+.5f)" % (lab, b, new, new - base, lo, hi))
        out["weekly"]["tries"].append({"what": lab, "slope": round(b, 4), "brier": round(new, 5), "change": round(new - base, 5), "range": [round(lo, 5), round(hi, 5)]})
    out["built"] = today.isoformat()
    json.dump(out, open("assets/data/weather.json", "w", encoding="utf-8"), separators=(",", ":"))
    print("written assets/data/weather.json")


if __name__ == "__main__":
    main()
