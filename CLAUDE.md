# CLAUDE.md — Thiệp cưới online (Story)

## Bối cảnh
Thiệp cưới online cho tiệc cưới **Thứ Bảy 23/01/2027** tại TP.HCM, gửi chủ yếu bạn bè qua Zalo. Mỗi khách 1 link `/k/<guestID>`; trang mở trong trình duyệt của Zalo/Messenger trên 4G.
Thiết kế: **6 màn kiểu story** (xem PLAN §4, mockup: `design/story-mockup.dc.html`, tức artboard 1 trên canvas). Kế hoạch và phạm vi: **PLAN.md**. Cái gì không có trong PLAN thì không làm.

**Mục tiêu số 1: load nhanh nhất.** Phân vân giữa đẹp hơn và nhẹ hơn → chọn nhẹ hơn.

## Luật cứng (không vi phạm)
1. Không framework runtime, không hydration. JS chỉ là `<script>` vanilla inline, tổng ≤ 5KB.
2. **0 request bên thứ 3 trước khi trang hiển thị.** Sheet/Apps Script **chỉ** được đọc lúc build; lúc chạy chỉ gọi khi bấm Gửi RSVP và beacon lượt xem (sau 2s).
3. Không autoplay video, không iframe (trừ phim cưới: iframe `youtube-nocookie` chỉ có `data-src`, JS gắn `src` khi khách bấm ▶, đóng thì gỡ; budget kiểm), không đăng nhập, không tải file (trừ `.ics`), không xin quyền. Âm thanh **chỉ** có nhạc nền: phát khi khách chạm lớp sương lúc mở thiệp (1/12), luôn có nút nhạc để tắt ở góc dưới phải.
4. URL khách trả **200 trực tiếp**: `build.format: 'file'`, `trailingSlash: 'never'`. Không đưa tên hay xưng hô lên query param.
5. Build output không chứa `sdt`, `nhom` hay cột nội bộ. QR/STK chỉ render khi `showGift === true`.
6. **guestID bất biến.** Không viết code đổi/sinh lại guestID đã có.
7. **Không hardcode đại từ.** Mọi câu chữ hướng tới khách đi qua preset trong `src/config/xungho.ts` (`goi`, `minh`, `le`). Preset có lễ (`co`, `chu`, `thay`, `anhle`, `chile`) dùng câu lịch sự, không dùng câu đùa, không câu ra lệnh ("nhớ…", "báo…"); ảnh xem trước ghi "Kính mời…" (review hành văn 4/12).
8. Mọi chuỗi từ Sheet `.normalize('NFC')`. Không `set:html` với dữ liệu khách.
9. `noindex` (meta + `X-Robots-Tag`); robots.txt **không** Disallow. og:image là JPEG tuyệt đối, không chứa QR/STK.
10. RSVP **mặc định chưa chọn**; nút Gửi khoá tới khi khách chọn. Nhãn số người là "Số người tham dự" (không dùng "Đi mấy người?"). Tiệc mặn, menu cố định: không gợi ý ăn chay hay chọn món ở bất kỳ đâu.
11. Không thêm dependency khi chưa hỏi. Lời giải ít code nhất.

## Performance budget (`npm run budget` fail nếu vượt)
HTML ≤ 30KB gzip · font ≤ 80KB · ảnh màn 1 ≤ 150KB (eager) · ảnh còn lại lazy ≤ 800KB · Lighthouse mobile Perf ≥ 95, LCP ≤ 2.0s, CLS < 0.05.

