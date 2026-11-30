"""Build heroes.html: real cases of site crews saving wild animals, each checked against its source on 30 Nov 2026."""
import glob, html, os, re, sys, zipfile
root, ver = sys.argv[1], sys.argv[2]
os.chdir(root)


def rd(p): return open(p, encoding="utf-8").read()
def wr(p, s): open(p, "w", encoding="utf-8").write(s)
e = html.escape

# place, when, animal, tool (the big word), headline, what happened, what they used, how it ended, lesson, source label, source url
SG = [
    ("Singapore", "2024", "Sunda scops owl", "The crew itself", "An owl fell onto the site in a rubbish bag.",
     "A Sunda scops owl with clipped wings was dropped into a construction site in a bag, from about three metres up. The workers on that site stepped in.",
     ["Quick hands", "A call"], "Rehabilitated at ACRES and released. ACRES named it Nila.", "",
     "ACRES Annual Report FY2024-25", "https://acres.org.sg"),
    ("Mandai, Singapore", "22 Dec 2023", "Sunda pangolin", "Patience", "A pangolin asleep in the cable trunking.",
     "Workers opening a cable trunking found a Sunda pangolin curled up among the cables. They held the job, eased it out, and it walked back to the trees. They never said where.",
     ["A held job", "A kept secret"], "Walked away unharmed. The location was kept from poachers.", "Today's advice: stop, step back and call ACRES before coaxing it.",
     "MS News, 22 Dec 2023", "https://mustsharenews.com/sunda-pangolin-endangered/"),
    ("Senoko, Singapore", "20 Sep 2021", "Reticulated python", "One phone call", "A python wedged in a drainage pipe.",
     "A worker from a nearby factory saw a reticulated python stuck in a pipe over a monsoon drain and rang ACRES. Six rescuers worked from a ladder for three and a half hours.",
     ["A phone", "A sharp eye"], "Freed by ACRES after a 3.5-hour operation.", "",
     "Mothership, 3 Oct 2021", "https://mothership.sg/2021/10/acres-rescuers-save-python-senoko"),
    ("Upper Thomson, Singapore", "Jan 2017", "Sunda pangolin", "Found, not ignored", "A 500-gram pangolin, alone on a site.",
     "A baby Sunda pangolin about six weeks old was found alone at a construction site. Wildlife Reserves Singapore raised it by hand and named it Sandshrew.",
     ["Someone who looked"], "Three months of care, with a return to the forest planned.", "",
     "The Straits Times, via NIE, 3 May 2017", "https://www.ntu.edu.sg/nie/news-events/news/detail/rescued-pangolin-paves-way-for-repopulation-plan"),
]
WORLD = [
    ("Salt Lake City, USA", "Oct 2024", "Barn owl", "Tower crane", "They fished an owl out with the crane.",
     "A barn owl was drowning in a water-filled concrete tank. The crew rigged a metal basket to the tower crane and scooped her out. A rigger gave his sweatshirt; the carpenters built her a box.",
     ["Crane", "Basket", "Sweatshirt", "Carpenters"], "Released five days later.", "",
     "KSL.com, 18 Dec 2024", "https://www.ksl.com/article/51213893"),
    ("Kamrup, Assam, India", "May 2024", "Elephant calf", "Excavator", "A ramp for a baby elephant.",
     "A calf fell into a pit beside a reserve forest while its mother called for it. Forest staff and villagers had an excavator cut a gentle slope into the side, working slowly to keep the mother calm.",
     ["Excavator", "A steady operator"], "Out in two hours, and back with the herd.", "",
     "India Today NE, 15 May 2024", "https://indiatodayne.in/assam/story/assam-elephant-calf-rescued-from-pit-after-2-hour-rescue-operation-in-kamrup-district-1007390-2024-05-15"),
    ("Port Aransas, Texas, USA", "Aug 2025", "Manatee", "A US$64 million job, paused", "The whole job stopped for a manatee.",
     "Crews on a ferry-landing upgrade saw a manatee swimming beside the works and stopped everything until it moved on, hours later. They knew what to do because they were briefed before the job began.",
     ["A briefing", "A stop order"], "The manatee swam on. Work resumed.", "The briefing came first. That is why the stop was automatic.",
     "AASHTO Journal, 12 Sep 2025", "https://aashtojournal.transportation.org/state-dot-work-crews-step-in-to-protect-animals/"),
    ("Southwestern Utah, USA", "Nov 2025", "Great horned owl", "A water hose", "An owl came out of the concrete truck.",
     "As a truck poured at a resort site, a great horned owl slid out coated in concrete. Workers hosed it down, wrapped it in a towel and called state wildlife officers. A sanctuary spent days picking the concrete off.",
     ["Hose", "Towel", "A call"], "Flying again two weeks later.", "",
     "Associated Press, 19 Nov 2025", "https://www.ksat.com/news/weird-news/2025/11/19/owl-partially-covered-in-concrete-is-cleaned-up-and-recovering-after-rescue-in-utah/"),
    ("Aurora, Colorado, USA", "Jan 2019", "White-tailed deer", "A hoist", "A deer at the bottom of a manhole.",
     "A road crew found a young buck three metres down an open manhole and called wildlife officers, then hoisted the tranquillised animal out themselves.",
     ["Hoist", "A call"], "Released 50 yards away. The contractor capped the manhole.", "Cover the hole, and there is no rescue to do.",
     "CBS Colorado, 6 Jan 2019", "https://www.cbsnews.com/colorado/news/construction-workers-rescue-trapped-deer-aurora"),
    ("Calgary, Canada", "May 2019", "Seven ducklings", "Work gloves", "Seven ducklings in the trench.",
     "Back on site after a road closure, a trucking crew heard squeaking from a half-metre trench. They rang their supervisor, who rang the city, then lifted seven ducklings out by hand into a cardboard box.",
     ["Gloves", "A box", "A call"], "All seven taken in by the Calgary Wildlife Rehabilitation Society.", "",
     "Global News, 29 May 2019", "https://globalnews.ca/news/5331031/ducklings-rescued-calgary-construction-site-trench"),
    ("San Francisco, USA", "May 2022", "Baby fox", "Good ears", "A noise inside an uninstalled pipe.",
     "Workers at a waterfront housing site heard something in a stack of pipe: a baby fox, wedged in a fitting, probably shipped in with the pipe. They called animal control, who worked her free in half an hour.",
     ["Listening", "A call"], "Thin and thirsty, but expected to recover and go back to the wild.", "",
     "KCBS Radio, 9 May 2022", "https://www.audacy.com/kearth101/news/trapped-baby-fox-rescued-at-san-francisco-construction-site"),
    ("Lockport, Illinois, USA", "Jun 2026", "Killdeer nest", "Cones and tape", "Four eggs held up a new house.",
     "Neighbours found a killdeer nest on a lot about to be dug. The site supervisor ringed it with cones and caution tape and pushed the dig date back until the eggs hatched.",
     ["Cones", "Tape", "A later start"], "Dig postponed. The builder agreed within a day.", "",
     "Good News Network, citing the Chicago Tribune, 10 Jun 2026", "https://goodnewsnetwork.org/chicago-home-builder-lauded-for-halting-construction-just-to-save-killdeer-nest/"),
    ("Idaho, USA", "Aug 2025", "Great horned owl", "A detour", "An owl by the highway, in the heat.",
     "Three highway workers found an injured great horned owl struggling beside their US 95 job. They called a bird rescue centre and drove it there themselves.",
     ["A truck", "A call"], "Handed to specialists for care.", "",
     "AASHTO Journal, 12 Sep 2025", "https://aashtojournal.transportation.org/state-dot-work-crews-step-in-to-protect-animals/"),
]

