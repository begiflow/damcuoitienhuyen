# PLAN — Thiệp cưới online · Tiệc cưới Thứ Bảy 23/01/2027

> Cập nhật 16/11/2026: chốt thiết kế **Story** (6 màn kiểu story mạng xã hội) và xưng hô cấu hình bằng cột `xungHo` trong Sheet.
> Cập nhật 17/11/2026: đã có code M1 + phần site của M2 + Apps Script `api` và menu admin (Sinh guestID, Build lại). Ảnh, og.jpg, QR đang là ảnh giả.
> Nguyên tắc: **load nhanh nhất > đẹp > nhiều tính năng.** Cái gì không có trong plan này thì không làm.

---

## 0. Quyết định đã chốt

| Hạng mục | Chốt | Ghi chú |
|---|---|---|
| Sự kiện | 1 tiệc chung · **Hidden Haven**, 393/21 Bình Quới, P. Bình Quới, TP.HCM | Lịch trình (12/12): 16:30 đón khách & chụp ảnh · 17:00 tiệc trà bánh & trò chuyện · 18:30 lễ thành hôn · 19:00 tiệc tối · 19:30 trò chơi & thưởng thức âm nhạc |
| Đối tượng thiệp online | Chủ yếu bạn bè, đồng nghiệp | 13/12: mọi khách đều nhận link online (kể cả khách của bố mẹ) |
| Thiết kế | **Story**: 6 màn trượt ngang, vuốt hoặc chạm cạnh để chuyển · màu **đỏ rượu + kem** | Mockup: canvas "Thiệp cưới online – bản trẻ trung", artboard 1 |
| Stack | **Astro static + CSS thuần**, 0 framework runtime | Output = HTML tĩnh |
| Host | Cloudflare **Workers (static assets)** + **domain tên 2 bạn** (.com) | Cloudflare khuyên dự án mới dùng Workers thay Pages; Workers Builds có deploy hook. Cấu hình: `wrangler.jsonc` |
| Nguồn dữ liệu | **Google Sheet duy nhất**, đọc **lúc build** | Lúc khách mở thiệp **không** gọi Sheet |
| Link khách | `https://<domain>/k/<guestID>` | guestID = slug tên + 4 ký tự ngẫu nhiên. **Không** đưa tên/xưng hô lên query param |
| Xưng hô | Cột `xungHo` (danh sách chọn sẵn, 8 giá trị) | Quyết định toàn bộ đại từ trên thiệp và tin nhắn Zalo, xem §2.1 |
| OG preview | 1 ảnh chung + og:title cá nhân hoá | "Gửi anh Tuấn · Tiên & Huyền cưới rồi!" |
| Mừng cưới | QR ẩn sau nút, chỉ khi `showGift = TRUE` | Khách khác: QR không có trong HTML |
| Tính năng | Đếm ngược · photo dump + video (thumbnail mở YouTube) · theo dõi đã mở · chạm cạnh để chuyển màn · nhạc nền (thử tự phát sau 2s, nút nốt nhạc để tắt) | |

**Không làm:** sổ lời chúc, ảnh OG riêng từng khách, bản in, song ngữ, Zalo Mini App, lightbox, CMS, analytics, thư viện âm lịch.

---

## 1. Kiến trúc

```
            ┌──────────── Google Sheet ────────────┐
            │  Guests │ RSVP │ Views │ Templates   │
            └───▲──────────▲───────────────▲───────┘
   GET guests   │          │ POST rsvp/view│ google.script.run
   (lúc build)  │          │ (sau khi trang│
   ┌────────────┴───┐      │  đã hiện)     │
   │ Apps Script API│◄─────┘      ┌────────┴─────────────┐
   │ (Anyone)       │             │ Apps Script Admin    │
   └───────▲────────┘             │ (Only myself)        │
           │                      │ menu: Sinh guestID,  │
   ┌───────┴───────────────────┐  │ Build lại thiệp ─────┼──► Deploy hook
   │ Cloudflare Workers(Astro) │◄─┴──────────────────────┘
   └───────┬───────────────────┘
           ▼
   /k/<guestID>  → HTML tĩnh đã ghi sẵn tên + xưng hô, trả 200, không redirect
```

- Sửa tên/xưng hô trong Sheet → bấm **Build lại** → 1–2 phút sau thiệp cập nhật. Link cũ giữ nguyên.
- Hai project Apps Script riêng: `api` (Access: Anyone) và `admin` (bound vào Sheet, Access: Only myself).

---

## 2. Google Sheet

Hai file: **file danh sách cũ** (các tab "Khách …" mỗi người tự nhập, tab chi phí) và **file thiệp** (`Guests`, `TongHop`, `Config`). Menu admin "Cập nhật khách từ danh sách cũ" đồng bộ các tab "Khách …" sang `Guests` (đọc file cũ qua Script Property `NGUON_SHEET_ID`). `TongHop` viết lại bằng `COUNTIFS`.

