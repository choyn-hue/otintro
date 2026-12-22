async function otRequest(path, body) {
  const {data, error} = await cloud.auth.getSession();
  if (error || !data.session) throw Error('로그인이 필요합니다.');
  const r = await fetch(path,{method:'POST',headers:{'Content-Type':'application/json',
    Authorization:'Bearer ' + data.session.access_token},body:JSON.stringify(body)});
  const result = await r.json();
  if (!r.ok) throw Error(result.error || '연결에 실패했습니다.');
  return result;
}
function citeOtSource(text) {
  window.otCitedSource = text;
  const input = document.getElementById('verify-input');
  if (!input.value.includes(text)) input.value += (input.value ? '\n' : '') + '[출처] ' + text;
  switchTab('mission');
  input.focus();
  showToast('검증 로그에 출처를 첨부했습니다.', 'teal');
}
async function searchPublicData(demo) {
  const status=document.getElementById('pd-status'), grid=document.getElementById('pd-results');
  grid.replaceChildren();
  const code=document.getElementById('pd-code').value.trim();
  const keyword=document.getElementById('pd-query').value.trim().toLowerCase();
  let entries=[], source='';
  try {
    if (demo) {
      status.textContent='교육용 가상 예시입니다. 실제 기관 정보로 사용할 수 없습니다.';
      entries=[['시설명: 예시 복지관','서비스: 일상생활 지원','지역: 가상 지역']];
      source='교육용 가상 예시';
    } else {
      if (!/^\d{10}$/.test(code)) throw Error('시군구 코드 10자리를 입력하세요.');
      status.textContent='조회 중…';
      const result=await otRequest('/api/public-data',{code});
      const doc=new DOMParser().parseFromString(result.xml,'application/xml');
      if (doc.querySelector('parsererror')) throw Error('공공데이터 응답 형식을 확인하세요.');
      const resultCode=doc.querySelector('resultCode')?.textContent;
      if (resultCode && !['00','0','0000'].includes(resultCode.trim())) throw Error('공공데이터 인증키 또는 활용 승인 상태를 확인하세요.');
      entries=[...doc.querySelectorAll('item')].map(item=>[...item.children].map(el=>el.tagName+': '+el.textContent.trim()));
      if (!entries.length) {
        const body=doc.querySelector('body');
        if (body && body.children.length && !body.querySelector('totalCount')) entries=[[body.textContent.trim().slice(0,1500)]];
      }
      source=result.source;
      status.textContent='조회 결과 '+entries.length+'건 · 첫 페이지 최대 20건';
    }
    entries=entries.filter(row=>!keyword || row.join(' ').toLowerCase().includes(keyword));
    if (!entries.length) status.textContent+=' · 표시할 결과가 없습니다.';
    for (const row of entries) {
      const card=document.createElement('section');
      card.className='p-4 rounded-2xl bg-[#151a28] border border-slate-800 space-y-3';
      const content=document.createElement('p'); content.className='text-sm whitespace-pre-wrap break-words';
      content.textContent=row.join('\n').slice(0,5000);
      const button=document.createElement('button'); button.className='px-3 py-2 rounded-lg bg-indigo-500 text-slate-950 font-bold';
      button.textContent='검증 로그에 인용';
      button.onclick=()=>citeOtSource(source+' · '+row.join(' / ').slice(0,800));
      card.append(content,button);grid.append(card);
    }
  } catch(e) { status.textContent=e.message; }
}
async function syncSheetNote(id, silent=false) {
  try {
    await writeQueue;
    await otRequest('/api/sheets',{noteId:id});
    if (!silent) showToast('Google Sheets 저장을 확인했습니다.','teal');
    return true;
  } catch(e) {
    if (!silent) showToast('Supabase 기록은 유지됩니다. 시트 전송 실패 또는 미설정입니다.','amber');
    return false;
  }
}
async function retrySheetNotes() {
  if (!cloudReady) return;
  for (const n of (state.notes || []).filter(n=>n.sheetEligible).slice(0,20)) {
    if (!await syncSheetNote(n.id,true)) break;
  }
}