GUARD = [
    ("Ilha Grande, Brazil", "2011 to 2018", "Magellanic penguin", "A retired bricklayer", "He washed the oil off a penguin. It kept coming back.",
     "João Pereira de Souza, a retired bricklayer, found a penguin on his beach, coated in oil and unable to move. He cleaned it, fed it for days and let it go. Scientists tagged the bird in 2016 and confirmed it was the same one returning to his yard each year.",
     ["A cloth", "A bucket", "Patience"], "Free the whole time. Visits reported every year until 2018.", "In Singapore, call ACRES; do not clean or feed a wild animal yourself.",
     "CNN, 27 Sep 2016", "https://amp.cnn.com/cnn/2016/09/27/americas/dindim-penguin-trnd"),
    ("Changi, Singapore", "2023 to 2024", "Site cats, not wildlife", "His own dinner", "He shared his leftovers with twenty site cats.",
     "A 46-year-old migrant worker began feeding the cats living on his construction site from his own meals, then helped a cat rescue group trap, neuter and rehome them before the project ends.",
     ["Leftover rice", "Trust"], "Eight kittens and two cats adopted. Seven more neutered.", "",
     "Mothership, 3 Apr 2024", "https://mothership.sg/2024/04/migrant-worker-feed-cat-changi"),
    ("Bukit Batok, Singapore", "11 Dec 2014", "A kitten, not wildlife", "Bare hands", "They climbed into a rising drain for a kitten.",
     "Construction workers walking home after their shift were stopped by a passer-by who had heard a kitten crying in a drain as the water rose. A few of them went in and lifted it out.",
     ["Courage", "After hours"], "The kitten was saved.", "",
     "Mothership, 12 Dec 2014", "https://mothership.sg/2014/12/workers-rescue-drowning-cat-from-drain-outside-hometeamns-at-bukit-batok/"),
]
# headline -> picture (assets/img/hx-<key>.jpg), drawn by gen_hero_art.py
IMG = {"An owl fell onto the site in a rubbish bag.": "nila", "A pangolin asleep in the cable trunking.": "mandai", "A python wedged in a drainage pipe.": "senoko",
       "A 500-gram pangolin, alone on a site.": "sandshrew", "They fished an owl out with the crane.": "crane-owl", "A ramp for a baby elephant.": "elephant",
       "The whole job stopped for a manatee.": "manatee", "An owl came out of the concrete truck.": "concrete-owl", "A deer at the bottom of a manhole.": "deer",
       "Seven ducklings in the trench.": "ducklings", "A noise inside an uninstalled pipe.": "fox", "Four eggs held up a new house.": "killdeer",
       "An owl by the highway, in the heat.": "idaho-owl", "He washed the oil off a penguin. It kept coming back.": "joao",
       "He shared his leftovers with twenty site cats.": "site-cats", "They climbed into a rising drain for a kitten.": "kitten"}


