/*
  Climate Connections survey → Google Sheet
  A standalone Apps Script project (script.google.com) that writes to the Sheet below.
  survey.js sends the answers so far after every tap, with the same responseId,
  so each player gets one row that fills in as they go.
*/
const SPREADSHEET_ID = '1SDzvikOU_GmV2r8kh-Vfc_U_z1ou_UToi6fbyou8z-I'; // "Climate Connections survey"
const SHEET_NAME = 'Responses';
const COLUMNS = ['responseId', 'puzzle', 'playAgain', 'chipIn', 'email', 'dismissedAt'];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const data = JSON.parse(e.postData.contents);
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
    if (sheet.getLastRow() === 0) sheet.appendRow(['updated'].concat(COLUMNS));

    const row = [new Date()].concat(COLUMNS.map(function (k) { return clean(data[k]); }));

    // Same player tapping again: update their row instead of adding a new one
    const last = sheet.getLastRow();
    const ids = last > 1 ? sheet.getRange(2, 2, last - 1, 1).getValues().map(function (r) { return r[0]; }) : [];
    const i = data.responseId ? ids.indexOf(data.responseId) : -1;
    if (i >= 0) sheet.getRange(i + 2, 1, 1, row.length).setValues([row]);
    else sheet.appendRow(row);

    return ContentService.createTextOutput('ok');
  } finally {
    lock.releaseLock();
  }
}

// Plain text only: stop typed values like "=HYPERLINK(...)" running as formulas
function clean(v) {
  if (v == null) return '';
  const s = String(v).slice(0, 200);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}
