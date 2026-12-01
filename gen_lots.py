"""Generate the pictures for the example lots in the auction room (auction.html).
Objects only: no people, no animals, no names, no readable writing. Always labelled as example lots and illustrations.

    python gen_lots.py <folder for the raw PNGs> <site folder>
"""
import json, os, subprocess, sys, urllib.request
from PIL import Image

OUT, SITE = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
STYLE = ("Photorealistic auction-catalogue photograph, one dramatic warm spotlight from above on a dark stage, deep green-black backdrop, rich but true colours, shallow depth of field. "
         "No people, no animals, no text, no letters, no numbers, no logos, no readable writing anywhere. ")
SCENES = {
    "guitar": "A well-played acoustic guitar standing on a simple stand, centre frame, with a few loose illegible marker squiggles on its body where it has been signed.",
    "jersey": "A plain deep-red sports jersey, completely blank with no number and no crest, mounted flat inside a slim black frame behind glass, leaning on a low plinth.",
    "dinner": "A long wooden dining table laid for six with candles, linen, glasses and tropical leaves, set in a garden at dusk with warm string lights blurred behind.",
    "rescue": "A wildlife rescuer's kit laid out neatly on a steel table: thick leather gloves, a torch, a folded towel, a snake hook and an empty ventilated transport crate with its door open.",
}
for k, scene in SCENES.items():
    dst = os.path.join(SITE, "assets", "img", "lot-" + k + ".jpg")
    if os.path.exists(dst):
        print(k, "kept"); continue
    r = subprocess.run(["higgsfield", "generate", "create", "nano_banana_pro", "--aspect_ratio", "4:3", "--wait", "--json", "--prompt", STYLE + scene],
                       capture_output=True, text=True, encoding="utf-8", shell=(os.name == "nt"))
    try:
        d = json.loads(r.stdout)[0]
        png = os.path.join(OUT, "lot-" + k + ".png")
        urllib.request.urlretrieve(d["result_url"], png)
        im = Image.open(png).convert("RGB")
        im.resize((1400, int(1400 * im.size[1] / im.size[0])), Image.LANCZOS).save(dst, quality=82, optimize=True, progressive=True)
        print(k, "ok", os.path.getsize(dst) // 1024, "KB")
    except Exception as e:
        print(k, "FAIL", str(e)[:80], "|", (r.stderr or r.stdout)[:200])
