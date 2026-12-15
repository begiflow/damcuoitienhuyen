// Ghép câu chữ từng màn theo preset xưng hô. Không viết đại từ ở chỗ khác.
// Tab CauChu trong Sheet: mỗi cụm xưng hô (xungho.ts CUM) 1 cột câu riêng, ghi đè lúc build (mergeCopy).
// Ô trống hoặc sai → câu mặc định dưới đây: mẫu [thân, lễ] chọn theo cụm (CUM.le).
// Chỗ điền {goi} {Goi} {GOI} {minh} {Minh} {MINH} lấy theo mã xưng hô của khách.
// Đổi bộ câu ở đây thì đổi cả CC_ROWS trong apps-script/admin/Code.js (câu điền sẵn khi tạo tab).

import hwChars from '../../scripts/hw-chars.txt?raw';
import FW from './font-widths.json';
import { WEDDING } from '../config/wedding';
import { isLe, PRESETS, type Preset, type XungHo } from '../config/xungho';

const G = `${WEDDING.groom} & ${WEDDING.bride}`;

// câu mặc định [cụm thân, cụm lễ]
const T = {
  veilHi: ['thân gửi', 'kính gửi'], // dòng nhỏ trên tên khách ở lớp sương
  ogTitle: [`Gửi {khach} · ${G} cưới rồi!`, `Kính mời {khach} · Thiệp cưới ${G}`], // ảnh xem trước Zalo/Messenger
  dumpNote: ['còn nhiều ảnh lắm, tới tiệc xem nha', 'còn nhiều ảnh lắm, mời {goi} tới tiệc xem ạ'], // chữ viết tay
  // 13/12 chủ thiệp: câu viết tay trên ảnh, ngay trên tờ giấy hồi âm (thay kicker + tiêu đề + hạn + câu hỏi)
  rsvpAsk: ['Vui lòng xác nhận tham gia để {minh} có thể chuẩn bị đón tiếp {goi} thật chu đáo', 'Kính mong {goi} xác nhận tham dự để {minh} chuẩn bị đón tiếp {goi} thật chu đáo ạ'],
  byeNote: ['Sự hiện diện của {goi} là lời chúc phúc ý nghĩa nhất dành cho {minh}', 'Sự hiện diện của {goi} là lời chúc phúc ý nghĩa nhất dành cho {minh}'], // màn cuối, dưới ngày: chữ viết tay Dancing Script
  yesLabel: ['Tới chứ!', 'Có, sẽ tới'],
  noteLabel: ['Lời nhắn nhủ (lời chúc, đăng kí hát một bài, đi cùng...)', 'Lời nhắn (lời chúc, người đi cùng...)'], // viết tay, thay nhãn in hoa + gợi ý ô nhắn
  pickFirst: ['Chọn tới hay không trước nha', '{Goi} chọn giúp {minh} nhé ạ'], // dòng lỗi khi bấm Gửi mà chưa chọn (14/12)
  thanks: ['Đã gửi, cảm ơn {goi} nha!', 'Đã gửi, cảm ơn {goi} ạ!'],
  thanksNo: ['Tiếc ghê, cảm ơn {goi} đã báo nha!', 'Tiếc quá, cảm ơn {goi} đã báo {minh} ạ'],
  retry: ['Chưa gửi được, {goi} bấm lại giúp nha', 'Chưa gửi được, nhờ {goi} bấm lại giúp {minh} ạ'],
  retry2: ['Vẫn chưa gửi được, {goi} nhắn {nguoi} số {sdt} giúp nha', 'Vẫn chưa gửi được, nhờ {goi} nhắn {nguoi} số {sdt} giúp {minh} ạ'],
  helpAsk: ['Lạc đường? Gọi {nguoi} ({vai}):', 'Cần chỉ đường, {goi} gọi {nguoi} ({vai}) ạ:'],
} satisfies Record<string, [string, string]>;

type Key = keyof typeof T;
const HW = new Set<Key>(['dumpNote', 'rsvpAsk', 'noteLabel', 'byeNote']); // font viết tay chỉ có ký tự trong scripts/hw-chars.txt
const HW_SET = new Set(hwChars.replace(/\n/g, ''));
const EXTRA: Partial<Record<Key, string[]>> = { ogTitle: ['khach'], retry2: ['nguoi', 'sdt'], helpAsk: ['nguoi', 'vai'] };
const BASE = ['goi', 'Goi', 'GOI', 'minh', 'Minh', 'MINH'];

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const fill = (t: string, v: Record<string, string>) => t.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? '');
const vars = (p: { goi: string; minh: string }) => ({
  goi: p.goi, Goi: cap(p.goi), GOI: p.goi.toUpperCase(),
  minh: p.minh, Minh: cap(p.minh), MINH: p.minh.toUpperCase(),
});