def card(n, c):
    place, when, animal, tool, head, body, used, end, lesson, src, url = c
    chips = "".join("<span>%s</span>" % e(u) for u in used)
    return '''      <article class="hx rv" style="--d:%ss">
        <div class="hx-im"><i style="background-image:url(assets/img/hx-%s.jpg)"></i><span>Drawn from the report</span></div>
        <div class="hx-top"><span>%s</span><span>%s</span></div>
        <span class="hx-an">%s</span>
        <b class="hx-tool">%s</b>
        <h3>%s</h3>
        <p class="hx-end">%s</p>
        <details><summary>What happened</summary>
          <p>%s</p>
          <div class="hx-used">%s</div>%s
          <a href="%s" target="_blank" rel="noopener">Source: %s ›</a>
        </details>
      </article>
''' % (round(n % 4 * .05, 2), IMG[head], e(place), e(when), e(animal), e(tool), e(head), e(end), e(body), chips,
       ('\n          <p class="hx-les">%s</p>' % e(lesson)) if lesson else "", e(url), e(src))


w = rd("why.html")
head = w[:w.index("</nav>") + len("</nav>")].replace(' aria-current="page"', "")
head = re.sub(r"<title>.*?</title>", "<title>Site heroes · Built Environment Volunteer for ACRES</title>", head, count=1, flags=re.S)
head = re.sub(r'(<meta name="description" content=")[^"]*(")', r"\1Real cases of construction crews saving wild animals, in Singapore and around the world. The rescue tool was already on site.\2", head, count=1)
foot = w[w.index("<footer>"):]
MAIN = '''

<section class="phero dark hx-hero" id="top">
  <div class="ph" style="background-image:url(assets/img/illus-crew-call-monitor.jpg);background-position:70%% 30%%"></div>
  <div class="wrap">
    <span class="eyebrow">Site heroes</span>
    <h1>The hero was <span class="grad">already on site.</span></h1>
    <p class="hx-sub">%d real cases. %d countries. Every one began with someone in a hard hat who stopped.</p>
  </div>
  <span class="cap">Illustration. The cases below are real, each linked to its source; their pictures are drawn, not photographed.</span>
</section>

<section class="sec" id="sg">
  <div class="wrap">
    <span class="eyebrow rv">Singapore</span>
    <h2 class="rv" style="max-width:none">It has already <span class="grad">happened here.</span></h2>
    <div class="hx-grid four">
%s    </div>
  </div>
</section>

<section class="sec" id="how" style="padding-top:0">
  <div class="wrap">
    <div class="hx-band rv">
      <img src="assets/img/illus-watch-a.jpg" alt="Illustration: at night a worker in a sarong sits on a bucket with a mug of tea, keeping watch over a pangolin curled up inside a ring of cones" loading="lazy" width="2000" height="1116">
      <span class="illus">Illustration</span>
      <div>
        <span class="eyebrow">What they all did</span>
        <ol><li><b>Noticed.</b></li><li><b>Stopped.</b></li><li><b>Called.</b></li></ol>
        <p>None of them was a rescuer. One of them just stayed.</p>
      </div>
    </div>
  </div>
</section>

<section class="sec" id="world" style="padding-top:0">
  <div class="wrap">
    <span class="eyebrow rv">Around the world</span>
    <h2 class="rv" style="max-width:none">The rescue tool was <span class="grad">already on site.</span></h2>
    <div class="hx-grid">
%s    </div>
    <p class="note rv" style="margin-top:16px"><b>About these cases.</b> Each is summarised in our own words from the report linked on its card, read on 30 November 2026. Apart from the first, they are not ACRES cases, and nobody named in them is connected with this appeal. Where a crew handled an animal, that was their call on the day; in Singapore the advice is to stop work, keep back and call ACRES.</p>
  </div>
</section>

<section class="sec" id="quiet" style="padding-top:0">
  <div class="wrap">
    <span class="eyebrow rv">Quiet guardians</span>
    <h2 class="rv" style="max-width:none">Nobody asked them to. <span class="grad">They did it anyway.</span></h2>
    <div class="hx-grid">
%s    </div>
    <p class="note rv" style="margin-top:16px">Two of these are about cats, not wildlife, and feeding wild animals is an offence in Singapore. They are here for the instinct, which is the same one.</p>
  </div>
</section>

<section class="sec" id="wait" style="padding-top:0">
  <div class="wrap">
    <div class="hw rv">
      <div class="hw-pic">
        <img src="assets/img/illus-watch-b.jpg" alt="Illustration: at dawn a worker in a sarong has dozed off against a stack of timber after a night keeping watch over an injured owl inside a ring of cones, as a rescue van arrives" loading="lazy" width="2000" height="1116">
        <span class="illus">Illustration</span>
      </div>
      <div class="hw-tx">
        <span class="eyebrow">Until help comes</span>
        <h2>A site is not a shelter. <span class="grad">It is the safest place to wait.</span></h2>
        <p>ACRES' hotline runs 18 hours a day, and some nights the van is far away. Until it arrives, the crew is all the animal has.</p>
        <ol>
          <li><b>Call.</b><span>ACRES 9783 7782, 7am to 1am. After that, NParks 1800-476-1600.</span></li>
          <li><b>Stop the machines</b><span>near it.</span></li>
          <li><b>Ring it</b><span>with cones and tape. Shade or cover it only if the hotline asks.</span></li>
          <li><b>Keep watch</b><span>from a distance, in turns.</span></li>
          <li><b>Walk the rescuers in</b><span>from the gate.</span></li>
        </ol>
        <p class="hw-no"><b>Never</b> touch it, chase it, feed it or take it back to the dorm. A site can guard a wild animal. It cannot keep one: that is against the law in Singapore.</p>
      </div>
    </div>
    <p class="note rv" style="margin-top:12px">ACRES asks callers, where it is safe, to stay near the animal at a distance, watch it and guide the rescue team in. The five steps are that advice set out for a work site by CVC Engineers, for ACRES to confirm.</p>
  </div>
</section>

<section class="sec" id="life" style="padding-top:0">
  <div class="wrap">
    <span class="eyebrow rv">Life on site</span>
    <h2 class="rv" style="max-width:none">The people who build Singapore, <span class="grad">on their best day.</span></h2>
    <div class="lf rv">
      <figure class="w2 h2"><img src="assets/img/life-dinner.jpg" alt="Illustration: five workers share a meal at night a few metres from a pangolin asleep inside a ring of cones" loading="lazy"><figcaption>They shared dinner. The pangolin got the quiet.</figcaption></figure>
      <figure class="w2"><img src="assets/img/life-otters.jpg" alt="Illustration: a worker stops a lorry while a family of otters crosses the site road" loading="lazy"><figcaption>The lorry can wait.</figcaption></figure>
      <figure class="w2"><img src="assets/img/life-hornbill.jpg" alt="Illustration: a worker in a hard hat smiles up at a hornbill on the scaffolding" loading="lazy"><figcaption>The first one he has ever seen.</figcaption></figure>
      <figure class="w2"><img src="assets/img/life-lunch.jpg" alt="Illustration: workers eating in the shade watch a monitor lizard walk past" loading="lazy"><figcaption>Lunch, with a guest. Nobody moved.</figcaption></figure>
      <figure class="w2"><img src="assets/img/life-toolbox.jpg" alt="Illustration: a supervisor holds up a wildlife poster and a phone at the morning meeting" loading="lazy"><figcaption>Monday's briefing: who to call.</figcaption></figure>
      <figure class=""><img src="assets/img/life-gate.jpg" alt="Illustration: a worker with a torch opens the site gate for two rescuers at night" loading="lazy"><figcaption>This way. It is still there.</figcaption></figure>
      <figure class=""><img src="assets/img/life-shade.jpg" alt="Illustration: a worker props cardboard to shade a grounded baby bird inside a ring of cones" loading="lazy"><figcaption>Shade, from a distance.</figcaption></figure>
      <figure class="w2"><img src="assets/img/life-phones.jpg" alt="Illustration: three workers laugh over a photo of a pangolin on a phone" loading="lazy"><figcaption>Tonight's story for home.</figcaption></figure>
      <figure class="w2"><img src="assets/img/life-wash.jpg" alt="Illustration: a worker in a sarong at a standpipe watches a colugo glide past at dusk" loading="lazy"><figcaption>After the shift, the forest performs.</figcaption></figure>
      <figure class="w2"><img src="assets/img/life-crane.jpg" alt="Illustration: a crane operator points from the cab at a sea eagle flying level with him" loading="lazy"><figcaption>Eye level with an eagle.</figcaption></figure>
    </div>
    <p class="note rv" style="margin-top:12px">These ten pictures are illustrations made for this page. They show no real person and no real rescue.</p>
  </div>
</section>

<section class="sec" id="next-hero" style="padding-top:0">
  <div class="wrap">
    <div class="pw rv">
      <div class="pw-head">
        <div><span class="eyebrow">Your site, next</span><h2>The next one could be <span class="grad">your crew.</span></h2></div>
        <div class="cta"><a class="btn gold" href="index.html#report">Know what to do <span>›</span></a><a class="btn ghostw" href="poster.html">Print the site poster <span>›</span></a><a class="btn ghostw" href="volunteer.html#pledge">Pledge your site <span>›</span></a><a class="btn ghostw" href="volunteer.html#join">Volunteer <span>›</span></a><a class="btn ghostw" href="radar.html">Clearing radar <span>›</span></a></div>
      </div>
    </div>
  </div>
</section>

''' % (len(SG) + len(WORLD), 4, "".join(card(n, c) for n, c in enumerate(SG)), "".join(card(n, c) for n, c in enumerate(WORLD)), "".join(card(n, c) for n, c in enumerate(GUARD)))
wr("heroes.html", head + MAIN + foot)

