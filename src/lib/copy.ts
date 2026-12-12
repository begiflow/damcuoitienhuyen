// Ghép câu chữ từng màn theo preset xưng hô. Không viết đại từ ở chỗ khác.
// Mỗi câu có 2 mẫu [thân, lễ]; chỗ điền {goi} {Goi} {GOI} {minh} {Minh} {MINH} {han} lấy theo preset.
// Tab CauChu trong Sheet ghi đè từng ô lúc build (mergeCopy); ô trống hoặc sai → giữ mẫu dưới đây.
// Đổi bộ câu ở đây thì đổi cả CC_ROWS + CC_MAX trong apps-script/admin/Code.js (câu điền sẵn + kiểm khi Build lại).

import hwChars from '../../scripts/hw-chars.txt?raw';
import FW from './font-widths.json';
import { WEDDING } from '../config/wedding';
import { PRESETS, type XungHo } from '../config/xungho';

const G = `${WEDDING.groom} & ${WEDDING.bride}`;

// [thân, lễ]
const T = {
  veilHi: ['thân gửi', 'kính gửi'], // chữ viết tay
  ogTitle: [`Gửi {khach} · ${G} cưới rồi!`, `Kính mời {khach} · Thiệp cưới ${G}`], // ảnh xem trước Zalo/Messenger
  dumpNote: ['còn nhiều ảnh lắm, tới tiệc xem nha', 'còn nhiều ảnh lắm, mời {goi} tới tiệc xem ạ'], // chữ viết tay
  s5title: ['Chốt kèo nha!', 'Hồi âm giúp {minh} ạ'],
  deadline: ['Báo {minh} trước {han} nha', '{Goi} báo giúp {minh} trước {han} nhé ạ'],
  ask: ['{Goi} tới được không?', '{Goi} tới được không ạ?'],
  yesLabel: ['Tới chứ!', 'Có, sẽ tới'],
  noLabel: ['Tiếc quá, không tới được', 'Rất tiếc, không tới được'],
  noteLabel: ['Nhắn gì cho {minh}?', '{Goi} có lời nhắn gì cho {minh} không ạ?'],
  pickFirst: ['Chọn tới hay không trước nha', '{Goi} chọn giúp {minh} nhé ạ'],
  thanks: ['Đã gửi, cảm ơn {goi} nha!', 'Đã gửi, cảm ơn {goi} ạ!'],
  thanksNo: ['Tiếc ghê, cảm ơn {goi} đã báo nha!', 'Tiếc quá, cảm ơn {goi} đã báo {minh} ạ'],
  retry: ['Chưa gửi được, {goi} bấm lại giúp nha', 'Chưa gửi được, nhờ {goi} bấm lại giúp {minh} ạ'],
  retry2: ['Vẫn chưa gửi được, {goi} nhắn {nguoi} số {sdt} giúp nha', 'Vẫn chưa gửi được, nhờ {goi} nhắn {nguoi} số {sdt} giúp {minh} ạ'],
  bye: ['HẸN GẶP {GOI} TỐI 23.01!', 'MONG ĐƯỢC ĐÓN {GOI} TỐI 23.01'], // dài thì tự thu nhỏ vừa 2 dòng (byeScale)
  s6note: ['nhớ mang theo cái bụng đói', 'rất mong {goi} ghé chung vui ạ'],
  boothNote: ['hẹn chụp chung một tấm nha!', 'hẹn {goi} chụp chung một tấm ạ'], // chữ viết tay, cạnh hộp quà
  helpAsk: ['Lạc đường? Gọi {nguoi} ({vai}):', 'Cần chỉ đường, {goi} gọi {nguoi} ({vai}) ạ:'],
} satisfies Record<string, [string, string]>;

type Key = keyof typeof T;
const HW = new Set<Key>(['veilHi', 'dumpNote', 'boothNote']); // font viết tay chỉ có ký tự trong scripts/hw-chars.txt
const HW_SET = new Set(hwChars.replace(/\n/g, ''));
const EXTRA: Partial<Record<Key, string[]>> = { ogTitle: ['khach'], retry2: ['nguoi', 'sdt'], helpAsk: ['nguoi', 'vai'] };
const BASE = ['goi', 'Goi', 'GOI', 'minh', 'Minh', 'MINH', 'han'];

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const fill = (t: string, v: Record<string, string>) => t.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? '');
const vars = (p: { goi: string; minh: string }) => ({
  goi: p.goi, Goi: cap(p.goi), GOI: p.goi.toUpperCase(),
  minh: p.minh, Minh: cap(p.minh), MINH: p.minh.toUpperCase(),
  han: WEDDING.rsvpDeadline,
});

