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
        "in dusty faded long-sleeved shirts, orange and lime-yellow mesh safety vests with reflective strips, scuffed yellow or white hard hats with chin straps, safety boots, and many in dark wrap-around safety sunglasses. "
        "They carry themselves with swagger: confident grins or cool hard stares, relaxed strong poses, never sad, tired or blank")
PPE = "full site safety gear worn as fashion: a clean white hard hat, a hi-vis safety vest, tan leather work gloves, long charcoal cargo work trousers and steel-toe safety boots"
END = " Everyone in the picture wears a hard hat and safety boots. The workers are fully dressed for work and are never the ones showing off. No text, no letters, no numbers, no logos, no brand marks, no watermarks. No recognisable real person."
SCENES = {
    "band": ("3:2", 1800, "Album-cover photograph of a rock band, low camera angle, moody overcast dusk on a construction site in Singapore, raw concrete columns and scaffold behind, cinematic colour, film grain. "
             "Front and centre stands the lead singer: a typical young Singaporean Chinese gym-and-fashion influencer in his late twenties, very muscular, in " + PPE + ", the orange vest worn open over a tight black sleeveless top, a thin silver chain, one gloved hand tipping the brim of his hard hat, chin up, cocky grin into the lens. "
             "Behind him, spread out in a V like band members, stand five " + CREW + ". They pose like rock stars and hold their tools like instruments: one rests a sledgehammer on his shoulder, one holds a shovel like a bass guitar, one spins a spirit level like a drumstick, one has his arms folded and head tilted, one points at the camera."),
    "hammer": ("3:2", 1800, "Action fitness photograph with obstacle-race energy, in a fenced training yard on a construction site in Singapore at golden hour, dust hanging in the light. "
               "A very muscular young Singaporean Chinese man in " + PPE + ", with clear safety glasses and the orange vest worn over a sweat-soaked off-white muscle tank, swings a long sledgehammer down onto a huge tractor tyre lying on the ground, caught mid-swing, full effort, sweat flying, arms and shoulders flexed. "
               "Beside the tyre stands his coach, one of the " + CREW + ", a man in his forties, arms crossed, grinning, counting the swings on his fingers like a strict trainer. Two more workers in hard hats lean on a stack of timber behind, cheering; one holds a stopwatch."),
    "carry": ("3:2", 1800, "Fitness-fashion photograph in a fenced training yard on a construction site in Singapore, bright overcast light, raw concrete slab and scaffold. "
              "A fit, toned young Singaporean Chinese woman influencer, hair in a ponytail under her helmet, in " + PPE + ", the lime-yellow vest worn over a fitted olive sports top, carries a sandbag on her shoulder, straining but grinning for a phone that is filming her from a small tripod with a ring light in the foreground. "
              "Walking beside her as her coach is one of the " + CREW + ", a Tamil man with a moustache, pointing ahead and counting, laughing. Behind them three more workers each carry a heavy cement bag on one shoulder with no effort at all, one of them flexing his free arm at the camera."),
}
CANDID = "Candid sports-documentary photograph, vertical, shot mid-action from a low angle with a long lens, shallow depth of field, in a fenced training yard on a construction site in Singapore. Nobody looks at the camera. "
SCENES.update({
    "look1": ("3:4", 1200, CANDID + "Golden-hour light and flying dust. A very muscular young Singaporean Chinese man in " + PPE + ", the lime-yellow vest worn over a tight white singlet, sprints with a heavy wheelbarrow full of sand, leaning hard into it, eyes fixed on the ground ahead, teeth gritted, sweat streaming. "
              "Running beside him is his coach, one of the " + CREW + ", holding a stopwatch and laughing, looking at the wheelbarrow, not the camera."),
    "look2": ("3:4", 1200, CANDID + "Bright overcast light. A fit, strong young Singaporean Malay woman in " + PPE + ", the orange vest worn over a fitted black sports top, her hair tied back under the helmet, walks a farmer's carry with a short bundle of steel rebar gripped in each gloved hand, arms straight, shoulders set, eyes locked straight ahead past the camera, jaw tight. "
              "A few steps behind her walks her coach, one of the " + CREW + ", arms folded, chin up, smirking, watching her grip."),
    "look3": ("3:4", 1200, CANDID + "Late-afternoon side light. A muscular young Singaporean Indian man in " + PPE + ", the orange vest worn open over a grey singlet soaked with sweat, presses a long timber formwork plank overhead with both arms locked out, head tilted back, eyes on the plank, shouting with effort. "
              "On either side of him stand two of the " + CREW + ", hands half raised to spot the plank, both grinning up at it."),
})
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
