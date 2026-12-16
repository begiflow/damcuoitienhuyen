/**
 * Admin gắn vào file Sheet (Tiện ích mở rộng → Apps Script). Menu "Thiệp cưới".
 * Script Properties:
 *   DEPLOY_HOOK     Cloudflare: Worker damcuoitienhuyen → Settings → Builds → Deploy Hooks
 *   NGUON_SHEET_ID  (tuỳ chọn) ID file chứa các tab "Khách …" nếu khác file này
 * Trang gửi thiệp (M3) sẽ thêm sau.
 */

var ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789'; // bỏ i, l, o, 0, 1 cho dễ đọc

var CONFIG_ROWS = [
  ['sdtHoTro', '', 'Số của Mai (bạn cô dâu), hiện ở màn cuối: "Lạc đường? Gọi Mai". Trống = ẩn dòng này. Sửa xong bấm Build lại thiệp.'],
  ['phimCuoi', '', 'Link YouTube phim cưới (dán nguyên link, vd. https://youtu.be/abc123). Trống = ô ảnh thứ 3 ở màn Ảnh cưới chỉ để xem ảnh lớn. Sửa xong bấm Build lại thiệp.'],
];

function onOpen() {
  ensureConfig_();
  ensureXungHo_();
  ensureCauChu_();
  SpreadsheetApp.getUi()
    .createMenu('Thiệp cưới')
    .addItem('Cập nhật khách từ danh sách cũ', 'syncGuests')
    .addItem('Sinh guestID cho dòng trống', 'generateIds')
    .addItem('Đoán xưng hô cho dòng còn trống', 'doanXungHo')
    .addItem('Build lại thiệp', 'rebuild')
    .addItem('Tạo / cập nhật tab TongHopHoiAm', 'tongHop')
    .addItem('Tạo link gửi thiệp cho người mời', 'taoLinkGui')
    .addToUi();
}