// Mỗi câu phải giữ số dòng như câu mặc định trên máy nhỏ nhất (màn hồi âm ở 360×640 hết chỗ; màn cuối: câu phụ không đè pháo hoa).
// Đoán số dòng bằng bảng độ rộng chữ (scripts/font-widths.py) và khung chữ hẹp nhất đo ở máy 360–430px.
// [font: 0 = Cormorant 500, 1 = 600, 2 = 700, 3 = viết tay; khung (em); số dòng tối đa; giãn chữ (em); in hoa]
type Box = [number, number, number, number?, 1?];
const BOX: Partial<Record<Key, Box>> = {
  veilHi: [3, 7.1, 1], dumpNote: [3, 13.7, 2], // chữ viết tay nối nét, đo lệch hơn: chừa 3%
  // tiêu đề hồi âm: 1 dòng ở máy thấp (≤ 740px, chữ 29px); máy cao hơn chữ 33px, cho xuống 2 dòng vẫn đủ chỗ
  s5title: [2, 10.4, 1], deadline: [0, 17.88, 1], ask: [1, 15.2, 1], yesLabel: [1, 13.44, 1], noLabel: [1, 13.44, 1], noteLabel: [1, 21.71, 2, 0.14, 1],
  // nút Gửi đổi chữ theo trạng thái, chỗ chừa đủ 3 dòng (lỗi lần 2); đã gửi thì có thêm dấu ✓ nên hẹp hơn
  pickFirst: [2, 15.73, 3, 0.06], retry: [2, 15.73, 3, 0.06], retry2: [2, 15.73, 3, 0.06], thanks: [2, 14, 3, 0.06], thanksNo: [2, 14, 3, 0.06],
  bye: [2, 8.67, 2], s6note: [0, 18.22, 1], boothNote: [3, 6.9, 2], helpAsk: [0, 21.86, 2],
};
const W = FW as Record<string, number[]>;
function lines(s: string, [f, cap, , ls = 0, up]: Box): number {
  const em = (w: string) => [...(up ? w.toUpperCase() : w)].reduce((a, ch) => a + (W[ch]?.[f] ?? 0.9) + ls, 0);
  const sp = em(' ');
  let n = 1, x = 0;
  for (const w of s.split(' ').map(em)) if (x && x + sp + w > cap) (n++, (x = w)); else x += (x ? sp : 0) + w;
  return n;
}
// Tiêu đề màn cuối dài (xưng hô dài, câu sửa trong Sheet) thu nhỏ từng 1% tới khi vừa 2 dòng. 1 = không cần thu.
export function byeScale(s: string): number {
  const [f, cap, max] = BOX.bye!;
  for (let k = 100; k > 60; k--) if (lines(s, [f, (cap * 100) / k, max]) <= max) return k / 100;
  return 0.6;
}

const OVR: Partial<Record<Key, [string?, string?]>> = {};

// Tab CauChu: [{ key, than, le }]. Gọi SAU mergePresets (kiểm độ dài theo cả mã mới thêm trong Sheet). Trả cảnh báo cho log build.
export function mergeCopy(rows: unknown): string[] {
  const warn: string[] = [];
  if (!Array.isArray(rows)) return warn;
  rows.forEach((r, i) => {
    const o = (r ?? {}) as Record<string, unknown>;
    const key = String(o.key ?? '').trim() as Key;
    if (!key) return;
    if (!(key in T)) return void warn.push(`tab CauChu dòng ${i + 2}: không có câu "${key}" → bỏ qua`);
    const ok = new Set([...BASE, ...(EXTRA[key] ?? [])]);
    (['than', 'le'] as const).forEach((col, side) => {
      const s = String(o[col] ?? '').normalize('NFC').replace(/\s+/g, ' ').trim();
      if (!s) return;
      const err = checkCell(key, s, side, ok);
      if (err) warn.push(`tab CauChu dòng ${i + 2} (${key}, cột ${col}): ${err} → dùng câu mặc định`);
      else (OVR[key] ??= [])[side] = s;
    });
  });
  return warn;
}

