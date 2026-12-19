/**
 * VELOR Orders -> Google Sheets
 * Deploy as Web app: Execute as Me, Who has access: Anyone.
 */
const SPREADSHEET_ID = "109AEknHDS1_e8dQ1xG-JKBKZnUCt_Or-zRo5hsOsPhc";
const SHEET_NAME = "طلبات VELOR";
const HEADERS = ["تاريخ الطلب", "الاسم", "اللقب", "رقم الهاتف", "الولاية"];

function doGet() {
  return ContentService
    .createTextOutput("VELOR Orders API is running.")
    .setMimeType(ContentService.MimeType.TEXT);
}

function doPost(e) {
  try {
    const p = (e && e.parameter) ? e.parameter : {};
    // Honeypot field: ignore automated spam submissions.
    if (p.website) return output({ ok: true });
    const firstName = clean(p.firstName, 40);
    const lastName = clean(p.lastName, 40);
    const phone = clean(p.phone, 20);
    const wilaya = clean(p.wilaya, 80);

    if (firstName.length < 2 || lastName.length < 2 ||
        !/^0[567]\d{8}$/.test(phone) || !wilaya) {
      return output({ ok: false, error: "بيانات غير صالحة" });
    }

    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
      let sheet = ss.getSheetByName(SHEET_NAME);
      if (!sheet) sheet = ss.insertSheet(SHEET_NAME);
      if (sheet.getLastRow() === 0) {
        sheet.appendRow(HEADERS);
        sheet.setFrozenRows(1);
        sheet.getRange(1, 1, 1, HEADERS.length)
          .setFontWeight("bold").setBackground("#171819").setFontColor("#d9bd89");
      }
      sheet.appendRow([new Date(), firstName, lastName, "'" + phone, wilaya]);
      sheet.autoResizeColumns(1, HEADERS.length);
    } finally {
      lock.releaseLock();
    }
    return output({ ok: true });
  } catch (err) {
    console.error(err);
    return output({ ok: false, error: "تعذر حفظ الطلب" });
  }
}

function clean(value, maxLength) {
  return String(value || "").trim().replace(/[<>]/g, "").slice(0, maxLength);
}

function output(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}