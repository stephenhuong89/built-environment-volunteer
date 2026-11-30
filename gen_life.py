"""Generate photoreal 'life on site' pictures: migrant workers in Singapore at their best around wildlife. Generic scenes, always labelled as illustrations."""
import json, os, subprocess, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

OUT, SITE = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
STYLE = ("Photorealistic cinematic documentary photograph, 35mm lens, shallow depth of field, natural skin tones, dignified, warm and tender mood. "
         "A construction site at the edge of tropical rainforest in Singapore, grey site hoarding, scaffolding. Migrant construction workers portrayed with respect and pride. "
         "No text, no letters, no logos, no watermarks, no signage lettering. ")
SCENES = {
    "otters": "Early morning. A Tamil construction worker in a yellow hard hat and orange vest holds up one gloved hand to stop a tipper lorry on the dusty site road, while a family of five smooth-coated otters trots across the road in front of it. He is smiling. The lorry driver leans out, amused.",
    "lunch": "Midday. Four migrant workers from Bangladesh and India sit in the shade of a stack of formwork eating rice from steel tiffin boxes, hard hats beside them. Several metres away a Malayan water monitor lizard walks calmly past. They watch it quietly, one holding an arm out to keep a younger colleague seated. Relaxed, gentle smiles.",
    "hornbill": "Golden hour. Close portrait of a Bangladeshi construction worker in his thirties in a yellow hard hat, looking up with a wide, delighted smile at an oriental pied hornbill perched on the scaffolding just above him. Warm backlight, rainforest behind.",
    "toolbox": "Dawn. A morning toolbox meeting: a dozen migrant workers in hard hats and orange vests stand in a semicircle listening to a Chinese site supervisor who holds up a plain printed poster showing a pangolin drawing and points to his mobile phone. Attentive, friendly faces, steam rising from tea cups.",
    "gate": "Night, light rain. A Burmese construction worker in a raincoat and hard hat holds a torch and swings open the site gate, waving in two wildlife rescuers in plain dark polo shirts who carry an animal carrier and a net. A white van with headlights on behind them. Relief on his face.",
    "shade": "Afternoon, monsoon light. A young Indian construction worker crouches at a respectful distance beside a ring of orange traffic cones, carefully propping a sheet of cardboard on two bricks to shade a small grounded baby bird inside the ring. He does not touch the bird. Concentrated, kind expression.",
    "phones": "Evening after work. Three migrant workers in T-shirts, one in a checked lungi with a towel round his neck, sit on upturned buckets laughing together as one shows the others a photo of a pangolin on his phone. Warm lamp light, a parked excavator behind. Joy and pride.",
    "wash": "Dusk. A Bangladeshi worker, freshly washed, in a checked lungi and singlet with a towel over his shoulder, stands by a standpipe brushing his teeth and looks up, smiling, at a colugo gliding between two trees at the forest edge beyond the hoarding. Soft blue hour light.",
    "dinner": "Night, one warm work lamp. Five migrant construction workers from Bangladesh, India and Myanmar sit close together on upturned buckets and a timber stack sharing dinner, passing rice and curry between steel tiffin boxes, laughing softly. One of them, in a checked lungi, keeps glancing over his shoulder at a ring of orange traffic cones several metres behind them where a Sunda pangolin is curled up asleep, undisturbed. Nobody offers the animal food. Tender, brotherly mood.",
    "crane": "Sunrise, seen from just outside a tower crane cab high above the site. The crane operator, a Thai man in a hard hat, leans from the open cab window pointing happily at a white-bellied sea eagle soaring level with him. Rainforest canopy and the city skyline far below.",
}


def make(k):
    dst = os.path.join(SITE, "assets", "img", "life-" + k + ".jpg")
    if os.path.exists(dst):
        return k, "kept"
    r = subprocess.run(["higgsfield", "generate", "create", "nano_banana_pro", "--aspect_ratio", "16:9", "--wait", "--json", "--prompt", STYLE + SCENES[k]],
                       capture_output=True, text=True, encoding="utf-8", shell=(os.name == "nt"))
    try:
        d = json.loads(r.stdout)[0]
        png = os.path.join(OUT, k + ".png")
        urllib.request.urlretrieve(d["result_url"], png)
        im = Image.open(png).convert("RGB")
        im.resize((1800, int(1800 * im.size[1] / im.size[0])), Image.LANCZOS).save(dst, quality=80, optimize=True, progressive=True)
        return k, "ok"
    except Exception as e:
        return k, "FAIL " + str(e)[:80] + " | " + (r.stderr or r.stdout)[:160]


with ThreadPoolExecutor(3) as ex:
    for k, st in ex.map(make, list(SCENES)):
        print(k, st, flush=True)
