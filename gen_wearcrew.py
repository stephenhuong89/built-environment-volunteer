"""Generate the cover picture for Site Wear (sitewear.html): a formation of workers in one uniform, and one customer in white in the middle.
An illustration, labelled as such.

    python gen_gokids.py <folder for the raw PNG> <site folder>
"""
import json, os, subprocess, sys, urllib.request
from PIL import Image

OUT, SITE = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
PROMPT = ("Fashion campaign photograph shot on a real building site in Singapore, long telephoto lens, bright tropical overcast light, rich natural colour, slight film grain. The whole frame is filled edge to edge with a tight crowd of about thirty-five construction workers standing shoulder to shoulder in staggered rows, like a crew posing for an album cover. "
          "They look exactly like the migrant workers who build Singapore: mostly Bangladeshi and Tamil Indian men, a few from Myanmar and mainland China, aged twenty to fifty, dark sun-browned skin, lean wiry bodies made strong by labour, moustaches and short beards, ordinary faces, not models. "
          "They are all acting cocky and too cool, like show-offs at a gym: arms folded with chin up, smirking, some in dark wrap-around safety sunglasses, some flexing a bicep without effort, some pointing at the camera, some resting a sledgehammer on a shoulder with one hand, a few laughing at the man in the middle. Nobody looks sad, tired or blank. Arrogant, relaxed, playful, a gang that finds this easy. "
          "They wear real site clothes, worn and dusty: faded long-sleeved shirts, orange and lime-yellow mesh safety vests with grey reflective strips, and every worker wears a scuffed hard hat, yellow, white or blue. No logos, no company names, no text on any vest or helmet. "
          "In the exact centre stands one man who is the customer: a typical young Singaporean Chinese gym-and-fashion influencer in his late twenties, very muscular, clean skin, in construction fashion: a brand-new white hard hat, an orange hi-vis safety vest worn open over a tight white singlet, tan leather work gloves, charcoal cargo work trousers and steel-toe safety boots. He is mid-rep, straining to curl a heavy steel rebar bundle up to his chest with both hands, teeth clenched, eyes squeezed, veins standing out, sweat pouring, the classic gym effort face. He is the only one working and the only clean one. The workers are all fully dressed for work. Tasteful fitness-fashion advertising, not explicit. Scaffold and raw concrete far behind, out of focus. No text, no letters, no numbers, no logos, no watermarks. No recognisable real person.")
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
