"""Name the squares shown in the listings on square.html: the 120 with the most kinds of animal on record and the 36
quietest ones, by asking OpenStreetMap (Nominatim) what is at each square's centre. One request a second, and it picks up
where it stopped. The names are OpenStreetMap's (ODbL), credited on the page. A square whose centre falls outside Singapore is left out.

    python build_square_names.py
"""
import json, os, time, urllib.request, urllib.parse
os.chdir(os.path.dirname(os.path.abspath(__file__)))
D = json.load(open("assets/data/squares.json", encoding="utf-8"))
OUT = "assets/data/square-names.json"
old = json.load(open(OUT, encoding="utf-8")) if os.path.exists(OUT) else {}
have, skip = old.get("names", {}), old.get("skip", [])
have = {k: v for k, v in have.items() if len(v) > 3}       # entries from before the country check are asked again

def code(r, c):
    n, s = c, ""
    while True:
        s = chr(65 + n % 26) + s; n = n // 26 - 1
        if n < 0: break
    return s + str(D["rows"] - r)

def save():
    json.dump({"source": "OpenStreetMap contributors, via Nominatim", "names": have, "skip": skip}, open(OUT, "w", encoding="utf-8"), ensure_ascii=False)

def ask(x):
    """Name one square. Squares whose centre is outside Singapore (the far side of the strait, open sea) are skipped, not listed."""
    k = code(x[0], x[1])
    if k in have: return True
    if k in skip: return False
    lat = D["lat0"] + (x[0] + .5) * D["dlat"]; lng = D["lng0"] + (x[1] + .5) * D["dlng"]
    u = "https://nominatim.openstreetmap.org/reverse?" + urllib.parse.urlencode({"format": "json", "zoom": 16, "lat": "%.4f" % lat, "lon": "%.4f" % lng, "accept-language": "en"})
    time.sleep(1.1)
    try:
        r = json.load(urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "wildlife-squares-build/1.0"}), timeout=30))
    except Exception as e:
        print(k, "failed", str(e)[:60]); return False
    a = r.get("address") or {}
    if (a.get("country_code") or "").lower() != "sg":
        skip.append(k); return False
    name = a.get("neighbourhood") or a.get("suburb") or a.get("quarter") or a.get("residential") or a.get("road") or a.get("city_district") or a.get("town") or "Singapore"
    name = name.split(" (")[0].strip()
    have[k] = [name, a.get("road") or "", a.get("suburb") or a.get("city_district") or "", "sg"]
    return True

cells = sorted(D["cells"], key=lambda x: -x[2])
n = 0
for x in cells[:130]:
    ask(x); n += 1
    if n % 25 == 0: save(); print(n, "asked")
quiet = 0
for x in [x for x in cells if 1 <= x[2] <= 3 and x[3] <= 3]:
    if quiet >= 36: break
    if ask(x): quiet += 1
    n += 1
    if n % 25 == 0: save(); print(n, "asked")
save()
print("names:", len(have), "skipped (outside Singapore):", len(skip))