/** Tạo tab Config và các ô cấu hình nếu chưa có. Không ghi đè giá trị đã điền. */
function ensureConfig_() {
  var book = SpreadsheetApp.getActive();
  var sh = book.getSheetByName('Config');
  if (!sh) {
    sh = book.insertSheet('Config');
    sh.getRange(1, 1, 1, 3).setValues([['key', 'giá trị', 'ghi chú']]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  var keys = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().map(function (r) { return String(r[0]).trim(); }) : [];
  CONFIG_ROWS.forEach(function (row) {
    if (keys.indexOf(row[0]) >= 0) return;
    var r = sh.getLastRow() + 1;
    sh.getRange(r, 2).setNumberFormat('@'); // dạng chữ: giữ số 0 đầu của số điện thoại
    sh.getRange(r, 1, 1, 3).setValues([row]);
  });
}

// Tab XungHo (12/12): bộ xưng hô thiệp dùng. Build đọc tab này (qua API) và gộp đè lên bộ có sẵn trong code
// (src/config/xungho.ts), nên sửa chữ gọi / chữ xưng hay thêm mã mới ở đây là đủ, rồi Build lại thiệp.
var XH_ROWS = [
  ['ban', 'bạn', 'tụi mình', 'ban', 'Bạn bè'],
  ['anh', 'anh', 'tụi em', 'anhchi', ''],
  ['chi', 'chị', 'tụi em', 'anhchi', ''],
  ['anhchi', 'anh chị', 'tụi em', 'anhchi', 'Cặp anh chị, tên ghi "Nam & Thảo"'],
  ['em', 'em', 'anh chị', 'em', ''],
  ['anhle', 'anh', 'tụi em', 'sep', 'Anh cần lịch sự (sếp, đồng nghiệp lớn tuổi)'],
  ['chile', 'chị', 'tụi em', 'sep', 'Chị cần lịch sự'],
  ['thay', 'thầy', 'chúng em', 'thay', ''],
  ['co', 'cô', 'tụi con', 'cochubac', ''],
  ['chu', 'chú', 'tụi con', 'cochubac', ''],
  ['bac', 'bác', 'tụi con', 'cochubac', 'Khách của bố mẹ'],
  ['cau', 'cậu', 'tụi con', 'cochubac', ''],
  ['di', 'dì', 'tụi con', 'cochubac', ''],
  ['mo', 'mợ', 'tụi con', 'cochubac', ''],
  ['cochu', 'cô chú', 'tụi con', 'cochubac', ''],
  ['chuthim', 'chú thím', 'tụi con', 'cochubac', ''],
  ['ong', 'ông', 'tụi cháu', 'ongba', ''],
  ['ba', 'bà', 'tụi cháu', 'ongba', ''],
  ['ongba', 'ông bà', 'tụi cháu', 'ongba', ''],
];

// Tab bản đầu (12/12: cột le ở XungHo, 2 cột thân / lịch sự ở CauChu) đổi tên thành "… (cũ)" để tạo lại tab mới; chép tay câu đã sửa nếu có.
function cu_(book, name, cell, old) {
  var sh = book.getSheetByName(name);
  if (sh && String(sh.getRange(cell).getValue()).trim() === old) sh.setName(name + ' (cũ)');
}

/** Tạo tab XungHo nếu chưa có (không đụng tab đã có), kèm danh sách chọn cho cột xungHo ở Guests (chỉ cảnh báo, không chặn). */
function ensureXungHo_() {
  var book = SpreadsheetApp.getActive();
  cu_(book, 'XungHo', 'D1', 'le');
  if (book.getSheetByName('XungHo')) return;
  var sh = book.insertSheet('XungHo');
  sh.getRange(1, 1, 1, 5).setValues([['ma', 'goi', 'minh', 'cum', 'ghi chú']]).setFontWeight('bold');
  sh.getRange(2, 1, XH_ROWS.length, 5).setValues(XH_ROWS);
  sh.setFrozenRows(1);
  sh.getRange(1, 7, 6, 1).setValues([['ma: chữ a-z không dấu, ghi vào cột xungHo của tab Guests'], ['goi: chữ gọi khách ("bác" → "Bác tới được không ạ?")'],
    ['minh: chữ cô dâu chú rể tự xưng ("tụi con")'], ['cum: cụm câu chữ = tên 1 cột ở tab CauChu (cochubac, ongba…); muốn câu riêng thì đặt cụm mới và thêm cột đó ở CauChu'],
    ['Sửa xong bấm Build lại thiệp.'], ['Dòng sai (ma có dấu, ô trống) bị bỏ qua.']]);
  var g = book.getSheetByName('Guests');
  if (!g) return;
  var c = g.getRange(1, 1, 1, g.getLastColumn()).getValues()[0].map(String).indexOf('xungHo');
  if (c < 0) return;
  var rule = SpreadsheetApp.newDataValidation().requireValueInRange(sh.getRange('A2:A'), true).setAllowInvalid(true).build();
  g.getRange(2, c + 1, Math.max(1, g.getMaxRows() - 1), 1).setDataValidation(rule);
}

// Tab CauChu (12/12): câu chữ từng màn, mỗi cụm xưng hô 1 cột (cụm của từng mã ở cột cum tab XungHo).
// Build đọc tab này (qua API) và dùng thay câu mặc định trong code (src/lib/copy.ts). Ô trống = câu mặc định.
// CC_ROWS: [key, câu ở đâu, câu mặc định cụm thân, câu mặc định cụm lễ]; CUM_COLS: cụm, các mã trong cụm, lễ?
// Câu sai chỗ điền hoặc dài quá chỗ trên điện thoại nhỏ thì build bỏ, giữ câu mặc định, ghi lý do ở /cau-chu.txt.
// Đổi bộ câu trong copy.ts thì sửa CC_ROWS cho khớp (chỉ dùng khi tạo tab lần đầu).
var CC_ROWS = [
  ['veilHi', 'Lớp sương lúc mở thiệp: dòng nhỏ trên tên khách (1 dòng)', 'thân gửi', 'kính gửi'],
  ['ogTitle', 'Ảnh xem trước khi gửi link Zalo/Messenger. {khach} = "anh Tuấn & người thương". Link đã gửi vẫn giữ câu cũ', 'Gửi {khach} · Thiệp cưới Tiên & Huyền', 'Kính mời {khach} · Thiệp cưới Tiên & Huyền'],
  ['rsvpAsk', 'Màn hồi âm: câu viết tay trên ảnh, trên tờ giấy (chữ thường, chỉ hoa V K L H N)', 'Vui lòng xác nhận tham gia để {minh} có thể chuẩn bị đón tiếp {goi} thật chu đáo', 'Kính mong {goi} xác nhận tham dự để {minh} chuẩn bị đón tiếp {goi} thật chu đáo ạ'],
  ['byeNote', 'Màn cuối: câu viết tay dưới ngày (chữ thường, chỉ hoa S V K L H N)', 'Sự hiện diện của {goi} là lời chúc phúc ý nghĩa nhất dành cho {minh}', 'Sự hiện diện của {goi} là lời chúc phúc ý nghĩa nhất dành cho {minh}'],
  ['yesLabel', 'Màn hồi âm: nút chọn sẽ tới', 'Tới chứ!', 'Có, sẽ tới'],
  ['noteLabel', 'Màn hồi âm: câu viết tay ở ô lời nhắn (tối đa 2 dòng)', 'Lời nhắn nhủ (lời chúc, đăng kí hát một bài, đi cùng...)', 'Lời nhắn (lời chúc, người đi cùng...)'],
  ['pickFirst', 'Màn hồi âm: dòng lỗi đỏ khi bấm Gửi mà chưa chọn tới hay không', 'Chọn tới hay không trước nha', '{Goi} chọn giúp {minh} nhé ạ'],
  ['thanks', 'Nút Gửi sau khi gửi (sẽ tới)', 'Đã gửi, cảm ơn {goi} nha!', 'Đã gửi, cảm ơn {goi} ạ!'],
  ['thanksNo', 'Nút Gửi sau khi gửi (không tới)', 'Tiếc ghê, cảm ơn {goi} đã báo nha!', 'Tiếc quá, cảm ơn {goi} đã báo {minh} ạ'],
  ['retry', 'Nút Gửi khi gửi lỗi lần 1', 'Chưa gửi được, {goi} bấm lại giúp nha', 'Chưa gửi được, nhờ {goi} bấm lại giúp {minh} ạ'],
  ['retry2', 'Nút Gửi khi lỗi lần 2. {nguoi} = Mai, {sdt} = số ở tab Config', 'Vẫn chưa gửi được, {goi} nhắn {nguoi} số {sdt} giúp nha', 'Vẫn chưa gửi được, nhờ {goi} nhắn {nguoi} số {sdt} giúp {minh} ạ'],
  ['helpAsk', 'Màn cuối: dòng gọi khi lạc đường, số điện thoại tự nối sau. {nguoi} ({vai}) = Mai (bạn cô dâu)', 'Lạc đường? Gọi {nguoi} ({vai}):', 'Cần chỉ đường, {goi} gọi {nguoi} ({vai}) ạ:'],
];

var CUM_COLS = [
  ['ban', 'bạn', false], ['anhchi', 'anh, chị, anh chị', false], ['em', 'em', false], ['sep', 'anh, chị lịch sự (sếp…)', true],
  ['thay', 'thầy', true], ['cochubac', 'cô, chú, bác, cậu, dì, mợ, cô chú, chú thím', true], ['ongba', 'ông, bà, ông bà', true],
];

function ensureCauChu_() {
  var book = SpreadsheetApp.getActive();
  cu_(book, 'CauChu', 'C1', 'thân (bạn bè)');
  if (book.getSheetByName('CauChu')) return;
  var sh = book.insertSheet('CauChu'), n = CUM_COLS.length;
  var rows = [['key', 'câu ở đâu'].concat(CUM_COLS.map(function (c) { return c[0]; })), ['#', 'cụm gồm (tab XungHo, cột cum)'].concat(CUM_COLS.map(function (c) { return c[1]; }))]
    .concat(CC_ROWS.map(function (r) { return [r[0], r[1]].concat(CUM_COLS.map(function (c) { return c[2] ? r[3] : r[2]; })); }));
  sh.getRange(1, 1, rows.length, n + 2).setNumberFormat('@').setValues(rows).setWrap(true).setVerticalAlignment('top');
  sh.getRange(1, 1, 2, n + 2).setFontWeight('bold');
  sh.setFrozenRows(2);
  sh.setColumnWidth(1, 90).setColumnWidth(2, 220).setColumnWidths(3, n, 220);
  // ghi chú dưới bảng, ở cột B (cột key trống nên build bỏ qua); bên phải để trống cho cột cụm mới
  sh.getRange(rows.length + 2, 2, 6, 1).setValues([['Mỗi cột 1 cụm xưng hô. Sửa câu rồi bấm Build lại thiệp. Ô trống = câu mặc định. Không sửa cột key và dòng 1.'],
    ['Chỗ điền: {goi} chữ gọi khách (anh, cô, chú thím…), {Goi} viết hoa chữ đầu, {GOI} in hoa'], ['{minh} chữ tự xưng (tụi mình, tụi con…), {Minh}, {MINH}; {han} hạn hồi âm'],
    ['Cần câu riêng cho 1 xưng hô: thêm cột mới (tên a-z không dấu, vd. ngoai), rồi ở tab XungHo đổi cột cum của mã đó thành tên cột mới.'],
    ['Câu dài hơn chỗ trên điện thoại nhỏ, gõ sai chỗ điền, chữ hoa trong câu viết tay: build bỏ câu đó, giữ câu mặc định.'],
    ['Câu bị bỏ và lý do: mở tienhuyen.online/cau-chu.txt sau khi thiệp cập nhật.']]);
}

/** Điền xưng hô + tên gọi cho dòng có cột xungHo còn trống, theo chữ đầu tên gốc ("Bác Ba" → bac, "Ba").
 *  Chỉ dòng có chữ đầu nhận ra được; ô ten chỉ đổi khi đang trống hoặc còn nguyên tên gốc. Không đụng dòng đã có xưng hô. */
function doanXungHo() {
  var g = SpreadsheetApp.getActive().getSheetByName('Guests');
  var head = g.getRange(1, 1, 1, g.getLastColumn()).getValues()[0].map(String);
  var cX = head.indexOf('xungHo'), cT = head.indexOf('ten'), cG = head.indexOf('tenGoc');
  if (cX < 0 || cT < 0 || cG < 0) throw new Error('Tab Guests thiếu cột xungHo, ten hoặc tenGoc');
  var n = g.getLastRow() - 1;
  if (n < 1) return;
  var data = g.getRange(2, 1, n, head.length).getValues(), done = [];
  data.forEach(function (r) {
    var goc = nfc_(r[cG]);
    if (nfc_(r[cX]) || !goc) return;
    var p = prefix_(goc);
    if (!p[0]) return;
    r[cX] = p[0];
    if (!nfc_(r[cT]) || nfc_(r[cT]) === goc) r[cT] = clean_(p[1])[0] || goc;
    done.push('• ' + goc + ' → ' + p[0] + ', tên gọi "' + r[cT] + '"');
  });
  g.getRange(2, cX + 1, n, 1).setValues(data.map(function (r) { return [r[cX]]; }));
  g.getRange(2, cT + 1, n, 1).setValues(data.map(function (r) { return [r[cT]]; }));
  SpreadsheetApp.getUi().alert('Đoán xưng hô', done.length ? 'Đã điền ' + done.length + ' dòng:\n' + done.slice(0, 40).join('\n') + (done.length > 40 ? '\n…' : '') +
    '\n\nDòng còn trống là tên không có chữ gọi ở đầu (vd. "Gđ…", "Lan"): điền tay mã trong tab XungHo.' : 'Không có dòng nào đoán được.', SpreadsheetApp.getUi().ButtonSet.OK);
}

/** Chỉ điền ô guestID đang trống. Không bao giờ sửa ID đã có (link đã gửi sẽ chết). */
function generateIds() {
  var sheet = SpreadsheetApp.getActive().getSheetByName('Guests');
  var head = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(String);
  var cId = head.indexOf('guestID'), cTen = head.indexOf('ten');
  if (cId < 0 || cTen < 0) throw new Error('Tab Guests thiếu cột guestID hoặc ten');
  var last = sheet.getLastRow();
  if (last < 2) return;
  var data = sheet.getRange(2, 1, last - 1, head.length).getValues();
  var used = {};
  data.forEach(function (r) { var v = String(r[cId]).trim(); if (v) used[v] = true; });

  var ids = data.map(function (r) { return [r[cId]]; });
  var made = 0;
  data.forEach(function (r, i) {
    if (String(r[cId]).trim() || !String(r[cTen]).trim()) return;
    if (/^khách \d+$/i.test(String(r[cTen]).trim())) return; // tên tạm ("Khách 12"): chưa sinh link. 13/12: mọi khách đều online, bỏ cột kenh
    var id;
    do { id = slug_(r[cTen]) + '-' + rand_(4); } while (used[id]);
    used[id] = true;
    ids[i][0] = id;
    made++;
  });
  sheet.getRange(2, cId + 1, ids.length, 1).setValues(ids);
  SpreadsheetApp.getActive().toast('Đã sinh ' + made + ' guestID mới', 'Thiệp cưới');
  return made;
}

function rebuild() {
  var hook = PropertiesService.getScriptProperties().getProperty('DEPLOY_HOOK');
  if (!hook) throw new Error('Chưa đặt DEPLOY_HOOK trong Script Properties');
  var res = UrlFetchApp.fetch(hook, { method: 'post', muteHttpExceptions: true });
  var ok = res.getResponseCode() < 300;
  SpreadsheetApp.getActive().toast(ok ? 'Đã gửi lệnh build. Vài phút nữa thiệp cập nhật. Câu chữ bị bỏ (nếu có): tienhuyen.online/cau-chu.txt' : 'Build lỗi: HTTP ' + res.getResponseCode(), 'Thiệp cưới', 15);
}

/**
 * Tab "TongHopHoiAm" (12/12, khác tab TongHop đếm khách dự kiến): chỉ công thức, tự tính từ tab Guests (cột rsvp, soNguoi, ghiChu do API ghi) + tab Views (lượt xem).
 * Chạy lại lúc nào cũng được: chỉ xoá và viết lại tab này. Thiếu cột rsvp/soNguoi/ghiChu ở Guests thì thêm vào cuối hàng tiêu đề.
 */
// 16/12 chủ thiệp: tab RSVP có cột cuối tenGoc. Hồi âm mới do API ghi sẵn; dòng cũ (trước khi có cột) điền giá trị từ tab Guests theo guestID
function rsvpTenGoc_(b, g, head) {
  var sh = b.getSheetByName('RSVP');
  if (sh.getLastRow() < 1) return;
  sh.getRange(1, 6).setValue('tenGoc');
  if (sh.getLastRow() < 2) return;
  var gi = head.indexOf('guestID'), ti = head.indexOf('tenGoc') >= 0 ? head.indexOf('tenGoc') : head.indexOf('ten');
  var ten = {};
  g.getDataRange().getValues().slice(1).forEach(function (r) { ten[String(r[gi]).trim()] = r[ti]; });
  var rg = sh.getRange(2, 2, sh.getLastRow() - 1, 5).getValues();
  var out = rg.map(function (r) { return [r[4] !== '' ? r[4] : (ten[String(r[0]).trim()] || '')]; });
  sh.getRange(2, 6, out.length, 1).setValues(out);
}

function tongHop() {
  var b = SpreadsheetApp.getActive();
  [['RSVP', ['ts', 'guestID', 'attending', 'soNguoi', 'ghiChu', 'tenGoc']], ['Views', ['ts', 'guestID']]].forEach(function (t) {
    var sh = b.getSheetByName(t[0]) || b.insertSheet(t[0]);
    if (sh.getLastRow() === 0) sh.appendRow(t[1]);
  });
  var g = b.getSheetByName('Guests');
  var head = g.getRange(1, 1, 1, g.getLastColumn()).getValues()[0].map(String);
  rsvpTenGoc_(b, g, head);
  ['rsvp', 'soNguoi', 'ghiChu'].forEach(function (k) {
    if (head.indexOf(k) < 0) { head.push(k); g.getRange(1, head.length).setValue(k); }
  });
  var col = function (k) { var c = letter_(head.indexOf(k) + 1); return 'Guests!' + c + '2:' + c; };
  var id = col('guestID'), r = col('rsvp'), n = col('soNguoi'), m = col('ghiChu');
  var ten = col(head.indexOf('tenGoc') >= 0 ? 'tenGoc' : 'ten');
  var sh = b.getSheetByName('TongHopHoiAm') || b.insertSheet('TongHopHoiAm');
  sh.clear();
  // 16/12: Sheet để vùng Việt Nam (số 32,4) thì công thức dùng dấu ; chứ không phải dấu , → viết bằng dấu , ra #ERROR!.
  // Thử 1 công thức nhỏ để biết Sheet nhận dấu nào; không dùng mảng {a,b} (dấu tách cột cũng đổi theo vùng).
  sh.getRange('Z1').setFormula('=SUM(1,2)');
  SpreadsheetApp.flush();
  var S = sh.getRange('Z1').getDisplayValue() === '3' ? ',' : ';';
  sh.getRange('Z1').clear();
  var f = function () { return '=' + [].slice.call(arguments).join(''); };
  var xem = 'COUNTIF(Views!B2:B' + S + id + ')';
  sh.getRange(1, 1, 7, 1).setValues([['Tổng hợp hồi âm (tự tính từ tab Guests + Views, đừng sửa tay)'], [''], ['Khách có link'], ['Sẽ tới'], ['Tổng số người sẽ tới'], ['Không tới'], ['Chưa hồi âm']]);
  sh.getRange(3, 2, 5, 1).setFormulas([
    [f('COUNTIF(', id, S, '"?*")')],
    [f('COUNTIF(', r, S, '"co")')],
    [f('SUMIF(', r, S, '"co"', S, n, ')')],
    [f('COUNTIF(', r, S, '"khong")')],
    [f('COUNTIFS(', id, S, '"?*"', S, r, S, '"")')],
  ]);
  sh.getRange(9, 1, 1, 5).setValues([['Đã xem thiệp, chưa hồi âm (nên nhắc)', '', 'Chưa mở thiệp', '', 'Lời nhắn của khách']]);
  sh.getRange(10, 1).setFormula(f('IFERROR(FILTER(', ten, S, id, '<>""', S, r, '=""', S, xem, '>0)', S, '"Không có")'));
  sh.getRange(10, 3).setFormula(f('IFERROR(FILTER(', ten, S, id, '<>""', S, r, '=""', S, xem, '=0)', S, '"Không có")'));
  sh.getRange(10, 5).setFormula(f('IFERROR(FILTER(', ten, S, m, '<>"")', S, '"Chưa có")'));
  sh.getRange(10, 6).setFormula(f('IFERROR(FILTER(', m, S, m, '<>"")', S, '"")'));
  sh.getRange('A1').setFontWeight('bold');
  sh.getRange(9, 1, 1, 5).setFontWeight('bold');
  sh.setColumnWidths(1, 6, 200);
  b.setActiveSheet(sh);
  b.toast('Đã tạo tab TongHopHoiAm', 'Thiệp cưới');
}

// 1 → A, 27 → AA
function letter_(c) {
  var s = '';
  while (c > 0) { var k = (c - 1) % 26; s = String.fromCharCode(65 + k) + s; c = (c - k - 1) / 26; }
  return s;
}

function slug_(s) {
  return String(s)
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd').replace(/Đ/g, 'D')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
    .slice(0, 24).replace(/-+$/, '') || 'khach';
}

function rand_(n) {
  var s = '';
  for (var i = 0; i < n; i++) s += ALPHABET.charAt(Math.floor(Math.random() * ALPHABET.length));
  return s;
}

/* ===================== Đồng bộ từ các tab "Khách …" =====================
 * Tab "Khách …" (mỗi người tự nhập) là nơi thêm/sửa khách. Nút này đưa thay đổi sang tab Guests:
 *  - khách mới   → thêm dòng (đoán tên gọi, xưng hô, đi cùng), rồi sinh guestID (mọi khách đều online, trừ tên tạm)
 *  - khách cũ    → chỉ cập nhật nhom, duKien, soDiCung, showGift (theo Trạng thái, xem qua_). KHÔNG đụng ten, xungHo, diCung, guestID…
 *  - khách bị xoá ở tab gốc → không xoá dòng (link có thể đã gửi), chỉ ghi vào canXem
 *  - khách đổi tên ở tab gốc (12/12) → tên mới không khớp dòng nào, dòng cũ cũng không còn khớp. Cặp nào cùng người mời và tên
 *    gần giống (bỏ dấu, ≥ 40%, cùng ghi chú cộng 20%) hiện chung 1 hộp thoại, mỗi cặp 1 ô tích (≥ 60% tích sẵn), bấm Cập nhật 1 lần.
 *    Tích: giữ dòng + guestID (link đã gửi vẫn chạy), cập nhật tenGoc; ten/xungHo chỉ đổi khi còn đúng như đoán từ tên cũ (chưa ai
 *    sửa tay). Không tích: như cũ (thêm khách mới, dòng cũ ghi "không còn"). Đóng hộp thoại = chưa ghi gì.
 * Khớp dòng theo (người mời, ghi chú, tên); đổi ghi chú vẫn khớp nếu tên là duy nhất.
 */
var NGUON = {
  'Khách Cô Dâu': 'Cô Dâu',
  'Khách Chú Rể': 'Chú Rể',
  'Khách Mẹ Hoa': 'Mẹ Hoa',
  'Khách Mẹ Dung': 'Mẹ Dung',
  'Khách Anh Hiếu Bác Cúc': 'Anh Hiếu - Bác Cúc',
}; // tab gốc → người mời; tab mới tên "Khách X" → người mời X
var CO_LAI = 'không còn trong danh sách cũ';
var CAN_COT = ['guestID', 'ten', 'xungHo', 'diCung', 'nguoiMoi', 'nhom', 'tenGoc', 'duKien', 'soDiCung', 'canXem', 'showGift'];

// showGift theo cột "Trạng thái" ở tab gốc (13/12 chủ thiệp): "Có thể đi" / "Không đi" → có hộp quà (mừng từ xa);
// "Chắc chắn đi" → không (mừng trực tiếp ở tiệc). Trạng thái trống hoặc chữ khác → giữ nguyên ô (khách mới: không quà).
// 16/12 cô dâu: mọi khách của Cô Dâu đều có hộp quà, không theo Trạng thái.
var QUA_HET = ['Cô Dâu'];
function qua_(duKien, cu, who) {
  if (QUA_HET.indexOf(nfc_(who)) >= 0) return true;
  var t = String(duKien || '').toLowerCase();
  if (/chắc chắn/.test(t)) return false;
  if (/có thể|không/.test(t)) return true;
  return cu === true;
}

function syncGuests() { return dongBo_(null); }

// Hộp thoại đổi tên gọi lại với các cặp được tích; chạy lại toàn bộ đồng bộ (rẻ) rồi trả câu tóm tắt cho hộp thoại hiện
function syncGuestsApply(keys) { return dongBo_(keys || []).msg; }

// accept: null = lần bấm menu (có cặp đổi tên thì mở hộp thoại, chưa ghi gì); mảng = các cặp người dùng đã tích
function dongBo_(accept) {
  var book = SpreadsheetApp.getActive();
  var id = PropertiesService.getScriptProperties().getProperty('NGUON_SHEET_ID');
  var src = id ? SpreadsheetApp.openById(id) : book;
  var g = book.getSheetByName('Guests');
  var head = g.getRange(1, 1, 1, g.getLastColumn()).getValues()[0].map(String);
  var c = {};
  head.forEach(function (h, i) { c[h] = i; });
  var thieu = CAN_COT.filter(function (k) { return !(k in c); });
  if (thieu.length) throw new Error('Tab Guests thiếu cột: ' + thieu.join(', '));

  var n = g.getLastRow() - 1;
  var data = n > 0 ? g.getRange(2, 1, n, head.length).getValues() : [];
  var exact = {}, byName = {}, matched = [];
  data.forEach(function (r, i) {
    var who = nfc_(r[c.nguoiMoi]), ten = nfc_(r[c.tenGoc]);
    push_(exact, who + '|' + nfc_(r[c.nhom]) + '|' + ten, i);
    push_(byName, who + '|' + ten, i);
  });

  var lists = {}, added = [], pending = [], renamed = 0, changed = 0;
  var capNhat = function (i, s) {
    matched[i] = true;
    var r = data[i], flags = flags_(r[c.canXem]), before = r.join('\u0001');
    var oldDi = Number(r[c.soDiCung]) || 0;
    r[c.nhom] = s.nhom;
    r[c.duKien] = s.duKien;
    r[c.soDiCung] = s.soDiCung;
    r[c.showGift] = qua_(s.duKien, r[c.showGift], r[c.nguoiMoi]);
    if (oldDi !== s.soDiCung) addFlag_(flags, 'đi cùng đổi ' + oldDi + '→' + s.soDiCung + ', kiểm diCung');
    delFlag_(flags, CO_LAI);
    r[c.canXem] = flags.join('; ');
    if (r.join('\u0001') !== before) changed++;
  };
  src.getSheets().forEach(function (sh) {
    var name = sh.getName().trim();
    var who = NGUON[name] || (/^Khách\s/.test(name) ? name.replace(/^Khách\s+/, '') : null);
    if (!who) return;
    lists[who] = true;
    docTab_(sh).forEach(function (s) {
      var i = take_(exact[who + '|' + s.nhom + '|' + s.ten], matched);
      if (i < 0) {
        var cands = (byName[who + '|' + s.ten] || []).filter(function (k) { return !matched[k]; });
        if (cands.length === 1) i = cands[0];
      }
      if (i < 0) { pending.push({ s: s, who: who }); return; }
      capNhat(i, s);
    });
  });

  // Đổi tên ở tab gốc: ghép tên mới chưa khớp với dòng cũ chưa khớp (cùng người mời, tên gần giống), giống nhất ghép trước, 1–1
  var cand = [], pairs = [], usedP = {}, usedR = {};
  pending.forEach(function (p, pi) {
    data.forEach(function (r, i) {
      if (matched[i] || nfc_(r[c.nguoiMoi]) !== p.who || !nfc_(r[c.tenGoc])) return;
      var sc = giong_(nfc_(r[c.tenGoc]), p.s.ten) + (p.s.nhom && p.s.nhom === nfc_(r[c.nhom]) ? 0.2 : 0);
      if (sc >= 0.4) cand.push({ sc: Math.min(1, sc), pi: pi, i: i });
    });
  });
  cand.sort(function (a, b) { return b.sc - a.sc; });
  cand.forEach(function (x) {
    if (usedP[x.pi] || usedR[x.i]) return;
    usedP[x.pi] = usedR[x.i] = true;
    var p = pending[x.pi];
    x.who = p.who; x.cu = nfc_(data[x.i][c.tenGoc]); x.moi = p.s.ten; x.key = x.who + '|' + x.cu + '|' + x.moi;
    pairs.push(x);
  });
  var ui = null;
  try { ui = SpreadsheetApp.getUi(); } catch (_) {}
  if (accept === null && pairs.length && ui) { hopDoiTen_(pairs); return { pairs: pairs.length }; }
  var ok = {}, doi = {};
  (accept || []).forEach(function (k) { ok[k] = true; });
  pairs.forEach(function (x) {
    if (!ok[x.key]) return;
    var p = pending[x.pi];
    doi[x.pi] = true;
    doiTen_(data[x.i], c, p.s, p.who);
    capNhat(x.i, p.s);
    renamed++;
  });
  pending.forEach(function (p, pi) { if (!doi[pi]) added.push(dongMoi_(p.s, p.who)); });

  var gone = [];
  data.forEach(function (r, i) {
    if (matched[i] || !lists[nfc_(r[c.nguoiMoi])]) return;
    var flags = flags_(r[c.canXem]);
    if (flags.indexOf(CO_LAI) < 0) { addFlag_(flags, CO_LAI); r[c.canXem] = flags.join('; '); gone.push(nfc_(r[c.tenGoc])); }
  });

  // Ghi lại đúng các cột đồng bộ phụ trách (API đang ghi views/rsvp… ở cột khác, không bị đè)
  if (n > 0) ['nhom', 'duKien', 'soDiCung', 'showGift', 'canXem'].concat(renamed ? ['tenGoc', 'ten', 'xungHo'] : []).forEach(function (k) {
    g.getRange(2, c[k] + 1, n, 1).setValues(data.map(function (r) { return [r[c[k]]]; }));
  });

  // Đánh dấu trùng cho dòng mới (so với cả bảng)
  var seen = {};
  data.concat([]).forEach(function (r) { seen[nfc_(r[c.nguoiMoi]) + '|' + nfc_(r[c.ten]).toLowerCase() + '|' + r[c.xungHo]] = true; });
  if (added.length) {
    var rows = added.map(function (a) {
      var k = a.nguoiMoi + '|' + a.ten.toLowerCase() + '|' + a.xungHo;
      if (seen[k]) a.flags.push('có thể trùng người');
      seen[k] = true;
      a.canXem = a.flags.join('; ');
      a.showGift = qua_(a.duKien, false, a.nguoiMoi);
      return head.map(function (h) { return h in a ? a[h] : (h === 'daGui' ? false : ''); });
    });
    // Dòng cuối có dữ liệu thật (cột hộp kiểm làm getLastRow() tính cả dòng trống chỉ có FALSE)
    var last = 0;
    data.forEach(function (r, i) { if (nfc_(r[c.guestID]) || nfc_(r[c.ten]) || nfc_(r[c.tenGoc])) last = i + 1; });
    var at = last + 2;
    var need = at + rows.length - 1 - g.getMaxRows();
    if (need > 0) g.insertRowsAfter(g.getMaxRows(), need);
    var dest = g.getRange(at, 1, rows.length, head.length);
    if (at > 2) {
      g.getRange(2, 1, 1, head.length).copyTo(dest, SpreadsheetApp.CopyPasteType.PASTE_DATA_VALIDATION, false);
      g.getRange(2, 1, 1, head.length).copyTo(dest, SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false);
    }
    dest.setValues(rows);
  }
  var ids = added.length ? generateIds() : 0;

  var msg = 'Thêm ' + added.length + ' khách mới (' + ids + ' guestID mới) · cập nhật ' + changed + ' dòng · ' + renamed + ' khách đổi tên (giữ dòng + link cũ) · ' + gone.length + ' dòng không còn ở danh sách cũ.';
  if (added.length) msg += '\n\nKhách mới:\n' + added.map(function (a) { return '• ' + a.tenGoc + ' (' + a.nguoiMoi + ')'; }).join('\n');
  if (gone.length) msg += '\n\nKhông còn ở danh sách cũ (dòng vẫn giữ, xem cột canXem):\n' + gone.map(function (t) { return '• ' + t; }).join('\n');
  msg += '\n\nXem các dòng có canXem rồi bấm Build lại thiệp.';
  if (accept === null) { try { ui.alert('Cập nhật khách', msg, ui.ButtonSet.OK); } catch (_) { Logger.log(msg); } }
  return { added: added.length, changed: changed, renamed: renamed, gone: gone.length, ids: ids, msg: msg };
}

// 1 hộp thoại cho mọi cặp đổi tên: mỗi cặp 1 ô tích (≥ 60% giống thì tích sẵn), bấm Cập nhật 1 lần → syncGuestsApply
function hopDoiTen_(pairs) {
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]; }); };
  var rows = pairs.map(function (p, k) {
    return '<tr><td><input type="checkbox" id="k' + k + '" value="' + esc(p.key) + '"' + (p.sc >= 0.6 ? ' checked' : '') + '></td>' +
      '<td><label for="k' + k + '">' + esc(p.cu) + ' → <b>' + esc(p.moi) + '</b></label></td><td>' + esc(p.who) + '</td><td>' + Math.round(p.sc * 100) + '%</td></tr>';
  }).join('');
  var html = '<style>body{font:14px Arial,sans-serif;margin:0;color:#222}p{margin:0 0 10px}table{border-collapse:collapse;width:100%}' +
    'th,td{padding:7px 6px;border-bottom:1px solid #eee;text-align:left;vertical-align:top}th{font-weight:600;color:#555}label{cursor:pointer}' +
    '.bar{position:sticky;bottom:0;background:#fff;padding:12px 0 4px;display:flex;gap:10px;align-items:center}button{padding:8px 16px;font-size:14px}a{color:#1a73e8}</style>' +
    '<p>Các tên cũ dưới đây không còn trong danh sách cũ, và có tên mới gần giống.</p>' +
    '<p><b>Tích</b> = cùng một người đổi tên: giữ dòng cũ và link đã gửi, chỉ cập nhật tên. <b>Không tích</b> = thêm thành khách mới.</p>' +
    '<p><a href="#" onclick="return chon(1)">Tích hết</a> · <a href="#" onclick="return chon(0)">Bỏ hết</a></p>' +
    '<table><tr><th></th><th>Tên cũ → tên mới</th><th>Người mời</th><th>Giống</th></tr>' + rows + '</table>' +
    '<div class="bar"><button id="ok" onclick="go()">Cập nhật</button><span id="st"></span></div>' +
    '<script>function chon(v){document.querySelectorAll("input").forEach(function(x){x.checked=!!v});return false}' +
    'function go(){var k=[].map.call(document.querySelectorAll("input:checked"),function(x){return x.value});' +
    'document.getElementById("ok").disabled=true;document.getElementById("st").textContent="Đang cập nhật…";' +
    'google.script.run.withSuccessHandler(function(m){document.body.innerHTML="<pre style=\'white-space:pre-wrap;font:14px Arial,sans-serif\'></pre><button onclick=\'google.script.host.close()\'>Đóng</button>";document.querySelector("pre").textContent=m})' +
    '.withFailureHandler(function(e){document.getElementById("st").textContent="Lỗi: "+e.message;document.getElementById("ok").disabled=false}).syncGuestsApply(k)}</script>';
  SpreadsheetApp.getUi().showModalDialog(HtmlService.createHtmlOutput(html).setWidth(680).setHeight(560), 'Khách đổi tên? (' + pairs.length + ' cặp)');
}

