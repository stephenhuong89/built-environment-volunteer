"""Generate the pictures for the Site Gym part of the Site Wear concept (sitewear.html): the customer as the front man,
the crew as the band and the coaches. Computer-made; no real person. Always labelled as illustrations.

    python gen_sitegym.py <folder for the raw PNGs> <site folder> [key]
"""
import json, os, subprocess, sys, urllib.request
from PIL import Image

OUT, SITE = sys.argv[1], sys.argv[2]
ONLY = sys.argv[3] if len(sys.argv) > 3 else None
os.makedirs(OUT, exist_ok=True)
CREW = ("real migrant construction workers of the kind who build Singapore: Bangladeshi and Tamil Indian men, lean and wiry, sun-browned skin, moustaches and short beards, ordinary faces, "
        "in dusty faded long-sleeved shirts, orange and lime-yellow mesh safety vests with reflective strips and scuffed yellow or white hard hats with chin straps")
END = " The workers are fully dressed for work and are never the ones showing off. No text, no letters, no numbers, no logos, no brand marks, no watermarks. No recognisable real person."
SCENES = {
    "band": ("3:2", 1800, "Album-cover photograph of a rock band, low camera angle, moody overcast dusk on a construction site in Singapore, raw concrete columns and scaffold behind, cinematic desaturated colour, film grain. "
             "Front and centre stands the lead singer: a typical young Singaporean Chinese gym-and-fashion influencer in his late twenties, very muscular, undercut hair, dressed up in muscle-fit streetwear, a tight black sleeveless top, a thin silver chain, slim cargo trousers and clean white sneakers, one hand adjusting the chain, chin up, cocky stare into the lens. "
             "Behind him, spread out in a V like band members, stand five " + CREW + ". They hold their tools like instruments: one rests a sledgehammer on his shoulder, one holds a shovel like a bass guitar, one holds a long spirit level, one has a coil of rope over his shoulder. They look calm, proud, cool and slightly unimpressed."),
    "hammer": ("3:2", 1800, "Action fitness photograph with obstacle-race energy, on a construction site in Singapore at golden hour, dust hanging in the light. "
               "A very muscular young Singaporean Chinese man in a sweat-soaked off-white sleeveless muscle tank and black training shorts swings a long sledgehammer down onto a huge tractor tyre lying on the ground, caught mid-swing, full effort, sweat flying, arms and shoulders flexed. "
               "Beside the tyre stands his coach, one of the " + CREW + ", a man in his forties, arms crossed, calm and unimpressed, watching the swing like a strict trainer. Two more workers in hard hats lean on a stack of timber behind, watching; one holds a stopwatch."),
    "carry": ("3:2", 1800, "Fitness-fashion photograph on a construction site in Singapore, bright overcast light, raw concrete slab and scaffold. "
              "A fit, toned young Singaporean Chinese woman influencer in a matching fitted crop top and leggings, hair in a high ponytail, carries a heavy grey cement bag on her shoulder, straining but smiling for a phone that is filming her from a small tripod with a ring light in the foreground. "
              "Walking beside her as her coach is one of the " + CREW + ", a Tamil man with a moustache, pointing ahead and counting, relaxed. Behind them three more workers each carry a cement bag on one shoulder with no effort at all, amused."),
}
for k, (ar, w, scene) in SCENES.items():
    if ONLY and k != ONLY: continue
    dst = os.path.join(SITE, "assets", "img", "gym-" + k + ".jpg")
    if os.path.exists(dst):
        print(k, "kept"); continue
    r = subprocess.run(["higgsfield", "generate", "create", "nano_banana_pro", "--aspect_ratio", ar, "--wait", "--json", "--prompt", scene + END],
                       capture_output=True, text=True, encoding="utf-8", shell=(os.name == "nt"))
    try:
        d = json.loads(r.stdout)[0]
        png = os.path.join(OUT, "gym-" + k + ".png")
        urllib.request.urlretrieve(d["result_url"], png)
        im = Image.open(png).convert("RGB")
        im.resize((w, int(w * im.size[1] / im.size[0])), Image.LANCZOS).save(dst, quality=82, optimize=True, progressive=True)
        print(k, "ok", os.path.getsize(dst) // 1024, "KB")
    except Exception as e:
        print(k, "FAIL", str(e)[:80], "|", (r.stderr or r.stdout)[:300])
