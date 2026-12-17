# 萬歲曆 · AI 사주 리포트

생년월일시로 **사주팔자(四柱八字)** 를 세우고, 오행·십신·대운·세운을 읽어 한국어 리포트로 풀어 주는 모바일 우선 웹앱입니다.
만세력 계산은 브라우저 안에서 끝나고, AI 풀이는 Vercel 서버리스 함수로 붙습니다. API 키가 없어도 만세력 엔진이 계산값을 직접 조합한 정밀 풀이가 표시됩니다.

- 라이브: https://rhdejrgus95-ai.github.io/ai-saju/
- 만세력 검증 리포트: https://rhdejrgus95-ai.github.io/ai-saju/tests.html — 43개 항목 ALL PASS

---

## 1. 구성

```
index.html          화면 (입력 폼 + 리포트)
style.css           다크 · 샴페인 골드 · 한지 톤 디자인
saju-engine.js      만세력 계산 엔진 (절기 기반 월주, 일진, 오자둔원 시주, 십신, 12운성, 공망, 대운)
readings.js         만세력 엔진 기반 풀이 생성기 (일간·오행·십신·대운·세운 조합)
premium.js          2027 심층 리포트 (₩2,900) — 잠금 카드 티저, 월별·재물·인연·개운 생성, 잠금 해제 코드 검증
app.js              폼 제어 · 리포트 렌더 · AI 호출 · 결과 카드 이미지 저장
vendor/lunar.js     lunar-javascript 1.6.13 (MIT) — 절기/일진 계산
vendor/korean-lunar.js  한국천문연구원(KASI) 음양력 표 1900–2050 (음력↔양력)
api/saju.js         Vercel Serverless Function — Gemini(우선) / OpenAI 풀이 생성
vercel.json         Vercel 설정
tests.html          만세력 정확도 테스트 (라이브에서 바로 확인 가능)
assets/master.jpg        상단 세로 포트레이트 (사주 마스터)
assets/master-avatar.jpg 결과 화면 해설자 원형 프로필
assets/icon-192.png      PWA 아이콘 192
assets/icon-512.png      PWA 아이콘 512
assets/apple-touch-icon.png  iOS 홈 화면 아이콘 180
manifest.webmanifest  홈 화면에 추가(PWA) 매니페스트
```

## 2. 만세력 계산 방식

| 항목 | 방법 |
| --- | --- |
| 연주 | **입춘(立春)** 절입 시각 기준으로 교체 |
| 월주 | 24절기 중 12절(節) 기준 — 입춘·경칩·청명·입하·망종·소서·입추·백로·한로·입동·대설·소한 |
| 일진 | 1900–2100년 음양력 데이터 기반 60갑자 (JDN 산식과 대조 검증) |
| 시주 | 오자둔원법(五鼠遁元法), 12지시 2시간 단위 — 자시 23:00–00:59, 축시 01:00–02:59 … 해시 21:00–22:59 (엔진의 시지 판정과 동일) |
| 음력 입력 | **한국천문연구원(KASI) 음양력 표** 기반 변환 (1900–2050), 윤달 포함 |
| 부가 | 천간·지지 오행, 십신(비겁/식상/재성/관성/인성), 지장간, 12운성, 공망, 납음, 대운수·대운 순역행 |

> 일반 음력 라이브러리는 중국 표준시(UTC+8) 신월 시각으로 달을 나누기 때문에 한국 음력과 드물게 하루 차이가 납니다(1901~2050 중 250일 표본에서 9건). 그래서 음양력 변환은 KASI 표를 따로 내장해 한국 기준으로 맞췄습니다.

> 시간을 모르면 시주를 제외한 **삼주(三柱)** 로 계산하고 화면에 그 사실을 표시합니다.
> 절입 시각은 lunar-javascript의 절기 테이블(중국 표준시 기준)을 사용하므로, **절입 당일 태어난 경우 ±1시간** 경계 오차가 있을 수 있습니다. 일반적인 날짜에는 영향이 없습니다.

### 검증

`tests.html` 이 라이브에서 30여 개 항목을 자동 검사합니다.

- **음력→양력**: 한국천문연구원(KASI) 음양력 데이터를 쓰는 `korean_lunar_calendar` 0.4.0 기대값과 대조 (윤달 포함)
- **일진**: 율리우스적일(JDN) 독립 산식과 대조
- **연주·월주**: 태양 황경(Meeus)으로 절입을 따로 계산해 대조
- **시주**: 오자둔원법 검산
- **구조**: 오행 합계·비율, 대운 구간, 12운성, 공망, 십신 매핑

추가로 개발 중 무작위 표본 검증을 돌렸습니다(스크립트는 엔진과 같은 코드를 그대로 실행).

| 검증 | 표본 | 불일치 |
| --- | --- | --- |
| 연·월·일주 (태양 황경·JDN 독립 산식 대조) | 1901–2049 무작위 400일 | 0 |
| 음력→양력 (KASI 데이터 대조) | 1901–2049 무작위 250일 | 0 |

## 3. 로컬 실행

정적 파일이라 별도 빌드가 없습니다.

```bash
cd ai-saju
python3 -m http.server 8080
# http://localhost:8080
```

API까지 로컬에서 돌리려면:

```bash
npx vercel dev
```

## 4. 배포

### A. GitHub Pages (지금 상태 · 만세력 정밀 분석)