// Khách đổi tên: tenGoc theo tên mới. ten (tên gọi trên thiệp) và xungHo chỉ đổi khi còn đúng như đoán từ tên cũ,
// tức chưa ai sửa tay; không thì giữ và ghi canXem để xem lại. Cột canXem luôn ghi "đổi tên: cũ → mới".
function doiTen_(r, c, s, who) {
  var cu = nfc_(r[c.tenGoc]), flags = flags_(r[c.canXem]);
  var dCu = dongMoi_({ ten: cu, nhom: s.nhom, soDiCung: s.soDiCung, duKien: s.duKien }, who), dMoi = dongMoi_(s, who);
  if (nfc_(r[c.ten]) === dCu.ten) r[c.ten] = dMoi.ten; else if (dCu.ten !== dMoi.ten) addFlag_(flags, 'đổi tên, kiểm cột ten');
  if (nfc_(r[c.xungHo]) === dCu.xungHo) r[c.xungHo] = dMoi.xungHo; else if (dCu.xungHo !== dMoi.xungHo) addFlag_(flags, 'đổi tên, kiểm xungHo');
  r[c.tenGoc] = s.ten;
  addFlag_(flags, 'đổi tên: ' + cu + ' → ' + s.ten);
  r[c.canXem] = flags.join('; ');
}

