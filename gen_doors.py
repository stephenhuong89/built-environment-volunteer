"""Generate the two pictures for the home page's two doors ("I work on site" / "I run the company").
Generic scenes, no real people, always labelled as illustrations.

    python gen_doors.py <folder for the raw PNGs> <site folder>
"""
import json, os, subprocess, sys, urllib.request
from PIL import Image

OUT, SITE = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
STYLE = ("Photorealistic cinematic documentary photograph, 35mm lens, shallow depth of field, natural skin tones, dignified, warm mood. Singapore. "
         "The people are on the right half of the frame; the left half is darker and less busy. "
         "No text, no letters, no logos, no watermarks, no signage lettering. ")
SCENES = {
    "site": "First light at a construction site gate beside tropical rainforest. Three construction workers of clearly different ethnicities, a Bangladeshi man, a Chinese man and a Tamil man, in yellow hard hats and orange vests, stand shoulder to shoulder, relaxed and smiling quietly, one holding a rolled drawing and one a steel tiffin carrier. They look toward the grey hoarding on the left, where an oriental pied hornbill is perched in soft shadow. Mist, warm rim light on their shoulders.",
    "office": "Dusk inside a tidy site office cabin. A Singaporean Chinese company director in his fifties, shirt sleeves rolled up, a white hard hat on the desk, sits beside a younger Indian woman engineer in a safety vest who holds a tablet towards him; he is leaning in, listening, thoughtful. Construction drawings are spread on the desk under a warm desk lamp. Through the large window on the left, in blue evening light, the dark rainforest canopy and a tower crane. The tablet screen is only a soft blurred glow with no readable content.",
}
for k, scene in SCENES.items():
    dst = os.path.join(SITE, "assets", "img", "door-" + k + ".jpg")
    if os.path.exists(dst):
        print(k, "kept"); continue
    r = subprocess.run(["higgsfield", "generate", "create", "nano_banana_pro", "--aspect_ratio", "16:9", "--wait", "--json", "--prompt", STYLE + scene],
                       capture_output=True, text=True, encoding="utf-8", shell=(os.name == "nt"))
    try:
        d = json.loads(r.stdout)[0]
        png = os.path.join(OUT, "door-" + k + ".png")
        urllib.request.urlretrieve(d["result_url"], png)
        im = Image.open(png).convert("RGB")
        im.resize((1600, int(1600 * im.size[1] / im.size[0])), Image.LANCZOS).save(dst, quality=80, optimize=True, progressive=True)
        print(k, "ok", os.path.getsize(dst) // 1024, "KB")
    except Exception as e:
        print(k, "FAIL", str(e)[:80], "|", (r.stderr or r.stdout)[:200])
