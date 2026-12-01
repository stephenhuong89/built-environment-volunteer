"""Generate the SAMPLE listings for the kids' art market (kids.html): pictures that look like school artworks about
Singapore's wild animals. They stand in until real works are sent to ACRES, and are labelled "Sample" wherever shown.

    python gen_kidsart.py <folder for the raw PNGs> <site folder>
"""
import json, os, subprocess, sys, urllib.request
from PIL import Image

OUT, SITE = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
STYLE = ("Photograph of a primary-school child's artwork, made by a nine-year-old: charming, bold and imperfect, clearly a child's hand. "
         "The piece sits on a paint-marked wooden classroom table in soft daylight, shot from slightly above, filling most of the frame. "
         "No people, no hands, no text, no letters, no names, no signatures, no labels. ")
SCENES = {
    "pangolin": "A papier-mache sculpture of a pangolin, painted in browns and ochres, with overlapping paper scales glued on one by one, a little lumpy.",
    "otters": "A poster-paint painting on white cartridge paper of a family of four otters swimming in a blue-green river, thick brush strokes, big friendly eyes.",
    "hornbill": "A small air-dry clay model of a hornbill bird with a large yellow beak, painted black and white with glossy poster paint, standing on a clay branch.",
    "kingfisher": "A torn-paper collage on card of a kingfisher with a bright blue back and orange belly perched on a twig, made from scraps of coloured magazine paper.",
    "lizard": "A two-colour lino print on cream paper of a monitor lizard seen from above, dark green ink, slightly uneven inking with visible carving marks.",
    "civet": "A wax-crayon and watercolour-wash drawing on paper of a civet cat on a tree branch at night under a yellow moon, the crayon resisting the dark blue wash.",
}
for k, scene in SCENES.items():
    dst = os.path.join(SITE, "assets", "img", "kidart-" + k + ".jpg")
    if os.path.exists(dst):
        print(k, "kept"); continue
    r = subprocess.run(["higgsfield", "generate", "create", "nano_banana_pro", "--aspect_ratio", "1:1", "--wait", "--json", "--prompt", STYLE + scene],
                       capture_output=True, text=True, encoding="utf-8", shell=(os.name == "nt"))
    try:
        d = json.loads(r.stdout)[0]
        png = os.path.join(OUT, "kidart-" + k + ".png")
        urllib.request.urlretrieve(d["result_url"], png)
        im = Image.open(png).convert("RGB")
        im.resize((1100, 1100), Image.LANCZOS).save(dst, quality=82, optimize=True, progressive=True)
        print(k, "ok", os.path.getsize(dst) // 1024, "KB")
    except Exception as e:
        print(k, "FAIL", str(e)[:80], "|", (r.stderr or r.stdout)[:200])