// Độ giống 2 tên, 0–1: bỏ dấu, chữ thường, 1 − khoảng cách Levenshtein / độ dài tên dài hơn
function giong_(a, b) {
  var f = function (x) { return x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/\s+/g, ' ').trim(); };
  a = f(a); b = f(b);
  var m = a.length, n = b.length, d = [], i, j;
  if (!m || !n) return 0;
  for (j = 0; j <= n; j++) d[j] = j;
  for (i = 1; i <= m; i++) {
    var prev = d[0];
    d[0] = i;
    for (j = 1; j <= n; j++) { var t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = t; }
  }
  return 1 - d[n] / Math.max(m, n);
}

// Đọc 1 tab "Khách …": tìm dòng tiêu đề có ô "Tên khách", lấy các dòng có tên bên dưới
function docTab_(sh) {
  var v = sh.getDataRange().getValues(), out = [];
  for (var h = 0; h < Math.min(v.length, 15); h++) {
    var row = v[h].map(nfc_), cTen = row.indexOf('Tên khách');
    if (cTen < 0) continue;
    var cDi = row.indexOf('Số người đi cùng'), cSt = row.indexOf('Trạng thái'), cNote = row.indexOf('Ghi chú');
    for (var r = h + 1; r < v.length; r++) {
      var ten = nfc_(v[r][cTen]);
      if (!ten || ten === '-') continue;
      out.push({
        ten: ten,
        soDiCung: cDi < 0 ? 0 : Math.max(0, Math.floor(Number(v[r][cDi]) || 0)),
        duKien: cSt < 0 ? '' : nfc_(v[r][cSt]),
        nhom: cNote < 0 ? '' : nfc_(v[r][cNote]),
      });
    }
    break;
  }
  return out;
}

