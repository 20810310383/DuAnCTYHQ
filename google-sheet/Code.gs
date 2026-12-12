// Dán toàn bộ file này vào Google Sheet: Tiện ích mở rộng > Apps Script.
// Mọi đơn ghi vào tab tổng "Tất cả đơn", đồng thời ghi thêm vào tab riêng của từng mã SKU ("SKU K255"...).
// Tab SKU tự tạo khi có đơn đầu tiên. Không đụng tab "DonHang" của bản cũ.
const SHEET_NAME = 'Tất cả đơn';
// Tên cũ của tab tổng: còn tab này thì tự đổi sang tên mới, giữ nguyên các đơn
const OLD_SHEET_NAME = 'Đơn';
const SKU_PREFIX = 'SKU ';

// Mỗi nhóm cột có tên, màu và danh sách cột: [tiêu đề, khóa dữ liệu, độ rộng, kiểu]
// kiểu: 'money' = định dạng tiền, 'center' = canh giữa
const GROUPS = [
  { name: 'ĐƠN HÀNG', color: '#1a73e8', light: '#e8f0fe', cols: [
    ['Thời gian', 'createdAt', 140, 'center'],
  ] },
  { name: 'KHÁCH HÀNG', color: '#188038', light: '#e6f4ea', cols: [
    ['Họ tên', 'name', 150], ['Số điện thoại', 'phone', 110, 'center'], ['Địa chỉ', 'address', 340],
    ['Ghi chú của khách', 'customerNote', 220],
  ] },
  { name: 'SẢN PHẨM ĐẶT', color: '#e8710a', light: '#fef3e8', cols: [
    ['Sản phẩm', 'product', 200], ['Mã SKU', 'sku', 120, 'center'], ['Màu', 'color', 90, 'center'],
    ['Size', 'size', 70, 'center'], ['Số lượng', 'quantity', 80, 'center'], ['Đơn giá', 'unitPrice', 90, 'money'],
  ] },
  { name: 'THANH TOÁN', color: '#c5221f', light: '#fce8e6', cols: [
    ['Mua kèm', 'form_item100', 170], ['Tạm tính', 'subtotal', 100, 'money'], ['Phí ship', 'shipping', 90, 'money'],
    ['Tiền mua kèm', 'addonTotal', 100, 'money'], ['TỔNG THU (COD)', 'total', 120, 'money'],
  ] },
  { name: 'QUẢNG CÁO', color: '#8430ce', light: '#f3e8fd', cols: [
    ['ID chiến dịch', 'campaign_id', 150, 'center'], ['Tên chiến dịch', 'campaignName', 170],
    ['ID nhóm quảng cáo', 'adset_id', 150, 'center'], ['ID quảng cáo', 'ad_id', 150, 'center'],
    ['Nguồn', 'utm_source', 70, 'center'], ['Loại', 'utm_medium', 70, 'center'],
    ['Link khách vào', 'landingUrl', 260], ['IP', 'ip', 110, 'center'],
  ] },
  { name: 'KHÁC', color: '#5f6368', light: '#f1f3f4', cols: [
    ['ID hệ thống', 'id', 190], ['Mã đơn', 'code', 90, 'center'],
  ] },
];

const COLUMNS = GROUPS.reduce((all, group) => all.concat(group.cols.map((c) => c.concat([group]))), []);
const HEADER_ROWS = 2;
// Cột ID dùng để chống ghi trùng
const ID_COLUMN = COLUMNS.findIndex((c) => c[1] === 'id') + 1;
const SKU_COLUMN = COLUMNS.findIndex((c) => c[1] === 'sku') + 1;

// Chọn hàm này trong Apps Script rồi bấm "Chạy" để dựng tab và tiêu đề ngay, không cần chờ đơn
function taoTab() {
  getSheet(SHEET_NAME);
}

