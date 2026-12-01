"""Generate the two pictures for the game concept teaser (game.html): the key art and a hand holding a phone.
People are seen from behind or as a hand only; animals are far off and nobody approaches or feeds them.
Always labelled as illustrations.

    python gen_teaser.py <folder for the raw PNGs> <site folder>
"""
import json, os, subprocess, sys, urllib.request
from PIL import Image

OUT, SITE = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
NO = " No text, no letters, no numbers, no logos, no user interface, no watermarks."
SCENES = {
    "key": ("16:9", 2000, "Cinematic photoreal key art for a family walking game. Golden hour on a park connector beside a canal in Singapore, public housing blocks and big rain trees behind, warm sun flare, teal evening sky, vivid tropical greens. "
            "In the foreground, seen from behind, a girl of about ten and her father stand still on the path; she holds a phone up at arm's length toward the scene ahead. Far ahead in the distance a family of otters crosses the path and a hornbill glides overhead. "
            "The people keep well back from the animals. Wide composition with open sky in the upper third." + NO),
    "hand": ("1:1", 1400, "A hand holding a modern smartphone upright outdoors, the phone exactly centred and vertical, screen facing the camera squarely, the screen completely black and blank, thin bezel. "
             "Soft-focus tropical park foliage and a path in the background, bright daylight, shallow depth of field. Straight-on view, no tilt." + NO),
}
for k, (ar, w, prompt) in SCENES.items():
    dst = os.path.join(SITE, "assets", "img", "go-" + k + ".jpg")
    if os.path.exists(dst):
        print(k, "kept"); continue
    r = subprocess.run(["higgsfield", "generate", "create", "nano_banana_pro", "--aspect_ratio", ar, "--wait", "--json", "--prompt", prompt],
                       capture_output=True, text=True, encoding="utf-8", shell=(os.name == "nt"))
    try:
        d = json.loads(r.stdout)[0]
        png = os.path.join(OUT, "go-" + k + ".png")
        urllib.request.urlretrieve(d["result_url"], png)
        im = Image.open(png).convert("RGB")
        im.resize((w, int(w * im.size[1] / im.size[0])), Image.LANCZOS).save(dst, quality=82, optimize=True, progressive=True)
        print(k, "ok", os.path.getsize(dst) // 1024, "KB")
    except Exception as e:
        print(k, "FAIL", str(e)[:80], "|", (r.stderr or r.stdout)[:200])
