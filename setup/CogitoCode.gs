// Attach to the private destination spreadsheet via Extensions → Apps Script.
// Run setup() once as the sheet owner. Deploy as Web app, execute as Me, access Anyone.
// Only the web app is public. Keep the spreadsheet and this script restricted.
function setup() {
  const file = SpreadsheetApp.getActiveSpreadsheet();
  if (!file) throw new Error('Open Apps Script from the destination spreadsheet.');
  const sheet = file.getSheetByName('CogitoCode') || file.insertSheet('CogitoCode');
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(['Дата и время', 'Email', 'Запрос']);
    sheet.setFrozenRows(1);
    sheet.setColumnWidths(1, 3, 200);
  }
  PropertiesService.getScriptProperties().setProperty('destination', file.getId());
}

function doPost(e) {
  const reply = ok => ContentService.createTextOutput(JSON.stringify({ok}))
    .setMimeType(ContentService.MimeType.JSON);
  const p = e && e.parameter;
  if (!p || p.website || !['Демо','Партнёрство'].includes(p.source)) return reply(false);
  const email = String(p.email || '').trim().toLowerCase();
  if (email.length > 254 || !/^[a-z0-9_][a-z0-9._%+'-]{0,63}@[a-z0-9-]+(?:[.][a-z0-9-]+)+$/i.test(email)) return reply(false);
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return reply(false);
  try {
    const id = PropertiesService.getScriptProperties().getProperty('destination');
    const sheet = SpreadsheetApp.openById(id).getSheetByName('CogitoCode');
    const last = sheet.getLastRow();
    if (last < 1) return reply(false);
    if (last > 1) {
      const matches = sheet.getRange(2, 2, last - 1, 1).createTextFinder(email)
        .matchEntireCell(true).useRegularExpression(false).findAll();
      if (matches.some(cell => cell.offset(0, 1).getValue() === p.source)) return reply(true);
    }
    sheet.appendRow([new Date(), email, p.source]);
    SpreadsheetApp.flush();
    return reply(true);
  } catch (err) {
    return reply(false);
  } finally {
    lock.releaseLock();
  }
}
