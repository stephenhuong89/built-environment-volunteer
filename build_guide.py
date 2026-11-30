"""Rebuild the spotter's guide data (spot.html).

    python build_guide.py

Reads assets/data/rare.json (written by build_data.py) and writes assets/data/guide.json: for each rare animal,
up to five open-licensed photographs and the encyclopaedia summary from iNaturalist, joined to the field notes below.
The field notes were written by CVC Engineers for this page and should be checked by ACRES or a naturalist.
"""
import datetime, html, json, re, time, urllib.request
from pathlib import Path

DATA = Path(__file__).parent / "assets" / "data"
API = "https://api.inaturalist.org/v1/"
UA = {"User-Agent": "Mozilla/5.0 (data snapshot script)", "Accept": "application/json"}

# id: size, look (what to look for), where (where and when), mix (easily mistaken for), do (if you meet one on site)
NOTES = {
    14620: {"size": "About 28 cm. The largest bulbul here.",
            "look": ["Straw-gold crown and cheeks", "A black line through the eye and a black moustache stripe", "White throat, grey breast streaked with white, olive-brown wings"],
            "where": "Wooded edges near water: Pulau Ubin, Bukit Batok, Dairy Farm and the forest fringes. Usually heard first, a loud, rich, bubbling song at dawn and late afternoon.",
            "mix": "Yellow-vented Bulbul: smaller, white face with a black mask, yellow under the tail. Very common.",
            "do": "A healthy bird needs nothing from you. Log it, but keep the exact spot to yourself: this bird is trapped for the song-bird trade. Call ACRES only if it is hurt, grounded or caught."},
    43506: {"size": "Body about 50 cm, with a tail longer than the body.",
            "look": ["Black all over, with a white band down the chest, belly and inner thighs", "A pale ring around each eye", "Long black tail and a small, peaked head"],
            "where": "High in the canopy of the Central Catchment forest and its edges. Shy, and rarely on the ground.",
            "mix": "Long-tailed Macaque: grey-brown, bold, often on the ground and near bins.",
            "do": "Keep noise and people back and let the troop pass overhead. A langur on the ground, on a road or on a structure may be in trouble: call ACRES."},
    108719: {"size": "Shell a few centimetres across.",
             "look": ["Brown to orange shell with a fine, net-like pattern", "Flat, squarish body", "Lives in fresh water, never the sea"],
             "where": "Found nowhere on Earth but Singapore, in the shallow, tea-coloured streams of the Nee Soon swamp forest.",
             "mix": "Other freshwater crabs in forest streams. A clear photo of the shell from above lets a naturalist tell.",
             "do": "Do not collect it. On a project, what protects it is clean water: keep silt, cement wash and fuel out of any drain that leads to a forest stream."},
    43364: {"size": "Up to about a metre long with the tail. The weight of a cat or a small dog.",
            "look": ["Covered in overlapping brown scales, like a pine cone", "Small pointed head, no visible ears, long thick tail", "Walks slowly and curls into a tight ball when frightened"],
            "where": "Forest edges, and at night in the drains, car parks, estates and work sites beside them. Mostly after dark.",
            "mix": "A monitor lizard, at a glance. The lizard has beaded skin, moves fast and flicks a forked tongue.",
            "do": "Stop vehicles and plant. Do not pick it up or uncurl it. A pangolin in the open by day, on a road or in an excavation needs help: call ACRES."},
    41321: {"size": "Body 7 to 9 cm.",
            "look": ["Very large rounded ears, joined at the base over the forehead", "A tall, upright leaf of skin on the nose", "Grey-brown fur and no visible tail"],
            "where": "Roosts by day in small groups in dark, quiet places: hollow trees, culverts, old bunkers and disused buildings, mainly on the offshore islands.",
            "mix": "Fruit bats: dog-like face, big eyes, small ears. Despite its name this bat drinks no blood; it hunts large insects.",
            "do": "Before you demolish, seal or flood an old structure, look up. Do not disturb a roost. Never handle a bat with bare hands; if one is grounded, keep people away and call ACRES."},
    39672: {"size": "Shell up to about 90 cm.",
            "look": ["A narrow, pointed beak like a hawk's", "Amber and brown shell plates that overlap like roof tiles", "A saw-toothed rear edge to the shell"],
            "where": "At sea around the southern islands, and on beaches at night when females come ashore to nest. Hatchlings head for the brightest light.",
            "mix": "Green Turtle: rounder head, smooth shell edge, plates that do not overlap.",
            "do": "On coastal works, keep lights low and pointed away from the beach. Found a nesting turtle or hatchlings? Keep back, no torch, no flash, and call NParks or ACRES at once."},
    103624: {"size": "Shell up to about 3 cm across.",
             "look": ["A small, brown, flattish crab", "Hides under stones in clear, shaded hill streams", "Comes out at night"],
             "where": "Lives only in Singapore, in a handful of hill streams in the Bukit Timah, Bukit Batok and Bukit Gombak area.",
             "mix": "The more widespread lowland freshwater crab. Photograph it and let a naturalist decide.",
             "do": "Do not collect it. On a project, what protects it is clean water: keep silt and cement wash out of hill streams."},
    556385: {"size": "About 1.5 cm long.",
             "look": ["A large, slender, dark ant with very big eyes", "Long jaws that point forward like a pair of tweezers", "Hunts alone and can jump"],
             "where": "On the ground in forest and wooded parks, near a nest hole in the soil.",
             "mix": "Weaver ants and other large ants, which move in trails. This one walks alone.",
             "do": "Leave it be; it can sting. A clear, close photo is worth logging, because there are only a couple of records here."},
    60: {"size": "About 50 cm, the size of a duck.",
         "look": ["Yellow bill, with a black mask and throat edged in white", "Brown back, pale belly, bright green legs and lobed feet", "Swims low, close to overhanging branches"],
         "where": "Quiet mangrove creeks and wooded reservoir edges. One of the rarest waterbirds in Asia, and almost never seen here.",
         "mix": "A cormorant or a duck at a distance. The yellow bill and black mask settle it.",
         "do": "Do not approach. Photograph it from where you stand and log it the same day. A single record matters."},
    43459: {"size": "Body 40 to 55 cm, with a tail longer than the body.",
            "look": ["Grey-brown fur and a pinkish-brown face", "A tail longer than the body", "Lives in troops; bold, clever and at ease on the ground"],
            "where": "Forest edges, park connectors, and any site beside forest that leaves food within reach. Daytime. Common in Singapore, but listed as endangered worldwide.",
            "mix": "Banded Surili: black with a white belly band, and it stays in the canopy.",
            "do": "Never feed one. Keep food, bins and the site canteen closed and it has no reason to come in. Do not stare at, tease or corner it. Call ACRES if one is injured or trapped."},
    40005: {"size": "Shell up to about 22 cm.",
            "look": ["Brown shell with a ridge down the middle", "A spiked shell edge, strongest in the young, like a cogwheel", "Often a reddish spot behind the eye"],
            "where": "Leaf litter and shallow streams in the Central Catchment and Bukit Timah forests. Sometimes found crossing a trail, or fallen into a trench.",
            "mix": "Red-eared Slider: a pond turtle with a red stripe behind the eye. Malayan Box Turtle: domed shell, yellow stripes on the face.",
            "do": "It is a forest animal, so do not release it into a pond or canal. If one is in a trench, in a drain or on a road, call ACRES."},
    12010: {"size": "About 21 cm.",
            "look": ["Leaf-green all over, with a heavy black bill", "Male: black face and throat with a blue moustache streak", "Female: yellow throat and a yellow ring around the eye"],
            "where": "High in the canopy of mature forest in the Central Catchment and Bukit Timah. Easier to hear than to see.",
            "mix": "Blue-winged Leafbird: smaller, with blue in the wings and tail.",
            "do": "It is trapped across the region for the cage-bird trade, so keep the exact spot to yourself. A healthy bird needs nothing from you. Call ACRES if one is hurt, grounded or caught in a trap."},
}


