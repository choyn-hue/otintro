// 스크립트 속성에 SHEET_ID와 WEBHOOK_SECRET을 등록하세요.
function doPost(e) {
  const props = PropertiesService.getScriptProperties();
  const reply = ok => ContentService.createTextOutput(JSON.stringify({ok:ok})).setMimeType(ContentService.MimeType.JSON);
  try {
    const data = JSON.parse(e.postData.contents);
    const secret = props.getProperty('WEBHOOK_SECRET');
    if (!secret || data.secret !== secret || !data.id) return reply(false);
    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      const book = SpreadsheetApp.openById(props.getProperty('SHEET_ID'));
      let sheet = book.getSheetByName('검증기록');
      if (!sheet) sheet = book.insertSheet('검증기록');
      if (sheet.getLastRow() === 0) sheet.appendRow(['기록 ID','제출시각','이름','학번','주차','검증 내용','출처','스탬프']);
      if (sheet.getRange(1,1,sheet.getLastRow(),1).createTextFinder(data.id).matchEntireCell(true).findNext()) return reply(true);
      const safe = v => {
        const s = String(v == null ? '' : v).slice(0,10000);
        return /^[=+@\-\t\r]/.test(s) ? "'" + s : s;
      };
      sheet.appendRow([data.id,safe(data.time),safe(data.name),safe(data.studentId),Number(data.week),
        safe(data.note),safe(data.source),Number(data.stamps)]);
      return reply(true);
    } finally { lock.releaseLock(); }
  } catch (err) { return reply(false); }
}
