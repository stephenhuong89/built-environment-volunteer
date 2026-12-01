"""Write the same menu into every page, with the current page marked.

    python build_menu.py [version]

'Engineers & contractors' and 'Shop (demo)' each carry a sub-menu, so the bar stays short.
"""
import glob, os, re, sys
os.chdir(os.path.dirname(os.path.abspath(__file__)))
CARET = '<svg viewBox="0 0 12 8" aria-hidden="true"><path d="M1.5 1.5L6 6l4.5-4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
TOP = [("index.html", "Live map"), ("why.html", "Why ACRES"), None, ("index.html#report", "Rescue, or not?"), ("give.html", "Corporate programme"), "shop"]
SHOP = [("shop.html", "La Galerie"), ("unwrapped.html", "Street Unwrapped"), ("angbao.html", "Wild Ang Bao"), ("square.html", "My grandfather's square"), ("kids.html", "Little Towkays"), ("wayhome.html", "Ticket Home"), ("auction.html", "Auction Night"), ("sitewear.html", "Built Different"), ("game.html", "Wild Neighbours GO")]
SUB = [("volunteer.html", "What your trade can do"), ("impact.html", "Effective altruism"), ("heroes.html", "Site heroes"), ("insights.html", "What the data says"), ("election.html", "Wild Neighbour of the Year (demo)"), ("company.html", "For your director")]
# Each shop wears its own small logo in the Shopres menu: (class, lettering). The styles are in site.css (.sm-...).
LOGO = {"shop.html": ("gal", "La Galerie"), "unwrapped.html": ("uw", "Street <b>Unwrapped</b>"), "angbao.html": ("ab", "Wild <b>Ang Bao</b>"), "square.html": ("sq", "My grandfather's <b>square</b>"), "kids.html": ("kid", "Little <b>Towkays</b>"),
        "wayhome.html": ("home", "Ticket <b>Home</b>"), "auction.html": ("auc", "Auction Night"), "sitewear.html": ("blt", "Built <b>Different</b>"), "game.html": ("go", "Wild Neighbours <b>GO</b>")}
# Two display faces used only by those logos, cut down to the letters they need. Pages that already load the full face skip theirs.
FACES = [("Cormorant", '<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@1,600&display=swap&text=La%20Gleri" rel="stylesheet"><!-- sm-face -->'),
         ("Fredoka", '<link href="https://fonts.googleapis.com/css2?family=Fredoka:wght@700&display=swap&text=Wild%20NeghbousGO" rel="stylesheet"><!-- sm-face -->')]

# The strip at the foot of every Shopres page: the other six, so nobody reaches a dead end.
MORE = {"shop.html": ("Your street's wild neighbours, framed.", "background-image:url(assets/img/scene-home.jpg)"),
        "square.html": ("A square kilometre with your name on it.", "background:repeating-linear-gradient(90deg,rgba(255,255,255,.12) 0 1px,transparent 1px 22px),repeating-linear-gradient(0deg,rgba(255,255,255,.12) 0 1px,transparent 1px 22px),linear-gradient(160deg,#ffcf6b,#3f8a4e 45%,#12382a)"),
        "kids.html": ("Kids' art, sold for the wild.", "background-image:url(assets/img/kids-stars.jpg);background-position:72% center"),
        "wayhome.html": ("Buy a wild neighbour its ticket home.", "background-image:url(assets/img/home-sea.jpg);background-position:74% center"),
        "auction.html": ("Artists give. Collectors bid.", "background-image:url(assets/img/lot-night.jpg);background-position:68% center"),
        "sitewear.html": ("Construction fashion and gym.", "background-image:url(assets/img/wear-crew.jpg)"),
        "unwrapped.html": ("Your street's year, in seven cards.", "background:repeating-radial-gradient(circle at 100% 0,rgba(255,210,63,.9) 0 10px,rgba(242,89,28,1) 10px 26px)"),
        "angbao.html": ("A red packet with a rescue inside.", "background-image:url(assets/img/ab-otter.jpg)"),
        "game.html": ("Spot them all. Catch none.", "background-image:url(assets/img/go-squad.jpg);background-position:56% center")}


def more(page):
    tiles = "".join('<a href="%s" style="%s"><b>%s</b><span>%s</span></a>' % (h, MORE[h][1], t, MORE[h][0]) for h, t in SHOP if h != page)
    return '<!-- sr-more --><nav class="sr-more" aria-label="More from Shopres"><h2>More from <span>Shopres</span></h2><div>' + tiles + "</div></nav><!-- /sr-more -->" + chr(10) + chr(10)


