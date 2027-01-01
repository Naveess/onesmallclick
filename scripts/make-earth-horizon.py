"""Prompt 375: the Earth's edge at the bottom of the landing page's title screen, as pixel art in earth.png's colours.

    python -I scripts/make-earth-horizon.py     (needs Pillow)

Writes public/sprites/horizon-wide.png (shown 4x from 1024px up) and horizon-phone.png (shown 3x below that). Each is
see-through above the curve. The night side falls towards the bottom, so the page can go on from its last row.
"""
import math
import random
from pathlib import Path

from PIL import Image

OUT = Path(__file__).resolve().parent.parent / "public" / "sprites"
RGB = lambda h: tuple(int(h[i : i + 2], 16) for i in (1, 3, 5))
# Light to dark, all from earth.png.
SEA = [RGB(c) for c in ("#3d8fe0", "#0b6ace", "#095fb9", "#0955a3", "#094a8c", "#083b72", "#0d2249", "#091636", "#080d26")]
LAND = [RGB(c) for c in ("#aaad68", "#7c9b50", "#648544", "#476638", "#375033", "#3c4036", "#242e36", "#141f34", "#080d26")]
SAND = [RGB(c) for c in ("#efdcbb", "#dcb77e", "#b89762", "#8a8351", "#736141", "#5c503b", "#242e36", "#141f34", "#080d26")]
CLOUD = [RGB(c) for c in ("#fefefd", "#f8f9fa", "#d2e7f8", "#aacaec", "#6790be", "#346493", "#2c4d77", "#0d2249", "#080d26")]
CITY = RGB("#dcb77e")
AIR = [RGB("#d2e7f8"), RGB("#94d4fb"), RGB("#79b4ed"), RGB("#3d8fe0")]  # the air's own line, outside in
BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]


def noise(seed):
    """Smooth value noise, 0 to 1."""
    rnd = random.Random(seed)
    grid = [[rnd.random() for _ in range(64)] for _ in range(64)]

    def at(x, y):
        x0, y0 = math.floor(x), math.floor(y)
        fx, fy = x - x0, y - y0
        fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
        g = lambda i, j: grid[j % 64][i % 64]
        top = g(x0, y0) * (1 - fx) + g(x0 + 1, y0) * fx
        low = g(x0, y0 + 1) * (1 - fx) + g(x0 + 1, y0 + 1) * fx
        return top * (1 - fy) + low * fy

    return lambda x, y: (at(x, y) * 4 + at(x * 2 + 9, y * 2 + 5) * 2 + at(x * 4 + 3, y * 4 + 7)) / 7


def draw(name, w, h, r, seed, lit):
    """`r` is the curve's radius, `lit` how many pixels of daylight there are below the edge, all in art pixels."""
    land, cloud, dry = noise(seed), noise(seed + 1), noise(seed + 2)
    rnd = random.Random(seed + 3)
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    px = im.load()
    for y in range(h):
        for x in range(w):
            dx = x + 0.5 - w / 2
            depth = r - math.hypot(dx, r + 5 - (y + 0.5))  # pixels inside the edge
            if depth < 0:
                # A halo of loose pixels just outside the edge.
                if depth > -4 and BAYER[y % 4][x % 4] < (4 + depth) * 3:
                    px[x, y] = AIR[3] + (150,)
                continue
            if depth < 4:
                px[x, y] = AIR[int(depth)] + (255,)
                continue
            # Looking along the ground near the edge: the map squeezes up towards it.
            v = math.sqrt(depth) * 0.62
            u = dx / (26 + depth * 0.25)
            shade = min(8, max(0, (depth - 4) / lit * 8 + (BAYER[y % 4][x % 4] / 16 - 0.5) * 1.1))
            tone = int(shade)
            n = land(u + 20, v + 20)
            ramp = SEA
            if n > 0.56:
                ramp = SAND if dry(u * 1.3 + 7, v * 1.3) > 0.58 else LAND
            elif n > 0.545:
                tone = max(0, tone - 1)  # shallows
            if cloud(u * 1.1 + 40, v * 2.6 + 3) > 0.63:
                ramp = CLOUD
            px[x, y] = ramp[tone] + (255,)
            if ramp in (LAND, SAND) and 5 <= tone <= 7 and rnd.random() < 0.045:
                px[x, y] = CITY + (255,)
    im = im.quantize(64, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
    im.save(OUT / name, optimize=True)
    print(name, im.size, (OUT / name).stat().st_size, "bytes")


draw("horizon-wide.png", 640, 116, 560, 11, 84)
draw("horizon-phone.png", 344, 132, 270, 11, 84)