// Chạy tay MỘT LẦN: chép các đơn đã có trong tab tổng sang các tab SKU (chạy lại cũng không bị trùng)
function chiaTheoSku() {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const main = getSheet(SHEET_NAME);
    const rows = main.getLastRow() - HEADER_ROWS;
    if (rows < 1) return;
    const tabs = {};
    main.getRange(HEADER_ROWS + 1, 1, rows, COLUMNS.length).getValues().forEach((values) => {
      const name = skuTabName(values[SKU_COLUMN - 1]);
      if (!name) return;
      if (!tabs[name]) {
        const sheet = getSheet(name);
        tabs[name] = { sheet: sheet, ids: readIds(sheet) };
      }
      const id = String(values[ID_COLUMN - 1]);
      if (tabs[name].ids.indexOf(id) !== -1) return;
      appendOrder(tabs[name].sheet, values.map(safe));
      tabs[name].ids.push(id);
    });
  } finally {
    lock.releaseLock();
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const body = JSON.parse(e.postData.contents);
    const secret = PropertiesService.getScriptProperties().getProperty('SECRET');
    if (!secret || body.secret !== secret) return reply({ ok: false, error: 'Sai mã bí mật' });

    lock.waitLock(15000);
    const order = body.order;
    const values = COLUMNS.map((c) => safe(order[c[1]]));

    // Mỗi tab tự kiểm tra trùng: server gửi lại thì chỉ bù vào tab còn thiếu
    const main = getSheet(SHEET_NAME);
    let added = addOnce(main, order.id, values);
    const skuName = skuTabName(order.sku);
    if (skuName) added = addOnce(getSheet(skuName), order.id, values) || added;

    const result = { ok: true, sheetUrl: sheetUrl(main) };
    if (!added) result.duplicate = true;
    return reply(result);
  } catch (err) {
    return reply({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

// Chữ do khách nhập luôn lưu dạng văn bản: chặn công thức độc hại và giữ số 0 đầu số điện thoại
function safe(value) {
  return typeof value === 'string' && value !== '' ? "'" + value : value;
}

// Tên tab của một mã SKU; đơn không có SKU thì chỉ nằm ở tab tổng.
// Bỏ các ký tự Google Sheet không cho đặt tên tab.
function skuTabName(sku) {
  const clean = String(sku || '').replace(/[\[\]*?\/\\:']/g, '-').trim().toUpperCase();
  return clean ? SKU_PREFIX + clean : '';
}

function readIds(sheet) {
  const rows = sheet.getLastRow() - HEADER_ROWS;
  if (rows < 1) return [];
  return sheet.getRange(HEADER_ROWS + 1, ID_COLUMN, rows, 1).getValues().map((r) => String(r[0]));
}

// Ghi đơn vào tab nếu tab chưa có đơn đó; trả về true khi có ghi
function addOnce(sheet, id, values) {
  if (readIds(sheet).indexOf(id) !== -1) return false;
  appendOrder(sheet, values);
  return true;
}

function appendOrder(sheet, values) {
  sheet.appendRow(values);
  const row = sheet.getLastRow();
  // Kẻ sọc xen kẽ cho dễ đọc
  if (row % 2 === 1) sheet.getRange(row, 1, 1, COLUMNS.length).setBackground('#f8f9fa');
}

function getSheet(name) {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = book.getSheetByName(name);
  if (!sheet && name === SHEET_NAME) {
    sheet = book.getSheetByName(OLD_SHEET_NAME);
    if (sheet) sheet.setName(name);
  }
  if (sheet && sheet.getLastRow() > 0 && hasCurrentHeader(sheet)) return sheet;
  // Đã đổi cấu trúc cột: tab đang có đơn thì giữ làm bản sao rồi chép đơn sang tab mới,
  // chỉ có tiêu đề thì làm lại
  let backup = null;
  if (sheet && sheet.getLastRow() > HEADER_ROWS) {
    sheet.setName(name + ' cũ ' + Date.now());
    backup = sheet;
    sheet = null;
  }
  if (sheet && sheet.getLastRow() > 0) {
    sheet.setName(name + ' xoá ' + Date.now());
    const fresh = book.insertSheet(name);
    book.deleteSheet(sheet);
    sheet = fresh;
  }
  if (!sheet) sheet = book.insertSheet(name);
  buildHeader(sheet);
  if (backup) copyOrders(backup, sheet);
  return sheet;
}

// Chép đơn từ tab cấu trúc cũ sang tab mới, ghép cột theo tên tiêu đề
function copyOrders(from, to) {
  const width = from.getLastColumn();
  const titles = from.getRange(HEADER_ROWS, 1, 1, width).getValues()[0];
  const source = COLUMNS.map((c) => titles.indexOf(c[0]));
  from.getRange(HEADER_ROWS + 1, 1, from.getLastRow() - HEADER_ROWS, width).getValues()
    .forEach((row) => appendOrder(to, source.map((i) => (i === -1 ? '' : safe(row[i])))));
}

function hasCurrentHeader(sheet) {
  if (sheet.getMaxColumns() < COLUMNS.length) return false;
  const titles = sheet.getRange(HEADER_ROWS, 1, 1, COLUMNS.length).getValues()[0];
  return COLUMNS.every((c, i) => titles[i] === c[0]);
}

function buildHeader(sheet) {
  const total = COLUMNS.length;
  // Tab mới chỉ có 26 cột và 1000 dòng: nới thêm cho đủ trước khi định dạng
  if (sheet.getMaxColumns() < total) sheet.insertColumnsAfter(sheet.getMaxColumns(), total - sheet.getMaxColumns());
  const lastRow = HEADER_ROWS + 1000;
  if (sheet.getMaxRows() < lastRow) sheet.insertRowsAfter(sheet.getMaxRows(), lastRow - sheet.getMaxRows());

  // Hàng 1: dải nhóm có màu, gộp ô theo nhóm. Hàng 2: tên từng cột.
  let start = 1;
  GROUPS.forEach((group) => {
    const span = group.cols.length;
    const band = sheet.getRange(1, start, 1, span);
    band.merge().setValue(group.name)
      .setBackground(group.color).setFontColor('#ffffff').setFontWeight('bold').setFontSize(11)
      .setHorizontalAlignment('center').setVerticalAlignment('middle');
    sheet.getRange(2, start, 1, span)
      .setValues([group.cols.map((c) => c[0])])
      .setBackground(group.light).setFontColor('#202124').setFontWeight('bold')
      .setHorizontalAlignment('center').setVerticalAlignment('middle').setWrap(true);
    // Đường kẻ trái để tách các nhóm
    sheet.getRange(1, start, 1000, 1).setBorder(null, true, null, null, null, null, group.color, SpreadsheetApp.BorderStyle.SOLID);
    start += span;
  });

  sheet.setRowHeight(1, 30);
  sheet.setRowHeight(2, 34);
  sheet.setFrozenRows(HEADER_ROWS);
  // Cố định đúng bằng nhóm đầu: Google Sheet báo lỗi nếu cố định cắt ngang ô đã gộp
  sheet.setFrozenColumns(GROUPS[0].cols.length);

  // Độ rộng, canh lề, định dạng tiền theo từng cột (áp sẵn cho 1000 dòng dữ liệu)
  COLUMNS.forEach((c, i) => {
    const col = i + 1;
    sheet.setColumnWidth(col, c[2]);
    const body = sheet.getRange(HEADER_ROWS + 1, col, 1000, 1).setVerticalAlignment('middle');
    if (c[3] === 'money') body.setNumberFormat('#,##0" ₫"').setHorizontalAlignment('right');
    if (c[3] === 'center') body.setHorizontalAlignment('center');
    if (c[1] === 'total') body.setFontWeight('bold').setFontColor('#c5221f');
  });
  sheet.getRange(HEADER_ROWS + 1, 1, 1000, total).setWrap(false);
}

// Link mở đúng tab đang ghi đơn, "npm run test:sheet" sẽ in ra
function sheetUrl(sheet) {
  return SpreadsheetApp.getActiveSpreadsheet().getUrl() + '#gid=' + sheet.getSheetId();
}

function reply(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}
