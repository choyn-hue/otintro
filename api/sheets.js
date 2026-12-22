const {authenticate} = require('../lib/auth');
module.exports = async function handler(req,res) {
  res.setHeader('Cache-Control','no-store');
  if (req.method !== 'POST') return res.status(405).json({error:'POST만 허용됩니다.'});
  try {
    const auth = await authenticate(req);
    if (!auth) return res.status(401).json({error:'로그인이 필요합니다.'});
    const webhook = process.env.SHEETS_WEBHOOK_URL;
    const secret = process.env.SHEETS_WEBHOOK_SECRET;
    if (!webhook || !secret) return res.status(503).json({error:'시트 연동이 설정되지 않았습니다.'});
    if (!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(webhook))
      return res.status(503).json({error:'웹 앱 주소 설정을 확인하세요.'});
    const id = Number(req.body?.noteId);
    if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({error:'기록 번호가 필요합니다.'});
    const query = new URL(auth.url + '/rest/v1/ot_student_records');
    query.searchParams.set('user_id','eq.' + auth.user.id);
    query.searchParams.set('select','student_name,student_number,progress');
    const recordRes = await fetch(query,{headers:{apikey:auth.key,Authorization:'Bearer ' + auth.token}});
    if (!recordRes.ok) return res.status(502).json({error:'저장된 기록을 확인하지 못했습니다.'});
    const [record] = await recordRes.json();
    const note = record?.progress?.notes?.find(n => n.id === id && n.sheetEligible === true);
    if (!note) return res.status(404).json({error:'전송할 검증 기록을 찾지 못했습니다.'});
    const payload = {secret, id:auth.user.id + ':' + id, name:record.student_name,
      studentId:record.student_number, week:note.week, time:note.time,
      note:note.userNote, source:note.citedSource || '', stamps:record.progress.stamps};
    const sent = await fetch(webhook,{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify(payload),signal:AbortSignal.timeout(20000)});
    if (!sent.ok) return res.status(502).json({error:'시트 전송에 실패했습니다.'});
    const result = await sent.json();
    if (!result.ok) return res.status(502).json({error:'시트에서 저장을 확인하지 못했습니다.'});
    return res.status(200).json({ok:true});
  } catch (_) { return res.status(502).json({error:'시트 연결에 실패했습니다.'}); }
};
