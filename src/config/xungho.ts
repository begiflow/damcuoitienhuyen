// Bộ xưng hô theo cột `xungHo` trong Sheet. Mọi đại từ hướng tới khách đi qua đây.
// 12/12: thêm xưng hô cho khách của bố mẹ (bác, cậu, dì, mợ, cô chú, chú thím, ông, bà, ông bà).
// Mỗi mã thuộc 1 cụm (đặt tên theo khách); mỗi cụm có 1 cột câu chữ riêng trong tab CauChu (lib/copy.ts).
// Tab XungHo trong Sheet (ma | goi | minh | cum) sửa hoặc thêm được mà không đụng code: build đọc qua Apps Script rồi
// gộp đè lên bảng dưới (mergePresets).

export type XungHo = string;

export type Preset = { goi: string; minh: string; cum: string };

// Cụm xưng hô. le = true: ô trống trong tab CauChu dùng câu mặc định lịch sự (có "ạ", không câu đùa, không ra lệnh
// "nhớ…", "báo…": review hành văn 4/12) và "người thương" đi cùng hiện thành "gia đình". Cụm mới chỉ có trong Sheet: coi là lễ.
export const CUM: Record<string, { le: boolean; ten: string }> = {
  ban: { le: false, ten: 'bạn bè' },
  anhchi: { le: false, ten: 'anh, chị, anh chị (thân)' },
  em: { le: false, ten: 'em' },
  sep: { le: true, ten: 'anh, chị lịch sự (sếp, đồng nghiệp lớn tuổi)' },
  thay: { le: true, ten: 'thầy' },
  cochubac: { le: true, ten: 'cô, chú, bác, cậu, dì, mợ, cô chú, chú thím' },
  ongba: { le: true, ten: 'ông, bà, ông bà' },
};
export const isLe = (p: Preset) => CUM[p.cum]?.le ?? true;

export const PRESETS: Record<XungHo, Preset> = {
  ban: { goi: 'bạn', minh: 'tụi mình', cum: 'ban' },
  anh: { goi: 'anh', minh: 'tụi em', cum: 'anhchi' },
  chi: { goi: 'chị', minh: 'tụi em', cum: 'anhchi' },
  anhchi: { goi: 'anh chị', minh: 'tụi em', cum: 'anhchi' },
  em: { goi: 'em', minh: 'anh chị', cum: 'em' },
  // anh/chị cần lịch sự (sếp, đồng nghiệp lớn tuổi, 4/12): gọi như anh/chị nhưng câu như cô chú, không lóng
  anhle: { goi: 'anh', minh: 'tụi em', cum: 'sep' },
  chile: { goi: 'chị', minh: 'tụi em', cum: 'sep' },
  thay: { goi: 'thầy', minh: 'chúng em', cum: 'thay' },
  co: { goi: 'cô', minh: 'tụi con', cum: 'cochubac' },
  chu: { goi: 'chú', minh: 'tụi con', cum: 'cochubac' },
  // khách của bố mẹ (12/12): cô dâu chú rể xưng "tụi con", với ông bà xưng "tụi cháu"
  bac: { goi: 'bác', minh: 'tụi con', cum: 'cochubac' },
  cau: { goi: 'cậu', minh: 'tụi con', cum: 'cochubac' },
  di: { goi: 'dì', minh: 'tụi con', cum: 'cochubac' },
  mo: { goi: 'mợ', minh: 'tụi con', cum: 'cochubac' },
  cochu: { goi: 'cô chú', minh: 'tụi con', cum: 'cochubac' },
  chuthim: { goi: 'chú thím', minh: 'tụi con', cum: 'cochubac' },
  ong: { goi: 'ông', minh: 'tụi cháu', cum: 'ongba' },
  ba: { goi: 'bà', minh: 'tụi cháu', cum: 'ongba' },
  ongba: { goi: 'ông bà', minh: 'tụi cháu', cum: 'ongba' },
};

// Tên khách để gọi: thêm chữ gọi phía trước ("anh" + "Tuấn"), trừ bạn bè và khi cột ten đã tự ghi chữ gọi
// ("anh Kha và chị Thọ", "bạn Cường và em Châu": 16/12 chủ thiệp muốn giữ nguyên tên như ghi, không thành "anh anh Kha…")
export function ghepTen(xungHo: XungHo, ten: string): string {
  if (!ten || xungHo === 'ban') return ten;
  const dau = new Set(['bạn', 'bé', ...Object.values(PRESETS).flatMap((q) => q.goi.split(' '))]);
  return dau.has(ten.split(' ')[0].toLowerCase()) ? ten : `${PRESETS[xungHo].goi} ${ten}`;
}

export const isXungHo = (v: unknown): v is XungHo => typeof v === 'string' && Object.hasOwn(PRESETS, v);

const nfc = (v: unknown) => (v == null ? '' : String(v)).normalize('NFC').trim().replace(/\s+/g, ' ');
const MA = /^[a-z]{2,12}$/;

// Gộp các dòng tab XungHo vào PRESETS (dòng trùng mã thì đè; ô cum trống thì giữ cụm cũ). Dòng sai thì bỏ qua và trả cảnh báo.
export function mergePresets(rows: unknown): string[] {
  if (!Array.isArray(rows)) return [];
  const warn: string[] = [];
  rows.forEach((r, i) => {
    const o = (r ?? {}) as Record<string, unknown>;
    const ma = nfc(o.ma).toLowerCase(), goi = nfc(o.goi).toLowerCase(), minh = nfc(o.minh).toLowerCase();
    const cum = nfc(o.cum).toLowerCase() || PRESETS[ma]?.cum || '';
    if (!ma && !goi && !minh) return;
    if (!MA.test(ma) || !goi || !minh || goi.length > 20 || minh.length > 20 || !MA.test(cum)) {
      warn.push(`tab XungHo dòng ${i + 2} (ma "${ma}") bị bỏ qua: ma và cum chỉ gồm a-z, 2–12 ký tự; goi và minh không trống, tối đa 20 ký tự`);
      return;
    }
    PRESETS[ma] = { goi, minh, cum };
  });
  return warn;
}
