"""Write the same menu into every page, with the current page marked.

    python build_menu.py [version]

'Engineers & contractors' carries a sub-menu, so the bar stays short.
"""
import glob, os, re, sys
os.chdir(os.path.dirname(os.path.abspath(__file__)))
CARET = '<svg viewBox="0 0 12 8" aria-hidden="true"><path d="M1.5 1.5L6 6l4.5-4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
TOP = [("index.html", "Live map"), ("why.html", "Why ACRES"), None, ("index.html#report", "Rescue, or not?"), ("give.html", "Corporate programme")]
SUB = [("volunteer.html", "What your trade can do"), ("impact.html", "Effective altruism"), ("heroes.html", "Site heroes")]
# While the site is a demo awaiting ACRES' agreement, every page asks search engines not to list it.
# Set this to False (and delete the tag from the pages) when the site is ready to be found.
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
        else:
            out.append('\n    <li><a href="%s"%s>%s</a></li>' % (item[0], cur(item[0]), item[1]))
    return '<ul id="menu">' + "".join(out) + "\n  </ul>\n  "


ver = sys.argv[1] if len(sys.argv) > 1 else None
n = 0
for f in sorted(glob.glob("*.html")):
    s = open(f, encoding="utf-8").read()
    s2, k = re.subn(r'<ul id="menu">.*?</ul>\s*(?=<button class="menu-btn")', lambda m: menu(f), s, count=1, flags=re.S)
    if ver:
        s2 = re.sub(r'(assets/(?:site|map|guide|radar|duty)\.(?:css|js))(\?v=[\w.-]+)?"', r'\1?v=' + ver + '"', s2)
    if DEMO_NOINDEX and 'name="robots"' not in s2:
        s2 = re.sub(r'(<meta charset=[^>]*>)', lambda m: m.group(1) + chr(10) + NOINDEX, s2, count=1)
    if s2 != s:
        open(f, "w", encoding="utf-8").write(s2)
    n += k
print("menu written into", n, "pages")
