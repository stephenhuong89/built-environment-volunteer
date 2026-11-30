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
    # second set (30 Nov 2026), so the home ribbon, the trades page and Site heroes each have their own pictures
    # the user asked for this one to be visibly multiracial, the way a Singapore site team is
    "edge": "Early morning mist. A multiracial Singapore site team of five stands together at an opening in the grey site hoarding, studying a large unrolled drawing and looking toward the wall of dense rainforest only a few metres beyond a row of survey pegs tied with red ribbon: a Chinese Singaporean woman engineer in a white hard hat holding a tablet, a Malay site supervisor with a moustache in a white hard hat pointing at the tree line, an Indian Singaporean safety officer in a green hard hat, and two migrant workers, one Bangladeshi and one Burmese, in yellow hard hats and orange vests. Clearly different ethnicities, all equals in the conversation, relaxed and attentive. A parked yellow excavator behind them with its arm lowered. An oriental pied hornbill flies across the gap between the site and the trees.",
    "tea": "Dawn tea break. Two migrant construction workers from Bangladesh sit on a low stack of timber, one pouring milky tea from a steel flask into his friend's cup; both are looking up, smiling quietly, at a blue and white collared kingfisher perched on a length of rebar a few metres away. Steam, soft pink light, hard hats beside them.",
    "videocall": "Night outside the site cabin, warm doorway light. A Bangladeshi construction worker in a T-shirt and checked lungi holds his phone at arm's length on a video call, turning it so his family can see a brown owl perched on top of the grey hoarding in the distance. His face is lit by the phone glow, a proud gentle smile. The phone screen is only a soft blurred glow with no readable content.",
    "cricket": "Late Sunday afternoon on a cleared patch of the site. Migrant workers in T-shirts playing cricket have stopped mid-game, the batsman resting on his bat and the bowler holding the ball, all laughing and waiting patiently as a large Malayan water monitor lizard ambles slowly across the middle of their pitch. Golden light, hoarding and rainforest behind.",
    "sketch": "Lunch break in the shade. A young Burmese construction worker sits on an upturned bucket drawing a pangolin in pencil in a small notebook, concentrating; two older colleagues in hard hats lean over his shoulder smiling with admiration. Steel tiffin boxes on the ground.",
    "trench": "Dusk, end of shift. Two migrant workers in hard hats and orange vests carefully lay a sheet of plywood over an open drainage trench and weigh it down with a concrete block, so that no animal can fall in overnight. One checks the edge with a torch. Blue hour, forest edge behind the hoarding.",
    "junglefowl": "Mid-morning. A Tamil signalman in a yellow hard hat with a whistle on a cord raises an open palm to halt a reversing excavator while a red junglefowl hen leads five tiny chicks across the dusty haul road. The operator watches from the cab, grinning.",
    "mentor": "Afternoon. An older Bangladeshi worker with a grey beard and a yellow hard hat rests one hand on the shoulder of a young new worker, gently holding him back, and points with the other hand to a green tree snake resting on a branch at the forest edge several metres away beyond the hoarding. The young man looks amazed. A calm teaching moment.",
    "sunrise": "Sunrise on the top slab of an unfinished concrete building. Six migrant workers in hard hats stand together at the edge protection rail holding tea cups, seen from behind and slightly to the side, watching a flock of white egrets fly over the rainforest canopy below. Orange sky, rim light on their shoulders.",
    "barrier": "Morning. One migrant worker unrolls red and white barrier tape between orange cones around a stack of pallets where a reticulated python is coiled in the shadow, keeping well back from it, while his colleague beside him speaks on a mobile phone and holds out an arm to keep others away. Calm and competent.",
    "stop": "A site supervisor, a Chinese Singaporean man in a white hard hat, stands in front of a yellow excavator with one arm raised and palm out to halt it; the operator has opened the cab door and switched off the machine, both looking toward a small ring of orange traffic cones on the ground ahead. Work has stopped. Overcast daylight.",
    "hotline": "A migrant worker on a short step ladder fixes a plain laminated poster to the grey site hoarding beside the canteen entrance with cable ties; the poster shows only a simple line drawing of a pangolin and a telephone handset symbol, with no words at all. Two colleagues carrying steel tiffin boxes stop to look at it. Friendly midday light.",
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
