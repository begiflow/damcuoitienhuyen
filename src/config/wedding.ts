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
  // Gợi ý trang phục (13/12, màn lịch trình dưới tiêu đề, theo mẫu: hình áo/đầm tô màu); màu như bản 9/12, hinh: dáng vẽ trong Venue.astro
  dressCode: [
    { ten: 'Đen', mau: '#1d1b20', hinh: 'vest' },
    { ten: 'Tím', mau: '#5b3f8c', hinh: 'dam' },
    { ten: 'Đỏ', mau: '#a3242b', hinh: 'damxoe' },
    { ten: 'Xanh lá', mau: '#2f5d3a', hinh: 'somi' },
  ],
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
  // art: tên hình trong components/story/doodles.ts, vẽ thành cụm phía trên mỗi mục
  schedule: [
    // 12/12: lịch trình 5 mục chủ thiệp gửi (trước là 3 mục có dòng phụ)
    { t: '16:30', what: 'Đón khách & Chụp ảnh', art: ['tmcam'] },
    { t: '17:00', what: 'Tiệc trà bánh & trò chuyện', art: ['tmcup'] },
    { t: '18:30', what: 'Lễ thành hôn', art: ['tmbox'] },
    { t: '19:00', what: 'Tiệc tối', art: ['tmplate'] },
    { t: '19:30', what: 'Trò chơi & thưởng\u00a0thức âm nhạc', art: ['tmnotes'] },
  ],
  rsvpDeadline: '15.01',
  parents: { groom: 'Bà Phạm Thị Hoa', bride: 'Bà Dương Thị Mỹ Dung' },
  // Số điện thoại KHÔNG nằm ở đây: điền ô `sdtHoTro` trong tab Config của Sheet (đọc lúc build).
  helper: { name: 'Mai', role: 'bạn cô dâu' },
  gift: { bank: 'Vietcombank', account: 'xxxx xxxx 1234', holder: 'Tiên (chú rể)' }, // TODO: STK thật + thay src/assets/gift-qr.png
} as const;
