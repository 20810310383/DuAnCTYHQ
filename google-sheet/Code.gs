// Dán toàn bộ file này vào Google Sheet: Tiện ích mở rộng > Apps Script.
const SHEET_NAME = 'DonHang';

// [tiêu đề cột, khóa dữ liệu]
const COLUMNS = [
  ['Mã đơn', 'code'], ['Thời gian', 'createdAt'], ['Họ tên', 'name'], ['Số điện thoại', 'phone'],
  ['Địa chỉ', 'address'], ['Màu', 'color'], ['Size', 'size'], ['Số đôi', 'quantity'],
  ['Tạm tính', 'subtotal'], ['Phí ship', 'shipping'], ['Tổng tiền', 'total'], ['Ghi chú', 'customerNote'],
  ['ID', 'id'], ['Mua kèm (form_item100)', 'form_item100'], ['Sản phẩm', 'product'],
];
// Cột ID dùng để chống ghi trùng. Thêm cột mới thì nối vào cuối, đừng chen giữa.
const ID_COLUMN = COLUMNS.findIndex(([, key]) => key === 'id') + 1;

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const body = JSON.parse(e.postData.contents);
    const secret = PropertiesService.getScriptProperties().getProperty('SECRET');
    if (!secret || body.secret !== secret) return reply({ ok: false, error: 'Sai mã bí mật' });

    lock.waitLock(15000);
    const sheet = getSheet();
    const order = body.order;

    // Không ghi trùng khi server gửi lại cùng một đơn
    const rows = sheet.getLastRow() - 1;
    if (rows > 0 && sheet.getRange(2, ID_COLUMN, rows, 1).getValues().some((r) => r[0] === order.id)) {
      return reply({ ok: true, duplicate: true, sheetUrl: sheetUrl(sheet) });
    }

    sheet.appendRow(COLUMNS.map(([, key]) => safe(order[key])));
    return reply({ ok: true, sheetUrl: sheetUrl(sheet) });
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

function getSheet() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = book.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = book.insertSheet(SHEET_NAME);
  // Sheet mới, hoặc Sheet đang dùng chưa có các cột mới thêm
  if (sheet.getLastRow() === 0 || sheet.getLastColumn() < COLUMNS.length) {
    sheet.getRange(1, 1, 1, COLUMNS.length).setValues([COLUMNS.map(([title]) => title)]);
    sheet.getRange(1, 1, 1, COLUMNS.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

// Link mở đúng tab đang ghi đơn, "npm run test:sheet" sẽ in ra
function sheetUrl(sheet) {
  return SpreadsheetApp.getActiveSpreadsheet().getUrl() + '#gid=' + sheet.getSheetId();
}

function reply(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}