def get(path):
    time.sleep(1.1)  # stay well inside iNaturalist's rate limit
    with urllib.request.urlopen(urllib.request.Request(API + path, headers=UA), timeout=40) as r:
        return json.loads(r.read())


def clean(attr):
    return re.sub(r",?\s*uploaded by.*$", "", (attr or "").replace("some rights reserved ", ""))


def main():
    rare = json.load(open(DATA / "rare.json", encoding="utf-8"))
    out = []
    for s in rare["species"]:
        t = (get(f"taxa/{s['id']}").get("results") or [{}])[0]
        photos = []
        for tp in t.get("taxon_photos", []):
            p = tp.get("photo") or {}
            if p.get("license_code") and (p.get("large_url") or p.get("medium_url")):
                photos.append([p.get("large_url") or p["medium_url"], p.get("medium_url") or p["large_url"], clean(p.get("attribution"))])
            if len(photos) >= 5:
                break
        if not photos:
            photos = [[s["photo"][0].replace("medium", "large"), s["photo"][0], clean(s["photo"][1])]]
        wiki = html.unescape(re.sub(r"<[^>]+>", "", t.get("wikipedia_summary") or "")).strip()
        row = dict(s, photos=photos, wiki=wiki, wiki_url=(t.get("wikipedia_url") or "").replace(" ", "_"))
        row.pop("photo", None)
        row.update(NOTES.get(s["id"], {}))
        out.append(row)
        print(f"  {s['name']:<30} photos {len(photos)} | notes {'yes' if s['id'] in NOTES else 'NO'}")
    json.dump({"built": datetime.date.today().isoformat(), "year": rare["year"], "species": out},
              open(DATA / "guide.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print("spotter's guide:", len(out), "animals")


if __name__ == "__main__":
    main()