### Tab `Guests`

| Cột | Ví dụ | Vào build? | Ghi chú |
|---|---|---|---|
| `guestID` | `tuan-x7k2` | ✅ | **Bất biến sau khi gửi.** Protected range |
| `ten` | Tuấn | ✅ | Chỉ tên gọi, không kèm danh xưng |
| `xungHo` | `anh` | ✅ | Dropdown: `ban` · `anh` · `chi` · `anhchi` · `em` · `co` · `chu` · `thay`. Trống = `ban` |
| `diCung` | người thương / gia đình / (trống) | ✅ | Hiện trên nhãn tag: "@anh.tuan & người thương" |
| `handle` | `anh.tuan` | ✅ | Tuỳ chọn. Trống = tự sinh từ xưng hô + tên. Tối đa ~22 ký tự |
| `showGift` | ☑ / ☐ | ✅ | **Checkbox** (Chèn → Hộp kiểm). Tick = hiện nút quà mừng ở màn 6 cho khách đó. Mặc định bỏ tick |
| ~~`kenh`~~ | (bỏ 13/12) | ❌ | Mọi khách đều online: mọi dòng có tên (trừ tên tạm "Khách 12") đều sinh guestID; cột kenh cũ trong tab Guests có thể xoá |
| `nguoiMoi`, `nhom`, `tenGoc` | Chú Rể · VulcanLabs - Android · "A Dũng" | ❌ | Tab gốc, ghi chú cũ, tên như danh sách cũ |
| `duKien`, `soDiCung` | Chắc chắn đi · 1 | ❌ | Tab `TongHop` đếm khách + bàn theo 2 cột này |
| `canXem` | đoán xưng hô theo tên | ❌ | Lý do cần xem lại; xem xong xoá ô |
| `sdt` | 090… | ❌ | Admin dùng (Zalo) |
| `daGui`, `rsvp`, `soNguoi`, `ghiChu` | | ❌ | Admin/API ghi (gửi lại cùng câu trả lời mà trống lời nhắn thì giữ lời nhắn cũ). `views`, `lastSeen` thôi cập nhật từ 12/12: lượt xem nằm ở tab `Views`, tab `TongHopHoiAm` tính |

### 2.1 Bộ xưng hô (`src/config/xungho.ts`)

| `xungHo` | Gọi khách | Tự xưng | Cụm (cột câu chữ) | Ví dụ |
|---|---|---|---|---|
| `ban` | bạn | tụi mình | `ban` | "Bạn tới được không?" |
| `anh` · `chi` · `anhchi` | anh · chị · anh chị | tụi em | `anhchi` | "HẸN GẶP ANH TỐI 23.01!" |
| `em` | em | anh chị | `em` | "ANH CHỊ CƯỚI RỒI!" |
| `anhle` / `chile` | anh / chị | tụi em | `sep` (lễ) | anh chị cần lịch sự (sếp, đồng nghiệp lớn tuổi) |
| `thay` | thầy | chúng em | `thay` (lễ) | "Thầy tới được không ạ?" |
| `co` · `chu` · `bac` · `cau` · `di` · `mo` · `cochu` · `chuthim` | cô · chú · bác · cậu · dì · mợ · cô chú · chú thím | tụi con | `cochubac` (lễ) | "Bác tới được không ạ?" (bác… chú thím: 12/12, khách của bố mẹ) |
| `ong` · `ba` · `ongba` | ông · bà · ông bà | tụi cháu | `ongba` (lễ) | "Hồi âm giúp tụi cháu ạ" |

**Tab `XungHo`** (12/12, admin tự tạo khi mở Sheet): `ma | goi | minh | cum | ghi chú`, sẵn đủ bảng trên. Sửa chữ gọi / chữ xưng / cụm, hoặc thêm mã mới (a-z, 2–12 ký tự) rồi **Build lại**: build đọc qua API, gộp đè lên bộ trong code; dòng sai bị bỏ qua (log build + `/cau-chu.txt`). Cột `xungHo` ở Guests có danh sách chọn từ tab này (chỉ cảnh báo). Menu **Đoán xưng hô cho dòng còn trống**: điền `xungHo` + tên gọi theo chữ đầu tên gốc ("Bác Ba" → `bac`, "Ba").

