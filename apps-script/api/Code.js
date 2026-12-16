/**
 * API thiệp cưới (Web app, Execute as: Me, Who has access: Anyone).
 * Script Properties: SHEET_ID (ID file Google Sheet), TOKEN (chuỗi bí mật, trùng SHEET_TOKEN trên Cloudflare).
 *
 * GET  ?action=guests&token=…              → build đọc danh sách khách (không trả sdt, nhom) + tab Config + tab XungHo + tab CauChu
 * GET  ?action=lay&key=…                  → trang gửi thiệp đọc trực tiếp guestID đã lấy link của người mời có key này (16/12)
 * POST {action:"rsvp", guestID, attending, soNguoi, ghiChu}   (text/plain)
 * POST {action:"view", guestID}                               (sendBeacon)
 * POST {action:"lay", guestID, key}                          (trang gửi thiệp /gui/<key>: ghi 1 dòng tab LayLink)
 *
 * 15/12 trang gửi thiệp: GET trả thêm invites (guestID, nguoiMoi, tenGoc, nhom: chỉ dùng cho trang /gui/<key>, chủ thiệp
 * duyệt ngoại lệ luật 5), gui (tab GuiThiep: nguoiMoi | key | link) và daLay (guestID đã lấy link, tab LayLink).
 *
 * 12/12: lượt xem chỉ ghi thêm 1 dòng vào tab Views, không khoá, không ghi vào tab Guests (cột views/lastSeen cũ thôi cập nhật;
 * số lượt xem tính ở tab TongHopHoiAm, menu admin tạo). Nhờ vậy gửi Zalo hàng loạt, lượt xem dồn về không bắt hồi âm xếp hàng chờ khoá.
 */

var ID_RE = /^[a-z0-9-]{4,40}$/;
var PUBLIC_COLS = ['guestID', 'ten', 'xungHo', 'diCung', 'handle', 'showGift'];
var RATE = 10; // request / giờ / guestID / action
var CONFIG_KEYS = ['sdtHoTro', 'phimCuoi']; // chỉ các ô này của tab Config được đưa vào build
var INVITE_COLS = ['guestID', 'nguoiMoi', 'tenGoc', 'nhom']; // chỉ cho trang gửi thiệp, không vào trang khách

function doGet(e) {
  var p = (e && e.parameter) || {};
  // 16/12: trang gửi thiệp mở ra là đọc thẳng tab LayLink (không chờ build lại) để máy nào cũng thấy đúng số đã lấy.
  // Chỉ trả guestID (đã có sẵn trong trang) của đúng người mời có key này.
  if (p.action === 'lay') {
    var who = readTab_('GuiThiep').filter(function (r) { return r.key && r.key === String(p.key || ''); })[0];
    if (!who) return json_({ ok: false, error: 'bad_key' });
    return json_({ ok: true, daLay: readTab_('LayLink').filter(function (r) { return r.nguoiMoi === who.nguoiMoi; }).map(function (r) { return r.guestID; }) });
  }
  if (p.action !== 'guests') return json_({ ok: false, error: 'bad_action' });
  var token = prop_('TOKEN');
  if (!token || p.token !== token) return json_({ ok: false, error: 'unauthorized' });
  return json_({ ok: true, guests: readGuests_(), config: readConfig_(), xungHo: readTab_('XungHo'), cauChu: readTab_('CauChu'),
    invites: readCols_(INVITE_COLS), gui: readTab_('GuiThiep'), daLay: readTab_('LayLink').map(function (r) { return r.guestID; }) });
}

function doPost(e) {
  var b;
  try { b = JSON.parse(e.postData.contents); } catch (_) { return json_({ ok: false, error: 'bad_json' }); }
  var id = String(b.guestID || '');
  if (!ID_RE.test(id)) return json_({ ok: false, error: 'bad_id' });
  if (b.action !== 'rsvp' && b.action !== 'view' && b.action !== 'lay') return json_({ ok: false, error: 'bad_action' });
  if (!allow_(b.action, id)) return json_({ ok: false, error: 'rate_limited' });

  if (b.action === 'view') {
    log_('Views', ['ts', 'guestID'], [new Date(), id]); // appendRow tự an toàn khi nhiều người ghi cùng lúc
    return json_({ ok: true });
  }

  // Lấy link ở trang gửi thiệp: chỉ nhận khi key đúng 1 dòng tab GuiThiep (link bí mật của người mời)
  if (b.action === 'lay') {
    var who = readTab_('GuiThiep').filter(function (r) { return r.key && r.key === String(b.key || ''); })[0];
    if (!who) return json_({ ok: false, error: 'bad_key' });
    log_('LayLink', ['ts', 'guestID', 'nguoiMoi'], [new Date(), id, who.nguoiMoi]);
    return json_({ ok: true });
  }

  // Hồi âm: khoá để ghi đúng dòng khách. Chờ khoá quá 15s thì trả lỗi dạng JSON (trang thiệp hiện "bấm lại"), không để Apps Script trả trang lỗi
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) return json_({ ok: false, error: 'busy' });
  try {
    var g = guestsSheet_();
    var row = findRow_(g.sheet, g.head, id);
    if (!row) return json_({ ok: false, error: 'unknown_id' });
    var attending = b.attending === true;
    var val = attending ? 'co' : 'khong';
    var n = attending ? Math.min(6, Math.max(1, Math.floor(Number(b.soNguoi)) || 1)) : 0;
    var note = safe_(String(b.ghiChu || '').slice(0, 300));
    // 16/12 chủ thiệp: cột cuối tenGoc (tên gốc ở tab Guests) để nhìn tab RSVP biết ngay khách nào
    log_('RSVP', ['ts', 'guestID', 'attending', 'soNguoi', 'ghiChu', 'tenGoc'], [new Date(), id, val, n, note, getIf_(g, row, 'tenGoc') || getIf_(g, row, 'ten')]);
    var prev = getIf_(g, row, 'rsvp');
    setIf_(g, row, 'rsvp', val);
    setIf_(g, row, 'soNguoi', n);
    // Gửi lại cùng câu trả lời mà để trống lời nhắn (vd. từ máy khác) thì giữ lời nhắn cũ; đổi câu trả lời thì ghi đè
    if (note || prev !== val) setIf_(g, row, 'ghiChu', note);
    return json_({ ok: true });
  } finally {
    lock.releaseLock();
  }
}

