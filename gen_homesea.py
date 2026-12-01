"""Generate the hero picture for Ticket Home (wayhome.html): a young turtle swimming for open water.
An illustration, labelled as such.

    python gen_gokids.py <folder for the raw PNG> <site folder>
"""
import json, os, subprocess, sys, urllib.request
from PIL import Image

OUT, SITE = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
PROMPT = ("Animated feature-film style 3D render, warm and hopeful, an underwater scene in a clear tropical sea. Bright sunbeams stream down through turquoise and deep blue water. "
          "A small young sea turtle with big bright eyes swims up and away toward the glowing open water at the upper right, a trail of tiny bubbles behind it. "
          "Far behind and below it, like an escort seeing it off, swims a loose school of eight very small reef fish: orange anemonefish with three white bands edged in black, and slim silver fusiliers. The escort fish are painted true to nature, as in a wildlife documentary: tiny round black bead eyes with no whites, closed fish mouths, no expressions, no eyebrows, no smiles, ordinary matching fins. Each is no bigger than one of the turtle's flippers and they are seen from the side, slightly soft with distance. "
          "The turtle has an olive-brown shell, brown and tan patterned skin and amber eyes of a natural size. "
          "Soft corals, sea fans and sea grass along the bottom edge only. The left half of the picture is open deep-blue water with light rays and nothing else. Sense of a long journey home. "
          "The turtle and the fish are original designs and resemble no existing film or cartoon character: no fish with one small fin, no big-eyed talking-fish faces, no blue tang, no anemone. No text, no letters, no logos.")
dst = os.path.join(SITE, "assets", "img", "home-sea.jpg")
if os.path.exists(dst):
    print("kept"); sys.exit()
r = subprocess.run(["higgsfield", "generate", "create", "nano_banana_pro", "--aspect_ratio", "16:9", "--wait", "--json", "--prompt", PROMPT],
                   capture_output=True, text=True, encoding="utf-8", shell=(os.name == "nt"))
try:
    d = json.loads(r.stdout)[0]
    png = os.path.join(OUT, "home-sea.png")
    urllib.request.urlretrieve(d["result_url"], png)
    im = Image.open(png).convert("RGB")
    im.resize((2000, int(2000 * im.size[1] / im.size[0])), Image.LANCZOS).save(dst, quality=84, optimize=True, progressive=True)
    print("ok", os.path.getsize(dst) // 1024, "KB")
except Exception as e:
    print("FAIL", str(e)[:80], "|", (r.stderr or r.stdout)[:300])