## UI rules
- iPad / màn lớn (≥ 600px rộng, ≥ 850px cao): cả `.deck` phóng bằng `zoom` theo bậc 50px chiều cao (zoom = (cao − 16) / 760), căn giữa dọc, gần full màn như story Instagram (2/12).
- Mỗi màn `height: clamp(640px, 100svh, 760px)`; riêng điện thoại (< 600px rộng) `max(640px, 100svh)`: máy cao (412×915, 430×932) phủ kín chiều cao, không lề, không bo góc (2/12); nội dung dùng flex (đỉnh/đáy), **không** định vị tuyệt đối theo px cố định cho nội dung chính. Phải đúng ở 360×640 và 390×844.
- **Như story:** các màn xếp ngang trong `main.story` (`overflow-x: auto`), vuốt ngang sang đúng 1 màn: `scroll-snap-type: x mandatory` + `scroll-snap-stop: always`. Thanh tiến trình + dòng tài khoản là **1 lớp phủ đứng yên** (`.hud` trong `Story.astro`), không nằm trong từng màn; JS chỉ đổi `--i` (đoạn đang xem), `.c` (đoạn đang chạy 10s) và `.ink` (chữ mực trên màn giấy). Trang không được cuộn dọc ở 360×640 và 390×844. **Mở trang không được tự cuộn** (Chrome coi là người dùng cuộn → NO_LCP). Đặt tên class mới phải tránh trùng (`.frame` là khung polaroid).
- Chạm nửa phải/nửa trái màn (1/12, trước là 28% mỗi cạnh: chạm giữa không đi đâu) = `scrollIntoView({ inline: 'start', block: 'nearest' })` màn sau/trước; màn đầu (không có màn trước) và màn cuối thì cả màn là 1 vùng chạm. Chữ trên thiệp **không bôi đen được** (`.deck { user-select: none; cursor: default }`, không chớp nền khi chạm); **không phóng to trang** (viewport `maximum-scale=1, user-scalable=no` + `.deck { touch-action: pan-x pan-y }`; Safari iPhone vẫn cho 2 ngón vì trợ năng, chỉ chặn được chạm 2 lần); ô nhập ≥ 16px để iPhone không tự phóng khi gõ, trừ ô nhập (iPhone cần `user-select: text` mới gõ được) và số tài khoản trong thẻ quà. Vùng chạm nằm **dưới** nội dung; nội dung `pointer-events: none`, phần tử bấm được `pointer-events: auto`.
- **Font (theo thiệp mẫu cô dâu chọn):** Cormorant Garamond **500–700** (1 file variable, `font-variant-numeric: lining-nums` cho số thẳng hàng; đừng gộp vào `font:` vì bộ nén CSS đảo thứ tự làm mất) cho mọi chữ, kể cả **tên cô dâu chú rể (in hoa giãn chữ)**; Great Vibes 400 (`.hw`) chỉ cho câu viết tay, **tên nhà hàng** (Hidden Haven), chữ "Nhà trai/Nhà gái". Dấu & giữa tên dùng chính Cormorant. Vai chữ theo đúng thiệp mẫu: tên người = serif in hoa, tên nơi chốn/câu nhắn = thư pháp. Dòng tài khoản `.acct` dùng chữ hệ thống (giao diện story, không tải font). Tự viết `@font-face`, subset bằng `scripts/subset-fonts.sh`.
- **Bố cục giấy** (theo góp ý của cô dâu, tham khảo các mẫu thiệp online đang được chuộng): nền giấy `--paper`/`--soft` xen kẽ, màn 6 là tranh màu nước (9/12); căn giữa, nhiều khoảng trống, **mỗi màn 1 điểm nhấn**. **Giấy trên ảnh** (giữ chất story): màn 2, 3, 4 có ảnh tràn màn làm nền (`Screen` prop `bg`), nội dung nằm trên tờ giấy xé mép dán băng keo (`.sheet`), không đặt chữ trực tiếp lên ảnh. **Màn bìa** (5/12, cô dâu chọn bố cục "chữ trên nền trời"): `Screen bare` (ảnh nền, không tờ giấy), 3 dòng trắng gom 1 cụm trên bầu trời (SAVE THE DATE / TIÊN & HUYỀN / 23.01.2027, không gạch), chân ảnh để trống, không nhãn mention, không hình vẽ; lớp tối mờ dần ở nửa trên + đốm tối mềm sau cụm chữ (`.scr.cover .body::before`) để chữ nhỏ ≥ 4.5:1, tên ≥ 3:1 trên ảnh thật (đo bằng `review/bia.js`, máy 360×640 sát ngưỡng nhất); thay ảnh bìa thì đo lại; riêng màn 3 và màn hồi âm giấy trong 65% (không blur), `--muted` `#36303f` và `--accent` `#3d2b66` đậm hơn để chữ phụ + giờ vẫn ≥ 4.5:1 trên chỗ ảnh tối nhất (đo bằng `review/contrast3.js`); màn 5 là màn giấy. Ảnh còn lại đóng khung polaroid + băng keo. Không chữ trong hộp màu (trừ nút); tiêu đề serif đậm 700 cỡ vừa, chữ phụ nhỏ, kicker viết hoa giãn chữ. **Nút hành động nền tím chữ trắng, bo tròn, có bóng** (QC 26/11: nút viền mực trông như chữ thường); trên màn tím thì nút nền `--soft` chữ tím. Lựa chọn RSVP: nền trắng viền tím + vòng tròn kiểu radio, chọn rồi nền tím. **Đậm 700 chỉ cho tiêu đề + 1 thông tin chính mỗi màn** (ngày, giờ, nút Gửi); nút/nhãn/số đếm 600; chữ thường 500. **Màu tím nhấn chỉ 3 vai:** tên cô dâu chú rể, con số/giờ, nút hành động. Trên cùng có dòng tài khoản kiểu story (avatar + `tienvahuyen` + `23.01.27`, `.acct`) và thanh tiến trình mảnh, cả hai đứng yên (`.hud`). Không thêm sticker hay thẻ nghiêng. Hình vẽ nằm trên ảnh dùng nét trắng (class `w`).
- **Hình vẽ tay** (cô dâu thích, theo mẫu "Save the date"): chỉ qua `Doodle.astro` + `doodles.ts`. Nét mực `--ink` mảnh, chi tiết nhỏ màu nhấn (`a:`), mép run bằng filter `#ink` (định nghĩa 1 lần trong `Story.astro`, gắn trên `<g>` trong SVG). 1–4 hình nhỏ mỗi màn, đặt ở lề hoặc cạnh tiêu đề, **không đè chữ hay ảnh** (kiểm ở 360/390/430), `pointer-events: none`. Người chỉ vẽ kiểu hình người tối giản không mặt, nét mực như các hình khác (`photo` trong timeline); không vẽ chân dung hay nét mặt. Tiêu đề serif giữ mép sắc, không filter.
- Chữ in hoa tiếng Việt `line-height ≥ 1.2`.
- Nút/vùng chạm ≥ 44px. Tương phản ≥ 4.5:1 (chữ ≥ 24px đậm: ≥ 3:1).
- Hiệu ứng nét vẽ tay theo PLAN §5: SVG `pathLength="1"` + `stroke-dashoffset`, `clip-path` cho chữ viết tay, `filter` cho ảnh bìa. Trạng thái "ẩn trước khi vẽ" **chỉ** áp dụng dưới `.js .scr:not(.in)` và trong `prefers-reduced-motion: no-preference` — không JS hoặc giảm chuyển động thì mọi thứ hiện sẵn. Class `js` gắn bằng script inline trong `<head>`; class `in` gắn bằng IntersectionObserver (threshold 0.45), mỗi màn chạy một lần.
- Hiệu ứng thông tin quan trọng (ngày, giờ, địa điểm, nút) **không bao giờ** bị ẩn chờ animation; chỉ phần trang trí được vẽ dần. Tổng thời gian vẽ mỗi màn ≤ 2.5s. **Ngoại lệ duy nhất: màn lịch trình** (chủ thiệp yêu cầu 12/12): từng mục hiện giờ → vòng bút khoanh quanh giờ (.55s) → khoanh xong mới hiện chữ + vẽ hình → sang mục sau, mỗi mục cách 0.85s (mốc `--t0`/`--t1` trong `Venue.astro`, chữ mục cuối xong ~4.6s); không JS / giảm chuyển động thì hiện sẵn hết.
- Hiệu ứng phụ: `animation-timeline: view(inline)` (trục ngang), range `entry 0% entry 100%`, trong `@supports`. Thanh tiến trình **tự chạy như story** (chủ thiệp yêu cầu 26/11): đoạn đang xem (`.c`, JS gắn trong `at()`) chạy đầy 10s (28/11, trước là 15s); riêng màn 2–3 (ngày giờ, lịch trình) 15s (4/12) bằng `transform: scaleX` (CSS `@keyframes bar`, không animate `width`), `animationend` trên `.hud` → sang màn sau. Không tự rời màn hồi âm (có `form`) và màn cuối. Tạm dừng bằng CSS: giữ ngón tay (`.story:active`, cần trình nghe `touchstart` cho iPhone), đang gõ, mở quà. Giảm chuyển động: đứng yên nửa đoạn, không tự chuyển.
- Ảnh: `astro:assets` `<Picture formats={['avif','webp']}>`, có kích thước; màn 1 `fetchpriority="high"`, còn lại `loading="lazy"`.
- Tốc độ màn 1 (đã đo với ảnh nặng như ảnh film thật: bìa tràn màn LCP 1,7s, Lighthouse mobile):
  - Kích thước ảnh theo khung trong `img.ts` (`BG`, `DUMP`, `ZOOM`). Ảnh trong khung có tỉ lệ cố định qua `.ph` (`--ar`). Màn dùng `container-type: size`: kích thước ảnh tính theo `cqh` để vừa máy 360×640.
  - Mỗi `.scr` có `content-visibility: auto`: màn còn xa chưa vẽ nên ảnh trong đó chưa tải, nhường băng thông cho ảnh bìa. JS tải trước ảnh của màn kế tiếp (màn 2: sau khi ảnh bìa tải xong) để vuốt ngang không thấy ảnh hiện chậm.
  - Font viết tay chỉ tải khi `<html>` có class `fr` (JS gắn sau khi ảnh bìa tải xong, tối đa 2.5s).
  - Ảnh bìa có bản mờ 24px base64 làm nền (`Cover.astro`, dùng `sharp` có sẵn của Astro). Ảnh này quá nhỏ nên Chrome không tính là LCP.
