# Chân tờ giấy màn 2 (13/12, theo mẫu thư mời) → src/assets/photos/02-foot.jpg
# Mép giấy xé dò theo mẫu (scripts/tear-profile.json), viền xơ trắng; bên dưới là cỏ (02-grass.jpg).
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
import json
prof = json.load(open('scripts/tear-profile.json'))           # mép xé dò theo mẫu chủ thiệp gửi (px CSS, 0 = điểm cao nhất)
bp = np.array(prof['bottom'], np.float32); PEAK = prof['peak']
xs = np.arange(W)
ytop = (30 + np.interp(xs / (W - 1) * (len(bp) - 1), np.arange(len(bp)), bp)) * S    # y (từ trên) của mép giấy
ytop = ytop + np.array([r.uniform(-.9, .9) * S for _ in xs])                        # răng cưa li ti
                                   # y (từ trên) của mép giấy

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

# mép giấy bên phải bị gió lật lên: phần mặt dưới tờ giấy (xám nhạt, tối dần xuống) lộ ra giữa mép cũ và mép bị nhấc,
# mép bị nhấc lượn sóng; rồi cả vùng bị nhoè ngang mạnh như ảnh chụp lúc gió thổi
xn = xs / (W - 1)
ipk = int(PEAK * (W - 1)); ypk = ytop[ipk]                              # đỉnh dốc
on = np.clip((xn - PEAK) / 0.06, 0, 1)                                  # từ đỉnh sang phải
yflap = np.where(xn > PEAK, ypk - (9 + 5 * np.sin(xn * 13 + .5) + 3 * np.sin(xn * 37 + 1)) * S * on, ytop)
yflap = np.minimum(yflap, ytop)
wedge = np.clip((xn - PEAK) / (1 - PEAK), 0, 1)                         # 0 ở đỉnh → 1 ở mép phải
ybot = ytop + (4 + 80 * wedge ** 1.1) * S * on                           # như mẫu: vùng gió là tam giác, hẹp ở đỉnh, mở rộng xuống dần về bên phải
t = np.clip((yy - yflap[None, :]) / np.maximum((ybot - yflap)[None, :], 1), 0, 1)
# mặt dưới tờ giấy lật lên: sát mép bị nhấc xám đậm, nhạt dần, gần mép cũ có vệt trắng sáng
c0, c1, c2 = np.array([160, 166, 172], np.float32), np.array([214, 219, 224], np.float32), np.array([246, 247, 250], np.float32)
under = np.where(t[..., None] < 0.6, c0 + (c1 - c0) * (t[..., None] / 0.6), c1 + (c2 - c1) * ((t[..., None] - 0.6) / 0.4))
flap = cv2.GaussianBlur(((yy >= yflap[None, :]) & (yy < ybot[None, :])).astype(np.float32), (0, 0), 1.5 * S)
out = out * (1 - flap[..., None]) + under * flap[..., None]
# cỏ ngay dưới mép bên phải mờ sương (giấy bay che một phần)
haze = np.clip(1 - (yy - ytop[None, :]) / (50 * S), 0, 1) * (yy >= ytop[None, :]) * on[None, :] * 0.75
out = out * (1 - haze[..., None]) + np.array([236, 236, 238], np.float32) * haze[..., None]
ymid = (ybot + yflap) / 2                                               # tâm vùng gió: giữa mép cũ và mép bị nhấc

# gió: nhoè ngang mạnh bên phải đỉnh, hơi chếch lên, quanh mép giấy
def motion(im, length, angle):
    k = np.zeros((length, length), np.float32); k[length // 2, :] = 1
    M = cv2.getRotationMatrix2D((length / 2 - .5, length / 2 - .5), angle, 1)
    k = cv2.warpAffine(k, M, (length, length)); k /= k.sum()
    return cv2.filter2D(im, -1, k, borderType=cv2.BORDER_REPLICATE)
src = out * (1 - 0.35 * shadow[..., None])                             # bóng mép đậm hơn trước khi nhoè → vệt xám như mẫu
rows = cv2.GaussianBlur(np.random.default_rng(7).normal(0, 1, (H, 1)).astype(np.float32), (1, 0), sigmaX=0, sigmaY=1.6 * S)
below = cv2.GaussianBlur((yy >= yflap[None, :] - 2 * S).astype(np.float32), (0, 0), 3 * S)   # chỉ vùng giấy bị lật + cỏ, không làm tối giấy phía trên
src = src * (1 + 0.30 * (rows / rows.std())[..., None] * below[..., None])                    # vệt sáng tối theo hàng → nhoè ra thành sọc gió
blur = motion(src, 170 * S + 1, 4)
blur2 = motion(src, 70 * S + 1, -4)
x_ramp = np.clip((xs / W - PEAK + 0.02) / 0.10, 0, 1)                         # bắt đầu sau đỉnh
dist = np.abs(yy - ytop[None, :])                                       # gần mép thì nhoè mạnh
d = (yy - ymid[None, :]).astype(np.float32)                              # âm: trên mép (giấy), dương: dưới mép (cỏ)
# vùng nhoè hình tam giác: từ mép bị nhấc xuống tới cạnh chéo ybot, mép chéo hơi mềm
band = cv2.GaussianBlur(((yy >= yflap[None, :] - 3 * S) & (yy < ybot[None, :])).astype(np.float32), (0, 0), 7 * S)
m = (band * x_ramp[None, :]).astype(np.float32)
mix = 0.55 * blur + 0.45 * blur2
out = out * (1 - m[..., None]) + mix * m[..., None]
# như mẫu: giấy phía trên vẫn có mép xé sắc (răng cưa + viền xơ trắng) ngay trên vệt gió; vệt gió chỉ nằm dưới mép này
yt2 = np.where(on > 0, yflap + np.array([r.uniform(-1.2, 1.2) * S for _ in xs]), 1e9)
pm = (yy < yt2[None, :]).astype(np.float32)
rm = ((yy >= yt2[None, :]) & (yy < yt2[None, :] + 2 * S)).astype(np.float32)
pm = cv2.GaussianBlur(pm, (3, 3), 0) * on[None, :]
out = out * (1 - rm[..., None] * on[None, :, None]) + 255 * rm[..., None] * on[None, :, None]
out = out * (1 - pm[..., None]) + np.array(PAPER, np.float32) * pm[..., None]
cv2.imwrite('src/assets/photos/02-foot.jpg', np.clip(out, 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 82, cv2.IMWRITE_JPEG_PROGRESSIVE, 1])
print('ok', out.shape)