**Tab `CauChu`** (12/12, admin tự tạo khi mở Sheet, điền sẵn câu hiện tại): `key | câu ở đâu | ban | anhchi | em | sep | thay | cochubac | ongba` (tên cụm đặt theo khách), dòng 2 (`#`) ghi cụm gồm những ai; **mỗi cụm xưng hô 1 cột câu riêng** (chủ thiệp yêu cầu 12/12, bỏ 2 cột thân / lịch sự). 18 câu (lời gửi trên sương, ảnh xem trước, câu dưới ảnh cưới, màn hồi âm + các trạng thái nút Gửi, màn cuối). Chỗ điền `{goi} {Goi} {GOI} {minh} {Minh} {MINH} {han}` (+ `{khach}` ở ảnh xem trước, `{nguoi} {sdt}` / `{nguoi} {vai}` ở 2 câu nhờ hỗ trợ). Cần câu riêng cho 1 xưng hô: thêm cột tên mới (a-z) rồi đổi cột `cum` của mã đó ở tab XungHo. Ô trống = câu mặc định trong `lib/copy.ts` (mẫu thân cho cụm `ban`/`anhchi`/`em`, mẫu lễ cho các cụm còn lại và cụm mới). Build kiểm từng ô với mọi mã trong cụm: sai chỗ điền, chữ hoa trong câu viết tay (font viết tay chỉ có chữ thường), hay **xuống nhiều dòng hơn câu mặc định trên điện thoại nhỏ** (đoán bằng bảng độ rộng chữ `lib/font-widths.json`, khung chữ đo ở máy 360–430px) thì bỏ, giữ câu mặc định; lý do ghi ở `/cau-chu.txt` (không có dữ liệu khách). Tiêu đề màn cuối dài thì tự thu nhỏ vừa 2 dòng (`byeScale`). Không ảnh hưởng tốc độ: chỉ đọc lúc build. API đọc 2 tab theo dòng tiêu đề nên thêm cột không cần deploy lại API.

Các chỗ đổi theo xưng hô: tiêu đề màn 1 ("TỤI MÌNH/TỤI EM… CƯỚI RỒI!"), dòng viết tay màn 1 + 2, tiêu đề + câu hỏi + hạn trả lời + nút + ô nhắn ở màn 5, tiêu đề + dòng viết tay + nút quà ở màn 6, lời cảm ơn sau khi gửi, og:title, tin nhắn Zalo. Cụm lễ (`sep`, `thay`, `cochubac`, `ongba` và cụm mới chỉ có trong Sheet) dùng câu chữ lịch sự, bỏ các câu đùa ("chốt kèo", "bụng đói").

### Tab `Config` (admin tự tạo khi mở Sheet)

| key | giá trị | Ghi chú |
|---|---|---|
| `sdtHoTro` | 0901234567 | Số của Mai (bạn cô dâu) ở màn 6. Ô định dạng chữ để giữ số 0 đầu. Trống = ẩn dòng "Lạc đường?". Sửa xong bấm **Build lại** |

Chỉ key nằm trong danh sách cho phép của API mới được đưa vào build. Số sai định dạng (không phải di động VN 10 số) → build fail.

### Tab log (chỉ append)
`RSVP`: `ts | guestID | attending | soNguoi | ghiChu` · `Views`: `ts | guestID` · `Templates`: `key | text`

### Sinh guestID (menu admin)
`slug(ten)` + `-` + 4 ký tự từ `abcdefghjkmnpqrstuvwxyz23456789`. **Chỉ điền ô trống**, kiểm tra trùng.

---

## 3. API contract (`apps-script/api`)

| Request | Ai gọi | Payload | Trả về | Quy tắc |
|---|---|---|---|---|
| `GET ?action=guests&token=…` | Build | — | `{ok, guests:[{guestID, ten, xungHo, diCung, handle, showGift}], config:{sdtHoTro}}` | Token trong Script Properties. **Không trả** `sdt`, `nhom` |
| `POST {action:"rsvp", guestID, attending, soNguoi, ghiChu}` | Màn 5 | text/plain | `{ok:true}` | Validate guestID; `ghiChu` ≤ 300; `soNguoi` 1–6; LockService |
| `POST {action:"view", guestID}` | sendBeacon | text/plain | — | Sau 2s; bỏ qua `?preview=1` / `localStorage.noTrack` |

Rate limit: CacheService ≤ 10 request/giờ/guestID/action.

---

## 4. Trang khách — 6 màn Story

Mỗi màn: cao `clamp(640px, 100svh, 760px)`, rộng bằng khung (≤ 480px); các màn xếp ngang trong 1 khung bo góc 14px trên nền tối (máy thấp hơn 672px: bỏ lề + bo góc để vừa khít). Như story: thanh tiến trình 6 đoạn (màn đã qua đầy; màn đang xem chạy đầy trong **10s** rồi tự sang màn sau, trừ màn hồi âm và màn cuối; giữ ngón tay / đang gõ / mở quà thì tạm dừng) và tên `tienvahuyen · 23.01.27` **đứng yên** ở trên cùng (dưới tên là dòng nhạc như story: "▶ Romantic Sunday · Car, the Garden"; nút nốt nhạc tắt/bật nhạc sát góc dưới phải; xem §5 Nhạc nền), chỉ các màn trượt bên dưới; chữ trắng trên ảnh/nền tím, mực trên màn giấy. Chạm nửa phải/nửa trái màn = sang màn sau/trước (trượt mượt); màn đầu và màn cuối thì chạm đâu cũng đi (1/12, trước là 28% mỗi cạnh nên chạm giữa không đi đâu). Màn hồi âm chưa chọn tới/không: chạm sang màn sau lần đầu thì 2 lựa chọn nháy lên, chạm nữa mới đi (2/12). Vuốt ngang sang đúng 1 màn (`scroll-snap-type: x mandatory` + `scroll-snap-stop: always`). Màn bìa có mũi tên › trắng nhún nhẹ ở mép phải (gợi ý vuốt/chạm sang màn sau), không có chữ.

