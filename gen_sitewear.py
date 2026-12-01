"""Generate the editorial pictures for the workwear lookbook concept (sitewear.html).
No real person is shown: every figure is computer-made, fully clothed, and posed with dignity, the way a fashion house
would shoot its own models. Always labelled as illustrations.

    python gen_sitewear.py <folder for the raw PNGs> <site folder>
"""
import json, os, subprocess, sys, urllib.request
from PIL import Image

OUT, SITE = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
STYLE = ("High-end fashion editorial photograph, medium-format look, 85mm lens, rich warm late-afternoon light, raw concrete, scaffold and timber as the set, muted palette of charcoal, sand and concrete grey with one accent of safety orange. "
         "The clothes are premium workwear: heavyweight cotton, canvas, reflective tape, clean and well cut. Calm, proud, dignified mood. Fully clothed. No text, no letters, no logos, no brand marks, no watermarks. ")
SCENES = {
    "hero": ("16:9", 2000, "Three construction workers standing shoulder to shoulder as fashion models in front of a tall raw concrete wall on a building site in Singapore: a Bangladeshi man in his thirties, a Tamil man in his forties and a Chinese man in his fifties. "
             "They wear charcoal canvas utility jackets, sand work trousers and safety-orange details; one holds a white hard hat at his side. They look straight at the camera, relaxed and assured. Long shadows of scaffold fall across the wall. Space on the left of the frame is empty wall."),
    "look1": ("3:4", 1200, "Portrait of a South Asian construction worker in his thirties, strong build, short hair, standing with arms loosely crossed in a heavyweight off-white T-shirt under an open safety-orange reflective vest, sand canvas trousers. "
              "Behind him a grid of scaffold tubes throws shadow lines across a concrete wall. He looks at the camera with quiet confidence."),
    "look2": ("3:4", 1200, "A Tamil construction worker in his forties, greying beard, sitting on a stack of timber formwork in a charcoal canvas chore jacket with a strip of reflective tape on the sleeve, leather work gloves held in one hand, looking away to the side in thought. "
              "Raw concrete columns behind him, dust in the sunlight."),
    "look3": ("3:4", 1200, "Seen from behind, a construction worker walks away from the camera across a concrete slab at dusk toward a tower crane, wearing a long sand-coloured work coat with a broad band of reflective tape across the shoulders, a white hard hat carried in his hand. "
              "The reflective tape catches the last light."),
    "flat": ("4:3", 1400, "Flat-lay product photograph, no people: on a sheet of pale plywood, neatly arranged, a folded heavyweight off-white T-shirt, a charcoal canvas chore jacket, a safety-orange reflective vest, a sand canvas cap, and a pair of tan leather work gloves, with a steel tape measure and a carpenter's pencil beside them. Soft daylight from the left."),
}
for k, (ar, w, scene) in SCENES.items():
    dst = os.path.join(SITE, "assets", "img", "wear-" + k + ".jpg")
    if os.path.exists(dst):
        print(k, "kept"); continue
    r = subprocess.run(["higgsfield", "generate", "create", "nano_banana_pro", "--aspect_ratio", ar, "--wait", "--json", "--prompt", STYLE + scene],
                       capture_output=True, text=True, encoding="utf-8", shell=(os.name == "nt"))
    try:
        d = json.loads(r.stdout)[0]
        png = os.path.join(OUT, "wear-" + k + ".png")
        urllib.request.urlretrieve(d["result_url"], png)
        im = Image.open(png).convert("RGB")
        im.resize((w, int(w * im.size[1] / im.size[0])), Image.LANCZOS).save(dst, quality=82, optimize=True, progressive=True)
        print(k, "ok", os.path.getsize(dst) // 1024, "KB")
    except Exception as e:
        print(k, "FAIL", str(e)[:80], "|", (r.stderr or r.stdout)[:200])