- **Lớp sương lúc mở** (1/12, `.veil` trong `Story.astro`): chỉ khi có JS. Ảnh sương `src/assets/fog.webp` (11KB, dựng sẵn từ nhiễu fractal, **không** `fetchpriority` để không tranh với ảnh bìa) phủ màn, giữa là lời gửi kiểu thư tay: `c.veilHi` viết tay Great Vibes ("thân gửi" / preset lễ "kính gửi", hiện khi font đã tải) + `c.veilTo` serif in hoa, kèm người đi cùng ("CÔ HẠNH & GIA ĐÌNH"); dưới đó 1 icon ngón tay nhấn nhẹ (không viết câu hướng dẫn); chạm đâu cũng được. Chạm → JS gắn `.op` lên `<html>`: sương phóng to + mờ dần (2s), nhạc tải + phát, thanh story mới chạy (animation `bar` chỉ gắn dưới `.op`; đừng dùng paused → running để chờ: 1/12 khách báo thanh không chạy), IntersectionObserver mới bắt đầu (hình vẽ màn bìa không chạy dưới sương). Còn sương thì ẩn mũi tên `.nudge`. Dưới sương ảnh bìa hiện rõ (`.develop` tắt), vén sương thì ảnh "rửa". Sương dưới dày hơn (lớp `.lo`, cùng file ảnh). Dưới sương cụm chữ màn bìa ẩn (`.js:not(.op) .scr.cover .body`, sương không che kín nên chữ trắng lộ mờ tranh với lời gửi), vén thì hiện. **Về lại màn 1** (5/12): đã sang màn sau (`bk`) rồi cuộn hẳn về đầu (`scrollLeft < 2`) thì `at()` bỏ `.op` → sương phủ lại (hiện ngay, mờ vào 1s; transition `visibility` trễ chỉ đặt ở `.op .veil`), thanh story dừng; vén lại thì nhạc giữ nguyên (`got || play()`, khách đã tắt thì không bật lại).
- **Nhạc nền** (PLAN §5): tải + phát khi khách chạm lớp sương (trình duyệt cho phát vì có thao tác chạm). Nút `[data-mu]`: dòng `.mu` dưới tên tài khoản + nút nhạc `.mute` (nốt nhạc, gạch chéo khi tắt) sát góc dưới phải (vòng mờ 28px, vùng chạm 44px), cả hai nằm trong `.hud`; trạng thái là class `.on`/`.ld` trên `.hud`. Rời trang thì dừng, quay lại phát tiếp nếu khách chưa tắt. Phát bằng `<audio>` với **blob** (fetch cả file → `URL.createObjectURL`), **không** trỏ `src` thẳng tới URL file: Cloudflare static assets không trả 206 cho Range nên iPhone không phát. **Không** dùng Web Audio `decodeAudioData`: giải mã cả bài làm khựng ~300ms, Lighthouse tụt dưới 95. Chọn `.webm` (Opus) nếu `canPlayType` hỗ trợ, không thì `.m4a`. Không tải nhạc trước khi khách chạm.
- Tokens trong `src/styles/tokens.css` (PLAN §5). Câu chữ cố định trong `src/config/wedding.ts`; không tự viết lại.