| # | Màn | Nội dung | Chức năng |
|---|---|---|---|
| 1 | Bìa | (5/12, cô dâu chọn bố cục "chữ trên nền trời") Ảnh bìa tràn màn, không tờ giấy · 1 cụm chữ trắng trên bầu trời: "WEDDING INVITATION" giãn chữ (12/12, trước là "SAVE THE DATE") · "TIÊN & HUYỀN" in hoa serif (dấu & nhỏ) · "23.01.2027" sát dưới tên, không gạch · chân ảnh để trống · không nhãn mention, không hình vẽ (lời gửi theo tên khách nằm trên lớp sương) · mũi tên › trắng nhún nhẹ ở mép phải | Ảnh duy nhất tải ngay |
| 2 | Đếm ngược | (13/12, theo mẫu thư mời chủ thiệp gửi) **1 tấm thẻ giữa màn, ngoài thẻ là chính ảnh đó làm mờ; trong thẻ: ảnh nửa trên (lấy phần trên: nhiều trời) → tờ giấy xé 2 mép như mẫu (mép trên cao bên trái xuống dần theo bậc, mép dưới bậc thang lên đỉnh rồi xuống, răng cưa li ti + viền xơ trắng) → dưới: giấy trơn kéo tới đáy màn, không xé (13/12 cô dâu chọn; bản chân xé + gió + sọc xanh rừng đã bỏ, xem git d3a2e7a)** (`.split`; khung mờ 2 bên 32px, đáy sát màn; chữ cách mép xé trên chỗ sâu nhất và đáy thẻ bằng nhau, giấy chỉ cao vừa chữ, ảnh lấy hết phần còn lại (13/12 bớt trống)); chữ trên giấy bố cục như mẫu (13/12, chủ thiệp chọn): tất cả canh trái: đếm ngược 1 dòng trên cùng · *Hidden Haven* viết tay to · "Đón khách lúc 16:30", âm lịch · "Thứ Bảy · 23.01.2027" dưới cùng (bỏ tiêu đề HẸN NGÀY). Trước đó (9/12): bố cục "vé mời 2 cột" Tờ giấy thấp: **trái** "THÁNG 01" · **23** to tím (điểm nhấn duy nhất) · "2027", vạch dọc, **phải** "Thứ Bảy · **16:30**" (giờ đón khách, tím) · *Hidden Haven* thư pháp · "nhằm 16 tháng Chạp năm Bính Ngọ" · nhãn "CÒN" giữa 2 vạch · 4 ô số ngày/giờ/phút/giây tím đậm ngăn bằng vạch mảnh (không vòng tròn) · ảnh nền là ảnh bìa cũ (cánh đồng, trời xanh) · bỏ gợi ý trang phục (13/12, chủ thiệp yêu cầu) · không còn kicker "TIỆC CƯỚI TIÊN & HUYỀN" | Nút tím **NHẮC MÌNH (LƯU VÀO LỊCH)** = file `.ics` (`/tiec-cuoi.ics`, mở app Lịch của máy, không cần đăng nhập Google; nhắc trước 1 ngày + 3 giờ) |
| 3 | Lịch trình | (13/12, theo mẫu "Тайминг" chủ thiệp gửi) **thẻ nền giấy kéo tới mép trên + dưới màn, ngoài là ảnh 03-venue làm mờ; tiêu đề "Lịch trình" viết tay; cạnh mục Đón khách (13/12): "Gợi ý trang phục" + 6 hình (2 hàng × 3) áo/đầm dò y nguyên từ ảnh mẫu chủ thiệp (`components/story/dresscode.json`, tên màu cho trình đọc màn hình ở `dressCode` trong wedding.ts); 1 đường cong chữ S dò theo mẫu (vào chéo từ mép trái dưới tiêu đề), 5 mục xen kẽ trái/phải theo ảnh lịch trình chủ thiệp gửi 13/12 (16:30 Đón khách · 17:00 Chụp ảnh & Tiệc trà · 18:30 Lễ thành hôn · 19:00 Tiệc tối · 19:30 – 21:30 Âm nhạc & Trò chơi): hình cắt từ ảnh đó (`src/assets/tl/`) → tên (Cormorant) → giờ tím gạch chân vẽ tay; bỏ tên nhà hàng + địa chỉ khỏi màn này.** Trước đó: Kicker "THỨ BẢY · 23.01.2027" (không tiêu đề) · tờ giấy trong 65% để thấy ảnh phía sau (chữ phụ + giờ đậm hơn cho đủ tương phản) · dòng thời gian zig-zag quanh trục giữa, 5 mục (12/12), mỗi mục 1 hình vẽ tay theo việc: chụp ảnh, tiệc trà, nhẫn, bàn tiệc, nốt nhạc (khoanh giờ đón khách) · *Hidden Haven* thư pháp · địa chỉ (không ảnh địa điểm: timeline nhiều mục không vừa máy 360×640) | Nút tím **CHỈ ĐƯỜNG** (Google Maps) + "bấm vô đây" |
| 4 | Hồi âm (đặt trước ảnh cưới để khách tới sớm hơn) | (13/12 chủ thiệp) câu viết tay trên trời `rsvpAsk` "Vui lòng xác nhận tham gia để {minh} có thể chuẩn bị đón tiếp {goi} thật chu đáo", tờ giấy chỉ còn 2 lựa chọn + số người + ô nhắn có nhãn viết tay `noteLabel`; bỏ kicker, tiêu đề, gạch, hạn 15/01, câu hỏi · giấy trong 65% để thấy ảnh phía sau · 2 lựa chọn dạng nút bo tròn (nền trắng viền tím, vòng tròn chọn kiểu radio, chọn rồi thì nền tím) · "Số người tham dự" 1–6 (12/12, trước 1/2/3/4+) chỉ hiện khi đã chọn "tới" (mặc định 2 nếu có `diCung` hoặc dòng 2 người, 1 nếu không) · ô nhắn gạch chân, gợi ý "Lời chúc, dẫn bé theo…" | **Mặc định chưa chọn**; nút Gửi khoá tới khi chọn; gửi xong đổi "Đã gửi, cảm ơn {goi}!". Tiệc mặn, menu cố định: **không** gợi ý chọn món/ăn chay. (không có nút ghim tắt: hồi âm đã ở màn 4) |
| 5 | Ảnh cưới | Không tiêu đề, không hình vẽ (bỏ chữ "Ảnh cưới" + máy ảnh 5/12), chỉ lưới ảnh · bấm ảnh nhỏ → xem ảnh lớn nền tối, bấm bất kỳ đâu là đóng, thanh story dừng khi đang xem · lưới 2×2 ảnh polaroid nghiêng nhẹ + băng keo; 1 ô "phim cưới" có nút ▶ | Ảnh video mở `youtu.be/<id>` (không iframe) |
| 6 | Kết | Nền tranh màu nước Hidden Haven bên sông, 4 quả pháo hoa trong tranh nổ lần lượt (9/12) · "SAVE THE DATE / 23.01.2027" (13/12 cố định, không theo xưng hô) · **hộp quà vẽ tay** (chỉ `showGift`, bấm mở thẻ QR nổi giữa màn; khách khác: không có gì, 13/12 bỏ bó hoa + câu viết tay + câu phụ dưới tiêu đề) · hàng 2 nút **Nhắc mình** (.ics) + **Chỉ đường** (dời từ màn 2, 3 xuống đây để khách hồi âm trước khi rời thiệp) · (13/12 bỏ dòng song thân Nhà trai/Nhà gái) · "Lạc đường? Gọi Mai (bạn cô dâu): {sdtHoTro}" (số lấy từ tab Config) | QR chỉ tải khi mở thẻ. Tranh + tấm pháo hoa tải sau, chỉ CSS |

