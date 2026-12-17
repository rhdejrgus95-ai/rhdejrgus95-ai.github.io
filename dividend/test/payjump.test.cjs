/* ============================================================
   payjump.test.cjs — PRO로 잠긴 값 클릭 → 결제 버튼 이동 (배당 2,000만 계산기)
   실행: JSDOM_PATH=<jsdom> node test/payjump.test.cjs
   검증: PRO 잠금 값(세후 실수령·실효세율·건보료·계산 과정)을 누르면
         결제 카드(#teaser)로 부드럽게 스크롤 + 강조,
         잠금 해제 뒤에는 결제 카드가 아니라 열린 리포트로 이동
   ============================================================ */
const fs = require('fs');
const path = require('path');
const { JSDOM } = require(process.env.JSDOM_PATH || '/workspace/work/jsdom_env/node_modules/jsdom');

const DIR = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const htmlSrc = read('index.html');
const html = htmlSrc.replace(/<script[^>]*src=[^>]*><\/script>/g, '');
const scripts = ['calc_div.js', 'report_div.js', 'presets_div.js', 'app_div.js'].map(read);
const inline = (/<script>([\s\S]*)<\/script>\s*<\/body>/.exec(htmlSrc) || [])[1] || '';

async function boot() {
  const dom = new JSDOM(html, {
    url: 'https://rhdejrgus95-ai.github.io/dividend/',
    runScripts: 'outside-only',
    pretendToBeVisual: true
  });
  const w = dom.window;
  const scrolls = [];
  w.scrollTo = (a, b) => { scrolls.push(typeof a === 'object' && a !== null ? Object.assign({}, a) : { top: b }); };
  w.confirm = () => false;
  scripts.forEach(s => w.eval(s));
  if (inline) w.eval(inline);
  await new Promise(r => setTimeout(r, 120));
  const d = w.document;
  return {
    w, d, scrolls,
    click: sel => d.querySelector(sel).dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true })),
    key: (sel, key) => d.querySelector(sel).dispatchEvent(new w.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })),
    input: (id, v) => { const el = d.getElementById(id); el.value = v; el.dispatchEvent(new w.Event('input', { bubbles: true })); },
    txt: id => (d.getElementById(id).textContent || '').trim()
  };
}

let pass = 0, fail = 0;
const t = (name, cond, extra) => { if (cond) pass++; else { fail++; console.log('FAIL ' + name, extra === undefined ? '' : extra); } };

(async () => {
  /* ============ A. 잠금 상태 — PRO → 결제 카드 ============ */
  const a = await boot();

  t('A 초기 잠금', a.w.DivReport.isUnlocked() === false);
  t('A 결제 카드 표시', a.d.getElementById('teaser').hidden === false);
  t('A 세후 실수령 = PRO', a.txt('rNet') === 'PRO', a.txt('rNet'));
  t('A 실효세율 = PRO', a.txt('rRate') === 'PRO', a.txt('rRate'));
  t('A 건보료 = PRO', a.txt('rIns') === 'PRO' && a.txt('rInsYear') === 'PRO', a.txt('rIns') + '/' + a.txt('rInsYear'));
  t('A PRO 잠금 값 = 버튼 역할', a.d.getElementById('rNet').getAttribute('role') === 'button');
  t('A PRO 잠금 값 = 탭 정지', a.d.getElementById('rNet').getAttribute('tabindex') === '0');

  a.click('#rNet');
  t('A PRO 클릭 → 스크롤 1회', a.scrolls.length === 1, a.scrolls.length);
  t('A PRO 클릭 → 부드러운 스크롤', a.scrolls[0] && a.scrolls[0].behavior === 'smooth', JSON.stringify(a.scrolls[0]));
  t('A PRO 클릭 → 스크롤 위치 숫자', a.scrolls[0] && typeof a.scrolls[0].top === 'number' && a.scrolls[0].top >= 0, JSON.stringify(a.scrolls[0]));
  t('A PRO 클릭 → 결제 카드 강조', a.d.getElementById('teaser').classList.contains('pay-flash'));
  t('A PRO 클릭 → 결제 안내 토스트', /결제/.test(a.txt('toastDiv')), a.txt('toastDiv'));

  a.click('#rInsYear');
  t('A 건보료 클릭 → 스크롤', a.scrolls.length === 2, a.scrolls.length);

  a.click('#detailLock .lk-head');
  t('A 계산 과정(PRO) 클릭 → 스크롤', a.scrolls.length === 3, a.scrolls.length);

  a.key('#rRate', 'Enter');
  t('A Enter → 스크롤', a.scrolls.length === 4, a.scrolls.length);
  t('A Enter → 결제 버튼 포커스', a.d.activeElement && a.d.activeElement.id === 'openPayDiv', a.d.activeElement && a.d.activeElement.id);

  t('A 결제 버튼 = 리틀리 직링크', /litt\.ly\/moneypick__k\/sale\//.test(a.d.getElementById('openPayDiv').getAttribute('href') || ''), a.d.getElementById('openPayDiv').getAttribute('href'));
  t('A 계산 과정 결제 버튼 = 리틀리 직링크', /litt\.ly\/moneypick__k\/sale\//.test(a.d.getElementById('openPayDivDetail').getAttribute('href') || ''), a.d.getElementById('openPayDivDetail').getAttribute('href'));

  /* ============ B. 잠금 해제 뒤 — 결제 카드가 아니라 리포트로 ============ */
  a.w.DivReport.unlock();
  a.input('inInterest', '2,600,000');
  await new Promise(r => setTimeout(r, 120));

  t('B 해제 후 리포트 표시', a.d.getElementById('reportDiv').hidden === false);
  t('B 해제 후 결제 카드 숨김', a.d.getElementById('teaser').hidden === true);
  t('B 해제 후 PRO 역할 해제', a.d.getElementById('rNet').getAttribute('role') === null);
  t('B 해제 후 탭 정지 해제', a.d.getElementById('rNet').getAttribute('tabindex') === null);
  t('B 해제 후 금액 표시', /원$/.test(a.txt('rNet')), a.txt('rNet'));

  const before = a.scrolls.length;
  a.d.getElementById('teaser').classList.remove('pay-flash');
  a.click('#rNet');
  t('B 해제 후 클릭 → 스크롤은 리포트로', a.scrolls.length === before + 1, a.scrolls.length - before);
  t('B 해제 후 클릭 → 리포트 강조', a.d.getElementById('reportDiv').classList.contains('pay-flash'));
  t('B 해제 후 클릭 → 결제 카드 강조 없음', a.d.getElementById('teaser').classList.contains('pay-flash') === false);

  console.log('\nPAYJUMP(dividend) PASS ' + pass + ' / FAIL ' + fail);
  process.exit(fail ? 1 : 0);
})();
