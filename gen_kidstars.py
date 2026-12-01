"""Generate the hero picture for the kids art market (kids.html): child artists as stars, with a crowd of wild-animal fans.
An illustration, labelled as such.

    python gen_gokids.py <folder for the raw PNG> <site folder>
"""
import json, os, subprocess, sys, urllib.request
from PIL import Image

OUT, SITE = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
PROMPT = ("Bold cartoon illustration with thick dark outlines, clean cel shading and saturated colours, composed like a classic hip-hop album cover shot from a low angle looking up. "
          "On the right two thirds: four primary-school children of different ethnicities, Chinese, Malay, Indian and Eurasian, stand like confident young moguls looking down at the camera, arms crossed or pointing, big grins, "
          "wearing paint-splattered art aprons, oversized sunglasses and backwards caps. One holds up a framed crayon painting of a hornbill like a trophy, one cradles a clay pangolin, one holds a paintbrush like a microphone. "
          "Play-money notes printed with paw prints flutter through the air like confetti; they are toy notes, not any real currency. "
          "Behind and around them a huge adoring crowd of fans who are all wild animals: otters, hornbills, pangolins, long-tailed macaques, a crocodile, kingfishers and a python, cheering, waving, holding up phones with camera flashes and blank fan signs. "
          "Stage spotlights, gold and magenta light, a night sky. Fun, swagger, joyful and kid-friendly. The left third of the picture is dark night sky with spotlight beams and a few flying notes only. "
          "All characters are original designs and resemble no real child and no existing cartoon, game or film character. No text, no letters, no numbers, no logos; the fan signs are blank.")
dst = os.path.join(SITE, "assets", "img", "kids-stars.jpg")
if os.path.exists(dst):
    print("kept"); sys.exit()
r = subprocess.run(["higgsfield", "generate", "create", "nano_banana_pro", "--aspect_ratio", "16:9", "--wait", "--json", "--prompt", PROMPT],
                   capture_output=True, text=True, encoding="utf-8", shell=(os.name == "nt"))
try:
    d = json.loads(r.stdout)[0]
    png = os.path.join(OUT, "kids-stars.png")
    urllib.request.urlretrieve(d["result_url"], png)
    im = Image.open(png).convert("RGB")
    im.resize((2000, int(2000 * im.size[1] / im.size[0])), Image.LANCZOS).save(dst, quality=84, optimize=True, progressive=True)
    print("ok", os.path.getsize(dst) // 1024, "KB")
except Exception as e:
    print("FAIL", str(e)[:80], "|", (r.stderr or r.stdout)[:300])