- `/` = bản chung (xưng hô `ban`, không RSVP, không QR). `404`: hướng dẫn liên hệ.
- Ngày âm lịch hardcode, soát lịch vạn niên ở M4.
- og:title: `Gửi {goi} {ten} · Tiên & Huyền cưới rồi!` (preset `ban` chỉ ghi tên: "Gửi Linh · …") · og:description: `Thứ Bảy 23/01/2027 · {venue}` · og:image JPEG 1200×630 chung · `noindex` (meta + header), robots.txt không Disallow.

---

## 5. Design

| Token | Giá trị | Dùng cho |
|---|---|---|
| `--accent` | `#4E3A7A` (tím oải hương đậm, cô dâu chọn) | Tiêu đề nhấn, giờ, nền màn 6 (trắng trên nền này ≈ 9.5:1) |
| `--soft` | `#EAE3F5` (tím nhạt) | Nền màn xen kẽ (2, 4) |
| `--paper` | `#F6F3FA` (trắng ngà ánh tím) | Nền chính |
| `--ink` | `#241F2E` (mực tím than) | Chữ, nét vẽ tay, nút viền |
| `--muted` | `#645C73` | Chữ phụ (≥ 5:1 trên paper và soft) |
| `--bg` | `#1B1822` | Nền giữa các màn |

