# Tô màu tia pháo hoa (15/12 chủ thiệp chọn tím lavender nhạt): tranh hoàng hôn sáng nên phép cộng sáng mất hút,
# tia phải là ảnh có màu + độ trong (.fw .s phủ thường).
# Đầu vào: tấm nền đen do scripts/fireworks.py sinh (bản đang dùng: git show 8014bc9:src/assets/fireworks.png > /tmp/fw-den.png)
# Chạy: python3 scripts/fw-color.py /tmp/fw-den.png   → ghi src/assets/fireworks.png
# Độ sáng → độ trong; tia sẫm màu chính, lõi sáng màu nhạt; vệt trời xanh còn sót lúc tách thì bỏ.
import json, sys
import numpy as np
from PIL import Image

MAIN, LIGHT, GAIN = '#9479d2', '#f3edff', 2.4
FW = json.load(open('src/components/story/fireworks.json'))
src = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float)
L = src @ [.299, .587, .114]
blue = src[..., 2] > src[..., 0] + 8
hx = lambda c: np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], float)
img = np.zeros((*L.shape, 4))
for f in FW['fw']:
    for p in (f.get('b'), f.get('t')):
        if not p: continue
        ys, xs = slice(p['sy'], p['sy'] + p['h']), slice(p['sx'], p['sx'] + p['w'])
        l = L[ys, xs]; t = np.clip((l - 80) / 80, 0, 1)[..., None] ** 1.5
        img[ys, xs, :3] = hx(MAIN) * (1 - t) + hx(LIGHT) * t
        a = np.clip(l * GAIN, 0, 255); a[blue[ys, xs]] = 0
        img[ys, xs, 3] = a
Image.fromarray(img.astype('uint8'), 'RGBA').save('src/assets/fireworks.png')
