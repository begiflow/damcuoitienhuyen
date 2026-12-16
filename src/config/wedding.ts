// Thông tin cố định của tiệc. Câu chữ ở đây hiển thị nguyên văn, không tự viết lại.
// Ô có TODO phải điền trước content freeze 20/12 (`npm run budget` sẽ nhắc).

export const WEDDING = {
  groom: 'Tiên',
  bride: 'Huyền',
  handle: 'tienvahuyen',
  dateShort: '23.01.27',
  // nhạc nền: thử tự phát sau 2s, dòng ▶ dưới tên tài khoản + nút nốt nhạc góc dưới (file trong src/assets/music)
  music: { title: 'Romantic Sunday', artist: 'Car, the Garden' },
  dateDots: '23.01.2027',
  dateDow: 'Thứ Bảy',
  dateLong: 'Thứ Bảy, 23.01.2027',
  dateOg: 'Thứ Bảy 23.01.2027',
  lunar: 'nhằm 16 tháng Chạp năm Bính Ngọ', // soát lại lịch vạn niên ở M4
  // Gợi ý trang phục (13/12, màn lịch trình dưới tiêu đề): hình = 6 áo/đầm dò từ ảnh mẫu chủ thiệp (components/story/dresscode.json); tên màu cho trình đọc màn hình
  // 16/12 khách tưởng bắt nam mặc vest đen: hình áo đổi thành chấm màu
  dressTitle: 'Gợi ý trang phục',
  dressCode: ['đen', 'nâu', 'xanh dương nhạt', 'xanh ô liu', 'kem', 'cam đào'],
  // Giờ đón khách 16:30 (UTC+7; 8/12, trước là giờ khai tiệc 18:00): màn 2 hiện giờ này, đếm ngược tới giờ này,
  // mục timeline trùng giờ này được khoanh bút
  partyStart: '2027-01-23T16:30:00+07:00',
  // Sự kiện lịch: 16:30–21:00 giờ VN
  calendar: { start: '20270123T093000Z', end: '20270123T140000Z' },
  venue: {
    name: 'Hidden Haven',
    address: '393/21 Bình Quới, P. Bình Quới, TP.HCM', // chủ thiệp xác nhận 4/12 (trước ghi nhầm 393/12)
    // Ghim đúng địa điểm bằng place_id của Google (4/12), không phải link tìm kiếm theo địa chỉ.
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Hidden%20Haven&query_place_id=ChIJVZ7OQYwndTERQXsgxGE4oxw',
  },
  // Giờ hiển thị cho khách. Không đại từ ở đây (câu chữ dùng chung cho mọi xưng hô).
  schedule: [
    // 13/12: theo ảnh lịch trình chủ thiệp gửi; art: ảnh nhỏ trong src/assets/tl/ (cắt từ ảnh đó, nền tẩy trắng)
    { t: '16:30', what: 'Đón khách', art: ['welcome'] },
    { t: '17:00', what: 'Chụp ảnh & Tiệc trà', art: ['camera', 'tea'] },
    { t: '18:30', what: 'Lễ thành hôn', art: ['couple'] },
    { t: '19:00', what: 'Tiệc tối', art: ['plate'] },
    { t: '19:30 – 21:30', what: 'Âm nhạc & Trò chơi', art: ['dj', 'smile'] },
  ],
  // Số điện thoại KHÔNG nằm ở đây: điền ô `sdtHoTro` trong tab Config của Sheet (đọc lúc build).
  helper: { name: 'Mai', role: 'bạn cô dâu' },
  // 15/12: Messenger/Facebook/Instagram trên iPhone không mở được file lịch (.ics) và chặn mọi cách tự chuyển sang Safari → hướng dẫn tay; chữ khớp menu Messenger iPhone thật (ảnh chủ thiệp gửi 15/12)
  dumpNote: 'We finally welcome you to our wedding..', // 15/12 chủ thiệp: câu dưới ảnh màn ảnh cưới, tiếng Anh cố định, chữ Cormorant (không viết tay), 1 dòng
  calHelp: { note: 'Ứng dụng này chưa mở được app Lịch.', steps: ['Bấm nút ••• ở góc trên bên phải', 'Chọn “Mở bằng trình duyệt bên ngoài”', 'Lướt tới trang cuối, bấm lại Lưu vào lịch'] },
  // Quà mừng (13/12): mỗi người 1 cột trong thẻ QR. qr = tên file trong src/assets/ (VietQR cắt từ ảnh ngân hàng); trống = ô QR để trống
  // 14/12: chỉ còn QR chú rể (bỏ cột cô dâu), thẻ quà 1 cột căn giữa. 16/12: thẻ không hiện bank + account (chỉ QR + holder); account giữ để budget kiểm lộ STK
  gift: [
    { who: 'Chú rể · Tiên', bank: 'Vietcombank', account: '0071000877122', holder: 'NGUYEN XUAN TIEN', qr: 'gift-qr.png' },
  ],
} as const;
