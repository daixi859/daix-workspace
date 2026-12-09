
import math
import os

from PIL import Image, ImageDraw


def oklch_to_srgb(L, C, H):
    a = C * math.cos(math.radians(H))
    b = C * math.sin(math.radians(H))
    l_ = L + 0.3963377774 * a + 0.2158037573 * b
    m_ = L - 0.1055613458 * a - 0.0638541728 * b
    s_ = L - 0.0894841775 * a - 1.2914855480 * b
    l, m, s = l_ ** 3, m_ ** 3, s_ ** 3
    r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s
    g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s
    bb = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s

    def gamma(c):
        c = min(1.0, max(0.0, c))
        return 12.92 * c if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055

    return tuple(round(gamma(v) * 255) for v in (r, g, bb))


# 与 styles/tokens 一致的精确色值
BG = oklch_to_srgb(0.175, 0.006, 250) + (255,)      # neutral-1000（暗色 app 底）
ACCENT = oklch_to_srgb(0.55, 0.11, 190) + (255,)    # celadon-500（青瓷）
LIGHT = oklch_to_srgb(0.985, 0.002, 250) + (255,)   # neutral-50
MUTED = oklch_to_srgb(0.74, 0.008, 250) + (255,)    # neutral-400

S = 512
img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
d = ImageDraw.Draw(img)

# 底：圆角方
d.rounded_rectangle([28, 28, 484, 484], radius=112, fill=BG)

# 左侧导航竖条（青瓷）
d.rounded_rectangle([104, 116, 156, 396], radius=26, fill=ACCENT)

# 右侧内容条：长、中、短
d.rounded_rectangle([196, 116, 408, 208], radius=24, fill=LIGHT)
d.rounded_rectangle([196, 248, 352, 308], radius=24, fill=LIGHT)
d.rounded_rectangle([196, 348, 320, 392], radius=22, fill=MUTED)

os.makedirs("resources", exist_ok=True)
img.save("resources/icon.png")
img.save(
    "resources/icon.ico",
    sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)],
)
print("ok", oklch_to_srgb(0.55, 0.11, 190))
