"""Save the 6 Dec 2026 PixelLab picks (prompts 163-164) into public/sprites/.

Run once, with Pillow:  python -I scripts/pixellab/save-6dec-round.py <candidates folder>
<candidates folder> holds batch1-candidates/ and batch2-candidates/ (frame_<i>.png, as downloaded
from PixelLab). Batch 1 art is cropped to its pixels; batch 2's stamps and branch icon keep their
32px badge disc; everything else has the disc cut out (the badge style references put one behind
every item) and is cropped. Nothing is scaled. Refuses to overwrite an existing file.
"""
import math
import os
import sys
from collections import deque

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SPRITES = os.path.join(ROOT, "public", "sprites")
NAVY = {(5, 11, 29), (12, 18, 41), (17, 19, 35), (2, 1, 12)}
EDGE = {(3, 1, 3), (2, 1, 12)}

BATCH1 = {0: "ceres", 1: "vesta", 2: "ganymede", 3: "titan", 4: "enceladus", 5: "uranus", 6: "miranda",
          7: "titania", 8: "neptune", 9: "pluto", 14: "arrokoth", 15: "heliopause",
          12: "heliopause-ring", 13: "probe-ring"}
STAMPS = ["ceres", "vesta", "jupiter", "europa", "ganymede", "saturn", "titan", "enceladus", "uranus",
          "miranda", "titania", "neptune", "pluto", "arrokoth", "heliopause"]
KEEP_DISC = {i: f"stamps/{s}" for i, s in enumerate(STAMPS)} | {30: "stamps/branch"}
CUT = {32: "flight/flame-1", 33: "flight/flame-2", 34: "flight/flame-3", 35: "flight/flame-4",
       36: "flight/comet", 37: "flight/sun", 38: "flight/vesta-small", 42: "flight/belt-asteroid",
       43: "flight/belt-kuiper", 44: "fleet/cold", 45: "fleet/ion", 46: "fleet/sail", 47: "fleet/hands",
       48: "fleet/chant", 49: "fleet/comet-lucky", 56: "medals/gold", 57: "medals/silver",
       58: "medals/bronze", 59: "trails/red-dust", 60: "trails/aurora", 61: "trails/ring-dust",
       62: "trails/geyser-plume", 63: "trails/fairy-light"}


def crop(im):
    bb = im.getbbox()
    return im.crop(bb) if bb else im


def cut_disc(im):
    w, h = im.size
    px = im.load()
    cx, cy = (w - 1) / 2, (h - 1) / 2
    gone = [[px[x, y][3] == 0 for y in range(h)] for x in range(w)]
    for x in range(w):
        for y in range(h):
            if px[x, y][:3] in EDGE and math.hypot(x - cx, y - cy) >= 13.0:
                gone[x][y] = True
    q = deque((x, y) for x in range(w) for y in range(h) if gone[x][y])
    while q:
        x, y = q.popleft()
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < w and 0 <= ny < h and not gone[nx][ny] and px[nx, ny][:3] in NAVY:
                gone[nx][ny] = True
                q.append((nx, ny))
    for x in range(w):
        for y in range(h):
            if gone[x][y]:
                px[x, y] = (0, 0, 0, 0)
    return crop(im)


def save(im, name):
    path = os.path.join(SPRITES, name + ".png")
    if os.path.exists(path):
        sys.exit(f"refusing to overwrite {path}")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    im.save(path, optimize=True)
    print(f"{name}.png  {im.width}x{im.height}")


def main(src):
    def load(batch, i):
        return Image.open(os.path.join(src, f"batch{batch}-candidates", f"frame_{i}.png")).convert("RGBA")

    for i, name in BATCH1.items():
        save(crop(load(1, i)), name)
    for i, name in KEEP_DISC.items():
        save(load(2, i), name)
    for i, name in CUT.items():
        save(cut_disc(load(2, i)), name)


if __name__ == "__main__":
    main(sys.argv[1])