# menu on every page, with the new item
MENU = [("index.html", "Home", ""), ("why.html", "Why ACRES", ""), ("impact.html", "Effective altruism", ""), ("volunteer.html", "Engineers &amp; contractors", "spot"),
        ("heroes.html", "Site heroes", ""), ("index.html#report", "Rescue, or not?", ""), ("give.html", "Corporate programme", "")]
for f in glob.glob("*.html"):
    s = rd(f)
    if False:   # the menu is written by build_menu.py
        items = "".join('\n    <li><a%s href="%s"%s>%s</a></li>' % (' class="spot"' if c else "", h, ' aria-current="page"' if h == f else "", t) for h, t, c in MENU)
        s = re.sub(r'<ul id="menu">.*?</ul>', lambda m: '<ul id="menu">' + items + "\n  </ul>", s, count=1, flags=re.S)
    s = re.sub(r'(assets/(?:site|map|guide)\.(?:css|js))(\?v=[\w.-]+)?"', r'\1?v=' + ver + '"', s)
    wr(f, s)

# home: a way in from the spotlight strip and the closing cards
s = rd("index.html")
a = '<a class="btn ghostw" href="volunteer.html#join">Volunteer <span>›</span></a></div>\n      </div>\n      <div class="pw-grid">'
if a in s:
    s = s.replace(a, '<a class="btn ghostw" href="volunteer.html#join">Volunteer <span>›</span></a><a class="btn ghostw" href="heroes.html">Meet the site heroes <span>›</span></a></div>\n      </div>\n      <div class="pw-grid">', 1)
