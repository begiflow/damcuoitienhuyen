// Ngắt câu viết tay thành 3 dòng hình thoi (ngắn – dài – ngắn, dòng giữa dài nhất) lúc build, theo độ rộng chữ Pinyon
// (font-widths.json cột 3). Trả chỉ số từ bắt đầu dòng 2 và dòng 3; không có cách ngắt hợp lệ → [] (để trình duyệt tự xuống dòng).
// Không ngắt sau từ nối, không tách cụm xưng hô đôi ("anh chị", "cô chú"); ưu tiên ngắt trước "là", "dành".
import WID from './font-widths.json';

const em = (s: string) => [...s].reduce((a, ch) => a + ((WID as Record<string, number[]>)[ch]?.[3] ?? 0.5), 0);
const NOI = new Set(['của', 'cho', 'và', 'với', 'để', 'những', 'các', 'được', 'ở', 'tụi', 'thật', 'rất', 'có', 'tham']);
// cụm 2 tiếng không tách dòng
const LIEN = new Set(['xác nhận', 'tham gia', 'tham dự', 'chuẩn bị', 'đón tiếp', 'chu đáo', 'kính mong', 'vui lòng', 'tụi em', 'tụi con', 'tụi mình', 'chúng em', 'chúng con', 'chúc phúc', 'ý nghĩa', 'hiện diện', 'thật chu']);
const XH = new Set(['anh', 'chị', 'cô', 'chú', 'bác', 'ông', 'bà', 'em', 'cậu', 'dì', 'mợ', 'thím', 'thầy']);

export function diamond(words: string[], cap: number, minGap = 1): number[] {
  const line = (a: number, b: number) => em(words.slice(a, b).join(' '));
  const cut = (k: number) => {
    const a = words[k - 1].toLowerCase(), b = words[k].toLowerCase();
    return (LIEN.has(`${a} ${b}`) ? Infinity : 0) + (NOI.has(a) ? 3 : 0) + (XH.has(a) && XH.has(b) ? 3 : 0) - (b === 'là' || b === 'dành' ? 1 : 0);
  };
  let brk: number[] = [], best = Infinity;
  for (let i = 1; i < words.length - 1; i++) for (let j = i + 1; j < words.length; j++) {
    const [l1, l2, l3] = [line(0, i), line(i, j), line(j, words.length)];
    const gap = l2 - Math.max(l1, l3);
    if (l2 > cap || gap < minGap || cut(i) + cut(j) === Infinity) continue;
    const score = Math.abs(l1 - l3) - 0.3 * gap + cut(i) + cut(j); // 2 dòng ngoài dài bằng nhau, dòng giữa dài rõ, ngắt đúng cụm từ
    if (score < best) (best = score), (brk = [i, j]);
  }
  return brk;
}