// Khách mới: đoán tên gọi + xưng hô từ cách ghi trong danh sách (giống lần import đầu)
var F_NAMES = 'loan dung diệp oanh liên tuyền như yến nhị vi hoa hân nhung nhi vy trinh quyên trân trang trâm thảo nhài ly ngân hương thuý thủy thúy lan mai hằng thoa vân chi nga huyền duyên kiều ánh toan kim anh'.split(' ');
var M_NAMES = 'tiễn tài cường công kha hùng tiến thành dũng huy thạnh nam vinh thạch thọ thân hiếu quang khoa thắng tuấn khôi tân phát lập thịnh'.split(' ');
var M_MID = ['văn', 'quốc', 'mạnh', 'tuấn', 'vinh', 'phong', 'đức', 'hữu', 'công'];
var PREFIX = [
  // khách của bố mẹ (12/12); "Cô chú", "Chú thím", "Ông bà" đứng trước "Cô", "Chú", "Ông"
  [/^(?:Cô chú|cô chú)\s+/, 'cochu'], [/^(?:Chú thím|chú thím)\s+/, 'chuthim'], [/^(?:Ông bà|ông bà)\s+/, 'ongba'],
  [/^(?:Ông|ông)\s+/, 'ong'], [/^(?:Bà|bà)\s+/, 'ba'], [/^(?:Bác|bác)\s+/, 'bac'], [/^(?:Cậu|cậu)\s+/, 'cau'],
  [/^(?:Dì|dì|Gì|gì)\s+/, 'di'], [/^(?:Mợ|mợ)\s+/, 'mo'],
  [/^[Bb]ạn thân\s+/, 'ban'], [/^[Bb]ạn\s+/, 'ban'],
  [/^(?:Anh|anh|A|a)\.?\s+/, 'anh'], [/^[Aa]\.(?=\S)/, 'anh'], [/^a(?=[A-ZĐ])/, 'anh'],
  [/^(?:Chị|chị|C|c)\.?\s+/, 'chi'], [/^[Cc]\.(?=\S)/, 'chi'], [/^c(?=[A-ZĐ])/, 'chi'],
  [/^(?:Em|em)\s+/, 'em'], [/^(?:Bé|bé)\s+/, 'em'], [/^(?:Cô|cô)\s+/, 'co'], [/^(?:Chú|chú)\s+/, 'chu'],
  [/^(?:Thầy|thầy)\s+/, 'thay'],
];
var NICK = ['Cô Bé'];
var ELDER = /^(cậu|dì|gì|bác|bà|ông|mợ|cháu|chú thím|gđ|gd|vc|ac)(\s|$)/i;
var HOSP = ['T1', 'T2', 'T3', 'T4', 'T5', 'KHTH', 'PHCN', 'CS1', 'PK'];

