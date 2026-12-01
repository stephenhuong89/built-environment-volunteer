"""Generate the cartoon key art for the game concept (game.html): kids and parents out spotting wild neighbours.
An illustration, labelled as such. Original characters only.

    python gen_gokids.py <folder for the raw PNG> <site folder>
"""
import json, os, subprocess, sys, urllib.request
from PIL import Image

OUT, SITE = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
PROMPT = ("Bright, joyful promotional key art for a family mobile walking game. Stylised cartoon illustration with bold dark outlines and clean cel shading, saturated friendly colours. "
          "A bunch of five primary-school children of different ethnicities, Chinese, Malay and Indian, with a mother and a father, walking together along a park path beside a canal in a Singapore housing estate on a sunny morning. "
          "Big blue sky with puffy white clouds, pastel public housing blocks, rain trees, green grass. The children hold up phones and point with excitement; one girl is laughing. "
          "At a respectful distance from the people: a family of cute cartoon otters swims in the canal, a black and white hornbill with a big pale yellow beak flies overhead, and a small brown pangolin peeks out of a bush. "
          "Nobody touches, chases or feeds an animal. Sense of adventure and wonder. The top left of the picture is open sky. "
          "All characters are original designs and resemble no existing cartoon, game or film character. No text, no letters, no numbers, no logos, no user interface.")
dst = os.path.join(SITE, "assets", "img", "go-kids.jpg")
if os.path.exists(dst):
    print("kept"); sys.exit()
r = subprocess.run(["higgsfield", "generate", "create", "nano_banana_pro", "--aspect_ratio", "16:9", "--wait", "--json", "--prompt", PROMPT],
                   capture_output=True, text=True, encoding="utf-8", shell=(os.name == "nt"))
try:
    d = json.loads(r.stdout)[0]
    png = os.path.join(OUT, "go-kids.png")
    urllib.request.urlretrieve(d["result_url"], png)
    im = Image.open(png).convert("RGB")
    im.resize((2000, int(2000 * im.size[1] / im.size[0])), Image.LANCZOS).save(dst, quality=84, optimize=True, progressive=True)
    print("ok", os.path.getsize(dst) // 1024, "KB")
except Exception as e:
    print("FAIL", str(e)[:80], "|", (r.stderr or r.stdout)[:300])