- **Font** (15/12 chủ thiệp chuẩn hoá còn đúng 2 font): **Cormorant 500–700** (1 file variable ~26KB, số thẳng hàng) cho mọi chữ, kể cả tên cô dâu chú rể in hoa, lớp sương, dòng tài khoản; **Pinyon Script** (thư pháp, ~14KB, tải sau ảnh bìa) cho mọi chữ viết tay, **subset đúng các ký tự đang dùng** (`scripts/hw-chars.txt`). Trước 15/12: Cormorant Garamond + Great Vibes + Dancing Script.
- **Chữ in hoa tiếng Việt:** `line-height ≥ 1.2` (dưới mức này dấu nặng dòng trên đè dấu sắc dòng dưới).
- **Chữ trên ảnh:** luôn có lớp phủ tối (trên 130px, dưới 30–58%) + `text-shadow` cho chữ viết tay.
- **Nhãn kiểu story:** chữ hệ thống đậm trên nền tím, `box-decoration-break: clone`.
- **Hiệu ứng nét vẽ tay ("art")** — chạy khi màn vào khung nhìn, mỗi màn một lần:
  | Màn | Hiệu ứng |
  |---|---|
  | 1 | Ảnh bìa hiện dần như tráng phim (mờ → rõ) · tên "TIÊN & HUYỀN" in hoa serif đầy · ngôi sao lấp lánh vẽ tay · dòng chữ viết tay hiện như mực chảy |
  | 2 | Gạch chân nguệch ngoạc dưới tiêu đề · vòng bút khoanh số ngày |
  | 3 | Từng mục lần lượt (12/12): hiện giờ → vòng bút khoanh quanh giờ → khoanh xong hiện chữ + vẽ hình → mục sau (mỗi mục 0.85s, xong chữ mục cuối ~4.6s) |
  | 4 | Chữ "photo dump" tự viết · tim + sao vẽ tay quanh ảnh |
  | 5 | Gạch chân dưới tiêu đề · dấu tick tự vẽ khi bấm Gửi |
  | 6 | Pháo hoa trong tranh nổ lần lượt (vệt bay lên, nổ, rơi, tắt; ánh hắt mặt sông) · chữ viết tay hiện dần |
- **Hình vẽ tay kiểu "Save the date"** (`doodles.ts`, vẽ dần như trên): bìa: ly martini, cành lá, sao · màn 2: quả cầu disco treo, sao · màn 3: mỗi mục lịch trình 1 hình (2 ly cocktail + kệ bánh; cổng hoa, cô dâu chú rể, khách, máy ảnh; bàn tiệc tròn + nốt nhạc) · màn 4: máy ảnh cạnh "photo dump" · màn 5: phong bì · màn 6: bó hoa, sao. Mép nét run bằng 1 filter SVG dùng chung, không tải thêm file.
- **Kỹ thuật:** SVG `pathLength="1"` + `stroke-dashoffset` (nét vẽ), `clip-path` (chữ viết tay), `filter` (tráng phim). Tên trên bìa = chữ in hoa Cormorant ("TIÊN & HUYỀN"), không cần font thư pháp (~4KB gzip, không cần tải font cho tên). Thẻ `<html>` nhận class `js` bằng script inline trong `<head>` (tránh nháy); IntersectionObserver gắn class `in` cho màn đã thấy (≥45%). Không JS → mọi thứ hiện sẵn, không ẩn gì. `prefers-reduced-motion` → tắt hết, nội dung hiện đầy đủ.
- **Hiệu ứng phụ:** nhãn bật lên, ảnh thả rơi bằng CSS scroll-driven (`animation-timeline: view()`, range `entry 0% entry 100%`), trong `@supports`.
- **Nhạc nền** (thêm 26/11, đổi sang tự phát theo yêu cầu): đoạn đầu "Romantic Sunday" (Car, the Garden), 73s, lặp liền. Mở thiệp là một **lớp sương** phủ màn bìa (thêm 1/12: trước đó nhạc thử tự phát sau 2s nhưng trình duyệt chặn, khách vuốt thì không tính là chạm nên gần như không ai nghe). Khách chạm bất kỳ đâu → sương tan, nhạc tải + phát, thanh story bắt đầu chạy. Đã sang màn sau rồi quay hẳn về màn bìa thì sương phủ lại (5/12; vuốt dở rồi thôi thì không), chạm lại thì tan, nhạc giữ nguyên trạng thái (khách đã tắt thì không tự bật). Tắt/bật: nút nốt nhạc sát góc dưới phải (nốt nhạc = đang phát, có gạch chéo = tắt) hoặc chạm dòng "▶ Romantic Sunday · Car, the Garden" dưới tên tài khoản (đang phát: 3 vạch sóng). Đang tải: biểu tượng nhấp nháy. Rời trang/sang app khác tự dừng, quay lại phát tiếp nếu khách chưa tắt. Tải cả file thành blob rồi phát bằng `<audio>` (host tĩnh Cloudflare không trả 206 cho Range nên iPhone không phát thẳng từ URL; Web Audio thì phải giải mã cả bài, làm khựng máy và tụt Lighthouse). File: Opus 32kbps `.webm` (~312KB) + AAC 64kbps `.m4a` cho máy không phát được Opus (~590KB, iPhone đời cũ), đã chuẩn hoá −14 LUFS, lên/xuống âm lượng dần ở hai đầu. Mọi khách tốn thêm ~312KB dữ liệu (tải khi khách chạm mở thiệp, không ảnh hưởng LCP).

