# Ghép tranh màn cuối vào khung 941x1871: tranh rộng 941 đặt ở y=175, trên nối trời (lật + mờ dần), dưới nối cỏ (lật).
import sys
from PIL import Image, ImageFilter
import numpy as np
src, out = sys.argv[1], sys.argv[2]
W, Y, H = 941, 175, 1871
im = Image.open(src).convert('RGB')
h = round(W * im.height / im.width)
im = im.resize((W, h), Image.LANCZOS)
c = Image.new('RGB', (W, H))
c.paste(im, (0, Y))
top = im.crop((0, 0, W, Y)).transpose(Image.FLIP_TOP_BOTTOM)
t = np.asarray(top).astype(float); b = np.asarray(top.filter(ImageFilter.GaussianBlur(40))).astype(float)
a = np.linspace(1, 0, Y)[:, None, None]  # hàng 0 mờ hẳn, sát mép tranh rõ
c.paste(Image.fromarray((b * a + t * (1 - a)).astype('uint8')), (0, 0))
rest = H - Y - h
# dưới: chỉ lấy dải cỏ cuối tranh (không có váy), lật xen kẽ cho liền mạch
S = 110; strip = im.crop((0, h - S, W, h)); y = Y + h; k = 0
while y < H:
    t = strip.transpose(Image.FLIP_TOP_BOTTOM) if k % 2 == 0 else strip
    c.paste(t, (0, y)); y += S; k += 1
# làm nhoè để không lộ vân lật, chuyển dần từ nét sang nhoè trong 120px quanh mép tranh
y0 = Y + h - 60
reg = c.crop((0, y0, W, H)); bl = reg.filter(ImageFilter.GaussianBlur(14))
a = np.clip((np.arange(H - y0) - 0) / 120, 0, 1)[:, None, None]
c.paste(Image.fromarray((np.asarray(bl) * a + np.asarray(reg) * (1 - a)).astype('uint8')), (0, y0))
c.save(out, quality=int(sys.argv[3]) if len(sys.argv) > 3 else 85, optimize=True, progressive=True)
print(im.size, rest)