a = '      <a class="gocard rv" href="give.html"'
if a in s and 'href="heroes.html" style="--d:.15s"' not in s:
    s = s.replace(a, '      <a class="gocard rv" href="heroes.html" style="--d:.15s"><i class="ph" style="background-image:url(assets/img/illus-watch-a.jpg);background-position:30% 50%"></i><span>Site heroes</span><b>The hero was already on site.</b><em>Read the cases ›</em></a>\n' + a, 1)
wr("index.html", s)
s = rd("volunteer.html")
a = '<a class="link" href="#works">See ACRES\' published list <span>›</span></a></div>'
if a in s and "heroes.html\">Meet" not in s:
    s = s.replace(a, '<a class="link" href="#works">See ACRES\' published list <span>›</span></a><a class="link" href="heroes.html">Meet the site heroes <span>›</span></a></div>', 1)
wr("volunteer.html", s)

c = rd("assets/site.css")
if "/* ───────── SITE HEROES" not in c:
    c += r'''

/* ───────── SITE HEROES ───────── */
.hx-hero{min-height:clamp(420px,62vh,640px)}
.hx-hero::before{background:linear-gradient(90deg,rgba(6,11,8,.9),rgba(6,11,8,.55) 44%,rgba(6,11,8,.05) 70%),linear-gradient(180deg,rgba(6,11,8,.5),transparent 30%,rgba(6,11,8,.7))}
.hx-hero h1{font-size:clamp(44px,7vw,112px)}
.hx-sub{font-size:clamp(18px,1.8vw,26px);color:rgba(255,255,255,.9);margin-top:16px;max-width:24em;line-height:1.3;font-weight:500}
.hx-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:22px;align-items:start}
.hx-grid.four{grid-template-columns:repeat(4,1fr)}
.hx{background:radial-gradient(130% 120% at 100% 0%,#1b4a33,#0d1711 64%);color:#fff;border-radius:var(--r);padding:clamp(18px,1.8vw,26px);display:flex;flex-direction:column;min-height:clamp(300px,24vw,360px);transition:transform .35s var(--ease)}
.hx:hover{transform:translateY(-4px)}
.hx-top{display:flex;justify-content:space-between;gap:10px;font-size:12.5px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:rgba(255,255,255,.62)}
.hx-an{align-self:flex-start;margin-top:14px;font-size:13px;font-weight:650;padding:5px 12px;border-radius:99px;background:rgba(168,215,138,.16);color:#bfe3a0}
.hx-tool{display:block;margin-top:12px;font-size:clamp(30px,3vw,50px);font-weight:700;letter-spacing:-.045em;line-height:.98;color:#ffcf6b;text-transform:uppercase}
.hx h3{font-size:clamp(18px,1.5vw,22px);font-weight:600;letter-spacing:-.02em;line-height:1.2;margin-top:12px;color:#fff}
.hx-end{margin-top:auto;padding-top:16px;font-size:15px;line-height:1.35;color:#9be8a4;font-weight:550;padding-left:24px;position:relative}
.hx-end::before{content:"";position:absolute;left:2px;bottom:.42em;width:11px;height:6px;border-left:2.5px solid #7fe08a;border-bottom:2.5px solid #7fe08a;transform:rotate(-45deg)}
.hx details{margin-top:14px;border-top:1px solid rgba(255,255,255,.14);padding-top:12px;font-size:15px;line-height:1.45;color:rgba(255,255,255,.84)}
.hx summary{cursor:pointer;list-style:none;font-weight:650;color:#fff;display:flex;justify-content:space-between;align-items:center}
.hx summary::-webkit-details-marker{display:none}
.hx summary::after{content:"+";width:28px;height:28px;border-radius:50%;background:#ffb21a;color:#17120a;display:grid;place-items:center;font-size:19px;font-weight:600;transition:transform .3s var(--ease)}
.hx details[open] summary::after{transform:rotate(45deg)}
.hx details p{margin-top:10px}
.hx-used{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}
.hx-used span{font-size:12.5px;font-weight:600;padding:5px 11px;border-radius:99px;background:rgba(255,255,255,.1)}
.hx-les{color:#ffcf6b;font-weight:550}
.hx details a{display:inline-block;margin-top:12px;font-size:13px;color:#a8d78a}
.hx-band{position:relative;border-radius:var(--r2);overflow:hidden;min-height:clamp(320px,34vw,520px);display:flex;align-items:flex-end;color:#fff;isolation:isolate}
.hx-band img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:60% 40%;z-index:-2}
.hx-band::before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(90deg,rgba(6,11,8,.92),rgba(6,11,8,.55) 42%,rgba(6,11,8,0) 66%)}
.hx-band .illus{position:absolute;right:14px;top:14px;font-size:12px;background:rgba(6,11,8,.7);color:rgba(255,255,255,.88);padding:5px 11px;border-radius:99px}
.hx-band>div{padding:clamp(22px,3.4vw,52px);max-width:34em}
.hx-band .eyebrow{color:#ffb21a}
.hx-band ol{list-style:none;padding:0;counter-reset:hb;display:grid;gap:2px}
.hx-band li{counter-increment:hb;font-size:clamp(40px,6vw,92px);font-weight:650;letter-spacing:-.05em;line-height:1}
.hx-band li::before{content:counter(hb);font-size:.34em;font-weight:650;color:#ffcf6b;vertical-align:top;margin-right:.5em;letter-spacing:0}
.hx-band p{font-size:clamp(16px,1.4vw,20px);color:rgba(255,255,255,.86);margin-top:16px;max-width:24em;line-height:1.4}
#next-hero .pw h2{max-width:none}
@media (min-width:1101px){.go4{grid-template-columns:repeat(5,1fr)}}
@media (max-width:1700px){.brand small{display:none}}
@media (max-width:1540px){
  .nav ul{display:none}
  .menu-btn{display:inline-block;margin-left:auto}
  .nav.open ul{display:flex;position:absolute;top:52px;left:0;right:0;flex-direction:column;align-items:stretch;gap:2px;background:rgba(255,255,255,.98);color:var(--ink);padding:10px 14px 14px;font-size:17px;opacity:1;border-radius:0 0 22px 22px;box-shadow:0 20px 40px -20px rgba(23,32,26,.4)}
  .nav.open ul li{padding:0;border:0}
  .nav.open ul a{padding:12px 14px}
  .nav.open ul a:hover{background:rgba(23,32,26,.06)}
  .nav.open ul a[aria-current=page]{background:var(--ink);color:#fff}
}
@media (max-width:1300px){.hx-grid.four{grid-template-columns:1fr 1fr}}
@media (max-width:1000px){.hx-grid{grid-template-columns:1fr 1fr}}
@media (max-width:700px){.hx-grid,.hx-grid.four{grid-template-columns:1fr}.hx{min-height:0}}
'''
    wr("assets/site.css", c)

