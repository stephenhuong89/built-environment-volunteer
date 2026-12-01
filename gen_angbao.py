"""Generate the four gold paper-cut medallions for the Wild Ang Bao page (angbao.html): four of Singapore's wild animals
in the style of Chinese New Year paper-cuts. Original art, labelled as illustrations.

    python gen_angbao.py <folder for the raw PNGs> <site folder> [key]
"""
import json, os, subprocess, sys, urllib.request
from PIL import Image

OUT, SITE = sys.argv[1], sys.argv[2]
ONLY = sys.argv[3] if len(sys.argv) > 3 else None
os.makedirs(OUT, exist_ok=True)
STYLE = ("Chinese New Year paper-cut art (jianzhi) rendered as flat metallic gold foil on a solid deep red background, a circular medallion that fills the square frame. "
         "Clean, crisp, symmetrical where it suits, ornate but uncluttered, with a ring border of auspicious clouds and plum blossoms. Only two colours: gold and deep red. "
         "No text, no Chinese characters, no letters, no numbers, no seals, no logos. The subject in the centre: ")
SCENES = {
    "otter": "a family of five smooth-coated otters swimming together in a spiral among stylised waves and lotus leaves, the pups between the parents.",
    "hornbill": "a pair of oriental pied hornbills with large casqued beaks perched facing each other on a fruiting fig branch, their beaks almost touching.",
    "pangolin": "a Sunda pangolin curled into a perfect ball, its overlapping scales forming a rosette pattern, with fern fronds around it.",
    "kingfisher": "a collared kingfisher diving with wings swept back above stylised ripples, with a mangrove branch behind it.",
}
for k, scene in SCENES.items():
    if ONLY and k != ONLY: continue
    dst = os.path.join(SITE, "assets", "img", "ab-" + k + ".jpg")
    if os.path.exists(dst):
        print(k, "kept"); continue
    r = subprocess.run(["higgsfield", "generate", "create", "nano_banana_pro", "--aspect_ratio", "1:1", "--wait", "--json", "--prompt", STYLE + scene],
                       capture_output=True, text=True, encoding="utf-8", shell=(os.name == "nt"))
    try:
        d = json.loads(r.stdout)[0]
        png = os.path.join(OUT, "ab-" + k + ".png")
        urllib.request.urlretrieve(d["result_url"], png)
        Image.open(png).convert("RGB").resize((900, 900), Image.LANCZOS).save(dst, quality=86, optimize=True, progressive=True)
        print(k, "ok", os.path.getsize(dst) // 1024, "KB")
    except Exception as e:
        print(k, "FAIL", str(e)[:80], "|", (r.stderr or r.stdout)[:300])
