"""Generate the cover picture for Site Wear (sitewear.html): a formation of workers in one uniform, and one customer in white in the middle.
An illustration, labelled as such.

    python gen_gokids.py <folder for the raw PNG> <site folder>
"""
import json, os, subprocess, sys, urllib.request
from PIL import Image

OUT, SITE = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
PROMPT = ("Documentary-style photograph with a fashion editor's eye, long telephoto lens, flat bright tropical overcast light, natural colour, slight film grain. The whole frame is filled edge to edge with a tight crowd of about forty real construction workers standing shoulder to shoulder in staggered rows on a building site in Singapore, all facing the camera with calm, proud, unsmiling stares. "
          "They look exactly like the migrant workers who build Singapore: mostly Bangladeshi and Tamil Indian men, with a few from Myanmar and mainland China, aged twenty to fifty, dark sun-browned skin, lean wiry bodies made strong by labour, moustaches and short beards, sweat on their faces, ordinary faces, not models. "
          "They wear real site clothes, worn and dusty: faded long-sleeved shirts and polo shirts in mixed colours, orange and lime-yellow mesh safety vests with grey reflective strips, and every single worker wears a hard hat, scuffed yellow, white or blue safety helmets with chin straps; a few have a small towel round the neck, cotton work gloves tucked in a pocket. Nothing is new, nothing matches. No logos, no company names, no text on any vest or helmet. "
          "In the exact centre stands one man who is different: a typical young Singaporean Chinese gym-and-fashion influencer in his late twenties, very muscular, big chest, shoulders and arms, neat undercut hairstyle, clean skin, wearing a spotless off-white sleeveless muscle tank that shows his big shoulders and arms, striking a gym-fashion pose: one arm raised and flexed to show his bicep, the other hand lifting the hem of the tank to show a hard six-pack, chin up, looking straight at the camera with a cocky half-smile, a light sheen of sweat. He is the only clean one, the only one in white and the only one without a helmet. "
          "The workers are all fully dressed for work. Tasteful fitness-fashion advertising, not explicit. Scaffold and raw concrete far behind, out of focus. No text, no letters, no numbers, no logos, no watermarks. No recognisable real person.")
dst = os.path.join(SITE, "assets", "img", "wear-crew.jpg")
if os.path.exists(dst):
    print("kept"); sys.exit()
r = subprocess.run(["higgsfield", "generate", "create", "nano_banana_pro", "--aspect_ratio", "16:9", "--wait", "--json", "--prompt", PROMPT],
                   capture_output=True, text=True, encoding="utf-8", shell=(os.name == "nt"))
try:
    d = json.loads(r.stdout)[0]
    png = os.path.join(OUT, "wear-crew.png")
    urllib.request.urlretrieve(d["result_url"], png)
    im = Image.open(png).convert("RGB")
    im.resize((2000, int(2000 * im.size[1] / im.size[0])), Image.LANCZOS).save(dst, quality=84, optimize=True, progressive=True)
    print("ok", os.path.getsize(dst) // 1024, "KB")
except Exception as e:
    print("FAIL", str(e)[:80], "|", (r.stderr or r.stdout)[:300])
