"""Uygulama simgesini (Resources/AppIcon.icns) üretir. Gerekirse: python3 scripts/make_icon.py"""
from PIL import Image, ImageDraw, ImageFilter
import math, os

S = 1024
img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
# Krem → lila gradyan arka plan
bg = Image.new("RGBA", (S, S))
px = bg.load()
for y in range(S):
    for x in range(S):
        t = (x + y) / (2 * S)
        r = int(252 * (1 - t) + 214 * t); g = int(246 * (1 - t) + 204 * t); b = int(236 * (1 - t) + 240 * t)
        px[x, y] = (r, g, b, 255)
mask = Image.new("L", (S, S), 0)
ImageDraw.Draw(mask).rounded_rectangle([100, 100, S - 100, S - 100], radius=185, fill=255)
img.paste(bg, (0, 0), mask)

def star(draw, cx, cy, R, r, fill):
    pts = []
    for i in range(8):
        a = math.pi / 4 * i - math.pi / 2
        rad = R if i % 2 == 0 else r
        pts.append((cx + rad * math.cos(a), cy + rad * math.sin(a)))
    draw.polygon(pts, fill=fill)

glow = Image.new("RGBA", (S, S), (0, 0, 0, 0))
gd = ImageDraw.Draw(glow)
gd.ellipse([300, 300, 724, 724], fill=(230, 190, 100, 150))
glow = glow.filter(ImageFilter.GaussianBlur(70))
img = Image.alpha_composite(img, Image.composite(glow, Image.new("RGBA", (S, S)), mask))
d = ImageDraw.Draw(img)
star(d, 512, 520, 260, 62, (201, 162, 74, 255))
star(d, 720, 300, 90, 22, (225, 196, 122, 255))
star(d, 320, 730, 70, 17, (169, 155, 214, 255))
img.save(os.path.join(os.path.dirname(__file__), "..", "Resources", "AppIcon.icns"))
img.resize((256, 256)).save(os.path.join(os.path.dirname(__file__), "..", "docs", "icon.png"))
