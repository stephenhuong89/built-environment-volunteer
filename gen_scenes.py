"""Generate the three backdrops for the shop's "Where it will hang" scenes (home wall, office wall, site hoarding).
Empty rooms, no people, no text; the visitor's own poster is laid over them by the page. Always labelled as illustrations.

    python gen_scenes.py <folder for the raw PNGs> <site folder>
"""
import json, os, subprocess, sys, urllib.request
from PIL import Image

OUT, SITE = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
STYLE = ("Photorealistic architectural photograph, perfectly straight-on one-point elevation view, camera level, 35mm lens, natural light, rich but true colours. Singapore. "
         "No people. No text, no letters, no numbers, no logos, no watermarks, no pictures, no frames, no posters, no signage anywhere. ")
SCENES = {
    "home": "A living room wall in a lived-in Singapore flat in late-afternoon sun. A large, completely empty, plain warm off-white plaster wall fills the upper two thirds of the frame; its centre is totally bare. Along the bottom third: a low linen sofa with a few earth-toned cushions and a folded batik throw, a small rattan side table on the left with a ceramic lamp glowing warm, a tall monstera plant in a clay pot on the right, pale timber floor. Soft golden sunlight with the gentle shadow of window louvres rakes diagonally across the wall from the left.",
    "office": "The meeting room wall of a small engineering consultancy. A large, completely empty, plain pale grey fair-faced concrete wall fills the upper two thirds of the frame; its centre is totally bare. Along the bottom third: a long solid oak meeting table seen side-on with six simple black chairs, on the table a white safety helmet, a few rolled drawings and a closed laptop. A slim linear pendant light hangs at the very top edge. Cool even daylight from a window out of frame on the left, calm and tidy.",
    "site": "Dusk on a Singapore street, looking straight across the road at a long construction-site hoarding. The hoarding is one continuous, flat, smooth, plain deep-green panel wall, completely blank, evenly lit by warm floodlights, running the full width of the frame and filling the middle band of the picture from about one third to three quarters of the height. Above and behind it: two tower cranes and the concrete frame of a building under construction against a deep blue and orange dusk sky, with the dark crowns of rain trees. Below it: a concrete pavement, a kerb and a strip of wet asphalt road reflecting the lights.",
}
for k, scene in SCENES.items():
    dst = os.path.join(SITE, "assets", "img", "scene-" + k + ".jpg")
    if os.path.exists(dst):
        print(k, "kept"); continue
    r = subprocess.run(["higgsfield", "generate", "create", "nano_banana_pro", "--aspect_ratio", "16:9", "--wait", "--json", "--prompt", STYLE + scene],
                       capture_output=True, text=True, encoding="utf-8", shell=(os.name == "nt"))
    try:
        d = json.loads(r.stdout)[0]
        png = os.path.join(OUT, "scene-" + k + ".png")
        urllib.request.urlretrieve(d["result_url"], png)
        im = Image.open(png).convert("RGB")
        im.resize((1800, int(1800 * im.size[1] / im.size[0])), Image.LANCZOS).save(dst, quality=80, optimize=True, progressive=True)
        print(k, "ok", os.path.getsize(dst) // 1024, "KB")
    except Exception as e:
        print(k, "FAIL", str(e)[:80], "|", (r.stderr or r.stdout)[:200])