---

## 6. Performance budget (fail build nếu vượt)

| Tài nguyên | Ngân sách |
|---|---|
| HTML trang khách (CSS + JS inline) | ≤ 30KB gzip |
| Font tải lần đầu | ≤ 80KB (Cormorant 500–700 ≈ 26KB; Pinyon Script ≈ 14KB tải sau ảnh bìa) |
| Ảnh màn 1 (eager, `fetchpriority=high`) | ≤ 150KB AVIF |
| Ảnh màn 2–6 + photo dump (lazy) | ≤ 800KB tổng |
| JS | ≤ 5KB, vanilla (đếm ngược, chạm cạnh, RSVP, quà, beacon, nhạc, IntersectionObserver cho hiệu ứng) |
| Nhạc (tải sau 2s, sau khi trang đã hiện) | Opus ≤ 400KB; bản AAC dự phòng ≤ 700KB chỉ máy không giải mã được Opus mới tải |
| Request bên thứ 3 trước khi trang hiển thị | **0** |
| Lighthouse mobile | Perf ≥ 95 · LCP ≤ 2.0s · CLS < 0.05 |

Cấu hình bắt buộc: `output: 'static'`, `build.format: 'file'`, `trailingSlash: 'never'`, `build.inlineStylesheets: 'always'`.

---

## 7. Admin (Apps Script `admin`)

- Thống kê: đã gửi / đã xem / RSVP có–không / tổng người / ước số bàn (÷10).
- Lọc: nhóm · chưa gửi · đã gửi chưa xem · đã xem chưa RSVP.
- Mỗi khách: **Copy tin mời** · **Copy tin nhắc** · **Mở Zalo** (`zalo.me/<sdt>`) · **Đã gửi ✓**.
- Menu Sheet: "Cập nhật khách từ danh sách cũ" · "Sinh guestID cho dòng trống" · "Build lại thiệp".
- **Cập nhật khách từ danh sách cũ**: các tab "Khách …" (mỗi người tự nhập) vẫn là nơi thêm khách. Nút này khớp dòng theo (người mời, ghi chú, tên): khách mới → thêm vào `Guests` (đoán tên gọi, xưng hô, đi cùng, kênh) rồi sinh guestID cho dòng online; khách cũ → chỉ cập nhật `nhom`, `duKien`, `soDiCung`; khách bị xoá ở tab gốc → giữ dòng, ghi vào `canXem`. Không bao giờ sửa `ten`, `xungHo`, `diCung`, `kenh`, `guestID` đã có. Đổi tên ở tab gốc = 1 dòng mới + dòng cũ bị đánh dấu → muốn sửa tên trên thiệp thì sửa cột `ten` trong `Guests`.
- Clipboard trong iframe HtmlService có thể bị chặn → fallback `execCommand('copy')`, test ở M3.

### Trang gửi thiệp cho người mời (15/12, chủ thiệp duyệt mẫu "tìm tên + chia nhóm")
- Menu admin **Tạo link gửi thiệp cho người mời** → tab `GuiThiep` (nguoiMoi | key | link): mỗi người mời trong cột `nguoiMoi` 1 link bí mật `tienhuyen.online/gui/<key>` (key ngẫu nhiên 12 ký tự, không đổi khi chạy lại; xoá ô key để đổi link).
- Trang chỉ có khách của người đó: ô tìm to (không dấu), nhóm theo cột `nhom` (trống → "Khác"), mỗi khách: dòng chào như trên thiệp + tên gốc + nút **LẤY LINK** (chép `https://tienhuyen.online/k/<id>`, đã lấy vẫn lấy lại được) + "Xem thiệp" (`?preview=1`, không tính lượt xem). Trùng tên thì cảnh báo.
- Lấy link → ✓ trên máy đó (localStorage) + POST `{action:"lay", guestID, key}` → tab `LayLink`; build sau đọc tab này để đánh dấu ✓ trên mọi máy.
- Ngoại lệ luật 5 (chủ thiệp duyệt): trang này có `tenGoc`, `nhom`, `nguoiMoi`. Trang khách không dùng.

