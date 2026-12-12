// Ghép câu chữ từng màn theo preset xưng hô. Không viết đại từ ở chỗ khác.

import { WEDDING } from '../config/wedding';
import { PRESETS, type XungHo } from '../config/xungho';

export type CopyInput = { xungHo: XungHo; ten?: string; diCung?: string; handle?: string };

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function buildCopy({ xungHo, ten = '', diCung = '', handle = 'ban.be' }: CopyInput) {
  const p = PRESETS[xungHo];
  // Gọi trong câu: bạn bè gọi tên trống, còn lại "anh Tuấn", "cô Hạnh"
  const ai = ten ? (xungHo === 'ban' ? ten : `${p.goi} ${ten}`) : '';
  // Với người lớn, "người thương" thành "gia đình" (thầy Nghiêm & gia đình)
  const dc = p.le && diCung === 'người thương' ? 'gia đình' : diCung;
  const kem = dc ? ` & ${dc}` : '';
  const GOI = p.goi.toUpperCase();
  return {
    goi: p.goi,
    // lớp sương lúc mở thiệp (Story.astro)
    veilHi: p.le ? 'kính gửi' : 'thân gửi', // chữ viết tay (.hw): chỉ ký tự trong hw-chars.txt
    veilTo: (ai || p.goi) + (dc ? ` &\u00a0${dc}` : ''), // xuống dòng trước &, không bỏ & lẻ cuối dòng
    le: p.le,
    // ảnh xem trước Zalo/Messenger: thứ khách thấy đầu tiên. Người lớn: "Kính mời…", không "cưới rồi!"
    ogTitle: p.le && ai
      ? `Kính mời ${ai}${kem} · Thiệp cưới ${WEDDING.groom} & ${WEDDING.bride}`
      : `${ai ? `Gửi ${ai}${kem} · ` : ''}${WEDDING.groom} & ${WEDDING.bride} cưới rồi!`,
    ogDescription: `${WEDDING.dateOg} · ${WEDDING.venue.name}`,
    mention: `@${handle}${kem}`,
    MINH: p.minh.toUpperCase(),
    s1note: p.le ? `mong ${p.goi} dành tối 23.01 cho ${p.minh} ạ` : `${p.goi} nhớ để dành tối 23.01 nha`,
    dumpNote: p.le ? `còn nhiều ảnh lắm, mời ${p.goi} tới tiệc xem ạ` : 'còn nhiều ảnh lắm, tới tiệc xem nha',
    s5title: p.le ? `Hồi âm giúp ${p.minh} ạ` : 'Chốt kèo nha!',
    ask: `${cap(p.goi)} tới được không${p.le ? ' ạ' : ''}?`,
    deadline: p.le ? `${cap(p.goi)} báo giúp ${p.minh} trước ${WEDDING.rsvpDeadline} nhé ạ` : `Báo ${p.minh} trước ${WEDDING.rsvpDeadline} nha`,
    yesLabel: p.le ? 'Có, sẽ tới' : 'Tới chứ!',
    noLabel: p.le ? 'Rất tiếc, không tới được' : 'Tiếc quá, không tới được',
    noteLabel: p.le ? `${cap(p.goi)} có lời nhắn gì cho ${p.minh} không ạ?` : `Nhắn gì cho ${p.minh}?`,
    pickFirst: p.le ? `${cap(p.goi)} chọn giúp ${p.minh} nhé ạ` : 'Chọn tới hay không trước nha',
    thanks: `Đã gửi, cảm ơn ${p.goi}${p.le ? ' ạ!' : ' nha!'}`,
    // khách chọn không tới: lời cảm ơn khác (data-no trong Rsvp.astro)
    thanksNo: p.le ? `Tiếc quá, cảm ơn ${p.goi} đã báo ${p.minh} ạ` : `Tiếc ghê, cảm ơn ${p.goi} đã báo nha!`,
    retry: p.le ? `Chưa gửi được, nhờ ${p.goi} bấm lại giúp ${p.minh} ạ` : `Chưa gửi được, ${p.goi} bấm lại giúp nha`,
    // lỗi lần 2 trở đi (bấm lại cũng vô ích khi link không còn trong Sheet / gửi quá nhiều lần): nhắn người hỗ trợ (số ở tab Config)
    retry2: (n: string, sdt: string) => (p.le ? `Vẫn chưa gửi được, nhờ ${p.goi} nhắn ${n} số ${sdt} giúp ${p.minh} ạ` : `Vẫn chưa gửi được, ${p.goi} nhắn ${n} số ${sdt} giúp nha`),
    bye: p.le ? `MONG ĐƯỢC ĐÓN ${GOI} TỐI\u00a023.01` : `HẸN GẶP ${GOI} TỐI\u00a023.01!`,
    s6note: p.le ? `rất mong ${p.goi} ghé chung vui ạ` : 'nhớ mang theo cái bụng đói',
    giftLabel: p.le ? 'MỪNG CƯỚI TỪ XA' : `QUÀ MỪNG (NẾU ${GOI} MUỐN)`,
    // số gọi khi lạc đường (Farewell.astro): người lớn không dùng câu đùa
    helpAsk: (n: string, r: string) => (p.le ? `Cần chỉ đường, ${p.goi} gọi ${n} (${r}) ạ:` : `Lạc đường? Gọi ${n} (${r}):`),
    boothNote: p.le ? `hẹn ${p.goi} chụp chung một tấm ạ` : 'hẹn chụp chung một tấm nha!',
  };
}

export type Copy = ReturnType<typeof buildCopy>;
