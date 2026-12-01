"""Generate the hero picture for the auction page (auction.html): an auction night staged like a concert.
An illustration, labelled as such.

    python gen_gokids.py <folder for the raw PNG> <site folder>
"""
import json, os, subprocess, sys, urllib.request
from PIL import Image

OUT, SITE = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
PROMPT = ("Cinematic photograph of a live charity art auction staged like a concert, seen from the middle of the crowd. A dark hall, warm amber and magenta stage lights cutting through haze, a big crowd in silhouette, several hands holding up numbered bidding paddles. "
          "On the stage, in a pool of spotlight on the right, an auctioneer in a dark suit stands at a wooden rostrum with one arm raised high holding a small wooden gavel, mid-call, energetic. "
          "Beside the auctioneer on the stage: a large abstract painting of a hornbill in bold brush strokes on an easel, and an acoustic guitar on a stand, each under its own spotlight. "
          "The mood is electric and glamorous, an art collectors' night with the energy of a gig. The left third of the picture is darker, crowd and haze only. "
          "Faces are small, turned away or in shadow; no recognisable real person. No text, no letters, no numbers that can be read, no logos, no watermarks.")
dst = os.path.join(SITE, "assets", "img", "lot-night.jpg")
if os.path.exists(dst):
    print("kept"); sys.exit()
r = subprocess.run(["higgsfield", "generate", "create", "nano_banana_pro", "--aspect_ratio", "16:9", "--wait", "--json", "--prompt", PROMPT],
                   capture_output=True, text=True, encoding="utf-8", shell=(os.name == "nt"))
try:
    d = json.loads(r.stdout)[0]
    png = os.path.join(OUT, "lot-night.png")
    urllib.request.urlretrieve(d["result_url"], png)
    im = Image.open(png).convert("RGB")
    im.resize((2000, int(2000 * im.size[1] / im.size[0])), Image.LANCZOS).save(dst, quality=84, optimize=True, progressive=True)
    print("ok", os.path.getsize(dst) // 1024, "KB")
except Exception as e:
    print("FAIL", str(e)[:80], "|", (r.stderr or r.stdout)[:300])
