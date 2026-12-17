/* ============================================================
   report.js — ₩3,900 심층 액션 리포트
   - 잠금 해제 코드는 SHA-256 해시로만 보관 (평문은 배포본에 없음)
   - 입력값(연봉·납입액·해외주식 손익·금융소득)에 맞춰 리포트를 즉석 생성
   의존: calc.js (TaxCalc)
   ============================================================ */
(function (global) {
  'use strict';

  var T = global.TaxCalc;

  /* ---------------- 결제·잠금 설정 ---------------- */
  /* 토스 송금 링크 — 계좌번호는 화면에 글자로 찍지 않고 이 링크의 href로만 쓴다. */
  var TOSS_URL = 'supertoss://send?amount=3900&bank=%ED%86%A0%EC%8A%A4%EB%B1%85%ED%81%AC&accountNo=100156173735&origin=qr';
  var PRICE = 3900;
  var STORE_KEY = 'tax.report.2026';

  var CODE_HASHES = [
    '49ae3996a2cf78cad54287db9d07dba5d50862430529e418c8032d715ae7f0f4',
    'b74c86187f4329b32de1c420dd6b4fadcf0ecfd89459122cb8a502eaf9a573cb',
    'c7cb1a3285f9dd1dccd26aa2954cad7b039c5d893016ddd54493a97487688d8d',
    '9f8a0b761f6fa8d4415af9d83b2e263c048e321b405f21f1ce07db39c2c23a40',
    '5ea4cb7d75886e2efd4fd2010545d813f54b44e802409021e9248f870125740c',
    '1866b156fe77126528e6ec41b38552e05173d47ea49604305b215aa256fd997d',
    '74df30da90d169bebb1edf4d8a68e8f5f6ee526981432b4a329b8315f9636232',
    'd2d61812c76739cd806333ba5417e2cb987ffa348fd81c0c0e5bc59a6811c4b9',
    '6323d582a985b08342eba4ca7f1e9ff208b93480b98618784e1a082c0407e392',
    '353284acd1fa5533ad073bfdff61ce7138d8e898b56debea9bc58e9922da5cfd',
    'a9844bed51dcb01b664dd1ae72acd901d5a83f0b2b3258fc8d6a306b7a4afb5d',
    'a38f497934bd5e2099d64ed79da9ea4ee66ca38d03fb94e7ccf3bd236faca056'
  ];

  /* ---------------- SHA-256 (의존성 없는 구현) ---------------- */
  var K256 = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];

  function sha256(text) {
    var bytes = [];
    for (var i = 0; i < text.length; i++) {
      var c = text.charCodeAt(i);
      if (c < 0x80) bytes.push(c);
      else if (c < 0x800) { bytes.push(0xc0 | (c >> 6), 0x80 | (c & 63)); }
      else { bytes.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63)); }
    }
    var bitLen = bytes.length * 8;
    bytes.push(0x80);
    while (bytes.length % 64 !== 56) bytes.push(0);
    var hi = Math.floor(bitLen / 4294967296), lo = bitLen >>> 0;
    bytes.push((hi >>> 24) & 255, (hi >>> 16) & 255, (hi >>> 8) & 255, hi & 255);
    bytes.push((lo >>> 24) & 255, (lo >>> 16) & 255, (lo >>> 8) & 255, lo & 255);

    var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    var w = new Array(64);
    var rotr = function (x, n) { return (x >>> n) | (x << (32 - n)); };

    for (var off = 0; off < bytes.length; off += 64) {
      for (var t = 0; t < 16; t++) {
        w[t] = (bytes[off + t * 4] << 24) | (bytes[off + t * 4 + 1] << 16) |
          (bytes[off + t * 4 + 2] << 8) | bytes[off + t * 4 + 3];
      }
      for (t = 16; t < 64; t++) {
        var s0 = rotr(w[t - 15], 7) ^ rotr(w[t - 15], 18) ^ (w[t - 15] >>> 3);
        var s1 = rotr(w[t - 2], 17) ^ rotr(w[t - 2], 19) ^ (w[t - 2] >>> 10);
        w[t] = (w[t - 16] + s0 + w[t - 7] + s1) | 0;
      }
      var a = H[0], b = H[1], c2 = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (t = 0; t < 64; t++) {
        var S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        var ch = (e & f) ^ (~e & g);
        var t1 = (h + S1 + ch + K256[t] + w[t]) | 0;
        var S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        var mj = (a & b) ^ (a & c2) ^ (b & c2);
        var t2 = (S0 + mj) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0;
        d = c2; c2 = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c2) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    var hex = '';
    for (var k = 0; k < 8; k++) hex += ('00000000' + (H[k] >>> 0).toString(16)).slice(-8);
    return hex;
  }

  function normalizeCode(raw) {
    return String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  }

  function checkCode(raw) {
    var n = normalizeCode(raw);
    if (n.length < 8) return false;
    var h = sha256(n);
    for (var i = 0; i < CODE_HASHES.length; i++) if (CODE_HASHES[i] === h) return true;
    return false;
  }

  function isUnlocked() {
    try { return global.localStorage.getItem(STORE_KEY) === '1'; } catch (e) { return false; }
  }
  function unlock() {
    try { global.localStorage.setItem(STORE_KEY, '1'); } catch (e) { }
    return true;
  }
  function lock() {
    try { global.localStorage.removeItem(STORE_KEY); } catch (e) { }
  }

  /* ---------------- ?code= 원클릭 해제 ----------------
     리틀리·DM으로 받은 링크 예) https://rhdejrgus95-ai.github.io/tax-check/?code=TAX-2026-XXXX-YYYY
     주소의 코드는 해제 직후 지운다(새로고침·공유 시 코드가 남지 않도록). */
  function codeFromSearch(search) {
    var m = /[?&]code=([^&#]*)/.exec(String(search || ''));
    if (!m) return '';
    var raw = m[1].replace(/\+/g, ' ');
    try { return decodeURIComponent(raw); } catch (e) { return raw; }
  }
  function stripCodeFromUrl() {
    try {
      if (!global.history || !global.history.replaceState || !global.location) return;
      var search = global.location.search || '';
      if (!/[?&]code=/i.test(search)) return;
      var kept = search.replace(/^\?/, '').split('&').filter(function (p) { return p && !/^code=/i.test(p); });
      var url = (global.location.pathname || '') + (kept.length ? '?' + kept.join('&') : '') + (global.location.hash || '');
      global.history.replaceState(null, '', url);
    } catch (e) { }
  }

  /* ---------------- 숫자 포맷 ---------------- */
  function won(n) {
    var v = Math.round(Math.max(0, n || 0));
    return v.toLocaleString('ko-KR') + '원';
  }
  function man(n) {
    var v = Math.round((n || 0) / 10000);
    return v.toLocaleString('ko-KR') + '만원';
  }
  function manShort(n) {
    return (n || 0).toLocaleString('ko-KR') + '만원';
  }

  /* ---------------- 날짜 계산 ---------------- */
  var NOW = new Date();
  var YEAR = NOW.getFullYear();
  function lastDayOfYear(y) { return new Date(y, 11, 31); }
  function daysLeft() {
    var end = lastDayOfYear(YEAR);
    var today = new Date(NOW.getFullYear(), NOW.getMonth(), NOW.getDate());
    return Math.max(0, Math.round((end - today) / 86400000));
  }
  function addBusinessDays(date, n) {
    var d = new Date(date.getTime());
    var added = 0;
    while (added < n) {
      d.setDate(d.getDate() + 1);
      if (d.getDay() !== 0 && d.getDay() !== 6) added++;
    }
    return d;
  }
  /* 국내 결제일(T+2)이 12/31 이내가 되는 마지막 매도일 */
  function lastSellDate() {
    var end = lastDayOfYear(YEAR);
    var d = new Date(end.getTime());
    for (var i = 0; i < 10; i++) {
      if (d.getDay() !== 0 && d.getDay() !== 6) {
        if (addBusinessDays(d, 2) <= end) return d;
      }
      d.setDate(d.getDate() - 1);
    }
    return new Date(end.getFullYear(), 11, 24);
  }
  function fmtShort(d) {
    return (d.getMonth() + 1) + '/' + d.getDate() + '(' + '일월화수목금토'[d.getDay()] + ')';
  }
  function fmtDate(d) {
    return (d.getMonth() + 1) + '월 ' + d.getDate() + '일(' + '일월화수목금토'[d.getDay()] + ')';
  }

  /* ---------------- 리포트 본문 ---------------- */
  function render(state, r) {
    var p = r.pension, o = r.overseas, f = r.financial;
    var dday = daysLeft();
    var sellDate = lastSellDate();
    var ratePct = (p.rate * 100).toFixed(1).replace('.0', '');
    var rateNatPct = (p.rateNational * 100).toFixed(0);
    var isLowRate = r.salary <= T.P.SALARY_THRESHOLD;

    var rows = [];
    var order = 1;

    /* -- 실행 순서 -- */
    if (p.additionalBase > 0) {
      var mix = [];
      if (p.planSaving > 0) mix.push('연금저축 <b>' + man(p.planSaving) + '</b>');
      if (p.planIrp > 0) mix.push('IRP <b>' + man(p.planIrp) + '</b>');
      rows.push({
        n: order++,
        task: mix.join(' + ') + ' 납입',
        amount: won(p.additionalCredit),
        due: '12/30까지'
      });
    }
    if (o.hasRoom) {
      rows.push({
        n: order++,
        task: '평가손실 <b>' + man(o.offsettable) + '</b> 매도 → 손익통산',
        amount: won(o.saving),
        due: fmtShort(sellDate)
      });
    }
    if (f.status === 'danger') {
      rows.push({
        n: order++,
        task: '금융소득 <b>' + man(f.overThreshold) + '</b> 초과분 정리 · 분리과세 신청 검토',
        amount: '위험',
        due: '5월 신고'
      });
    }
    if (!rows.length) {
      rows.push({
        n: 1,
        task: '올해는 <b>추가로 챙길 절세분이 없습니다</b> — 내년 1월부터 월 75만원 자동이체 세팅',
        amount: '—',
        due: '1월'
      });
    }

    var rowHtml = rows.map(function (x) {
      return '<tr><td>' + x.n + '</td><td>' + x.task + '</td><td class="gold">' + x.amount + '</td><td>' + x.due + '</td></tr>';
    }).join('');

    /* -- 연금계좌 블록 -- */
    var pensionBody;
    if (p.additionalBase > 0) {
      pensionBody =
        '<p>지금까지 인정된 납입액은 <em>' + man(p.recognized) + '</em>입니다. 남은 한도 <b>' + man(p.remaining) + '</b>을 채우면 세금이 <b>' + won(p.additionalCredit) + '</b> 줄어듭니다'
        + (p.capped ? ' (예상 결정세액 한도까지 반영한 금액)' : '') + '.</p>' +
        '<table class="rp-table"><thead><tr><th>순서</th><th>계좌</th><th>금액</th></tr></thead><tbody>' +
        (p.planSaving > 0 ? '<tr><td>1</td><td><b>연금저축</b><br><span style="color:#8A909C">중도인출이 상대적으로 자유로움</span></td><td class="gold">' + man(p.planSaving) + '</td></tr>' : '') +
        (p.planIrp > 0 ? '<tr><td>' + (p.planSaving > 0 ? 2 : 1) + '</td><td><b>IRP</b><br><span style="color:#8A909C">법정 사유에만 인출 가능 · 단독 900만까지 인정</span></td><td class="gold">' + man(p.planIrp) + '</td></tr>' : '') +
        '</tbody></table>' +
        '<p>' + (p.capped ? '한도를 끝까지 채운다면, 같은 900만원이라도 ' : '같은 900만원이라도 ') + '<b>연금저축 600만 + IRP 300만</b>으로 나눠야 900만원 전액이 공제 대상입니다. 연금저축에만 900만원을 넣으면 600만원까지만 인정돼 <b>' + won(3000000 * p.rate) + '</b>을 그냥 버리게 됩니다.</p>' +
        (p.capped ? '<p class="rp-note">위 금액은 <b>내 세액 여력(' + man(p.additionalBase) + ')</b>까지만 반영했습니다. 한도 900만원을 다 채워도 이만큼만 돌려받으니, ' + man(p.remaining) + '을 다 넣으라는 뜻이 아닙니다.</p>' : '') +
        (p.capped
          ? '<p class="rp-note">주의: 내 예상 결정세액이 ' + won(p.taxLeft) + ' 수준이라, 한도를 다 채워도 세액공제를 전부 받아내지 못합니다. 이번에 넣을 금액은 <b>' + man(p.additionalBase) + '</b>까지만 효과가 있고, 그 이상은 내년으로 넘기거나 다른 공제와 비교해 결정하세요. 홈택스 <b>연말정산 미리보기</b>에서 예상 결정세액을 먼저 확인하는 게 정확합니다.</p>'
          : '') +
        '<p class="rp-note">세액공제 받은 납입액을 5년 안에 연금 외로 인출하면 <b>16.5% 기타소득세</b>로 토해냅니다. 12월 31일 납입도 인정되지만 금융사 마감이 오후에 걸리므로 <b>12월 30일까지</b> 넣는 것이 안전합니다. DC형 회사 부담금·퇴직금 이체분은 공제 대상이 아닙니다.</p>';
    } else if (p.remaining === 0) {
      pensionBody = '<p>올해 연금계좌 한도(<b>' + man(p.recognized) + '</b>)를 모두 채웠습니다. 여기서 더 넣는 돈은 세액공제가 되지 않으니 <b>내년 1월 납입</b>으로 넘기세요. 1월에 넣으면 2027년 공제가 됩니다.</p>' +
        '<p class="rp-note">한도를 채운 900만원은 5년 안에 연금 외로 꺼내면 16.5% 기타소득세로 돌아옵니다. 연금소득은 나중에 낮은 세율로 받는 구조이니, 지금의 공제와 노후 수령 계획을 같이 보세요.</p>';
    } else {
      pensionBody = '<p>낼 세금이 거의 없어(예상 결정세액 <b>' + won(p.taxLeft) + '</b>) 연금계좌에 넣어도 돌려받을 세금이 남아 있지 않습니다. 남은 한도 ' + man(p.remaining) + '을 채워도 실익이 없습니다.</p>' +
        '<p class="rp-note">세액공제는 <b>이미 계산된 세금 안에서만</b> 빠집니다. 저소득이거나 공제가 많은 해에는 한도를 채우는 게 오히려 돈을 묶는 일이 됩니다. 홈택스 <b>연말정산 미리보기</b>에서 예상 결정세액을 먼저 확인하고, 남는 금액은 비상금이나 ISA에 두는 편이 낫습니다. 세액공제를 못 받은 납입금은 금융사에 <b>납입연도 전환</b>을 신청하면 다음 연도 공제로 쓸 수 있습니다.</p>';
    }

    var LIMIT = T.P.PENSION_TOTAL_LIMIT;
    var scenSteps = [];
    [3000000, 6000000, LIMIT].forEach(function (add) {
      var reached = Math.min(p.recognized + add, LIMIT);
      if (reached > p.recognized && scenSteps.indexOf(reached) === -1) scenSteps.push(reached);
    });
    if (!scenSteps.length) scenSteps.push(LIMIT);
    var scenRows = scenSteps.map(function (reached) {
      var added = reached - p.recognized;
      return '<tr><td>' + (added > 0 ? '+' + man(added) : '현재') + '</td><td>' + man(reached) + '</td><td class="gold">' + won(reached * p.rate) + '</td></tr>';
    }).join('');

    /* -- 해외주식 블록 -- */
    var overseasBody;
    if (o.hasRoom) {
      overseasBody =
        '<p>올해 실현이익 <em>' + man(o.gain) + '</em>에서 기본공제 250만원을 빼면 과세표준 <b>' + man(o.taxableNow) + '</b>, 세금은 <b>' + won(o.taxNow) + '</b>입니다. 손실 <b>' + man(o.offsettable) + '</b>을 연내 확정하면 세금이 <b>' + won(o.saving) + '</b> 줄어 <b>' + won(o.taxAfter) + '</b>만 내면 됩니다.</p>' +
        '<ul class="rp-list">' +
        '<li><b>마감:</b> 양도소득은 체결일이 아니라 <b>결제일</b> 기준입니다. 미국 주식은 T+1, 국내 계좌 반영은 통상 T+2라 <b>' + fmtDate(sellDate) + '</b>까지 매도해야 올해로 잡힙니다. 12월 24일은 미국 조기 폐장, 25일은 휴장이라 그 전에 끝내는 게 안전합니다.</li>' +
        '<li><b>재매수:</b> 한국에는 워시세일 규정이 없어 손절 후 다시 사도 손실 공제가 인정됩니다. 다만 증권사 취득가액 방식이 <b>이동평균법</b>(토스·삼성 등)이면 당일 재매수 시 손실 확정 폭이 줄 수 있으니 <b>하루 뒤</b> 재매수하세요. 선입선출법(키움·미래에셋·KB 등)은 오래된 물량부터 팔려 이익이 커질 수 있습니다.</li>' +
        '<li><b>환율:</b> 원화 환산은 결제일 매매기준율입니다. 달러로 손실이어도 환율이 오르면 원화 이익이 잡힐 수 있으니 증권사 <b>양도소득 모의계산</b>의 원화 금액으로 확인하세요.</li>' +
        '<li><b>비용:</b> 왕복 환전·매매 수수료가 절세액(' + won(o.saving) + ')보다 크면 하지 마세요. 손실 확정은 어디까지나 <b>세금 목적</b>이고, 그 종목을 계속 보유하고 싶다는 판단과 분리해서 결정해야 합니다.</li>' +
        '</ul>' +
        (o.leftoverLoss > 0 ? '<p class="rp-note">손실이 이익보다 ' + man(o.leftoverLoss) + ' 많습니다. 이 초과 손실은 <b>이월되지 않아 그대로 사라집니다.</b> 필요한 만큼(' + man(o.offsettable) + ')만 매도하는 편이 낫습니다.</p>' : '');
    } else if (o.gain > 0 && o.belowDeduction) {
      overseasBody =
        '<p>올해 실현이익 <em>' + man(o.gain) + '</em>은 기본공제 250만원 이하라 <b>양도소득세가 0원</b>입니다. 여기서 손실을 확정해도 줄어들 세금이 없습니다.</p>' +
        '<ul class="rp-list"><li>대신 <b>250만원까지는 세금 없이 이익을 실현</b>할 수 있습니다. 아직 안 팔았다면 연내 250만원 선까지 차익 실현을 검토하세요(결제일 기준 ' + fmtDate(sellDate) + '까지).</li>' +
        '<li>손실 종목은 <b>내년 이익과 통산</b>될 수 없습니다(이월공제 없음). 올해 이익이 250만원을 넘길 때만 손절이 의미 있습니다.</li></ul>';
    } else if (o.gain > 0) {
      overseasBody =
        '<p>올해 실현이익 <em>' + man(o.gain) + '</em>에서 기본공제 250만원을 빼면 과세표준 <b>' + man(o.taxableNow) + '</b>, 5월에 낼 세금은 <b>' + won(o.taxNow) + '</b>입니다. 아직 <b>평가손실 종목</b>이 있다면 연내 매도로 이 세금을 줄일 수 있습니다.</p>' +
        '<ul class="rp-list">' +
        '<li><b>지금 할 일:</b> 증권사 앱에서 <b>올해 양도소득금액</b>과 손실 종목의 <b>평가손실 원화 금액</b>을 확인해 입력하세요. 손실을 확정하면 <b>손실액 × 22%</b>만큼 세금이 줄어듭니다.</li>' +
        '<li><b>마감:</b> 양도소득은 체결일이 아니라 <b>결제일</b> 기준입니다. 미국 주식은 T+1, 국내 계좌 반영은 통상 T+2라 <b>' + fmtDate(sellDate) + '</b>까지 매도해야 올해로 잡힙니다. 12월 24일은 미국 조기 폐장, 25일은 휴장입니다.</li>' +
        '<li><b>재매수:</b> 한국에는 워시세일 규정이 없어 손절 후 다시 사도 손실 공제가 인정됩니다. 취득가액 <b>이동평균법</b> 계좌(토스·삼성 등)는 당일 재매수 시 손실 확정 폭이 줄 수 있으니 <b>하루 뒤</b> 재매수하세요.</li>' +
        '<li><b>환율:</b> 원화 환산은 결제일 매매기준율입니다. 달러로 손실이어도 환율이 오르면 원화 이익이 잡힐 수 있으니 <b>양도소득 모의계산</b>의 원화 금액으로 확인하세요.</li>' +
        '</ul>';
    } else {
      overseasBody =
        '<p>올해 실현이익이 없어 <b>손익통산으로 줄일 세금이 없습니다</b>. 대신 내년을 준비할 수 있습니다.</p>' +
        '<ul class="rp-list"><li>내년에 이익이 날 게 확실한 종목이 있다면, 손실 종목을 <b>같은 해에</b> 팔아야 통산됩니다. 해외주식 손실은 <b>이월공제가 없습니다.</b></li>' +
        '<li>대주주가 아닌 <b>국내주식 손실</b>은 해외주식 이익과 통산되지 않습니다. 국내주식은 이익도 비과세라 세금 목적 매매는 의미가 없습니다.</li></ul>';
    }

    /* -- 금융소득 블록 -- */
    var finBody;
    if (f.status === 'danger') {
      finBody =
        '<p>금융소득 <em>' + man(f.income) + '</em>은 종합과세 기준 2,000만원을 <b>' + man(f.overThreshold) + '</b> 넘었습니다. 금융소득 <b>전액</b>이 근로소득과 합산되고, 원천징수된 15.4%를 뺀 차액을 5월에 더 냅니다. 추가 부담 추정 <b>' + won(f.extraTax) + '</b>.</p>' +
        '<ul class="rp-list">' +
        '<li><b>고배당 분리과세 신청(2026년 신설):</b> 배당성향 40% 이상(또는 25% 이상이면서 전년 대비 10% 이상 증가)인 상장사의 배당은 2,000만원을 넘어도 다른 소득과 합산하지 않고 <b>14~30%</b>로 분리과세됩니다. 자동 적용이 아니라 <b>5월 종합소득세 신고 때 신청서</b>를 내야 하고, 대상 기업은 한국거래소 KIND 공시에서 확인합니다.</li>' +
        '<li><b>건보:</b> 직장가입자는 보수 외 소득 2,000만원 초과분에 보험료가 붙습니다(연 약 ' + won(f.healthEmployee) + '). 피부양자라면 합산소득 2,000만원 초과로 <b>자격이 상실</b>돼 재산까지 보험료가 매겨질 수 있습니다.</li>' +
        '<li><b>내년 배치:</b> 배당은 ISA·연금계좌 안에서 받으면 금융소득 합산 대상에서 빠집니다. 배우자 계좌 분산도 방법이지만 증여세·실질과세 기준을 먼저 확인하세요.</li>' +
        '<li><b>이미 받은 배당은 되돌릴 수 없습니다.</b> 12월에 결산배당을 앞두고 있다면 배당락 전 매도로 올해 금융소득을 늘리지 않는 선택지도 있습니다.</li>' +
        '</ul>';
    } else if (f.status === 'caution') {
      finBody =
        '<p>금융소득 <em>' + man(f.income) + '</em>은 종합과세 2,000만원까지 <b>' + man(f.toThreshold) + '</b> 남았습니다. 세금은 15.4% 원천징수로 끝나지만, <b>1,000만원을 넘어 건강보험료</b>가 붙는 구간입니다.</p>' +
        '<ul class="rp-list">' +
        '<li>지역가입자라면 이자·배당 <b>전액</b>이 소득으로 잡혀 연 약 ' + won(f.healthRegional) + '의 보험료가 추가될 수 있습니다(1,000만원 이하면 0원).</li>' +
        '<li>피부양자라면 국민연금 등 다른 소득과 합쳐 <b>2,000만원</b>을 넘지 않아야 자격이 유지됩니다.</li>' +
        '<li>올해 남은 기간에 <b>예금 만기·배당 지급일</b>을 조정하면 1,000만원 아래로 내릴 수 있습니다. 내년 배당은 ISA·연금계좌 안에서 받는 쪽이 유리합니다.</li>' +
        '</ul>';
    } else {
      finBody =
        '<p>금융소득 <em>' + man(f.income) + '</em> — 종합과세(2,000만원)까지 <b>' + man(f.toThreshold) + '</b>, 건강보험 반영(1,000만원)까지 <b>' + man(Math.max(0, T.P.HEALTH_REGION_THRESHOLD - f.income)) + '</b> 여유가 있습니다. 세금·건보 모두 안전한 구간입니다.</p>' +
        '<ul class="rp-list">' +
        '<li>이 구간에서는 <b>세금 때문에 배당을 미룰 이유가 없습니다.</b> 오히려 2,000만원까지는 15.4%로 끝나므로, 절세계좌(ISA·연금)는 <b>더 큰 수익을 낼 자산</b>에 쓰는 게 효율적입니다.</li>' +
        '<li>내년에 배당이 늘어날 계획이라면 지금부터 <b>ISA</b>로 옮겨두세요. ISA 안 배당은 금융소득 합산 대상이 아닙니다.</li>' +
        '</ul>';
    }

    var html =
      '<div class="rp-top">' +
        '<p class="rp-kicker">MY 2026 TAX REPORT</p>' +
        '<h2 class="rp-title">12월 31일까지, 이 순서로 움직이세요</h2>' +
        '<p class="rp-sub">D-' + dday + ' · 총급여 ' + man(r.salary) + ' · 세액공제율 ' + ratePct + '% 기준</p>' +
        '<div class="rp-summary">' +
          '<div><span>연금계좌 남은 한도</span><b>' + man(p.remaining) + '</b></div>' +
          '<div><span>해외주식 통산 가능 손실</span><b>' + man(o.offsettable) + '</b></div>' +
          '<div><span>금융소득</span><b>' + man(f.income) + '</b></div>' +
          '<div><span>이번 달 추가 절세액</span><b>' + won(r.totalSaving) + '</b></div>' +
        '</div>' +
      '</div>' +

      '<div class="rp-block">' +
        '<h3><span class="num">1</span>실행 순서 (금액 · 기한)</h3>' +
        '<table class="rp-table"><thead><tr><th>#</th><th>할 일</th><th>절세액</th><th>기한</th></tr></thead><tbody>' + rowHtml + '</tbody></table>' +
        '<p class="rp-note">순서를 지키는 이유: 연금계좌는 <b>금액이 확정</b>돼 있고 마감만 지키면 되지만, 해외주식 손실 확정은 <b>가격이 움직이는 판단</b>이라 시간이 더 걸립니다. 세금이 가장 큰 항목부터 처리하되, 결제일이 걸린 해외주식은 늦어도 ' + fmtDate(sellDate) + '까지 끝내세요.</p>' +
      '</div>' +

      '<div class="rp-block">' +
        '<h3><span class="num">2</span>연금저축 vs IRP — 얼마씩 넣을까</h3>' +
        pensionBody +
        '<table class="rp-table"><thead><tr><th>추가 납입</th><th>인정액</th><th>예상 세액공제</th></tr></thead><tbody>' + scenRows + '</tbody></table>' +
        '<p class="rp-note">공제율 ' + ratePct + '%는 소득세 ' + rateNatPct + '% + 지방소득세 ' + (p.rateNational * 10).toFixed(1).replace('.0', '') + '%입니다. 총급여 ' + (isLowRate ? '5,500만원 이하 구간이라 공제율이 높습니다. 연말 성과급으로 총급여가 5,500만원을 넘으면 13.2%로 내려가니, 성과급이 확정된 뒤 금액을 정하세요.' : '5,500만원을 넘어 공제율 13.2% 구간입니다. 총급여를 5,500만원 아래로 낮출 수 있는 소득공제가 있다면 그 효과까지 함께 보세요.') + '</p>' +
      '</div>' +

      '<div class="rp-block">' +
        '<h3><span class="num">3</span>해외주식 손익통산 실전</h3>' +
        overseasBody +
      '</div>' +

      '<div class="rp-block">' +
        '<h3><span class="num">4</span>금융소득 2,000만원 관리</h3>' +
        finBody +
      '</div>' +

      '<div class="rp-block">' +
        '<h3><span class="num">5</span>ISA 만기 → 연금계좌 전환 체크리스트</h3>' +
        '<ul class="rp-list">' +
        '<li>ISA 만기 후 <b>60일 이내</b> 연금계좌로 옮기면 전환액의 <b>10%(최대 300만원)</b>을 900만원 한도와 <b>별도로</b> 추가 세액공제 받습니다. 최대 <b>' + won(3000000 * p.rate) + '</b> 추가.</li>' +
        '<li>전환은 <b>만기된 ISA 계좌에서 직접</b> 연금계좌로 이체해야 인정됩니다. 해지 후 현금으로 받아 다시 넣으면 안 됩니다.</li>' +
        '<li>ISA는 의무가입 3년을 채워야 비과세 혜택이 유지됩니다. 중도해지하면 일반 과세로 돌아갑니다.</li>' +
        '<li>올해 만기 ISA가 없다면 내년 계획에 넣어두세요. 이 300만원은 연금저축 600만·IRP 300만과 <b>겹쳐서</b> 쓸 수 있는 드문 여유분입니다.</li>' +
        '</ul>' +
      '</div>' +

      '<div class="rp-block">' +
        '<h3><span class="num">6</span>같이 챙길 연말정산 항목</h3>' +
        '<ul class="rp-list">' +
        '<li><b>월세 세액공제</b> — 무주택 세대주, 총급여 7,000만원 이하: 연 1,000만원까지 15~17%. 12월 월세까지 포함해 <b>계좌이체 증빙</b>을 남기세요.</li>' +
        '<li><b>의료비</b> — 총급여 3% 초과분 15%(난임·미숙아 등은 더 높음). 연말 안경·렌즈 구입(1인 50만원 한도)도 의료비에 들어갑니다.</li>' +
        '<li><b>기부금</b> — 1,000만원 이하 15%, 초과분 30%. 연말 기부는 <b>12월 31일 입금</b> 기준입니다.</li>' +
        '<li><b>신용카드 소득공제</b> — 총급여 25% 초과 사용분. 12월 결제는 <b>매출전표 승인일</b> 기준이라 31일 결제는 내년으로 넘어갈 수 있습니다.</li>' +
        '<li><b>중소기업 취업자 감면</b> — 15~34세 청년 90%(최대 200만원), 5년간. 해당되면 연금계좌 공제보다 먼저 확인하세요.</li>' +
        '</ul>' +
        '<p class="rp-note">세액공제는 <b>낼 세금 한도 안에서만</b> 효과가 있습니다. 위 항목이 많으면 연금계좌 공제로 받아낼 세금이 줄어듭니다. 홈택스 <b>연말정산 미리보기</b>로 예상 결정세액을 먼저 보는 것이 순서입니다.</p>' +
      '</div>' +

      '<div class="rp-block">' +
        '<h3><span class="num">7</span>이건 조심하세요</h3>' +
        '<ul class="rp-list">' +
        '<li class="warn"><b>연금계좌 5년 내 인출</b> — 공제받은 금액과 운용수익에 16.5% 기타소득세. IRP는 법정 사유(무주택 주택구입, 요양, 파산 등)에만 인출됩니다.</li>' +
        '<li class="warn"><b>해외주식 손실 이월 불가</b> — 올해 손실은 올해 이익과만 통산됩니다. 남은 손실은 사라집니다.</li>' +
        '<li class="warn"><b>금융소득 초과</b> — 2,000만원을 1원이라도 넘기면 전액 종합과세로 재계산됩니다. 12월 이자·배당 지급일을 조정할 수 있다면 조정하세요.</li>' +
        '<li><b>납입 마감</b> — 세액공제는 12월 31일 납입분까지지만, 금융사 전산 마감이 이르면 30일에 끝납니다. 여유를 두세요.</li>' +
        '</ul>' +
      '</div>' +

      '<div class="rp-block">' +
        '<h3><span class="num">8</span>계산 근거 (2026년 현행 세법)</h3>' +
        '<ul class="rp-list">' +
        '<li>연금계좌 세액공제: 연금저축 600만원 / 합산 900만원, 총급여 5,500만원 이하 16.5% · 초과 13.2%(지방소득세 포함)</li>' +
        '<li>해외주식 양도소득: 연 250만원 기본공제, 22%(소득세 20% + 지방소득세 2%), 결제일 기준 귀속</li>' +
        '<li>금융소득: 2,000만원 초과 시 종합과세, 원천징수 15.4% / 지역가입자 건보 1,000만원 초과 시 전액 반영</li>' +
        '<li>고배당기업 배당 분리과세: 2026.1.1 이후 지급분, 14~30%(지방세 별도), 신고 시 신청</li>' +
        '</ul>' +
        '<p class="rp-note">표시 금액은 본인 1인 기준 추정치입니다. 부양가족·월세·의료비·기부금 등 다른 공제를 반영하면 실제 환급액은 달라집니다. 최종 판단은 홈택스 연말정산 미리보기와 세무 전문가 상담으로 확인하세요.</p>' +
      '</div>' +

      '<div class="rp-foot">' +
        '<span>머니픽 · 2026 절세 리포트</span>' +
        '<button type="button" id="lockAgain">다시 잠그기</button>' +
      '</div>';

    return html;
  }

  global.TaxReport = {
    PRICE: PRICE,
    TOSS_URL: TOSS_URL,
    STORE_KEY: STORE_KEY,
    checkCode: checkCode,
    codeFromSearch: codeFromSearch,
    stripCodeFromUrl: stripCodeFromUrl,
    isUnlocked: isUnlocked,
    unlock: unlock,
    lock: lock,
    render: render,
    fmt: { won: won, man: man, daysLeft: daysLeft, lastSellDate: lastSellDate, fmtDate: fmtDate }
  };
})(typeof window !== 'undefined' ? window : globalThis);
