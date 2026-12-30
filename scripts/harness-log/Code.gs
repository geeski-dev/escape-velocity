/**
 * Limits the script to this one workbook, not every file in the Drive.
 * @OnlyCurrentDoc
 */

/**
 * Receiver for the harness log: one Google workbook for every repo, one tab per repo, one row per event.
 *
 * The hooks in .claude/hooks/ post rows here (log-lib.sh). This file is the copy of record; the running copy
 * is pasted into the workbook's Apps Script editor and deployed as a web app:
 *   Execute as: Me.   Who has access: Anyone.
 * The web app's address is the only secret. Whoever has it can add rows. They cannot read, change or delete any.
 *
 * Body: {"rows": [ {time, repo, branch, where, mode, event, tool, detail, decision, reason, session,
 *                  needs_you, rules_bent}, ... ]}
 * Answer: the text "ok" when every row was written. The hooks keep their rows until they see it.
 */
var COLUMNS = ['time', 'repo', 'branch', 'where', 'mode', 'event', 'tool', 'detail', 'decision', 'reason', 'session',
  'needs_you', 'rules_bent']; // add new columns at the end only: old rows keep their places
var MAX_ROWS = 500;
var MAX_CELL = 2000;

function doPost(e) {
  var body;
  try {
    body = JSON.parse(e.postData.contents);
  } catch (err) {
    return text('bad json');
  }
  var rows = Array.isArray(body) ? body : body && Array.isArray(body.rows) ? body.rows : [body];
  if (rows.length > MAX_ROWS) return text('too many rows');

  var byTab = {};
  rows.forEach(function (row) {
    if (!row || typeof row !== 'object') return;
    var tab = tabName(row.repo);
    (byTab[tab] = byTab[tab] || []).push(COLUMNS.map(function (column) { return cell(row[column]); }));
  });

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var book = SpreadsheetApp.getActiveSpreadsheet();
    Object.keys(byTab).forEach(function (tab) {
      var sheet = book.getSheetByName(tab);
      if (!sheet) {
        sheet = book.insertSheet(tab);
        sheet.setFrozenRows(1);
      }
      // A new tab, or one made before a column was added: write the headers.
      if (sheet.getLastColumn() < COLUMNS.length) {
        sheet.getRange(1, 1, 1, COLUMNS.length).setValues([COLUMNS]).setFontWeight('bold');
      }
      var range = sheet.getRange(sheet.getLastRow() + 1, 1, byTab[tab].length, COLUMNS.length);
      range.setNumberFormat('@'); // plain text, so nothing is read as a number, a date or a formula
      range.setValues(byTab[tab]);
    });
  } finally {
    lock.releaseLock();
  }
  return text('ok');
}

// Opening the address in a browser shows this, which is how to check the deployment.
function doGet() {
  return text('harness log receiver: post rows here');
}

// A tab is named for its repo. Anything else in the name is replaced, so a row cannot pick an odd tab.
function tabName(repo) {
  var name = String(repo || '').replace(/[^A-Za-z0-9._-]/g, '-').slice(0, 60);
  return name || 'unknown';
}

// Every value is stored as text. A value that starts like a formula gets a leading apostrophe, which Sheets
// reads as "this is text", so a row can never run as a formula.
function cell(value) {
  var s = value === undefined || value === null ? '' : String(value);
  s = s.replace(/[\r\n\t]+/g, ' ').slice(0, MAX_CELL);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function text(s) {
  return ContentService.createTextOutput(s).setMimeType(ContentService.MimeType.TEXT);
}
