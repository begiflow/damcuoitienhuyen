// Bộ xưng hô theo cột `xungHo` trong Sheet. Mọi đại từ hướng tới khách đi qua đây.
// le = true: câu lịch sự có "ạ", bỏ câu đùa, không ra lệnh ("nhớ…", "báo…") — review hành văn 4/12.
// 12/12: thêm xưng hô cho khách của bố mẹ (bác, cậu, dì, mợ, cô chú, chú thím, ông, bà, ông bà).
// Tab XungHo trong Sheet (ma | goi | minh | le) sửa hoặc thêm được mà không đụng code: build đọc qua Apps Script rồi
// gộp đè lên bảng dưới (mergePresets). Câu chữ vẫn cố định 2 kiểu (thân / lễ) trong lib/copy.ts, chỉ thay chữ gọi và chữ xưng.

export type XungHo = string;

export type Preset = { goi: string; minh: string; le: boolean };

export const PRESETS: Record<XungHo, Preset> = {
  ban: { goi: 'bạn', minh: 'tụi mình', le: false },
  anh: { goi: 'anh', minh: 'tụi em', le: false },
  chi: { goi: 'chị', minh: 'tụi em', le: false },
  anhchi: { goi: 'anh chị', minh: 'tụi em', le: false },
  em: { goi: 'em', minh: 'anh chị', le: false },
  co: { goi: 'cô', minh: 'tụi con', le: true },
  chu: { goi: 'chú', minh: 'tụi con', le: true },
  thay: { goi: 'thầy', minh: 'chúng em', le: true },
  // anh/chị cần lịch sự (sếp, đồng nghiệp lớn tuổi, 4/12): gọi như anh/chị nhưng câu như cô chú, không lóng
  anhle: { goi: 'anh', minh: 'tụi em', le: true },
  chile: { goi: 'chị', minh: 'tụi em', le: true },
  // khách của bố mẹ (12/12): cô dâu chú rể xưng "tụi con", với ông bà xưng "tụi cháu"
  bac: { goi: 'bác', minh: 'tụi con', le: true },
  cau: { goi: 'cậu', minh: 'tụi con', le: true },
  di: { goi: 'dì', minh: 'tụi con', le: true },
  mo: { goi: 'mợ', minh: 'tụi con', le: true },
  cochu: { goi: 'cô chú', minh: 'tụi con', le: true },
  chuthim: { goi: 'chú thím', minh: 'tụi con', le: true },
  ong: { goi: 'ông', minh: 'tụi cháu', le: true },
  ba: { goi: 'bà', minh: 'tụi cháu', le: true },
  ongba: { goi: 'ông bà', minh: 'tụi cháu', le: true },
};

export const isXungHo = (v: unknown): v is XungHo => typeof v === 'string' && Object.hasOwn(PRESETS, v);

const nfc = (v: unknown) => (v == null ? '' : String(v)).normalize('NFC').trim().replace(/\s+/g, ' ');

// Gộp các dòng tab XungHo vào PRESETS (dòng trùng mã thì đè). Dòng sai thì bỏ qua và trả lời cảnh báo cho log build.
export function mergePresets(rows: unknown): string[] {
  if (!Array.isArray(rows)) return [];
  const warn: string[] = [];
  rows.forEach((r, i) => {
    const o = (r ?? {}) as Record<string, unknown>;
    const ma = nfc(o.ma).toLowerCase(), goi = nfc(o.goi).toLowerCase(), minh = nfc(o.minh).toLowerCase();
    if (!ma && !goi && !minh) return;
    if (!/^[a-z]{2,12}$/.test(ma) || !goi || !minh || goi.length > 20 || minh.length > 20) {
      warn.push(`tab XungHo dòng ${i + 2} (ma "${ma}") bị bỏ qua: ma chỉ gồm a-z, 2–12 ký tự; goi và minh không trống, tối đa 20 ký tự`);
      return;
    }
    PRESETS[ma] = { goi, minh, le: o.le === true || /^(true|x|có|co|1)$/i.test(nfc(o.le)) };
  });
  return warn;
}