# While the site is a demo awaiting ACRES' agreement, every page asks search engines not to list it.
# Set this to False (and delete the tag from the pages) when the site is ready to be found.
BASE = "https://stephenhuong89.github.io/built-environment-volunteer/"   # where the site is published; change it if the address changes
DEMO_NOINDEX = True
NOINDEX = '<meta name="robots" content="noindex"><!-- demo: remove when ACRES agrees -->'


def menu(page):
    cur = lambda h: ' aria-current="page"' if h == page else ""
    out = []
    for item in TOP:
        if item is None:
            inside = page in [h for h, _ in SUB]
            subs = "".join('\n        <li><a href="%s"%s>%s</a></li>' % (h, cur(h), t) for h, t in SUB)
            out.append('\n    <li class="has-sub"><a class="spot%s" href="volunteer.html" aria-haspopup="true">Engineers &amp; contractors%s</a>\n      <ul class="sub">%s\n      </ul>\n    </li>' % (" cur" if inside else "", CARET, subs))
        elif item == "shop":
            inside = page in [h for h, _ in SHOP]
            subs = "".join('\n        <li><a class="sm sm-%s" href="%s"%s><i></i><span>%s</span></a></li>' % (LOGO[h][0], h, cur(h), LOGO[h][1]) for h, t in SHOP)
            out.append('\n    <li class="has-sub"><a class="dd" href="shop.html" aria-haspopup="true" aria-label="Shopres, shop for ACRES (demo)"%s><span class="swm" aria-hidden="true">Sho<svg viewBox="0 0 14 20"><circle cx="7" cy="9" r="4.3" fill="none" stroke="currentColor" stroke-width="3"/><path d="M1.6 4v15.5" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path class="a" d="M12.4 4.4V14" stroke-width="3" stroke-linecap="round"/></svg><b>cres</b></span><span class="dm">demo</span>%s</a>\n      <ul class="sub">%s\n      </ul>\n    </li>' % (' aria-current="page"' if inside else "", CARET, subs))
        else:
            out.append('\n    <li><a href="%s"%s>%s</a></li>' % (item[0], cur(item[0]), item[1]))
    return '<ul id="menu">' + "".join(out) + "\n  </ul>\n  "


ver = sys.argv[1] if len(sys.argv) > 1 else None
n = 0
for f in sorted(glob.glob("*.html")):
    s = open(f, encoding="utf-8").read()
    s2, k = re.subn(r'<ul id="menu">.*?</ul>\s*(?=<button class="menu-btn")', lambda m: menu(f), s, count=1, flags=re.S)
    if ver:
        s2 = re.sub(r'(assets/(?:site|map|guide|radar|duty|insights|sea|shop|poster|optout|election|basket|square|season|screen|kids|pack|slogans|auction|adopt|gifts|game|market|sitewear|unwrap|optout|angbao|brief|watch|forecast)\.(?:css|js))(\?v=[\w.-]+)?"', r'\1?v=' + ver + '"', s2)
    s2 = re.sub(r'<link href="https://fonts.googleapis.com/[^"]*" rel="stylesheet"><!-- sm-face -->\n', "", s2)
    add = "".join(tag + chr(10) for key, tag in FACES if ("family=" + key) not in s2)
    s2 = s2.replace('<link rel="stylesheet" href="assets/site.css', add + '<link rel="stylesheet" href="assets/site.css', 1)
    if f in MORE:
        s2 = re.sub(r"<!-- sr-more -->.*?<!-- /sr-more -->\s*", "", s2, flags=re.S)
        at = '<div class="sr-seat">' if '<div class="sr-seat">' in s2 else "<footer>"
        s2 = s2.replace(at, more(f) + at, 1)
    if DEMO_NOINDEX and 'name="robots"' not in s2:
        s2 = re.sub(r'(<meta charset=[^>]*>)', lambda m: m.group(1) + chr(10) + NOINDEX, s2, count=1)
    # link previews (WhatsApp, LinkedIn): these need full addresses, a relative picture path shows nothing
    if 'property="og:image"' in s2:
        s2 = re.sub(r'<meta property="og:image" content="[^"]*">', '<meta property="og:image" content="%sassets/img/og-card.jpg">' % BASE, s2, count=1)
        if 'property="og:url"' not in s2:
            s2 = s2.replace('<meta property="og:image"', '<meta property="og:url" content="%s%s">\n<meta property="og:type" content="website">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n<meta name="twitter:card" content="summary_large_image">\n<meta property="og:image"' % (BASE, "" if f == "index.html" else f), 1)
        t = re.search(r"<title>(.*?)</title>", s2, re.S)
        if t and f != "index.html":
            s2 = re.sub(r'<meta property="og:title" content="[^"]*">', lambda m: '<meta property="og:title" content="%s">' % t.group(1).strip().replace('"', "&quot;"), s2, count=1)
    if s2 != s:
        open(f, "w", encoding="utf-8").write(s2)
    n += k
print("menu written into", n, "pages")
