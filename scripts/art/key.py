#!/usr/bin/env python3
"""Chroma-key a product photograph shot on a flat green or magenta background into a trimmed, square, transparent WebP.

usage: key.py SRC.png OUT.webp --bg {green,magenta} [--silver] [--fill-holes] [--size 384]

--silver      desaturate colour spill on chrome and silver pieces (removes the pink or green fringe)
--fill-holes  make enclosed see-through regions opaque again (wheels, windscreens) so they do not show the cell behind
Needs Pillow and numpy.
"""
import argparse
import numpy as np
from collections import deque
from PIL import Image, ImageFilter


def enclosed_holes(opaque: np.ndarray) -> np.ndarray:
    """Transparent pixels not connected to the image border."""
    h, w = opaque.shape
    seen = np.zeros((h, w), bool)
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if not opaque[y, x] and not seen[y, x]:
                seen[y, x] = True; q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if not opaque[y, x] and not seen[y, x]:
                seen[y, x] = True; q.append((y, x))
    while q:
        y, x = q.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and not opaque[ny, nx] and not seen[ny, nx]:
                seen[ny, nx] = True; q.append((ny, nx))
    return ~opaque & ~seen


def key(src, bg, silver=False, fill_holes=False, size=384):
    a = np.array(Image.open(src).convert("RGB")).astype(float)
    R, G, B = a[:, :, 0], a[:, :, 1], a[:, :, 2]
    den = np.maximum(np.maximum(R, np.maximum(G, B)), 20)
    if bg == "green":
        m = (G - np.maximum(R, B)) / den
        lo, hi = 0.10, 0.30
        a[:, :, 1] = G - np.clip(G - np.maximum(R, B), 0, None) * 0.9
    else:
        m = (np.minimum(R, B) - G) / den
        lo, hi = 0.12, 0.32
        d = np.clip(np.minimum(R, B) - G, 0, None) * 0.85
        a[:, :, 0] = R - d
        a[:, :, 2] = B - d
    alpha = 1 - np.clip((m - lo) / (hi - lo), 0, 1)
    if fill_holes:
        holes = enclosed_holes(alpha > 0.5)
        # Only fill small enclosed regions; a large one is a real gap in the object.
        alpha[holes] = 1.0
    if silver:
        lum = a.mean(axis=2, keepdims=True)
        spill = np.clip((m + 0.02) * 6, 0, 1)[..., None]
        a = a * (1 - spill * 0.85) + lum * spill * 0.85
        sat = (a.max(axis=2) - a.min(axis=2))[..., None]
        a = a * 0.6 + a.mean(axis=2, keepdims=True) * 0.4 * (sat > 14) + a * 0.4 * (sat <= 14)
    al = Image.fromarray((np.clip(alpha, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.9))
    rgba = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).convert("RGBA")
    rgba.putalpha(al)
    box = al.point(lambda v: 255 if v > 24 else 0).getbbox()
    rgba = rgba.crop(box)
    w, h = rgba.size
    s = int(max(w, h) * 1.06)
    canvas = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    canvas.paste(rgba, ((s - w) // 2, (s - h) // 2))
    return canvas.resize((size, size), Image.LANCZOS)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("src"); ap.add_argument("out")
    ap.add_argument("--bg", choices=["green", "magenta"], required=True)
    ap.add_argument("--silver", action="store_true"); ap.add_argument("--fill-holes", action="store_true")
    ap.add_argument("--size", type=int, default=384)
    o = ap.parse_args()
    key(o.src, o.bg, o.silver, o.fill_holes, o.size).save(o.out, "WEBP", quality=88, method=6)
