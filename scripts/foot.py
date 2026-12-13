# Chân tờ giấy màn 2 (13/12, theo mẫu thư mời) → src/assets/photos/02-foot.jpg
# Mép giấy xé dạng bậc thang lên đỉnh rồi xuống, viền xơ trắng; bên dưới là cỏ (02-grass.jpg).
# Bên phải đỉnh: mép giấy như bị gió thổi mạnh từ bên trong, nhoè ngang (motion blur thật trên ảnh, không giả bằng CSS).
# Ảnh vẽ ở 2x cho khung 400×150 CSS px, hiển thị giãn ngang 100% bề rộng thẻ.
# Chạy lại: python3 scripts/foot.py
import random
import cv2
import numpy as np

S = 2
W, H, GRASS = 400 * S, 150 * S, 84 * S          # khung, phần cỏ (chiều cao từ đáy)
PAPER = (250, 243, 246)                          # --paper #f6f3fa (BGR)
r = random.Random(5)
ctrl = [(0,6),(6,7),(6.3,16),(12,18),(12.3,27),(18,28),(18.3,37),(23,38),(23.3,45),(29,47),(29.3,55),(35,56),(35.3,62),(42,63),(46,66),(52,67),(55,64),(58,56),(62,50),(68,46),(74,42),(80,38),(88,35),(100,32)]
def cut(xp):
    for (x0, y0), (x1, y1) in zip(ctrl, ctrl[1:]):
        if x0 <= xp <= x1:
            return y0 + (y1 - y0) * ((xp - x0) / (x1 - x0) if x1 > x0 else 0)
    return ctrl[-1][1]
# mép (px từ đáy khung): cỏ cao GRASS, giấy phủ xuống tới GRASS - 68 + cut
xs = np.arange(W)
edge = np.array([(GRASS - (68 - cut(x * 100 / (W - 1))) * S / 1) for x in xs], dtype=np.float32)
edge = edge + np.array([r.uniform(-1.1, 1.1) * S for _ in xs])
edge = cv2.GaussianBlur(edge.reshape(1, -1), (1, 3), 0).ravel()
ytop = H - edge                                   # y (từ trên) của mép giấy

grass = cv2.imread('src/assets/photos/02-grass.jpg')
grass = cv2.resize(grass, (W, GRASS + 60 * S), interpolation=cv2.INTER_AREA)
img = np.zeros((H, W, 3), np.uint8); img[:] = PAPER
img[H - grass.shape[0]:] = grass[: H - (H - grass.shape[0])]
yy = np.arange(H)[:, None]
paper_mask = (yy < ytop[None, :]).astype(np.float32)
rim_mask = ((yy >= ytop[None, :]) & (yy < ytop[None, :] + 2.2 * S)).astype(np.float32)
paper_mask = cv2.GaussianBlur(paper_mask, (3, 3), 0)
out = img.astype(np.float32)
out = out * (1 - rim_mask[..., None]) + 255 * rim_mask[..., None]
shadow = cv2.GaussianBlur(((yy >= ytop[None, :] + 2 * S) & (yy < ytop[None, :] + 6 * S)).astype(np.float32), (0, 0), 2 * S)
out = out * (1 - 0.25 * shadow[..., None])
out = out * (1 - paper_mask[..., None]) + np.array(PAPER, np.float32) * paper_mask[..., None]

# gió: nhoè ngang mạnh bên phải đỉnh, hơi chếch lên, quanh mép giấy
def motion(im, length, angle):
    k = np.zeros((length, length), np.float32); k[length // 2, :] = 1
    M = cv2.getRotationMatrix2D((length / 2 - .5, length / 2 - .5), angle, 1)
    k = cv2.warpAffine(k, M, (length, length)); k /= k.sum()
    return cv2.filter2D(im, -1, k, borderType=cv2.BORDER_REPLICATE)
src = out * (1 - 0.35 * shadow[..., None])                             # bóng mép đậm hơn trước khi nhoè → vệt xám như mẫu
rows = cv2.GaussianBlur(np.random.default_rng(7).normal(0, 1, (H, 1)).astype(np.float32), (1, 0), sigmaX=0, sigmaY=1.6 * S)
src = src * (1 + 0.16 * rows[..., None] / rows.std())                    # vệt sáng tối theo hàng → nhoè ra thành sọc gió
blur = motion(src, 140 * S + 1, 5)
blur2 = motion(src, 70 * S + 1, -4)
x_ramp = np.clip((xs / W - 0.50) / 0.14, 0, 1)                         # bắt đầu sau đỉnh
dist = np.abs(yy - ytop[None, :])                                       # gần mép thì nhoè mạnh
d = (yy - ytop[None, :]).astype(np.float32)                              # âm: trên mép (giấy), dương: dưới mép (cỏ)
band = np.exp(-(d / np.where(d < 0, 34 * S, 26 * S)) ** 2)
m = (band * x_ramp[None, :]).astype(np.float32)
mix = 0.55 * blur + 0.45 * blur2
out = out * (1 - m[..., None]) + mix * m[..., None]
cv2.imwrite('src/assets/photos/02-foot.jpg', np.clip(out, 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 82, cv2.IMWRITE_JPEG_PROGRESSIVE, 1])
print('ok', out.shape)
