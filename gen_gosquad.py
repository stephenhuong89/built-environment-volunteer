"""Generate the key art for the game concept (game.html), second cut: a squad of players of all ages, rendered like game marketing art.
An illustration, labelled as such.

    python gen_gokids.py <folder for the raw PNG> <site folder>
"""
import json, os, subprocess, sys, urllib.request
from PIL import Image

OUT, SITE = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
PROMPT = ("Promotional key art for a mobile augmented-reality walking game: a polished stylised 3D render with soft global illumination and cinematic depth of field, in the look of modern game marketing art. Semi-realistic stylised characters with slightly simplified features, no cartoon outlines. "
          "Golden hour in Singapore: a park path beside a canal, public housing blocks and big rain trees, warm rim light and a low sun flare. "
          "A squad of players strides toward the camera in a confident hero line-up: two teenagers, a young woman in her twenties in a cap and a sporty jacket, a young man with a backpack, and a father with his small daughter riding on his shoulders; a mix of Chinese, Malay and Indian. Each has a phone in hand; one points up at the sky; they look thrilled and determined. "
          "Around them, at a respectful distance, wild animals rendered as charismatic stylised 3D game creatures: a hornbill with a big pale yellow beak swooping overhead with wings spread wide, a family of otters leaping in the canal, a pangolin on a low wall, a crocodile's eyes just above the water. Nobody touches, chases or feeds an animal. "
          "Energetic, adventurous and cool, made for all ages rather than for small children. The top left of the picture is open evening sky. "
          "All characters and creatures are original designs and resemble no existing game, cartoon or film character. No text, no letters, no numbers, no logos, no user interface.")
dst = os.path.join(SITE, "assets", "img", "go-squad.jpg")
if os.path.exists(dst):
    print("kept"); sys.exit()
r = subprocess.run(["higgsfield", "generate", "create", "nano_banana_pro", "--aspect_ratio", "16:9", "--wait", "--json", "--prompt", PROMPT],
                   capture_output=True, text=True, encoding="utf-8", shell=(os.name == "nt"))
try:
    d = json.loads(r.stdout)[0]
    png = os.path.join(OUT, "go-squad.png")
    urllib.request.urlretrieve(d["result_url"], png)
    im = Image.open(png).convert("RGB")
    im.resize((2000, int(2000 * im.size[1] / im.size[0])), Image.LANCZOS).save(dst, quality=84, optimize=True, progressive=True)
    print("ok", os.path.getsize(dst) // 1024, "KB")
except Exception as e:
    print("FAIL", str(e)[:80], "|", (r.stderr or r.stdout)[:300])