이 앱은 GitHub Pages 사용자 사이트 저장소 **`rhdejrgus95-ai/rhdejrgus95-ai.github.io`** 의 **`ai-saju/` 폴더**로 배포되어 있습니다.

- 주소: https://rhdejrgus95-ai.github.io/ai-saju/
- 빌드: `main` 브랜치 push → GitHub Pages 자동 배포 (`Deploy from a branch` / `main` / `/ (root)`)
- 별도 저장소로 분리하고 싶다면 이 폴더 내용을 새 저장소 루트로 올리고 Pages 를 켜면 됩니다(주소는 `https://<계정>.github.io/<저장소>/`).
- API가 없으므로 상단 배지에 **만세력 정밀 분석**이 뜨고, 엔진 기반 맞춤 풀이가 표시됩니다.

### B. Vercel + Gemini 무료 API 키 (실시간 AI 풀이)

1. **저장소를 Vercel에 연결** — https://vercel.com/new → GitHub → `rhdejrgus95-ai.github.io` Import.
   **Root Directory 를 `ai-saju` 로 지정**하는 것이 핵심입니다(이 폴더가 앱 루트). Framework Preset: **Other** → Deploy.
   그러면 `api/saju.js` 가 자동으로 서버리스 함수(`/api/saju`)가 되고, 주소는 `https://<프로젝트>.vercel.app` 입니다.
   폴더를 따로 떼어 새 저장소로 만들었다면 Root Directory 는 비워 두면 됩니다.
2. **키 넣고 재배포** — https://aistudio.google.com/apikey 에서 Gemini API 키를 무료로 발급 →
   Vercel 프로젝트 → Settings → Environment Variables →
   `GEMINI_API_KEY` = 발급받은 키 (Production/Preview 모두) → Save → Deployments → Redeploy.

끝입니다. 같은 화면에서 상단 배지가 **AI 정밀 분석** 으로 바뀌고 풀이가 실시간 생성본으로 교체됩니다.
OpenAI를 쓰려면 `OPENAI_API_KEY` 를 넣으면 됩니다(키가 둘 다 있으면 Gemini 우선, 실패 시 OpenAI로 폴백).
모델은 `AI_MODEL_GEMINI` / `AI_MODEL_OPENAI` 로 바꿀 수 있습니다(기본 `gemini-2.5-flash`, `gpt-4o-mini`).

## 5. 사주 마스터 이미지 교체

상단 히어로의 세로 포트레이트와 결과 화면의 원형 프로필은 파일만 바꾸면 됩니다.

| 파일 | 용도 | 권장 비율 |
| --- | --- | --- |
| `assets/master.jpg` | 히어로 세로 포트레이트 | 4:5 (예: 864×1080) |
| `assets/master-avatar.jpg` | 결과 리포트 해설자 원형 | 1:1 (예: 520×520) |

이름·소개 문구는 `app.js` 맨 위에서 바꿉니다.

```js
var MASTER = {
  name: '사주 마스터',
  line: '절기와 일진으로 세운 글자를 읽어 드립니다.'
};
```

이미지가 없거나 깨지면 금색 테두리 안에 `命` 문양이 대신 표시됩니다.

## 6. 결과 저장 · 공유

- **결과 카드 저장** — 1080×1620 PNG 를 캔버스로 직접 그려 저장합니다(사주팔자·오행 분포·일간·키워드 포함).
  iPhone·iPad 에서는 카드가 전체 화면으로 뜨면 **이미지를 길게 눌러 ‘사진에 저장’** 을 선택합니다.
  데스크톱에서는 바로 파일로 내려받습니다.
- **요약 복사** — 인연·재물·세운 요약 텍스트를 클립보드로

## 7. 홈 화면에 추가 (PWA)

iPhone Safari 에서 열고 **공유 → 홈 화면에 추가** 를 누르면 앱처럼 실행됩니다(주소창 없는 전체 화면).

- `manifest.webmanifest` — 이름·테마 컬러(`#0C0B09`)·standalone 표시·아이콘 정의
- `assets/apple-touch-icon.png` (180×180) — iOS 홈 화면 아이콘
- `assets/icon-192.png` / `assets/icon-512.png` — 매니페스트 아이콘

아이콘은 `downloads/saju_master_hanbok.png` 의 얼굴을 정사각 크롭해 만들었습니다. 다른 아이콘으로 바꾸려면 같은 이름으로 덮으면 됩니다.

## 8. 잠금 해제 · 원클릭 링크

2027 심층 리포트는 리틀리 구매 후 받은 코드를 모달에 입력하거나, 아래처럼 주소에 코드를 붙여 바로 열 수 있습니다.

- 원클릭: `https://rhdejrgus95-ai.github.io/ai-saju/?code=GONG2900`
- `premium.js` 의 `CODE_HASHES` 에 SHA-256 해시로만 보관 (평문 없음)
- 해제되면 주소창의 `?code=...` 는 `history.replaceState` 로 지워, 그대로 복사·공유해도 코드가 노출되지 않습니다
- 해제 상태는 기기별 `localStorage`(`saju.premium.2027`)에 남고, ‘열림’ 배지를 5번 누르면 초기화됩니다(테스트용)

## 9. 주의

이 리포트는 명리학의 상징 체계를 바탕으로 한 해석이며 미래를 확정하는 예언이 아닙니다. 의료·법률·투자 결정의 근거로 쓰지 마세요.
입력한 생년월일은 서버에 저장되지 않습니다(Vercel API는 계산 결과를 그대로 프롬프트에 넣고 응답만 반환합니다).