function dongMoi_(s, who) {
  var raw = s.ten, low = raw.toLowerCase(), flags = [], x = '', ten = raw;
  if (/^khách \d+$/.test(low)) flags.push('tên tạm');
  else if (ELDER.test(low) || who === 'Mẹ Hoa' || who === 'Mẹ Dung') {
    var p0 = prefix_(raw); x = p0[0]; ten = clean_(p0[1])[0] || raw; // 12/12: bác, cậu, dì, ông bà… đã có xưng hô
    if (!x) flags.push('danh xưng chưa có preset');
  } else if (/\+| - /.test(raw)) {
    var names = raw.replace(/^[Bb]ạn( thân)?\s+/, '').split(/\s*(?:\+| - |,)\s*/).filter(String).map(function (p) {
      var gname = clean_(prefix_(p.replace(/^(?:BS|Bs)\.?\s*/, ''))[1])[0], w = gname.split(' ');
      return w.length >= 3 ? w[w.length - 1] : gname;
    });
    ten = names.join(' & ');
    x = /^bạn/.test(low) ? 'ban' : 'anhchi';
    flags.push('2 người 1 dòng');
    if (!s.soDiCung) flags.push('ghi 2 tên nhưng đi cùng = 0');
  } else {
    var bs = raw.match(/^(?:BS\.?|Bs\.?|Ths\.?)\s*/);
    if (bs) {
      var cg = clean_(raw.slice(bs[0].length)), w0 = cg[0].split(' ');
      ten = cg[0]; x = gioi_(w0[w0.length - 1]);
      if (cg[1]) flags.push('tên viết tắt');
      flags.push(x ? 'đoán xưng hô theo tên' : 'chưa rõ anh/chị');
    } else {
      var p = prefix_(raw), cl = clean_(p[1]), words = cl[0].split(' ');
      x = p[0]; ten = cl[0];
      if (!x && words.length >= 3 && who === 'Cô Dâu') {
        x = gioi_(words[words.length - 1], words[1]);
        flags.push(x ? 'đoán xưng hô theo tên' : 'chưa rõ anh/chị');
        ten = words[words.length - 1];
      } else if (!x) {
        x = 'ban';
        if (who === 'Cô Dâu' && HOSP.indexOf(s.nhom) >= 0) flags.push('đồng nghiệp, đang để "bạn"');
        if (/^[A-ZĐ]{2,4}$/.test(ten) || /^[A-Z]{2,}[a-z]+$/.test(ten)) flags.push('tên viết tắt');
      }
      if (cl[1]) flags.push('tên viết tắt');
      if (NICK.indexOf(raw) >= 0) flags.push('biệt danh');
      if (s.nhom === 'Bên Nội') flags.push('họ hàng, kiểm xưng hô');
    }
  }
  var diCung = ten.indexOf(' & ') >= 0 ? '' : s.soDiCung === 1 ? 'người thương' : s.soDiCung >= 2 ? 'gia đình' : '';
  if (/^(gđ|gd)(\s|$)/.test(low)) diCung = 'gia đình';
  // 16/12: cột ten = nguyên tên gốc (thiệp hiện y như ghi, không tự thêm chữ gọi); biến ten ở trên chỉ để đoán đi cùng
  return { ten: raw, xungHo: x, diCung: diCung, nguoiMoi: who, nhom: s.nhom, tenGoc: raw,
    duKien: s.duKien, soDiCung: s.soDiCung, flags: flags };
}