// Mỗi câu phải giữ số dòng như câu mặc định trên máy nhỏ nhất (màn hồi âm ở 360×640 hết chỗ; màn cuối: câu phụ không đè pháo hoa).
// Đoán số dòng bằng bảng độ rộng chữ (scripts/font-widths.py) và khung chữ hẹp nhất đo ở máy 360–430px.
// [font: 0 = Cormorant 500, 1 = 600, 2 = 700, 3 = viết tay; khung (em); số dòng tối đa; giãn chữ (em); in hoa]
type Box = [number, number, number, number?, 1?];
const BOX: Partial<Record<Key, Box>> = {
  veilHi: [0, 14.4, 1, 0.04], // 15/12 lời gửi 20px trong khung 288px dumpNote: [3, 13.7, 2], // chữ viết tay nối nét, đo lệch hơn: chừa 3%
  // tiêu đề hồi âm: 1 dòng ở máy thấp (≤ 740px, chữ 29px); máy cao hơn chữ 33px, cho xuống 2 dòng vẫn đủ chỗ
  rsvpAsk: [4, 11.3, 4], byeNote: [4, 11.1, 3], yesLabel: [1, 13.44, 1], noteLabel: [4, 17.6, 2], // 15/12 Pinyon lớn hơn: chỗ (em) = cũ × cỡ cũ / cỡ mới
  // nút Gửi đổi chữ theo trạng thái, chỗ chừa đủ 3 dòng (lỗi lần 2); đã gửi thì có thêm dấu ✓ nên hẹp hơn
  pickFirst: [2, 15.73, 3, 0.06], retry: [2, 15.73, 3, 0.06], retry2: [2, 15.73, 3, 0.06], thanks: [2, 14, 3, 0.06], thanksNo: [2, 14, 3, 0.06],
  helpAsk: [0, 21.86, 2],
};
const W = FW as Record<string, number[]>;
function lines(s: string, [f, cap, , ls = 0, up]: Box): number {
  const em = (w: string) => [...(up ? w.toUpperCase() : w)].reduce((a, ch) => a + (W[ch]?.[f] ?? 0.9) + ls, 0);
  const sp = em(' ');
  let n = 1, x = 0;
  for (const w of s.split(' ').map(em)) if (x && x + sp + w > cap) (n++, (x = w)); else x += (x ? sp : 0) + w;
  return n;
}

const OVR: Partial<Record<Key, Record<string, string>>> = {}; // câu → cụm → câu trong Sheet

// Tab CauChu: [{ key, <cụm>: câu… }] (API đọc theo dòng tiêu đề; cột khác tên cụm như "câu ở đâu" bỏ qua, dòng key "#" là dòng chú thích).
// Gọi SAU mergePresets (cụm và chữ gọi lấy cả mã mới thêm trong Sheet). Trả cảnh báo cho log build + /cau-chu.txt.
export function mergeCopy(rows: unknown): string[] {
  const warn: string[] = [], empty = new Set<string>();
  if (!Array.isArray(rows)) return warn;
  rows.forEach((r, i) => {
    const o = (r ?? {}) as Record<string, unknown>;
    const key = String(o.key ?? '').trim() as Key;
    if (!key || key.startsWith('#')) return;
    if (!(key in T)) return void warn.push(`tab CauChu dòng ${i + 2}: không có câu "${key}" → bỏ qua`);
    const ok = new Set([...BASE, ...(EXTRA[key] ?? [])]);
    for (const [cum, v] of Object.entries(o)) {
      if (cum === 'key' || !/^[a-z]{2,12}$/.test(cum)) continue;
      const s = String(v ?? '').normalize('NFC').replace(/\s+/g, ' ').trim();
      if (!s) continue;
      const ps = Object.values(PRESETS).filter((p) => p.cum === cum);
      if (!ps.length) { if (!empty.has(cum)) empty.add(cum), warn.push(`tab CauChu cột "${cum}": chưa có mã nào thuộc cụm này ở tab XungHo (cột cum) → cột này chưa dùng`); continue; }
      const err = checkCell(key, s, ps, ok);
      if (err) warn.push(`tab CauChu dòng ${i + 2} (${key}, cụm ${cum}): ${err} → dùng câu mặc định`);
      else (OVR[key] ??= {})[cum] = s;
    }
  });
  return warn;
}

