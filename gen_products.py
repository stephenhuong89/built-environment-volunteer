"""Generate the three blank-product backdrops for the shop (T-shirt, mug, tote). The real photograph is laid over them by the page.
Blank products only: no print, no text, no people. Always labelled as mock-ups.

    python gen_products.py <folder for the raw PNGs> <site folder>
"""
import json, os, subprocess, sys, urllib.request
from PIL import Image

OUT, SITE = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
STYLE = ("Photorealistic studio product photograph, perfectly straight-on, camera level, the product exactly centred, soft directional key light from the upper left with a gentle shadow, "
         "deep green-charcoal plaster wall background, rich but true colours. The product is completely blank: no print, no text, no logo, no label, no tag, no pattern. No people. ")
SCENES = {
    "tee": "A plain off-white heavyweight cotton crew-neck T-shirt hanging on a simple wooden hanger from a small brass hook. The whole shirt is visible with generous space around it; the chest and body hang flat and face the camera squarely, with only a few soft natural folds.",
    "mug": "A plain glossy white ceramic mug standing on a dark walnut shelf, its handle on the right, the wide blank side facing the camera. The mug occupies the middle third of the frame with generous space around it; a small sprig of fern lies on the shelf to the left.",
    "tote": "A plain natural unbleached canvas tote bag hanging by its two handles from a small brass hook. The whole bag is visible with generous space around it; its front face is flat and faces the camera squarely, with only a few soft folds.",
}
for k, scene in SCENES.items():
    dst = os.path.join(SITE, "assets", "img", "mock-" + k + ".jpg")
    if os.path.exists(dst):
        print(k, "kept"); continue
    r = subprocess.run(["higgsfield", "generate", "create", "nano_banana_pro", "--aspect_ratio", "4:3", "--wait", "--json", "--prompt", STYLE + scene],
                       capture_output=True, text=True, encoding="utf-8", shell=(os.name == "nt"))
    try:
        d = json.loads(r.stdout)[0]
        png = os.path.join(OUT, "mock-" + k + ".png")
        urllib.request.urlretrieve(d["result_url"], png)
        im = Image.open(png).convert("RGB")
        im.resize((1600, int(1600 * im.size[1] / im.size[0])), Image.LANCZOS).save(dst, quality=82, optimize=True, progressive=True)
        print(k, "ok", os.path.getsize(dst) // 1024, "KB", im.size)
    except Exception as e:
        print(k, "FAIL", str(e)[:80], "|", (r.stderr or r.stdout)[:200])
