"""
Process the merchant material image:
1. Remove green-screen background (chroma key)
2. Crop the main character (full body sitting on chair) from the left/center
3. Save as transparent PNG
"""
from PIL import Image, ImageFilter
import numpy as np
import os
import sys

# 支持命令行参数：python process_merchant.py <输入图> [输出图]
PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.environ.get(
    "MERCHANT_SRC",
    sys.argv[1] if len(sys.argv) > 1 else os.path.join(PROJECT_ROOT, "upload/pasted_image_1786187639630.jpg"),
)

# --- 1. Load image ---
img = Image.open(SRC).convert("RGBA")
arr = np.array(img)
h, w = arr.shape[:2]
print(f"Loaded image: {w}x{h}")

r, g, b, a = arr[:, :, 0].astype(int), arr[:, :, 1].astype(int), arr[:, :, 2].astype(int), arr[:, :, 3]

# --- 2. Chroma key: remove green screen ---
greenness = (g - r) + (g - b)

green_mask = greenness > 40
soft_green = greenness > 10

alpha = a.copy()
alpha[green_mask] = 0
border = soft_green & ~green_mask
alpha[border] = (alpha[border] * 0.3).astype(np.uint8)

# De-spill
despill_mask = (g > r + 5) & (g > b + 5) & (~green_mask)
g2 = g.copy()
g2[despill_mask] = np.minimum(g[despill_mask], (r[despill_mask] + b[despill_mask]) / 2 + 15).astype(np.uint8)

arr[:, :, 1] = g2.astype(np.uint8)
arr[:, :, 3] = alpha.astype(np.uint8)

out = Image.fromarray(arr, "RGBA")

# --- 3. Crop the main character ---
left = int(w * 0.00)
right = int(w * 0.60)
top = int(h * 0.00)
bottom = int(h * 1.00)
cropped = out.crop((left, top, right, bottom))

bbox = cropped.getbbox()
if bbox:
    cropped = cropped.crop(bbox)
print(f"Cropped merchant size: {cropped.size}")

# --- 4. Slight edge smoothing ---
alpha_ch = cropped.split()[3]
alpha_blur = alpha_ch.filter(ImageFilter.GaussianBlur(0.6))
r2, g2c, b2c, _ = cropped.split()
final = Image.merge("RGBA", (r2, g2c, b2c, alpha_blur))

OUT = os.environ.get(
    "MERCHANT_OUT",
    sys.argv[2] if len(sys.argv) > 2 else os.path.join(PROJECT_ROOT, "public/merchant.png"),
)
final.save(OUT)
print(f"Saved merchant PNG to {OUT}: {final.size}")