### Tin nhắn mẫu (tab `Templates`)
Placeholder lấy từ preset xưng hô: `{chao}` (= `ten` nếu `ban`, ngược lại `{Goi} {ten}`), `{goi}`, `{minh}`, `{tail}` (` nha` / ` ạ`).

**`moi`**
> {chao} ơi, {minh} cưới rồi nè! Tiệc cưới lúc {gio}, Thứ Bảy 23/01/2027 (16 tháng Chạp) tại {venue}, {diaChi}.
> Thiệp mời của {goi}: {link}
> (Link chỉ để xem thông tin và xác nhận, không cần đăng nhập hay cài gì.) Mong {goi} tới chung vui{tail}!

**`nhac`**
> {chao} ơi, còn {soNgay} ngày nữa là tiệc cưới của {minh} rồi. {Goi} xác nhận giúp {minh} để xếp chỗ{tail}: {link}

---

## 8. Milestones

| M | Thời gian | Việc | Done khi |
|---|---|---|---|
| **M0** Setup | 16–22/11 | Domain · Workers · repo Astro · import Excel → Sheet · cột `xungHo` dropdown · script sinh guestID | `curl -sI` trả 200; mọi khách `online` có guestID + xungHo |
| **M1** UI tĩnh | 23–29/11 | 6 màn Story theo mockup, fixtures 3 preset (`ban`, `anh`, `co`) · tokens · font subset · `check-budget` | Budget pass · đúng ở 360×640 và 390×844 · không lỗi dấu |
| **M2** Data | 30/11–06/12 | API · build fetch · `/k/[id]` · `xungho.ts` · RSVP · beacon · deploy hook | Đổi `xungHo` trong Sheet → Build lại → thiệp đổi đúng < 3 phút |
| **M3** Admin | 07–13/12 | Trang admin · Templates theo preset · thống kê | Gửi thử 3 khách trên điện thoại < 30s/khách |
| **M4** Content | 14–20/12 | Ảnh thật · og.jpg · video · venue/giờ · soát âm lịch | **Content freeze 20/12** |
| **M5** QA | 21–27/12 | Test matrix §9 · gửi thử 5–10 bạn thân | Không lỗi trên Zalo iOS/Android |
| **Launch** | 02–06/01 | Đăng thông báo cá nhân → gửi đợt chính · 15/01 hạn RSVP · 19–20/01 nhắc | |

---

## 9. Test matrix (M5)

| Môi trường / ca | Kiểm tra |
|---|---|
| Zalo in-app iPhone + Android cũ, Messenger | Load 4G, dấu tiếng Việt, chạm cạnh chuyển màn, cuộn snap, RSVP, Chỉ đường, Nhắc mình (.ics: iPhone hiện "Thêm vào Lịch", Android tải về mở bằng Lịch) |
| 360×640 (máy nhỏ) | Không màn nào bị cắt nút Gửi / dòng song thân |
| 3 preset `ban`, `anh`, `co` | Đúng đại từ ở cả 6 màn + og:title + tin nhắn Zalo |
| Zalo Sharing Debugger | Preview đúng với guestID test (không dùng link khách thật) |
| `curl -sI /k/test-xxxx` | 200, không `Location` |
| View-source khách `showGift=FALSE` | Không có QR/STK |
| `prefers-reduced-motion` | Không animation, nội dung vẫn hiện đủ |

---

## 10. Rủi ro đã biết

| Rủi ro | Xử lý |
|---|---|
| Host redirect thêm "/" → Zalo không lấy preview | `build.format:'file'` + `trailingSlash:'never'` + `html_handling: auto-trailing-slash` (đã thử: `/k/<id>` trả 200, không `Location`) + curl |
| Zalo cache preview cũ | Chốt og.jpg trước 20/12; test bằng guestID test |
| Đổi/sinh lại guestID → link chết | Script chỉ điền ô trống + Protected range |
| Tên lẫn NFC/NFD | `.normalize('NFC')` khi build |
| **Fontsource Playwrite VN khai báo `unicode-range` thiếu tiếng Việt** → chữ có dấu rơi sang font khác dù file có đủ glyph | Tự viết `@font-face` không có `unicode-range`, hoặc subset bằng `pyftsubset` |
| Chữ in hoa có dấu bị đè dòng | `line-height ≥ 1.2` cho mọi tiêu đề in hoa |
| Khách lướt qua bị tính "Tới" | RSVP mặc định chưa chọn |
| `handle` quá dài vỡ nhãn tag | Giới hạn ~22 ký tự; nhãn cho phép xuống dòng |
| Scroll-driven animation không hỗ trợ (iOS < 26) | Chỉ là trang trí; nội dung luôn hiện |
| Apps Script chậm 1–3s | Chỉ gọi khi bấm Gửi / beacon ngầm |
| Khách nghi link lừa đảo | Domain tên 2 bạn · tin nhắn tự đủ thông tin · Zalo chính chủ · bật 2FA |
