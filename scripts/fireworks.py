#!/usr/bin/env python3
# Tách pháo hoa vẽ sẵn trong tranh màn cuối (tranh màu nước 941×1671, 9/12) thành:
#   src/assets/photos/06-finale.jpg   tranh đã xoá pháo hoa (trời sạch: mặt cong bậc 3 khớp theo chỗ trời trống + vân giấy)
#   src/assets/fireworks.png          lớp sáng từng quả (chùm nổ, vệt bay lên) xếp chung 1 tấm, nền đen
#   src/components/story/fireworks.json  vị trí từng mảnh trong tranh + trong tấm ghép, nhịp nổ, màu ánh sáng
# Cộng sáng (mix-blend-mode: plus-lighter) lớp sáng lên tranh sạch = tranh gốc.
# Cần: python3, opencv-python, numpy, scipy. Chạy: python3 scripts/fireworks.py <tranh-goc.png>
# Đổi tranh: sửa FW (tâm, bán kính từng quả, đo bằng mắt trên tranh gốc) rồi chạy lại.
import sys, json, random
import cv2, numpy as np
from scipy.ndimage import median_filter

FW = [  # tâm x, y, bán kính (px tranh gốc) · chu kỳ (s) · nổ lần đầu (s) · màu ánh sáng hắt ra
    (656, 462, 100, 6.4, .3, '#ffd58a'),
    (505, 552, 72, 5.6, 1.5, '#ff9ec4'),
    (578, 650, 54, 7.2, 2.7, '#ffcf9a'),
    (730, 683, 46, 6.8, 3.6, '#ffd9a0'),
]
im = cv2.imread(sys.argv[1])
cm = np.zeros(im.shape[:2], np.uint8); cm[:12, -14:] = 255                  # góc trên phải tranh gốc lộ mép giấy trắng
im = cv2.inpaint(im, cm, 6, cv2.INPAINT_TELEA).astype(np.float32)
H, W = im.shape[:2]
X0, Y0, X1, Y1 = 330, 250, 941, 760          # vùng có pháo hoa
B_, G_, R_ = im[..., 0], im[..., 1], im[..., 2]
lum = .114 * B_ + .587 * G_ + .299 * R_
core = ((G_ > B_ + 4) & (G_ > R_ - 45) & (lum < 150)).astype(np.uint8)   # lá cây, lá dừa (xanh tối)
core = cv2.morphologyEx(core, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
leaf = cv2.dilate(core, np.ones((9, 9), np.uint8))                          # gồm cả mép lá được chiếu vàng
roi = im[Y0:Y1, X0:X1]
yy, xx = np.mgrid[Y0:Y1, X0:X1].astype(np.float32)
clean = (leaf[Y0:Y1, X0:X1] == 0) & (yy < 722)
for x, y, r, *_ in FW: clean &= (xx - x) ** 2 + (yy - y) ** 2 > (r * 1.7) ** 2
clean &= ~((xx > 540) & (xx < 760) & (yy > 480))
u, v = (xx - 640) / 300, (yy - 500) / 250
feats = lambda u, v: np.stack([u ** i * v ** j for i in range(4) for j in range(4 - i)], -1)
F = feats(u[clean], v[clean]); bgp = np.zeros_like(roi)
for c in range(3):
    coef, *_ = np.linalg.lstsq(F, roi[..., c][clean], rcond=None); bgp[..., c] = feats(u, v) @ coef
pat = im[20:240, 300:900]; hp = pat - cv2.GaussianBlur(pat, (0, 0), 4)    # vân giấy lấy từ trời trống phía trên
tex = np.tile(hp, (4, 2, 1))[:Y1 - Y0, :X1 - X0]
new = np.clip(bgp + tex, 0, 255)
# gần chân trời (vệt bay lên): trung vị theo hàng ngang, xoá vệt dọc mà giữ độ sáng chân trời
hm = median_filter(roi, size=(1, 41, 1))
tz = np.zeros((H, W), np.float32); cv2.rectangle(tz, (530, 600), (760, 760), 1, -1)
for x, y, r, *_ in FW: cv2.circle(tz, (x, y), r, 0, -1)
tz = cv2.GaussianBlur(tz, (0, 0), 10)[Y0:Y1, X0:X1, None]
new = new * (1 - tz) + np.clip(hm + tex * .6, 0, 255) * tz
reg = np.zeros((H, W), np.float32)
for x, y, r, *_ in FW: cv2.circle(reg, (x, y), int(r * 1.5), 1, -1)
cv2.rectangle(reg, (540, 470), (740, 750), 1, -1)
cut = leaf.astype(np.float32); cut[724:, :590] = 1; cut[750:] = 1           # giữ lá, biển chữ, khung
rg = (cv2.GaussianBlur(reg, (0, 0), 7) * (1 - cv2.GaussianBlur(cut, (0, 0), 1.5)))[Y0:Y1, X0:X1, None]
bg = im.copy(); bg[Y0:Y1, X0:X1] = new * rg + roi * (1 - rg)
light = np.zeros_like(im); light[Y0:Y1, X0:X1] = np.clip(roi - new, 0, 255) * rg
ll = light.max(2, keepdims=True); kn = np.clip((ll - 7) / 14, 0, 1); light *= kn * kn * (3 - 2 * kn)   # bỏ vân mờ, giữ tia sáng
# nối thêm trời phía trên (E px): tranh neo theo mép trên màn, máy thấp cắt bớt bãi cỏ (sau lớp tối + nút) chứ không cắt trời,
# nên pháo hoa nằm dưới tiêu đề + câu phụ ở mọi cỡ máy (360×640 → 430×932). Trời nối = lật gương hàng trên cùng, nhạt dần về màu trung bình + vân giấy
E = 200
top = bg[:E][::-1]
flat = np.broadcast_to(cv2.GaussianBlur(bg[:40].mean(0, keepdims=True), (0, 0), 30), top.shape)
a = np.linspace(1, 0, E)[:, None, None] ** 1.5          # 1 ở hàng trên cùng (xa chỗ nối) → 0 ở chỗ nối
ext = top * (1 - a) + (flat + np.tile(hp, (2, 2, 1))[:E, :W] * .8) * a
bg = np.vstack([ext, bg]); light = np.vstack([np.zeros((E, W, 3), np.float32), light])
H += E; FW = [(x, y + E, *rest) for x, y, *rest in FW]
cv2.imwrite('src/assets/photos/06-finale.jpg', np.clip(bg, 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 92])
# chia lớp sáng: pixel thuộc quả gần nhất (khoảng cách / bán kính); dưới chùm nổ trong dải giữa = vệt bay lên của quả ngay trên
Y, X = np.mgrid[0:H, 0:W].astype(np.float32)
nd = np.stack([np.hypot(X - x, Y - y) / r for x, y, r, *_ in FW]); own = nd.argmin(0)
trail = (nd.min(0) > 1.0) & (X > 540) & (X < 745) & (Y > 520 + E)
cx = np.array([f[0] for f in FW], np.float32)[:, None, None]; cy = np.array([f[1] for f in FW], np.float32)[:, None, None]
town = (np.abs(X[None] - cx) + 1e5 * (Y[None] < cy)).argmin(0)
on = light.max(2) > 3
parts = []
for k in range(len(FW)):
    for kind, sel in (('b', (own == k) & ~trail), ('t', trail & (town == k))):
        m = sel & on
        if m.sum() < 30: continue
        ys, xs = np.nonzero(m); x0, x1, y0, y1 = xs.min() - 2, xs.max() + 3, ys.min() - 2, ys.max() + 3
        parts.append((k, kind, int(x0), int(y0), (light * m[..., None])[y0:y1, x0:x1]))
# xếp các mảnh lên 1 tấm (theo hàng, cao trước)
SW, pad, x, y, rowh, pos = 520, 2, 0, 0, 0, {}
for i in sorted(range(len(parts)), key=lambda i: -parts[i][4].shape[0]):
    h, w = parts[i][4].shape[:2]
    if x + w > SW: x, y, rowh = 0, y + rowh + pad, 0
    pos[i] = (x, y); x += w + pad; rowh = max(rowh, h)
SH = y + rowh
sheet = np.zeros((SH, SW, 3), np.float32)
out = [{'cx': f[0], 'cy': f[1], 'r': f[2], 'dur': f[3], 'at': f[4], 'c': f[5]} for f in FW]
for i, (k, kind, x0, y0, spr) in enumerate(parts):
    sx, sy = pos[i]; h, w = spr.shape[:2]
    sheet[sy:sy + h, sx:sx + w] = spr
    out[k][kind] = {'x': x0, 'y': y0, 'w': w, 'h': h, 'sx': sx, 'sy': sy}
cv2.imwrite('src/assets/fireworks.png', sheet.astype(np.uint8))
random.seed(9)   # kim tuyến rơi sau khi nổ: vị trí quanh tâm, lệch nhịp nhẹ
for f in out:
    r = f['r']; f['k'] = [[round(f['cx'] + random.uniform(-.9, .9) * r), round(f['cy'] + random.uniform(-.5, .8) * r), round(random.uniform(-.15, .2), 2)] for _ in range(4 if r > 60 else 2)]
json.dump({'w': W, 'h': H, 'river': 1010 + E, 'sw': SW, 'sh': SH, 'fw': out}, open('src/components/story/fireworks.json', 'w'), separators=(',', ':'))
print('sheet', SW, SH, 'parts', len(parts))