function prefix_(raw) {
  if (NICK.indexOf(raw) >= 0) return ['', raw];
  for (var i = 0; i < PREFIX.length; i++) {
    var m = raw.match(PREFIX[i][0]);
    if (m) return [PREFIX[i][1], raw.slice(m[0].length).trim()];
  }
  return ['', raw];
}

// Bỏ ghi chú trong ngoặc, chức danh, chữ cái viết tắt đầu tên ("TPhương" → "Phương")
function clean_(n) {
  n = n.replace(/\s*\([^)]*\)/g, '').replace(/\b(PO|BOSS|Admon)\b/g, '').trim();
  var m = n.match(/^[A-ZĐ]\.?(?=[A-ZĐ][a-zà-ỹ])/);
  if (m) n = n.slice(m[0].length);
  return [n.replace(/\s+/g, ' ').trim(), !!m];
}

function gioi_(given, mid) {
  var g = String(given || '').toLowerCase(), md = String(mid || '').toLowerCase();
  if (md === 'thị') return 'chi';
  if (M_MID.indexOf(md) >= 0) return 'anh';
  if (F_NAMES.indexOf(g) >= 0) return 'chi';
  if (M_NAMES.indexOf(g) >= 0) return 'anh';
  return '';
}

function nfc_(v) { return (v == null ? '' : String(v)).normalize('NFC').trim(); }
function push_(o, k, i) { (o[k] = o[k] || []).push(i); }
function take_(list, used) { if (!list) return -1; for (var i = 0; i < list.length; i++) if (!used[list[i]]) return list[i]; return -1; }
function flags_(v) { return nfc_(v).split(/\s*;\s*/).filter(String); }
function addFlag_(f, x) { if (f.indexOf(x) < 0) f.push(x); }
function delFlag_(f, x) { var i = f.indexOf(x); if (i >= 0) f.splice(i, 1); }

