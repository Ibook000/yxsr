"""
处理新的已去背景的商人素材（增强版）：
1. 清理残留的绿色边缘（despill）
2. 清理半透明噪点
3. 裁剪透明留白
4. 边缘平滑
"""
from PIL import Image, ImageFilter
import numpy as np
import os
import sys

PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.environ.get(
    "MERCHANT_SRC",
    sys.argv[1] if len(sys.argv) > 1 else os.path.join(PROJECT_ROOT, "upload/微信图片_20260808190707_464_14.jpg-rmbg_副本.png"),
)
OUT = os.environ.get(
    "MERCHANT_OUT",
    sys.argv[2] if len(sys.argv) > 2 else os.path.join(PROJECT_ROOT, "public/merchant.png"),
)

img = Image.open(SRC).convert("RGBA")
print(f"Loaded: {img.size}")

arr = np.array(img).astype(int)
h, w = arr.shape[:2]
r, g, b, a = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2], arr[:, :, 3]

# 1. 残留绿色边缘 despill：g 明显大于 r 和 b 的像素，压低 g 通道
greenish = (g > r + 8) & (g > b + 8) & (a > 0)
g2 = g.copy()
g2[greenish] = np.minimum(g[greenish], ((r[greenish] + b[greenish]) / 2 + 12).astype(np.uint8))
arr[:, :, 1] = g2

# 2. 清理半透明噪点：alpha < 30 设为完全透明
a2 = np.where(a < 30, 0, a).astype(np.uint8)
arr[:, :, 3] = a2

img_clean = Image.fromarray(arr.astype(np.uint8), "RGBA")

# 3. 裁剪透明留白
bbox = img_clean.getbbox()
img_crop = img_clean.crop(bbox) if bbox else img_clean
print(f"Cropped: {img_crop.size}")

# 4. 边缘平滑
a_ch = img_crop.split()[3]
a_blur = a_ch.filter(ImageFilter.GaussianBlur(0.5))
r2, g2c, b2c, _ = img_crop.split()
final = Image.merge("RGBA", (r2, g2c, b2c, a_blur))

final.save(OUT)
print(f"Saved: {OUT}  size={final.size}")
