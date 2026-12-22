const {authenticate} = require('../lib/auth');
module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control','no-store');
  if (req.method !== 'POST') return res.status(405).json({error:'POST만 허용됩니다.'});
  try {
    if (!await authenticate(req)) return res.status(401).json({error:'로그인이 필요합니다.'});
    const code = String(req.body?.code || '');
    if (!/^\d{10}$/.test(code)) return res.status(400).json({error:'시군구 코드 10자리를 입력하세요.'});
    if (!process.env.DATA_GO_KR_KEY) return res.status(503).json({error:'교수자가 공공데이터 인증키를 설정해야 합니다.'});
    const url = new URL('https://apis.data.go.kr/B554287/resrceInfoInqireService2/getPrvateResrcInfoInqire2');
    url.searchParams.set('ServiceKey',process.env.DATA_GO_KR_KEY);
    url.searchParams.set('jrsdSggCd',code);
    url.searchParams.set('pageNo','1');
    url.searchParams.set('numOfRows','20');
    const upstream = await fetch(url, {signal:AbortSignal.timeout(15000)});
    if (!upstream.ok) return res.status(502).json({error:'공공데이터 서비스 응답 오류입니다.'});
    const xml = await upstream.text();
    if (xml.length > 500000) return res.status(502).json({error:'응답이 너무 큽니다.'});
    return res.status(200).json({xml, source:'https://www.data.go.kr/data/15001839/openapi.do'});
  } catch (_) { return res.status(502).json({error:'공공데이터 연결에 실패했습니다.'}); }
};