function checkCell(key: Key, s: string, ps: Preset[], ok: Set<string>): string {
  const bad = [...s.matchAll(/\{(\w*)\}/g)].map((m) => m[1]).filter((k) => !ok.has(k));
  if (bad.length) return `chỗ điền không có: ${bad.map((k) => `{${k}}`).join(' ')}`;
  if (/[{}]/.test(s.replace(/\{\w+\}/g, ''))) return 'thiếu dấu { hoặc }';
  const sample = { nguoi: WEDDING.helper.name, vai: WEDDING.helper.role, sdt: '0900000000', khach: '' };
  for (const p of ps) {
    const t = fill(s, { ...vars(p), ...sample });
    const box = BOX[key];
    if (box) { const n = lines(key === 'helpAsk' ? t + ' 0900 000 000' : t, box); if (n > box[2]) return `với "${p.goi}" câu xuống ${n} dòng trên điện thoại nhỏ, tối đa ${box[2]} dòng: viết ngắn lại`; }
    else if (t.length > 80) return `dài ${t.length} ký tự, tối đa 80`; // ogTitle: Zalo cắt bớt
    const miss = HW.has(key) ? [...new Set(t)].filter((ch) => !HW_SET.has(ch)) : [];
    if (miss.length) return `chữ viết tay không có ký tự ${miss.join(' ')} (chỉ chữ thường)`;
  }
  return '';
}

export type CopyInput = { xungHo: XungHo; ten?: string; diCung?: string; handle?: string };

export function buildCopy({ xungHo, ten = '', diCung = '', handle = 'ban.be' }: CopyInput) {
  const p = PRESETS[xungHo], le = isLe(p);
  const v = vars(p);
  const t = (k: Key, x: Record<string, string> = {}) => fill(OVR[k]?.[p.cum] ?? T[k][le ? 1 : 0], { ...v, ...x });
  // Gọi trong câu: bạn bè gọi tên trống, còn lại "anh Tuấn", "cô Hạnh"
  const ai = ten ? (xungHo === 'ban' ? ten : `${p.goi} ${ten}`) : '';
  // Với người lớn, "người thương" thành "gia đình" (thầy Nghiêm & gia đình)
  const dc = le && diCung === 'người thương' ? 'gia đình' : diCung;
  const kem = dc ? ` & ${dc}` : '';
  const GOI = p.goi.toUpperCase();
  return {
    goi: p.goi,
    // lớp sương lúc mở thiệp (Story.astro)
    veilHi: t('veilHi'),
    veilTo: (ai || p.goi) + (dc ? ` & ${dc}` : ''), // xuống dòng trước &, không bỏ & lẻ cuối dòng
    // ảnh xem trước Zalo/Messenger: thứ khách thấy đầu tiên. Bản chung (không tên) giữ câu cố định
    ogTitle: ai ? t('ogTitle', { khach: ai + kem }) : `${G} cưới rồi!`,
    ogDescription: `${WEDDING.dateOg} · ${WEDDING.venue.name}`,
    mention: `@${handle}${kem}`,
    MINH: v.MINH,
    dumpNote: t('dumpNote'),
    rsvpAsk: t('rsvpAsk'),
    byeNote: t('byeNote'),
    yesLabel: t('yesLabel'),
    noteLabel: t('noteLabel'),
    pickFirst: t('pickFirst'),
    thanks: t('thanks'),
    // khách chọn không tới: lời cảm ơn khác (data-no trong Rsvp.astro)
    thanksNo: t('thanksNo'),
    retry: t('retry'),
    // lỗi lần 2 trở đi (bấm lại cũng vô ích khi link không còn trong Sheet / gửi quá nhiều lần): nhắn người hỗ trợ (số ở tab Config)
    retry2: (n: string, sdt: string) => t('retry2', { nguoi: n, sdt }),
    giftLabel: le ? 'MỪNG CƯỚI TỪ XA' : `QUÀ MỪNG (NẾU ${GOI} MUỐN)`, // chỉ đọc cho máy đọc màn hình
    // số gọi khi lạc đường (Farewell.astro)
    helpAsk: (n: string, r: string) => t('helpAsk', { nguoi: n, vai: r }),
  };
}

export type Copy = ReturnType<typeof buildCopy>;
