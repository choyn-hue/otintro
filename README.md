# OT-Marble v3

기존 Supabase 로그인, 학생별 기록, 교수자 화면에 공공데이터 팩트체크와 Google Sheets 전송을 추가한 버전입니다.

## 구성

- index.html, ot-integrations.js — 수업 화면과 출처 인용
- api/ — 로그인 토큰 확인 후 실행되는 Vercel 서버 함수
- Code.gs — Google Apps Script 시트 저장 코드
- lib/auth.js — Supabase 로그인 확인

## Vercel 설정

이 폴더 전체를 프로젝트 루트로 배포하세요. 정적 HTML 파일만 올리면 API 기능이 작동하지 않습니다. Vercel Project Settings → Environment Variables에 다음 값을 넣고 재배포하세요.

| 이름 | 값 |
|---|---|
| SUPABASE_URL | 기존 Supabase 프로젝트 URL |
| SUPABASE_PUBLISHABLE_KEY | 기존 publishable 또는 anon 키 |
| DATA_GO_KR_KEY | 공공데이터포털에서 15001839 API 활용신청 후 발급한 일반 인증키의 Decoding 값 |
| SHEETS_WEBHOOK_URL | 아래에서 배포한 Apps Script 웹 앱의 /exec 주소 |
| SHEETS_WEBHOOK_SECRET | 직접 생성한 긴 무작위 비밀값 |

비밀값과 공공데이터 키는 GitHub에 올리지 마세요. 기존 index.html의 Supabase 공개 설정은 같은 프로젝트를 가리켜야 합니다. 기존 데이터 테이블과 RLS를 그대로 사용합니다.

## 공공데이터

공식 API는 한국사회보장정보원 자원정보서비스 현황의 민간자원 정보 조회입니다.
https://www.data.go.kr/data/15001839/openapi.do

활용신청과 키 발급 후 시군구 코드 10자리를 입력하세요. 검색어는 첫 페이지 결과에서 필터링합니다. 보조기기 전용 API는 별도 서비스 사양과 키가 필요해 포함하지 않았습니다. 예시 보기 자료는 가상입니다.

## Google Sheets

1. Google 스프레드시트 → 확장 프로그램 → Apps Script에서 Code.gs 내용을 붙여넣으세요.
2. 프로젝트 설정 → 스크립트 속성에 SHEET_ID(시트 주소의 /d/와 /edit 사이 값), WEBHOOK_SECRET(Vercel의 SHEETS_WEBHOOK_SECRET과 같은 값)을 넣으세요.
3. 배포 → 새 배포 → 웹 앱을 선택하세요. 실행 사용자는 본인, 액세스 권한은 조직 정책이 허용하는 범위에서 모든 사용자로 설정하세요. 웹 앱 URL을 Vercel 환경변수에 저장하세요.
4. Vercel을 재배포하고 시험 계정에서 검증 로그를 제출해 시트의 검증기록 탭을 확인하세요.

검증 로그 저장 후 시트로 전송합니다. 로그인할 때 최근 20건을 다시 전송하며 기록 ID로 중복 저장을 막습니다. 시트에는 이름, 학번, 검증 내용과 출처가 전송되므로 학교의 개인정보 처리 기준과 시트 공유 권한을 확인하세요.

## 확인 범위

실제 공공데이터 키와 Google 웹 앱 주소가 제공되지 않아 외부 서비스 호출은 검증하지 못했습니다. Supabase와 Vercel 설정 후 시험 데이터로 확인하세요.
