// /cau-chu.txt: dòng nào của tab CauChu / XungHo bị build bỏ và vì sao (chủ thiệp mở sau khi bấm Build lại thiệp).
// Chỉ có câu chữ chung và mã xưng hô, không có dữ liệu khách.
import type { APIRoute } from 'astro';
import { loadConfig, sheetWarnings } from '../lib/guests';

export const GET: APIRoute = async () => {
  await loadConfig();
  const at = new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
  const body = sheetWarnings.length ? sheetWarnings.map((w) => `• ${w}`).join('\n') : 'Tab CauChu và XungHo: không dòng nào bị bỏ.';
  return new Response(`Build lúc ${at}\n\n${body}\n`);
};