## Cấu trúc
```
src/
  config/wedding.ts       # tên cặp đôi, ngày, âm lịch (hardcode), venue, giờ, song thân, STK (ô TODO); phim cưới ở tab Config của Sheet
  config/xungho.ts        # 10 preset: ban, anh, chi, anhchi, em, co, chu, thay, anhle, chile (anh/chị lịch sự: sếp, đồng nghiệp lớn tuổi) → { goi, minh, le }
  lib/guests.ts           # fetch Apps Script lúc build → validate → NFC → handle; không env → fixtures
  lib/copy.ts             # MỌI câu chữ phụ thuộc xưng hô (mention, tiêu đề, câu hỏi, lời cảm ơn, og:title…)
  lib/calendar.ts         # nội dung file .ics "Nhắc mình" (không dùng link Google Calendar: bắt đăng nhập trong Zalo/Messenger)
  layouts/Base.astro      # head, OG, noindex, preload 1 font Cormorant Garamond, script gắn class js
  components/story/       # Story.astro (ghép màn + inline JS), Screen.astro (khung màn + vùng chạm; .hud nằm ở Story.astro),
                          # Cover, Countdown, Venue, PhotoDump, Rsvp, Farewell, img.ts (widths/sizes)
  scripts/story.js        # JS duy nhất, inline qua ?raw (Story.astro bỏ thụt lề, chú thích, dấu cách quanh dấu câu ngoài chuỗi khi inline): IntersectionObserver, chạm cạnh, đếm ngược, nhạc, RSVP, beacon
  pages/index.astro       # bản chung (preset ban, 5 màn: không RSVP, không quà, không beacon)
  pages/k/[id].astro
  pages/404.astro
  pages/tiec-cuoi.ics.ts  # /tiec-cuoi.ics, 1 file chung (không dữ liệu khách); _headers đặt text/calendar
  styles/tokens.css       # @font-face tự viết + biến màu
  styles/story.css        # toàn bộ CSS (global, inline vào HTML lúc build)
  assets/photos/          # 01-cover, 02-countdown, 03-venue, 04-dump-1..3, 04-video, 05-rsvp, 06-finale (.jpg: tranh màn cuối đã xoá pháo hoa, sinh bằng scripts/fireworks.py); thay ảnh thật giữ nguyên tên
  assets/fireworks.png    # lớp sáng các quả pháo hoa xếp chung 1 tấm (scripts/fireworks.py); vị trí: components/story/fireworks.json
  assets/fonts/           # woff2 đã subset (scripts/subset-fonts.sh), Vite gắn hash
  assets/gift-qr.png      # QR chuyển khoản, chỉ vào build khi có khách showGift
  assets/music/           # song.webm (Opus 32k) + song.m4a (AAC 64k dự phòng), import ?url
public/  _headers  robots.txt  og.jpg (bản sao ảnh xem trước: link đã gửi trước 26/11 Zalo/Messenger còn lưu og:image = /og.jpg, xoá là mất ảnh)
src/assets/og.jpg       # ảnh xem trước 1200×630 JPEG, import ?url → /_astro/og.<hash>.jpg
fixtures/guests.sample.json   # 6 khách: anh / ban (showGift) / co / anhchi / chu / thay
scripts/check-budget.mjs      # --strict: ô TODO trong wedding.ts thành lỗi
scripts/subset-fonts.sh  scripts/hw-chars.txt
apps-script/api/              # web app Anyone: GET guests (token), POST rsvp/view (view chỉ ghi thêm dòng tab Views, không khoá, không ghi tab Guests; rsvp khoá tryLock 15s, bận → {error:'busy'})
apps-script/admin/            # bound vào Sheet: menu Cập nhật khách từ tab "Khách …", Sinh guestID, Build lại thiệp, Tạo tab TongHopHoiAm (công thức: sẽ tới, tổng người, đã xem chưa hồi âm…); khớp khách theo người mời + tên, nên đổi tên ở tab gốc thì mọi cặp tên cũ/mới gần giống hiện chung 1 hộp thoại có ô tích (≥ 60% tích sẵn, bấm Cập nhật 1 lần, 12/12) để giữ dòng + guestID thay vì thêm dòng mới
```
- **Màn cuối (9/12, chủ thiệp duyệt bản J trên canvas):** nền là tranh màu nước Hidden Haven bên sông (chủ thiệp tạo bằng AI, `Screen bg bare`). **Tỉ lệ tranh như bản J** (9/12, chủ thiệp báo bản đầu nhỏ hơn J): `--s` phủ kín phần tranh gốc 941×1671, kéo lên hết mức để thấy bãi cỏ nhưng pháo hoa luôn dưới câu phụ (`11cqh + 162px`); `.bgp` và `.fw` cùng 1 khung (đặt bằng tay, không `object-fit: cover`), trong `@supports (width: 1cqw)`, chữ thẳng trên tranh, nửa dưới phủ tối dần (`.scr.f6 .body::before`, cao `max(50cqh, 400px)`) để chữ ≥ 4.5:1 (đo bằng `review/fwc.js`, máy 360×640 sát ngưỡng nhất). Không còn dải 3 ảnh polaroid, hình nhẫn, tia lấp lánh. **Pháo hoa:** 4 quả vẽ sẵn trong tranh được `scripts/fireworks.py` tách ra (tranh sạch + lớp sáng từng quả, nối thêm 200px trời phía trên để pháo hoa luôn nằm dưới tiêu đề); mỗi mảnh là `<i>` trong `.fw` đặt đúng chỗ cũ (% theo khung tranh), `mix-blend-mode: plus-lighter` (dự phòng `screen`) nên đứng yên = tranh gốc. CSS cho nổ lần lượt dưới `.js .scr.in` + `prefers-reduced-motion: no-preference`: vệt bay lên lộ dần, nổ bung từ tâm + chớp sáng, rơi nhẹ rồi tắt, ánh hắt lên trời + mặt sông, kim tuyến; chu kỳ mỗi quả khác nhau. **Không** đặt transform/opacity/z-index trên `.fw` và div con (tạo lớp chồng riêng thì phép cộng sáng mất nền → ô đen). Tấm pháo hoa là ảnh nền CSS, budget có đếm. Đổi tranh: chạy lại `scripts/fireworks.py` (sửa tâm/bán kính trong file). Dưới tiêu đề là [hộp quà | chữ viết tay] sát hàng nút (khách không quà: bó hoa thay hộp). **Hộp quà vẽ tay có màu** (`.gbox` 75px, vùng chạm 84px; thân tím nhạt, nắp tím, ruy băng vàng như băng keo; mảng màu qua tiền tố `lớp|` trong `doodles.ts`; `Doodle still` để không ẩn chờ hiệu ứng; quầng vàng phập phồng + lắc nhẹ mỗi 3s) mở thẻ QR **popover** (`#qua`, không JS, chạm ra ngoài hoặc × để đóng). Chỉ đặt `display` trên `:popover-open` (đặt cho `[popover]` sẽ làm nó luôn hiện). Máy không có popover (iOS < 17): `@supports not selector(:popover-open)` ẩn hộp quà, thẻ QR hiện thẳng. Lưu vào lịch (.ics) + Chỉ đường là 1 hàng nút ở màn cuối (sau hồi âm), màn 2 và 3 không có nút. RSVP dùng radio + label, nút Gửi bật bằng JS. Ở màn hồi âm **chưa gửi** mà chạm sang màn sau: lần đầu không đi, chưa chọn thì 2 lựa chọn nháy, chọn rồi mà chưa bấm Gửi thì nút Gửi nháy (`.hey` trên form, 12/12: trước chỉ chặn khi chưa chọn nên khách chọn xong vuốt đi là mất hồi âm); chạm nữa mới đi, đổi lựa chọn thì chặn lại 1 lần nữa (vuốt thì vẫn đi). **Hồi âm chắc chắn (12/12):** số người 1–6 đúng số (bỏ "4+"); quá 20s chưa trả lời thì báo lỗi để bấm lại; lỗi lần 2 kèm số người hỗ trợ (`c.retry2`, số ở ô `sdtHoTro`); nhãn nút lấy từ `data-*` của form (`busy`, `err`, `err2`). JS sát trần 5KB (5.07KB): thêm gì vào `story.js` phải bớt chỗ khác.
- Ảnh cưới (màn ảnh cưới, 27/11): ảnh nhỏ là nút (`.zoom`; 4 ảnh khi chưa có phim, 3 ảnh khi ô thứ 3 là link phim) mở ảnh lớn **popover** (`.lb`, `ZOOM` trong `img.ts`: 480/760px), bấm bất kỳ đâu (cả lên ảnh) là đóng; đang xem thì thanh story dừng (rule `:has(.lb:popover-open)` để **riêng**, gộp chung với selector khác thì máy cũ bỏ cả rule). Máy không có popover: ẩn `.lb`.
- Câu viết tay (class `hw`) chỉ dùng ký tự trong `scripts/hw-chars.txt`; budget fail nếu lệch.

