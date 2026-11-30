"""Generate one animated-film-style picture per heroes-page case (clearly drawn, never a photo). Skips any already made."""
import json, os, subprocess, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

OUT, SITE = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
STYLE = ("Stylised 3D animated feature-film still, warm cinematic lighting, expressive friendly characters with kind faces, rich detail, "
         "soft depth of field, palette of forest green, warm gold and safety orange. Clearly an animated cartoon, not a photograph. "
         "No text, no letters, no logos, no speech bubbles, no watermark. ")
SCENES = {
    "nila": "On a Singapore construction site, three migrant construction workers in yellow hard hats and orange vests kneel around an opened black rubbish bag on the ground and discover a small Sunda scops owl inside, their faces surprised and gentle. Scaffolding and a half-built housing block behind.",
    "mandai": "Two construction workers in hard hats peer with delight into an opened metal cable trunking where a Sunda pangolin is curled up asleep among the cables. One worker holds a finger to his lips for quiet. Tropical rainforest behind.",
    "senoko": "A factory worker in a blue uniform and cap stands at the railing of a concrete monsoon canal talking on his mobile phone and pointing down at a large reticulated python stuck halfway inside a drainage pipe in the canal wall. Industrial buildings behind.",
    "sandshrew": "A tiny baby pangolin sits alone on bare earth at a construction site at dawn. A worker in a hard hat crouches a few metres away, noticing it with concern, one hand raised to stop a colleague behind him. Rainforest edge behind.",
    "crane_owl": "A tower crane lowers a red metal basket out of a large water-filled concrete tank on a construction site. A soaked barn owl sits safely in the basket. Construction workers in hard hats cheer from the edge, one holding out a sweatshirt.",
    "elephant": "At night by a forest, a yellow excavator carefully cuts an earth ramp into the side of a pit while a baby elephant climbs out toward its mother waiting at the forest edge. Villagers and forest rangers hold torches and watch quietly.",
    "manatee": "A marine construction site with a crane barge beside a ferry ramp. Workers in hard hats stand still at the railing with their tools set down, watching a gentle manatee swim past in green water. A foreman raises his hand to signal stop.",
    "concrete_owl": "Beside a concrete mixer truck on a desert resort construction site, a worker gently rinses a great horned owl coated in grey concrete with a soft stream from a water hose, while another worker kneels holding a towel ready.",
    "deer": "A road construction crew hoists a sleeping young deer in a soft sling out of an open manhole using a rope and a tripod hoist, while a wildlife officer in a khaki uniform guides it. Prairie and a new road behind.",
    "ducklings": "Construction workers in reflective vests and hard hats kneel beside a shallow trench in a city road and lift seven dusty yellow ducklings out in their gloved hands into a cardboard box.",
    "fox": "At a waterfront construction site, a baby fox pokes its head out of a small round port in a large stacked steel pipe. Two workers in hard hats crouch beside it listening, one talking on a phone. A bay and stadium lights in the distance.",
    "killdeer": "On an empty building lot, a site supervisor in a hard hat places orange traffic cones and caution tape around a small ground nest with four speckled eggs, while a killdeer bird with two black breast bands watches nearby. A bulldozer waits, parked.",
    "idaho_owl": "On a hot rural highway work zone with traffic cones, three human highway workers, all adult men, in hard hats and hi-vis vests stand beside a pickup truck. The only animal in the picture is the owl. One carefully carries an open cardboard box with a great horned owl looking out of it.",
    "joao": "On a small tropical Brazilian beach, an elderly retired bricklayer with a white moustache, wearing a cap and shorts, kneels and gently washes dark oil off a Magellanic penguin with a cloth and a bucket of water. Fishing boats and green hills behind.",
    "site_cats": "At dusk at the edge of a Singapore construction site, a kind migrant construction worker in his forties, wearing a hard hat and orange vest, crouches and shares rice from his own lunch box with a group of thin community cats and kittens gathered around him.",
    "kitten": "In heavy rain in Singapore, two construction workers in hard hats stand inside a concrete roadside drain with rising water and lift a small wet kitten up to a woman reaching down from the pavement.",
}


def make(k):
    dst = os.path.join(SITE, "assets", "img", "hx-" + k.replace("_", "-") + ".jpg")
    if os.path.exists(dst):
        return k, "kept"
    r = subprocess.run(["higgsfield", "generate", "create", "nano_banana_pro", "--aspect_ratio", "16:9", "--wait", "--json", "--prompt", STYLE + SCENES[k]],
                       capture_output=True, text=True, encoding="utf-8", shell=(os.name == "nt"))
    try:
        d = json.loads(r.stdout)[0]
        png = os.path.join(OUT, k + ".png")
        urllib.request.urlretrieve(d["result_url"], png)
        im = Image.open(png).convert("RGB")
        im.resize((1280, int(1280 * im.size[1] / im.size[0])), Image.LANCZOS).save(dst, quality=80, optimize=True, progressive=True)
        return k, "ok"
    except Exception as e:
        return k, "FAIL " + str(e)[:80] + " | " + (r.stderr or r.stdout)[:160]


with ThreadPoolExecutor(4) as ex:
    for k, st in ex.map(make, list(SCENES)):
        print(k, st, flush=True)