function readGuests_() {
  var g = guestsSheet_();
  var ix = {};
  PUBLIC_COLS.forEach(function (c) { ix[c] = g.head.indexOf(c); });
  if (ix.guestID < 0 || ix.ten < 0) throw new Error('Tab Guests thiếu cột guestID hoặc ten');
  var rows = g.sheet.getDataRange().getValues().slice(1);
  return rows
    .filter(function (r) { return String(r[ix.guestID]).trim(); })
    .map(function (r) {
      var o = {};
      PUBLIC_COLS.forEach(function (c) { o[c] = ix[c] < 0 ? '' : r[ix[c]]; });
      o.guestID = String(o.guestID).trim();
      o.showGift = o.showGift === true;
      return o;
    });
}

// Các cột chọn của tab Guests (trang gửi thiệp); cột nào chưa có thì trả chuỗi rỗng
function readCols_(cols) {
  var g = guestsSheet_();
  var rows = g.sheet.getDataRange().getDisplayValues().slice(1);
  var ix = cols.map(function (c) { return g.head.indexOf(c); });
  return rows
    .filter(function (r) { return String(r[ix[0]]).trim(); })
    .map(function (r) { var o = {}; cols.forEach(function (c, k) { o[c] = ix[k] < 0 ? '' : String(r[ix[k]]).trim(); }); return o; });
}

// Tab log chỉ append; tự tạo nếu chưa có
function log_(name, head, row) {
  var b = book_();
  var sh = b.getSheetByName(name) || b.insertSheet(name);
  if (sh.getLastRow() === 0) sh.appendRow(head);
  else if (sh.getLastColumn() < head.length) sh.getRange(1, 1, 1, head.length).setValues([head]); // tab cũ thiếu cột mới (vd. tenGoc) thì thêm tiêu đề
  sh.appendRow(row);
}

// Tab Config: cột A = key, cột B = giá trị. Đọc dạng chữ để số điện thoại giữ số 0 đầu.
function readConfig_() {
  var sh = book_().getSheetByName('Config');
  var out = {};
  if (!sh || sh.getLastRow() < 1) return out;
  sh.getRange(1, 1, sh.getLastRow(), 2).getDisplayValues().forEach(function (r) {
    var k = String(r[0]).trim();
    if (CONFIG_KEYS.indexOf(k) >= 0) out[k] = String(r[1]).trim();
  });
  return out;
}

// Tab XungHo (ma | goi | minh | le), 12/12: sửa/thêm xưng hô không cần sửa code. Build gộp đè lên bộ có sẵn trong code.
// Tab XungHo (ma | goi | minh | cum) và CauChu (key | câu ở đâu | <cụm>…): mỗi dòng thành 1 object theo dòng tiêu đề,
// nên thêm cột (cụm mới) trong Sheet không cần sửa hay deploy lại API.
function readTab_(name) {
  var sh = book_().getSheetByName(name);
  if (!sh || sh.getLastRow() < 2) return [];
  var v = sh.getRange(1, 1, sh.getLastRow(), sh.getLastColumn()).getDisplayValues();
  var head = v.shift().map(function (h) { return String(h).trim(); });
  return v.map(function (r) { var o = {}; head.forEach(function (h, c) { if (h) o[h] = r[c]; }); return o; });
}

function book_() { return SpreadsheetApp.openById(prop_('SHEET_ID')); }
function prop_(k) { return PropertiesService.getScriptProperties().getProperty(k); }

function guestsSheet_() {
  var sheet = book_().getSheetByName('Guests');
  var head = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(String);
  return { sheet: sheet, head: head };
}

function findRow_(sheet, head, id) {
  var c = head.indexOf('guestID');
  var last = sheet.getLastRow();
  if (c < 0 || last < 2) return 0;
  var ids = sheet.getRange(2, c + 1, last - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) if (String(ids[i][0]).trim() === id) return i + 2;
  return 0;
}

function getIf_(g, row, col) {
  var c = g.head.indexOf(col);
  return c < 0 ? '' : String(g.sheet.getRange(row, c + 1).getValue());
}

function setIf_(g, row, col, v) {
  var c = g.head.indexOf(col);
  if (c >= 0) g.sheet.getRange(row, c + 1).setValue(v);
}

// Chặn chèn công thức: ô bắt đầu bằng = + - @ sẽ bị Sheet hiểu là công thức
function safe_(s) { return /^[=+\-@]/.test(s) ? "'" + s : s; }

function allow_(action, id) {
  var cache = CacheService.getScriptCache();
  var key = action + ':' + id;
  var n = Number(cache.get(key)) || 0;
  if (n >= RATE) return false;
  cache.put(key, String(n + 1), 3600);
  return true;
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