function checkCell(key: Key, s: string, side: number, ok: Set<string>): string {
  const bad = [...s.matchAll(/\{(\w*)\}/g)].map((m) => m[1]).filter((k) => !ok.has(k));
  if (bad.length) return `chỗ điền không có: ${bad.map((k) => `{${k}}`).join(' ')}`;
  if (/[{}]/.test(s.replace(/\{\w+\}/g, ''))) return 'thiếu dấu { hoặc }';
  const sample = { nguoi: WEDDING.helper.name, vai: WEDDING.helper.role, sdt: '0900000000', khach: '' };
  for (const p of Object.values(PRESETS)) {
    if (+p.le !== side) continue;
    const t = fill(s, { ...vars(p), ...sample });
    const box = BOX[key];
    if (key === 'bye') { if (byeScale(t) < 0.7) return `tiêu đề với "${p.goi}" phải thu nhỏ quá nhiều mới vừa 2 dòng, viết ngắn lại`; }
    else if (box) { const n = lines(key === 'helpAsk' ? t + ' 0900 000 000' : t, box); if (n > box[2]) return `với "${p.goi}" câu xuống ${n} dòng trên điện thoại nhỏ, tối đa ${box[2]} dòng: viết ngắn lại`; }
    else if (t.length > 80) return `dài ${t.length} ký tự, tối đa 80`; // ogTitle: Zalo cắt bớt
    const miss = HW.has(key) ? [...new Set(t)].filter((ch) => !HW_SET.has(ch)) : [];
    if (miss.length) return `chữ viết tay không có ký tự ${miss.join(' ')} (chỉ chữ thường)`;
  }
  return '';
}

export type CopyInput = { xungHo: XungHo; ten?: string; diCung?: string; handle?: string };

export function buildCopy({ xungHo, ten = '', diCung = '', handle = 'ban.be' }: CopyInput) {
  const p = PRESETS[xungHo];
  const side = p.le ? 1 : 0;
  const v = vars(p);
  const t = (k: Key, x: Record<string, string> = {}) => fill(OVR[k]?.[side] ?? T[k][side], { ...v, ...x });
  // Gọi trong câu: bạn bè gọi tên trống, còn lại "anh Tuấn", "cô Hạnh"
  const ai = ten ? (xungHo === 'ban' ? ten : `${p.goi} ${ten}`) : '';
  // Với người lớn, "người thương" thành "gia đình" (thầy Nghiêm & gia đình)
  const dc = p.le && diCung === 'người thương' ? 'gia đình' : diCung;
  const kem = dc ? ` & ${dc}` : '';
  const GOI = p.goi.toUpperCase();
  return {
    goi: p.goi,
    // lớp sương lúc mở thiệp (Story.astro)
    veilHi: t('veilHi'),
    veilTo: (ai || p.goi) + (dc ? ` & ${dc}` : ''), // xuống dòng trước &, không bỏ & lẻ cuối dòng
    le: p.le,
    // ảnh xem trước Zalo/Messenger: thứ khách thấy đầu tiên. Bản chung (không tên) giữ câu cố định
    ogTitle: ai ? t('ogTitle', { khach: ai + kem }) : `${G} cưới rồi!`,
    ogDescription: `${WEDDING.dateOg} · ${WEDDING.venue.name}`,
    mention: `@${handle}${kem}`,
    MINH: v.MINH,
    dumpNote: t('dumpNote'),
    s5title: t('s5title'),
    ask: t('ask'),
    deadline: t('deadline'),
    yesLabel: t('yesLabel'),
    noLabel: t('noLabel'),
    noteLabel: t('noteLabel'),
    pickFirst: t('pickFirst'),
    thanks: t('thanks'),
    // khách chọn không tới: lời cảm ơn khác (data-no trong Rsvp.astro)
    thanksNo: t('thanksNo'),
    retry: t('retry'),
    // lỗi lần 2 trở đi (bấm lại cũng vô ích khi link không còn trong Sheet / gửi quá nhiều lần): nhắn người hỗ trợ (số ở tab Config)
    retry2: (n: string, sdt: string) => t('retry2', { nguoi: n, sdt }),
    bye: t('bye').replace(/ (\S+)$/, ' $1'), // không để chữ cuối đứng 1 mình 1 dòng
    s6note: t('s6note'),
    giftLabel: p.le ? 'MỪNG CƯỚI TỪ XA' : `QUÀ MỪNG (NẾU ${GOI} MUỐN)`, // chỉ đọc cho máy đọc màn hình
    // số gọi khi lạc đường (Farewell.astro)
    helpAsk: (n: string, r: string) => t('helpAsk', { nguoi: n, vai: r }),
    boothNote: t('boothNote'),
  };
}

export type Copy = ReturnType<typeof buildCopy>;
