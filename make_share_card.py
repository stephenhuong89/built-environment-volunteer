"""Draw the picture that WhatsApp, LinkedIn and the like show when the site's link is shared.

    python make_share_card.py

Writes assets/img/og-card.jpg (1200 x 630). The background is one of the site's own illustrations.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).parent
W, H = 1200, 630
bg = Image.open(ROOT / "assets/img/illus-watch-b.jpg").convert("RGB")
s = max(W / bg.width, H / bg.height)
bg = bg.resize((round(bg.width * s), round(bg.height * s)), Image.LANCZOS)
x0 = (bg.width - W) // 2; y0 = (bg.height - H) // 2
bg = bg.crop((x0, y0, x0 + W, y0 + H))
# darken towards the left, where the words go
shade = Image.new("L", (W, 1))
shade.putdata([int(235 * max(0, 1 - (x / (W * 0.78))) ** 0.9) + 40 for x in range(W)])
shade = shade.resize((W, H))
bg = Image.composite(Image.new("RGB", (W, H), (6, 11, 8)), bg, shade)


def font(name, size):
    for f in (name, "segoeuib.ttf", "arialbd.ttf"):
        try:
            return ImageFont.truetype("C:/Windows/Fonts/" + f, size)
        except OSError:
            continue
    return ImageFont.load_default()


d = ImageDraw.Draw(bg)
d.text((64, 70), "BUILT ENVIRONMENT VOLUNTEER  \u00b7  FOR ACRES", font=font("segoeuib.ttf", 24), fill=(207, 232, 154))
d.text((60, 150), "Lend your trade", font=font("segoeuib.ttf", 92), fill="white")
d.text((60, 250), "to the wild.", font=font("segoeuib.ttf", 92), fill=(207, 232, 154))
d.text((64, 392), "Engineers and contractors: one signature,", font=font("segoeui.ttf", 32), fill=(235, 240, 236))
d.text((64, 434), "one crew, one day a month.", font=font("segoeui.ttf", 32), fill=(235, 240, 236))
d.text((64, 548), "An appeal by CVC Engineers. Not an official ACRES site.", font=font("segoeui.ttf", 22), fill=(190, 200, 194))
d.text((W - 150, H - 44), "Illustration", font=font("segoeui.ttf", 20), fill=(215, 220, 216))
bg.save(ROOT / "assets/img/og-card.jpg", quality=84, optimize=True, progressive=True)
print("og-card.jpg written", (ROOT / "assets/img/og-card.jpg").stat().st_size // 1024, "KB")
