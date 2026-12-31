# Folds of cloth, lit from the upper left. The same folds in amber (Away) and in green (Available).
# python scripts/media/wallpaper.py 2560 1600 website/public/wallpaper   (needs numpy and Pillow)
import sys
import numpy as np
from PIL import Image
W, H = int(sys.argv[1]), int(sys.argv[2]); out = sys.argv[3]
x, y = np.meshgrid(np.linspace(0, 1.6, W, dtype=np.float32), np.linspace(0, 1, H, dtype=np.float32))
rng = np.random.default_rng(7)
def ramp(stops, t):
    t = np.clip(t, 0, 1); p = np.linspace(0, 1, len(stops)); s = np.array(stops, dtype=np.float32) / 255
    return np.stack([np.interp(t, p, s[:, c]) for c in range(3)], -1).astype(np.float32)
PAL = {
  "away": [(64, 24, 6), (150, 66, 8), (226, 128, 16), (250, 184, 48), (255, 224, 138), (255, 246, 214)],
  "available": [(3, 32, 24), (6, 84, 54), (24, 142, 78), (92, 196, 104), (178, 232, 140), (240, 252, 214)],
}
tone = 0.80 - 0.42 * y + 0.10 * np.sin(1.7 * x + 0.6)          # the light behind everything
N = 9
for i in range(N):
    k = i / (N - 1)
    a = 0.20 - 0.10 * k
    crest = (0.10 + 0.98 * k ** 1.05 + a * np.sin(2.15 * x + 0.75 * i + 0.5) + 0.055 * np.sin(4.6 * x - 1.15 * i)
             + (0.30 - 0.42 * k) * (x - 0.8) * 0.62)
    slope = np.gradient(crest, axis=1) * W / 1.6
    d = (y - crest) / np.sqrt(1 + slope ** 2)                    # distance below the fold's edge
    shade = np.exp(np.minimum(d, 0) * 13) * 0.36                 # what the fold in front casts behind it
    tone = np.where(d < 0, tone * (1 - shade), tone)
    lit = 0.5 - 0.34 * slope                                      # turned to the light, or away from it
    body = 0.24 + 0.46 * lit + 0.40 * np.exp(-np.maximum(d, 0) * 6.5) * (0.35 + lit) - 0.42 * np.clip(d * 1.5, 0, 1)
    body += 0.050 * np.sin(26 * d + 3 * x + i) * np.exp(-np.maximum(d, 0) * 4)   # soft ripples along it
    rim = np.exp(-(np.maximum(d, 0) / 0.0035)) * 0.20 * np.clip(lit + 0.25, 0, 1)
    edge = np.clip(d * H / 1.4 + 0.5, 0, 1)
    tone = tone * (1 - edge) + (body + rim) * edge
tone = np.clip(tone, 0, 1.02)
grain = rng.normal(0, 0.0045, (H, W, 1)).astype(np.float32)
for name, stops in PAL.items():
    im = np.clip(ramp(stops, tone) + grain, 0, 1)
    Image.fromarray((im * 255).astype(np.uint8)).save(f"{out}/{name}.jpg", quality=82, optimize=True, progressive=True)
