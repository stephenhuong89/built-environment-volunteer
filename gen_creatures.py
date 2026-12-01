"""Generate the cartoon creatures for the game concept (game.html): original character designs of six of Singapore's
wild animals, for the collectible cards. They are illustrations, labelled as such; the real photograph stays on the card.

    python gen_creatures.py <folder for the raw PNGs> <site folder>
"""
import json, os, subprocess, sys, urllib.request
from PIL import Image

OUT, SITE = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
STYLE = ("Original collectible-creature character design for a mobile game. Cute but cool, chunky proportions, bold dark outline, clean cel shading in two tones, big friendly eyes, lively three-quarter pose. "
         "The character stands alone, centred, on a pure white background, sticker style, crisp vector look. It is an original design and resembles no existing cartoon, game or film character. "
         "No text, no letters, no numbers, no logos, no props. The character is: ")
SCENES = {
    "croc": "a young saltwater crocodile with a mossy green back, pale yellow belly and a confident toothy grin, standing on all fours with its tail curled up.",
    "otter": "a smooth-coated otter standing upright on its hind legs, sleek brown fur, cream chest, long whiskers, paws held together.",
    "hornbill": "an oriental pied hornbill, black wings and tail, white belly, a very large pale yellow beak with a casque on top, perched with wings slightly open.",
    "pangolin": "a Sunda pangolin covered in overlapping brown scales, long curled tail, small shy smile, walking on its hind legs with front claws tucked in.",
    "python": "a reticulated python coiled in a neat stack with its head raised, golden-brown skin with a dark net pattern, calm clever eyes.",
    "kingfisher": "a collared kingfisher with a turquoise-blue back and wings, white collar and belly and a long black beak, perched upright and alert.",
}
for k, scene in SCENES.items():
    dst = os.path.join(SITE, "assets", "img", "mon-" + k + ".jpg")
    if os.path.exists(dst):
        print(k, "kept"); continue
    r = subprocess.run(["higgsfield", "generate", "create", "nano_banana_pro", "--aspect_ratio", "1:1", "--wait", "--json", "--prompt", STYLE + scene],
                       capture_output=True, text=True, encoding="utf-8", shell=(os.name == "nt"))
    try:
        d = json.loads(r.stdout)[0]
        png = os.path.join(OUT, "mon-" + k + ".png")
        urllib.request.urlretrieve(d["result_url"], png)
        im = Image.open(png).convert("RGB")
        im.resize((900, 900), Image.LANCZOS).save(dst, quality=86, optimize=True, progressive=True)
        print(k, "ok", os.path.getsize(dst) // 1024, "KB")
    except Exception as e:
        print(k, "FAIL", str(e)[:80], "|", (r.stderr or r.stdout)[:200])
