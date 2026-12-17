/* ============================================================
   lock.test.cjs — 무료 / PRO 잠금 경계 테스트 (배당 2,000만 계산기)
   실행: JSDOM_PATH=<jsdom> node test/lock.test.cjs
   검증: 무료=핵심 결과(합계·종합과세 판정·추가 납부) / 잠금=계산 과정·세후 실수령·건보료·리포트
   ============================================================ */
const fs = require('fs');
const path = require('path');
const { JSDOM } = require(process.env.JSDOM_PATH || '/workspace/work/jsdom_env/node_modules/jsdom');

const DIR = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const htmlSrc = read('index.html');
const html = htmlSrc.replace(/<script[^>]*src=[^>]*><\/script>/g, '');
const scripts = ['calc_div.js', 'report_div.js', 'presets_div.js', 'app_div.js'].map(read);
// index.html 안의 인라인 앱 스크립트는 그대로 살려서 평가한다
const inline = (/<script>([\s\S]*)<\/script>\s*<\/body>/.exec(htmlSrc) || [])[1] || '';

const CODE_OK = process.env.DIV_CODE || '';   // 실제 코드는 공개 파일에 쓰지 않는다(환경변수로 주입)

async function boot(search) {
  const dom = new JSDOM(html, {
    url: 'https://rhdejrgus95-ai.github.io/dividend/' + (search || ''),
    runScripts: 'outside-only',
    pretendToBeVisual: true
  });
  const w = dom.window;
  w.scrollTo = () => {};
  w.confirm = () => false;
  scripts.forEach(s => w.eval(s));
  if (inline) w.eval(inline);
  await new Promise(r => setTimeout(r, 120));
  const d = w.document;
  return {
    w, d,
    click: sel => d.querySelector(sel).dispatchEvent(new w.MouseEvent('click', { bubbles: true })),
    input: (id, v) => { const el = d.getElementById(id); el.value = v; el.dispatchEvent(new w.Event('input', { bubbles: true })); },
    submit: id => d.getElementById(id).dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true })),
    txt: id => (d.getElementById(id).textContent || '').trim(),
    body: () => { const c = d.body.cloneNode(true); Array.prototype.forEach.call(c.querySelectorAll('script,style'), n => n.remove()); return c.textContent; }
  };
}

let pass = 0, fail = 0;
const t = (name, cond, extra) => { if (cond) pass++; else { fail++; console.log('FAIL ' + name, extra === undefined ? '' : extra); } };