/**
 * 15/12 Trang gửi thiệp: mỗi người mời (cột nguoiMoi tab Guests) 1 link bí mật tienhuyen.online/gui/<key>,
 * chỉ thấy khách của mình, bấm LẤY LINK để chép link thiệp từng khách. Tab GuiThiep: nguoiMoi | key | link.
 * Chỉ thêm dòng cho người mời mới, không đổi key đã có (link đã gửi vẫn chạy). Muốn đổi link 1 người: xoá ô key của người đó rồi chạy lại.
 */
function taoLinkGui() {
  var b = SpreadsheetApp.getActive();
  var g = b.getSheetByName('Guests');
  var head = g.getRange(1, 1, 1, g.getLastColumn()).getValues()[0].map(String);
  var c = head.indexOf('nguoiMoi');
  if (c < 0 || g.getLastRow() < 2) return SpreadsheetApp.getUi().alert('Tab Guests chưa có cột nguoiMoi hoặc chưa có khách.');
  var ai = {};
  g.getRange(2, c + 1, g.getLastRow() - 1, 1).getDisplayValues().forEach(function (r) { var v = String(r[0]).trim(); if (v) ai[v] = 1; });
  var sh = b.getSheetByName('GuiThiep') || b.insertSheet('GuiThiep');
  if (sh.getLastRow() === 0) sh.appendRow(['nguoiMoi', 'key', 'link']);
  var rows = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 2).getDisplayValues() : [];
  var moi = 0;
  rows.forEach(function (r, i) {
    var who = String(r[0]).trim();
    if (!who) return;
    delete ai[who];
    if (!String(r[1]).trim()) { var k = key_(); sh.getRange(i + 2, 2, 1, 2).setValues([[k, 'https://tienhuyen.online/gui/' + k]]); moi++; }
  });
  Object.keys(ai).forEach(function (who) { var k = key_(); sh.appendRow([who, k, 'https://tienhuyen.online/gui/' + k]); moi++; });
  sh.setColumnWidth(1, 180); sh.setColumnWidth(3, 340);
  b.setActiveSheet(sh);
  SpreadsheetApp.getUi().alert(moi ? 'Đã tạo ' + moi + ' link mới ở tab GuiThiep.\n\nBấm "Build lại thiệp" để link chạy. Gửi riêng từng link cho đúng người (link có danh sách khách, đừng gửi vào nhóm chung).'
    : 'Người mời nào cũng đã có link (tab GuiThiep).');
}

function key_() { return Utilities.getUuid().replace(/-/g, '').slice(0, 12); }
