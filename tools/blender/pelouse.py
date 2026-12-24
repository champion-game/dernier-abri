# Sol « pelouse » inspiré du plateau dessiné d'Amine : herbe olive marbrée à coups de pinceau courbes,
# traces de terre rosée floues, dalles séparées par un joint noir avec un liseré clair et un clou d'angle.
# Usage : pelouse.py ext sortie.png bord_palissade
import sys, math, numpy as np
from PIL import Image, ImageDraw, ImageFilter
EXT = float(sys.argv[1]); OUT = sys.argv[2]; LO = float(sys.argv[3]); PX = 128
N = int(EXT * PX); C = 5.5; rng = np.random.default_rng(11)
def noise(cells, oct, seed):
    r = np.random.default_rng(seed); out = np.zeros((N, N), np.float32); amp = 1; tot = 0
    for o in range(oct):
        k = int(cells * 2 ** o) + 2
        g = (r.random((k, k)) * 255).astype(np.uint8)
        out += amp * np.asarray(Image.fromarray(g).resize((N, N), Image.BICUBIC), np.float32) / 255
        tot += amp; amp *= 0.5
    return out / tot
def col(h): return np.array([int(h[i:i+2], 16) for i in (1, 3, 5)], np.float32)
xs = (np.arange(N) + 0.5) / PX + C - EXT / 2
X, Y = np.meshgrid(xs, xs)
# 1. marbrure douce de l'herbe (pas d'aplats : fondu continu)
n1 = noise(EXT * 0.7, 4, 1) * 0.6 + noise(EXT * 2.2, 3, 5) * 0.4
t = np.clip((n1 - 0.32) / 0.36, 0, 1)[..., None]
img = col('#4d6019') * (1 - t) + col('#83922b') * t
# 2. traces de terre rosée, bords flous
n2 = noise(EXT * 1.3, 3, 2)
n2s = np.asarray(Image.fromarray((noise(EXT * 1.6, 3, 7) * 255).astype(np.uint8)).resize((N, N // 3)).resize((N, N), Image.BICUBIC), np.float32) / 255
sc = np.clip((n2s - 0.64) / 0.08, 0, 1) * 0.8
sc = np.asarray(Image.fromarray((sc * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(6)), np.float32)[..., None] / 255
img = img * (1 - sc) + col('#b8946a') * sc
im = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).convert('RGBA')
# 3. coups de pinceau courbes (brins d'herbe), clairs et sombres
lay = Image.new('RGBA', (N, N), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
for i in range(int(N * N / 12)):
    x, y = rng.random() * N, rng.random() * N
    a = rng.random() * 6.283; L = rng.uniform(4, 10); bend = rng.uniform(-0.8, 0.8)
    pts = []
    for s in range(4):
        pts.append((x, y)); x += math.cos(a) * L / 3; y += math.sin(a) * L / 3; a += bend / 3
    light = rng.random() < 0.5
    c = (160, 170, 56, int(rng.uniform(25, 60))) if light else (50, 64, 16, int(rng.uniform(25, 60)))
    d.line(pts, fill=c, width=1 if rng.random() < 0.7 else 2)
for i in range(int(N * N / 90)):
    x, y = rng.random() * N, rng.random() * N
    light = rng.random() < 0.55
    c = (168, 178, 60, int(rng.uniform(45, 85))) if light else (44, 56, 14, int(rng.uniform(45, 85)))
    base = rng.random() * 6.283
    for k in range(3):
        a = base + (k - 1) * 0.45; L = rng.uniform(5, 9)
        d.line([(x, y), (x + math.cos(a) * L * 0.5 + math.cos(a + 1.2) * 1.2, y + math.sin(a) * L * 0.5 + math.sin(a + 1.2) * 1.2), (x + math.cos(a) * L, y + math.sin(a) * L)], fill=c, width=2)
im = Image.alpha_composite(im, lay.filter(ImageFilter.GaussianBlur(0.5)))
# 4. dalles : liseré clair sous le joint du haut et à droite du joint de gauche, léger assombrissement des bords
a = np.asarray(im, np.float32)
fx, fy = np.mod(X, 1), np.mod(Y, 1)
inside = (X > 1) & (X < 10) & (Y > 1) & (Y < 10)
de = np.minimum(np.minimum(fx, 1 - fx), np.minimum(fy, 1 - fy))
vig = 1 - 0.14 * np.clip(1 - de / 0.14, 0, 1) * inside
a[..., :3] *= vig[..., None]
hl = inside & (((fy > 0.025) & (fy < 0.04)) | ((fx > 0.025) & (fx < 0.04)))
a[hl, :3] = a[hl, :3] * 0.5 + col('#a8be46') * 0.5
grout = inside & ((de < 0.024))
on_grid = (X >= 0.98) & (X <= 10.02) & (Y >= 0.98) & (Y <= 10.02)
gx_line = (np.abs(X - np.round(X)) < 0.024) & on_grid
gy_line = (np.abs(Y - np.round(Y)) < 0.024) & on_grid
a[gx_line | gy_line, :3] = col('#15130a')
# clous d'angle
cx, cy = np.round(X), np.round(Y)
stud = (np.hypot(X - cx, Y - cy) < 0.05) & on_grid
ring = (np.hypot(X - cx, Y - cy) < 0.062) & on_grid & ~stud
a[ring, :3] = col('#15130a'); a[stud, :3] = col('#34401a')
# ombre au pied du rempart (côté intérieur), plus marquée en haut et à gauche (soleil en haut à gauche)
dw = np.minimum(np.minimum(X - 1, 10 - X), np.minimum(Y - 1, 10 - Y))
sh = np.clip(1 - dw / 0.35, 0, 1) ** 1.5 * 0.45
a[..., :3] *= (1 - sh * ((X > 0.6) & (X < 10.4) & (Y > 0.6) & (Y < 10.4)))[..., None]
# 5. routes (couleurs des panneaux) par-dessus, bords bruités, tirets crème
n3 = noise(EXT * 6, 2, 3)
e = (n3 - 0.5) * 0.08
dx, dy = np.abs(X - C) + e, np.abs(Y - C) + e
road = (dx < 0.44) | (dy < 0.44); edge = ((dx < 0.5) | (dy < 0.5)) & ~road
a[edge, :3] = col('#2e2219'); a[road, :3] = col('#6a432c')
a[road & (n2 > 0.6), :3] = col('#764b31')
rut = road & ((np.abs(dx - 0.25) < 0.035) | (np.abs(dy - 0.25) < 0.035)); a[rut, :3] = col('#4a2c1c')
dashV = (np.abs(X - C) < 0.045) & (np.mod(Y, 0.5) > 0.12) & (np.mod(Y, 0.5) < 0.38) & (np.abs(Y - C) > 0.6)
dashH = (np.abs(Y - C) < 0.045) & (np.mod(X, 0.5) > 0.12) & (np.mod(X, 0.5) < 0.38) & (np.abs(X - C) > 0.6)
a[dashV | dashH, :3] = col('#ebc794')
# 6. rien hors de la palissade, sauf le bout des routes
hi = 11 - LO
keep = ((X > LO) & (X < hi) & (Y > LO) & (Y < hi)) | (np.abs(X - C) < 0.5) | (np.abs(Y - C) < 0.5)
a[..., 3] = keep * 255
Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(OUT)