(async () => {
  if (!CODE_OK) {
    console.log('DIV_CODE 환경변수가 필요합니다 — 실제 코드 없이 잠금 해제 경로는 검증할 수 없습니다.');
    process.exit(2);
  }

  /* ============ A. 무료 상태 = 핵심 결과만 ============ */
  const a = await boot('');
  t('A 초기 잠금', a.w.DivReport.isUnlocked() === false);
  t('A 무료: 금융소득 합계 표시', /원$/.test(a.txt('finTotal')), a.txt('finTotal'));
  t('A 무료: 종합과세 판정', /한도 이내|한도 임박|2,000만원 초과/.test(a.txt('chip')), a.txt('chip'));
  t('A 무료: 기납부 원천징수 표시', /원$/.test(a.txt('rWithhold')), a.txt('rWithhold'));
  t('A 무료: 5월 추가 납부 표시', /원$/.test(a.txt('rExtra')), a.txt('rExtra'));
  t('A 잠금: 세후 실수령 PRO', a.txt('rNet') === 'PRO', a.txt('rNet'));
  t('A 잠금: 실효세율 PRO', a.txt('rRate') === 'PRO', a.txt('rRate'));
  t('A 잠금: 건보료 PRO', a.txt('rIns') === 'PRO' && a.txt('rInsYear') === 'PRO');
  t('A 잠금: 계산내역 숨김', a.d.getElementById('detailBox').hidden === true);
  t('A 잠금: 계산내역 잠금 패널', a.d.getElementById('detailLock').hidden === false);
  t('A 잠금: 잠금 패널 비우기', a.txt('detailRows') === '');
  t('A 잠금: 티저 노출(안전 구간도)', a.d.getElementById('teaser').hidden === false);
  t('A 잠금: 티저 코드입력', !!a.d.getElementById('teaserCodeInput'));
  t('A 잠금: 리포트 숨김', a.d.getElementById('reportDiv').hidden === true);

  // 2,000만 초과로 만들기
  a.input('inDivKr', '25000000');
  await new Promise(r => setTimeout(r, 120));
  const c = a.w.DivCalc.calc(a.w.DivCalc.DEFAULTS ? Object.assign({}, a.w.DivCalc.DEFAULTS, { divKr: 25000000 }) : null);
  t('A 초과: 종합과세 초과 표시', a.txt('chip') === '2,000만원 초과', a.txt('chip'));
  t('A 초과: 추가 납부액 표시', /원$/.test(a.txt('rExtra')), a.txt('rExtra'));
  t('A 초과: 티저 종류 over', /2,000만원 초과/.test(a.txt('teaserBadge')), a.txt('teaserBadge'));
  t('A 초과: 계산 과정 DOM 미노출', a.body().indexOf('배당가산액') === -1 && a.body().indexOf('비교과세 세액') === -1);
  t('A 잠금 유지', a.w.DivReport.isUnlocked() === false && a.d.getElementById('teaser').hidden === false);

  /* ============ B. 티저 코드 입력 ============ */
  a.input('teaserCodeInput', 'DIV-2026-AAAA-AAAA');
  a.submit('teaserCodeForm');
  t('B 틀린 코드 오류', a.d.getElementById('teaserCodeError').hidden === false);
  t('B 틀린 코드 잠금 유지', a.w.DivReport.isUnlocked() === false);

  a.input('teaserCodeInput', CODE_OK.toLowerCase());
  a.submit('teaserCodeForm');
  await new Promise(r => setTimeout(r, 120));
  t('B 코드 해제', a.w.DivReport.isUnlocked() === true);
  t('B 해제: 세후 실수령 표시', /원$/.test(a.txt('rNet')), a.txt('rNet'));
  t('B 해제: 실효세율 표시', /%$/.test(a.txt('rRate')), a.txt('rRate'));
  t('B 해제: 건보료 표시', /원$/.test(a.txt('rIns')) && a.txt('rIns') !== 'PRO', a.txt('rIns'));
  t('B 해제: 계산내역 복귀', a.d.getElementById('detailBox').hidden === false && a.d.getElementById('detailLock').hidden === true);
  t('B 해제: 계산내역 12행', a.d.querySelectorAll('#detailRows .row').length === 12, a.d.querySelectorAll('#detailRows .row').length);
  t('B 해제: 티저 숨김', a.d.getElementById('teaser').hidden === true);
  t('B 해제: 리포트 5블록', a.d.getElementById('reportDiv').hidden === false && a.d.querySelectorAll('#reportDiv .drp-block').length === 5, a.d.querySelectorAll('#reportDiv .drp-block').length);
  t('B 해제: NaN 없음', !/NaN|undefined/.test(a.txt('reportDiv')));

  // 다시 잠그기
  a.click('#lockAgainDiv');
  await new Promise(r => setTimeout(r, 120));
  t('B 다시 잠금', a.w.DivReport.isUnlocked() === false);
  t('B 다시 잠그면 PRO 복귀', a.txt('rNet') === 'PRO' && a.d.getElementById('detailBox').hidden === true);
  t('B 다시 잠그면 티저 복귀', a.d.getElementById('teaser').hidden === false);

  /* ============ C. ?code= 원클릭 해제 ============ */
  const c1 = await boot('?code=' + CODE_OK);
  t('C URL 코드 해제', c1.w.DivReport.isUnlocked() === true);
  t('C URL 해제: 리포트 열림', c1.d.getElementById('reportDiv').hidden === false);
  t('C 주소창 코드 제거', c1.w.location.search.indexOf('code=') === -1, c1.w.location.search);
  const c2 = await boot('?code=DIV-0000-0000-0000');
  t('C 틀린 URL 코드는 잠금', c2.w.DivReport.isUnlocked() === false);

  /* ============ D. 결제 모달 코드 ============ */
  const e = await boot('');
  t('D 계산내역 잠금버튼 = 리틀리 직링크', /litt\.ly\/moneypick__k\/sale\//.test(e.d.getElementById('openPayDivDetail').getAttribute('href') || ''), e.d.getElementById('openPayDivDetail').getAttribute('href'));
  e.click('#openPayDivHelp');
  t('D 결제·코드 안내 → 모달', e.d.getElementById('payModalDiv').hidden === false);
  e.click('#pmCloseDiv');
  t('D 모달 닫힘', e.d.getElementById('payModalDiv').hidden === true);
  t('D 스티키 CTA = 리틀리 직링크', /litt\.ly\/moneypick__k\/sale\//.test(e.d.getElementById('openPayDivTop').getAttribute('href') || ''), e.d.getElementById('openPayDivTop').getAttribute('href'));
  e.input('pmCodeInputDiv', CODE_OK);
  e.submit('pmCodeFormDiv');
  await new Promise(r => setTimeout(r, 120));
  t('D 모달 코드 해제', e.w.DivReport.isUnlocked() === true);
  t('D 모달 해제 후 리포트', e.d.getElementById('reportDiv').hidden === false);

  console.log('\nLOCK(dividend) PASS ' + pass + ' / FAIL ' + fail);
  if (fail) process.exit(1);
})();