c = rd("CONFIRM-WITH-ACRES.md")
if "## 19. Site heroes" not in c:
    c += """
## 19. Site heroes page (`heroes.html`)
- **Thirteen cases of site crews saving wild animals**: four in Singapore, nine abroad (USA, Canada, India). Each was read at its source on 30 Nov 2026 and summarised in CVC's own words, with the source linked on the card. No news photographs are used; the two pictures on the page are computer-generated and marked "Illustration".
- **Only the first case (the owl ACRES named Nila) is an ACRES case.** ACRES should confirm it is content to appear beside cases it had no part in, and say whether it has more Singapore cases of its own to put first.
- **Two Singapore cases need care.** In Mandai (2023) the workers coaxed a pangolin out with a stick; the card adds that today's advice is to call ACRES first. In Upper Thomson (2017) the report says only that the baby pangolin was "found alone at a construction site" and raised by Wildlife Reserves Singapore; the card does not claim who found it.
- **Left out because the source could not be opened:** baby foxes spotted by a worker before a demolition in San Diego, and a sandhill crane nest guarded by a road contractor in Jacksonville.
- The menu has a new item, "Site heroes".
"""
    wr("CONFIRM-WITH-ACRES.md", c)

pages = sorted(glob.glob("*.html"))
text = "".join(rd(p) for p in pages) + "".join(rd(f) for f in ("assets/site.css", "assets/map.css", "assets/site.js", "assets/map.js", "assets/guide.js"))
used = set(re.findall(r"img/([\w-]+\.(?:jpg|webp|svg|png|mp4))", text))
files = pages + ["assets/site.css", "assets/site.js", "assets/map.css", "assets/map.js", "assets/guide.js", "assets/ACRES-CSR-Deck-2026.pdf",
                 "assets/data/sightings.json", "assets/data/sites.json", "assets/data/rare.json", "assets/data/guide.json"] + sorted("assets/img/" + u for u in used)
missing = [f for f in files if not os.path.exists(f)]
with zipfile.ZipFile("../acres-volunteer-site-deploy.zip", "w", zipfile.ZIP_DEFLATED) as z:
    for f in files:
        if f not in missing: z.write(f)
print("heroes page built:", len(SG), "Singapore +", len(WORLD), "world | missing:", missing, "| zip", os.path.getsize("../acres-volunteer-site-deploy.zip") // 1024, "KB")
import subprocess
subprocess.run([sys.executable, "build_menu.py", ver])