## Data contract
```ts
type XungHo = 'ban' | 'anh' | 'chi' | 'anhchi' | 'em' | 'co' | 'chu' | 'thay' | 'anhle' | 'chile';
type Guest = {
  guestID: string;      // /^[a-z0-9-]{4,40}$/, unique → sai thì fail build
  ten: string;          // chỉ tên gọi: "Tuấn"
  xungHo: XungHo;       // trống/không hợp lệ → 'ban'
  diCung: string;       // "" | "người thương" | "gia đình" (preset lễ: "người thương" hiện thành "gia đình")
  handle?: string;      // trống → tự sinh từ goi + ten ("anh.tuan"), ≤ 22 ký tự
  showGift: boolean;
};
```
Tab `Config` (key/giá trị) → `config: { sdtHoTro, phimCuoi }`. `sdtHoTro` chuẩn hoá về `0xxxxxxxxx`, trống thì ẩn dòng "Lạc đường?". `phimCuoi` (4/12): dán nguyên link YouTube, build tách ra ID 11 ký tự (sai dạng → build lỗi); trống thì ô ảnh thứ 3 ở màn ảnh cưới chỉ để xem ảnh lớn; có phim thì ô đó mở phim **nổi trong thiệp** (popover `#phim`, 4/12: đo trình phát YouTube ~1MB nén, 15 request, chỉ tải khi bấm; nhạc nền tạm dừng, thanh story dừng). Thêm key mới phải thêm vào `CONFIG_KEYS` (apps-script/api) rồi deploy lại Apps Script. Không hardcode số điện thoại trong code.
Host: Cloudflare Workers chỉ phục vụ file tĩnh (`wrangler.jsonc`, `assets.directory: ./dist`). Tên miền chính **tienhuyen.online** (+ www, `routes` custom_domain trong `wrangler.jsonc`); `workers_dev: true` để link `damcuoitienhuyen.chutien-it.workers.dev` đã gửi vẫn chạy. Build variables (Workers Builds): `SHEET_API_URL`, `SHEET_TOKEN` (chỉ lúc build), `PUBLIC_API_URL` (POST RSVP/view). Không env → `fixtures/guests.sample.json` + `fixtures/config.sample.json`. RSVP/view gửi body JSON dạng **text/plain**.

## Lệnh
`npm run dev` · `npm run build` · `npm run preview` · `npm run budget` · Apps Script: `cd apps-script/<api|admin> && npx clasp push`; deploy lại bằng **Manage deployments → Edit → New version** (giữ URL).

## Quy trình
- Mỗi task: `npm run build && npm run budget`, xem `npm run preview` ở 360×640 và 390×844, với 3 khách mẫu `ban` / `anh` / `co`.
- Đụng route/config: `curl -sI <url>` phải 200, không `Location`.
- Thay đổi nhỏ, từng bước; vượt budget hoặc đi ngược luật cứng thì báo lại, không tự nới luật.
