/* ============================================================
   report_div.js — ₩2,900 「배당 2,000만 리셋 리포트」
   - 잠금 해제 코드는 SHA-256 해시로만 보관 (평문은 배포본에 없음)
   - 6장: 요약 3줄 → 계산 근거 → 대안 3안 → 실행 순서표 → 월별 배당 캘린더 → 고지
   의존: calc_div.js (DivCalc)
   ============================================================ */
(function (global) {
  'use strict';

  var C = global.DivCalc;

  /* ---------------- 결제·잠금 설정 ---------------- */
  /* 토스 송금 링크 — 계좌번호는 화면에 글자로 찍지 않고 이 링크의 href로만 쓴다. */
  var TOSS_URL = 'supertoss://send?amount=2900&bank=%ED%86%A0%EC%8A%A4%EB%B1%85%ED%81%AC&accountNo=100156173735&origin=qr';
  var PRICE = 2900;
  var STORE_KEY = 'div.report.2026';

  var CODE_HASHES = [
    'bdfb12cfb777197cccf9b37ce49d732d4fef3828c0ea32a098ba30e81dc86fa5',
    '57c5d0da94ba0a06442626c6a1391632dad3db9af68704cba4bfdcdb10547ec7',
    'ab12433e44854b82609a227468897503f2bfc76ce293f0d0af7f0262cc9eb118',
    'da5365bd0323dd0e7bd94467fc04dbd8bf87ad97887819680473cb2edae6e0e2',
    '7cb0c6d1235c479102fcd0c8b6115a371ca0f0e0e545a692989d3b9fa36236e5',
    '96337f9b4a537798cd8f570fb846943cc1805b89dedad3c9b063b6f941ec522e',
    'ca538c60157386f8ec0fc28473673a9846c9d61e161d03c3c89a9bbffa261abe',
    'f1938d70821128c4444cab06c532c7461092c7822ba16af7543f3b8f81bfbcde',
    'cc40bad09ed75a949363fd847c2f8f457f8596d8f09d5db0c8b3a25252968cbe',
    'd8e98dfa18c0b380b297ff739d106b6448808e7bce703b1209fb1cad6735c75d',
    'dcb976d97f09a0d30cdb300d0fec8c9162791ec18bcd8cd22e2f4cbd8ded9508',
    '0a97dc4873089671afb362d4e3c753d13396aa6f81729e8f6466eb414a9a2c46'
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
     판매 메시지 링크 예) https://rhdejrgus95-ai.github.io/dividend/?code=DIV-2026-XXXX-XXXX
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

  /* ---------------- 리포트 전용 스타일 ---------------- */
  var CSS = [
    '.drp{margin:14px 0 6px}',
    '.drp-card{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:18px}',
    '.drp-kicker{font-size:10.5px;letter-spacing:0.16em;color:var(--gold);font-weight:800;margin:0 0 6px}',
    '.drp-title{font-size:20px;font-weight:800;margin:0 0 4px;letter-spacing:-0.02em}',
    '.drp-sub{font-size:12px;color:var(--gray2);margin:0 0 14px}',
    '.drp-sum{display:flex;flex-wrap:wrap;gap:8px}',
    '.drp-sum>div{flex:1 1 calc(50% - 8px);min-width:130px;background:#101114;border:1px solid var(--line);border-radius:12px;padding:10px 12px}',
    '.drp-sum span{display:block;font-size:11px;color:var(--gray2);margin-bottom:2px}',
    '.drp-sum b{font-size:16px;font-weight:800;font-variant-numeric:tabular-nums}',
    '.drp-three{margin:14px 0 0;padding:0 0 0 18px;font-size:12.5px;line-height:1.65;color:var(--gray)}',
    '.drp-three li{margin-bottom:5px}',
    '.drp-three b{color:var(--white)}',
    '.drp-block{margin-top:12px;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:16px}',
    '.drp-block h3{display:flex;align-items:center;gap:8px;font-size:14.5px;font-weight:800;margin:0 0 10px}',
    '.drp-block h3 .num{display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;border-radius:6px;background:var(--gold);color:#141200;font-size:11.5px;font-weight:800;flex:none}',
    '.drp-p{font-size:12.5px;line-height:1.65;color:var(--gray);margin:0 0 10px}',
    '.drp-p b{color:var(--white)}',
    '.drp-p em{font-style:normal;color:var(--gold)}',
    '.drp-tbl{width:100%;border-collapse:collapse;font-size:12px;margin:8px 0 4px}',
    '.drp-tbl th{text-align:left;font-weight:700;color:var(--gray2);font-size:11px;padding:7px 6px;border-bottom:1px solid var(--line2)}',
    '.drp-tbl td{padding:7px 6px;border-bottom:1px solid #23252B;color:var(--gray);vertical-align:top}',
    '.drp-tbl td.n{color:var(--white);font-weight:700;font-variant-numeric:tabular-nums;text-align:right;white-space:nowrap}',
    '.drp-tbl tr:last-child td{border-bottom:0}',
    '.drp-tbl tr.tot td{border-top:1px solid var(--line2);font-weight:800;color:var(--white)}',
    '.drp-tbl tr.tot td.n{color:var(--gold)}',
    '.drp-tbl td.hl{background:#191507}',
    '.drp-alt{border:1px solid var(--line);border-radius:13px;padding:13px;margin-bottom:9px;background:#111215}',
    '.drp-alt.hl{border-color:#5C4A1E;background:#171407}',
    '.drp-alt-top{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px}',
    '.drp-alt-name{font-size:13.5px;font-weight:800;color:var(--white)}',
    '.drp-eff{font-size:10.5px;font-weight:800;padding:3px 8px;border-radius:20px;white-space:nowrap}',
    '.drp-eff.low{color:#7FD08A;background:#152A1B;border:1px solid #2C5436}',
    '.drp-eff.mid{color:#F0B24A;background:#2B2413;border:1px solid #5C4A1E}',
    '.drp-eff.high{color:#FF9B9B;background:var(--red-bg);border:1px solid #6E2C30}',
    '.drp-alt-save{font-size:12px;color:var(--gray2);margin:0 0 8px}',
    '.drp-alt-save b{color:var(--gold);font-size:14px;font-variant-numeric:tabular-nums}',
    '.drp-alt p{font-size:12px;line-height:1.6;color:var(--gray);margin:0 0 8px}',
    '.drp-alt ul{margin:0;padding:0 0 0 14px;font-size:11.5px;line-height:1.6;color:#8A8E96}',
    '.drp-alt li{margin-bottom:3px}',
    '.drp-cols{display:flex;gap:8px;flex-wrap:wrap}',
    '.drp-col{flex:1 1 190px;min-width:0;background:#101114;border:1px solid var(--line);border-radius:12px;padding:11px 12px}',
    '.drp-col h4{margin:0 0 8px;font-size:12.5px;font-weight:800;color:var(--gold)}',
    '.drp-col h4 span{display:block;font-size:10.5px;font-weight:600;color:#7C8088;margin-top:2px}',
    '.drp-col ul{margin:0;padding:0 0 0 13px;font-size:11.5px;line-height:1.6;color:var(--gray)}',
    '.drp-col li{margin-bottom:6px}',
    '.drp-col b{color:var(--white)}',
    '.drp-cycles{display:flex;flex-direction:column;gap:6px;margin:4px 0 12px}',
    '.drp-cyc-row{display:flex;align-items:center;justify-content:space-between;gap:10px;background:#101114;border:1px solid var(--line);border-radius:10px;padding:8px 10px}',
    '.drp-cyc-row .nm{font-size:12.5px;font-weight:700;color:var(--white);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.drp-cyc-row select{background:#0E0F11;border:1px solid var(--line2);color:var(--gray);border-radius:8px;font-size:12px;font-weight:700;padding:6px 8px;font-family:inherit;flex:none}',
    '.drp-foot{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:14px;font-size:11px;color:#6E727C}',
    '.drp-foot button{background:transparent;border:1px solid var(--line2);color:var(--gray2);font-size:11.5px;font-weight:700;padding:8px 12px;border-radius:9px;cursor:pointer;font-family:inherit}',
    '.drp-notice{margin-top:10px;background:#15161A;border:1px solid var(--line);border-radius:11px;padding:11px 12px;font-size:11.5px;line-height:1.6;color:#8A8E96}',
    '.drp-notice b{color:var(--gray)}'
  ].join('');

  function ensureCss() {
    if (typeof document === 'undefined') return;
    if (document.getElementById('drpCss')) return;
    var st = document.createElement('style');
    st.id = 'drpCss';
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  /* ---------------- HTML 조각 ---------------- */
  var W = C.won;

  function summaryLine(c, m) {
    var lines = [];
    if (m.exceeds) {
      lines.push('올해 금융소득 <b>' + W(c.fin) + '</b> — 종합과세 기준을 <b>' + W(c.over) + '</b> 넘었습니다.');
      lines.push(m.extraTax > 0
        ? '5월에 <b>' + W(m.extraTax) + '</b>을 더 냅니다(지방소득세 포함). 넘는 금액이 아니라 전액이 다시 계산된 결과입니다.'
        : '비교과세 덕분에 추가 세금은 <b>0원</b>입니다. 그래도 5월 신고는 해야 합니다.');
    } else {
      lines.push('올해 금융소득 <b>' + W(c.fin) + '</b> — 기준까지 <b>' + W(m.remain) + '</b> 남았습니다.');
      lines.push(m.extraTax > 0
        ? '2,000만원을 <b>' + W(m.basis) + '</b> 넘기면 5월에 <b>' + W(m.extraTax) + '</b>이 추가됩니다.'
        : '지금 구조에서는 5월 추가 세금이 없습니다.');
    }
    if (m.simulated) {
      lines.push(m.insMonth > 0
        ? '지금은 추가 부담이 없지만, 2,000만원을 넘기면 건강보험료도 월 <b>' + W(m.insMonth) + '</b>(연 <b>' + W(m.insYear) + '</b>) 붙습니다.'
        : '건강보험료 추가 부담은 없는 구간입니다.');
    } else {
      lines.push(m.insMonth > 0
        ? '건강보험료는 월 <b>' + W(m.insMonth) + '</b>(연 <b>' + W(m.insYear) + '</b>) 더 붙는 구간입니다.'
        : '건강보험료 추가 부담은 없는 구간입니다.');
    }
    return '<ol class="drp-three">' + lines.map(function (l) { return '<li>' + l + '</li>'; }).join('') + '</ol>';
  }

  function basisBlock(c) {
    var rows = [
      ['금융소득 합계(세전)', W(c.fin)],
      ['2,000만원 초과분', W(c.over)],
      ['배당가산액 (국내배당 × 10%)', W(c.gross)],
      ['① 합산 방식 세액', W(c.A)],
      ['② 14% 비교과세 세액', W(c.B)],
      ['산출세액 (①·② 중 큰 금액)', W(c.calcTax)],
      ['배당세액공제', '-' + W(c.credit)],
      ['결정세액', W(c.finalTax)],
      ['다른 소득만 있을 때의 세금', W(c.otherOnly)],
      ['기납부 원천징수세액(14%)', '-' + W(c.withheld)],
      ['추가 납부 소득세', W(c.extra)],
      ['개인지방소득세(10%)', W(c.extraLocal)]
    ];
    var html = '<table class="drp-tbl"><thead><tr><th>계산 단계</th><th style="text-align:right">금액</th></tr></thead><tbody>';
    html += rows.map(function (r, i) {
      var tot = (i === rows.length - 2 || i === rows.length - 1) ? ' class="tot"' : '';
      return '<tr' + tot + '><td>' + r[0] + '</td><td class="n">' + r[1] + '</td></tr>';
    }).join('');
    html += '</tbody></table>';
    html += '<p class="drp-p">비교과세는 <b>① 합산 방식</b>과 <b>② 14% 분리과세 방식</b>을 각각 계산해 큰 쪽을 고르는 구조입니다. 이번 계산에서는 <b>'
      + (c.A > c.B ? '① 합산 방식' : '② 비교과세') + '</b>이 적용됐습니다'
      + (c.credit > 0 ? ' (배당가산으로 늘어난 금액만큼 배당세액공제 ' + W(c.credit) + '이 차감)' : '') + '.</p>';
    html += '<p class="drp-p">배당가산은 2026년 지급분 기준 <b>10%</b>로, 국내배당에 10%를 더해 과세표준을 만든 뒤 같은 금액을 세액공제로 돌려주는 구조입니다. 2027년 지급분부터는 11%로 올라갑니다. 그래서 <b>배당이 클수록 합산 방식이 불리해지는 구간</b>이 생깁니다.</p>';
    return html;
  }

  function altBlock(m) {
    var html = '';
    if (m.simulated) {
      html += '<p class="drp-p">아직 2,000만원을 넘지 않았습니다. 아래 절감액은 <b>2,000만원을 ' + W(m.basis) + ' 넘긴다고 가정</b>했을 때의 추정치입니다.</p>';
    }
    m.alts.forEach(function (a) {
      var total = a.tax + a.health;
      html += '<div class="drp-alt' + (a.no === 1 ? ' hl' : '') + '">' +
        '<div class="drp-alt-top"><span class="drp-alt-name">' + a.no + '. ' + a.name + '</span>' +
        '<span class="drp-eff ' + a.effortClass + '">난이도 ' + a.effort + '</span></div>' +
        '<p class="drp-alt-save">옮길 수 있는 금액 <b>' + W(a.move) + '</b> · 예상 절감 <b>' + W(total) + '</b>' +
        ' <span style="color:#7C8088">(세금 ' + W(a.tax) + (a.health > 0 ? ' + 건보 ' + W(a.health) : '') + ')</span></p>' +
        '<p>' + a.how + '</p>' +
        '<ul>' + a.caveats.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>' +
        '</div>';
    });
    html += '<p class="drp-p" style="color:#7C8088;margin-bottom:0">세 안은 서로 배타적이지 않습니다. 합계로 더하지 말고, 내 계좌 상황에서 실제로 옮길 수 있는 안부터 고르세요. 절감액은 초과분에 비례해 나눈 <b>추정치</b>입니다.</p>';
    return html;
  }

  function execBlock(m) {
    var html = '<div class="drp-cols">';
    m.execution.forEach(function (col) {
      html += '<div class="drp-col"><h4>' + col.period + '<span>' + col.label + '</span></h4><ul>' +
        col.items.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul></div>';
    });
    return html + '</div>';
  }

  function calBlock(S, m) {
    var html = '';
    (S.holdings || []).forEach(function (h, i) {
      if (!h.name && !C.holdingAmt(h)) return;
      var cyc = C.cycleOf(h);
      var opts = ['annual', 'semi', 'quarter', 'monthly'].map(function (k) {
        return '<option value="' + k + '"' + (k === cyc ? ' selected' : '') + '>' + C.CYCLE_LABEL[k] + '</option>';
      }).join('');
      html += '<div class="drp-cyc-row"><span class="nm">' + String(h.name || '(이름 없음)').replace(/</g, '&lt;') +
        ' · ' + C.won(C.holdingAmt(h)) + '</span>' +
        '<select class="drp-cycle" data-i="' + i + '" aria-label="배당 주기">' + opts + '</select></div>';
    });
    html = '<div class="drp-cycles">' + html + '</div>';

    html += '<table class="drp-tbl"><thead><tr><th>월</th><th style="text-align:right">입금</th><th>종목</th><th style="text-align:right">누적</th></tr></thead><tbody>';
    m.calendar.forEach(function (r) {
      var over = r.overLimit ? ' class="hl"' : '';
      html += '<tr><td' + over + '>' + r.month + '월</td>' +
        '<td class="n">' + (r.amount > 0 ? W(r.amount) : '—') + '</td>' +
        '<td>' + (r.items.length ? r.items.join(' · ') + (r.note ? '<br><span style="color:#6E727C;font-size:10.5px">' + r.note + '</span>' : '') : '<span style="color:#5C6068">—</span>') + '</td>' +
        '<td class="n">' + (r.cum > 0 ? W(r.cum) : '—') + '</td></tr>';
    });
    html += '<tr class="tot"><td>합계</td><td class="n">' + W(m.holdTotal) + '</td><td colspan="2" style="text-align:right;font-size:11px;color:#8A8E96">보유 종목 연간 배당 합계</td></tr>';
    html += '</tbody></table>';
    html += '<p class="drp-p" style="margin-bottom:0">누적이 2,000만원을 넘는 달은 금색으로 표시했습니다. <b>결산배당</b>은 3월 결의 → 4월 입금이라 그 해 소득으로 잡히고, <b>12월에 새로 담은 결산배당 종목</b>은 다음 해 3월 결의라 올해 한도에 들어오지 않습니다. ETF 분배금·중간배당은 지급일·결의일 기준이라 그 해에 그대로 잡힙니다. 실제 지급월은 증권사 배당 일정에서 확인해 위 주기를 맞춰 주세요.</p>';
    return html;
  }

  function render(S, c) {
    ensureCss();
    var m = C.reportModel(S, c);
    var html =
      '<div class="drp-card drp">' +
        '<p class="drp-kicker">DIVIDEND RESET REPORT · 2026</p>' +
        '<h2 class="drp-title">배당 2,000만 리셋 리포트</h2>' +
        '<p class="drp-sub">내 숫자로 계산한 2026년 배당·금융소득 정리안 · ' + (m.exceeds ? '2,000만원 초과 상태' : '2,000만원 이내 상태') + '</p>' +
        '<div class="drp-sum">' +
          '<div><span>올해 금융소득</span><b>' + W(c.fin) + '</b></div>' +
          '<div><span>2,000만원 초과</span><b>' + W(c.over) + '</b></div>' +
          '<div><span>5월 추가세금</span><b>' + W(Math.max(0, c.extra + c.extraLocal)) + '</b></div>' +
          '<div><span>건보료 월 부담</span><b>' + W(c.insMonth) + '</b></div>' +
        '</div>' +
        summaryLine(c, m) +
      '</div>' +

      '<div class="drp-block"><h3><span class="num">1</span>계산 근거 — 내 세금이 나온 과정</h3>' +
        basisBlock(c) + '</div>' +

      '<div class="drp-block"><h3><span class="num">2</span>대안 3안 — 무엇을 먼저 바꿀까</h3>' +
        altBlock(m) + '</div>' +

      '<div class="drp-block"><h3><span class="num">3</span>실행 순서 — 12월 · 1월 · 5월</h3>' +
        execBlock(m) + '</div>' +

      '<div class="drp-block"><h3><span class="num">4</span>내 종목 기준 월별 배당 캘린더</h3>' +
        calBlock(S, m) + '</div>' +

      '<div class="drp-block"><h3><span class="num">5</span>고지</h3>' +
        '<div class="drp-notice">본 리포트는 <b>2026년 귀속 소득세법(제14조·제55조·제56조·제62조)과 2026년 건강보험료율</b>을 기준으로 입력값을 계산한 <b>참고용 자료</b>입니다. 소득공제·세액공제·외국납부세액공제·고배당기업 분리과세는 반영하지 않았습니다. <b>세무 자문이 아니며, 특정 금융상품의 매수·이전을 권유하지 않습니다.</b> 계좌 이전·매매 판단과 실제 신고는 본인이 결정하고, 정확한 세액은 홈택스 또는 세무사 상담으로 확인하세요.</div>' +
        '<div class="drp-foot"><span>머니픽 · 배당 리셋 리포트 · ₩2,900</span><button type="button" id="lockAgainDiv">다시 잠그기</button></div>' +
      '</div>';

    return html;
  }

  global.DivReport = {
    PRICE: PRICE,
    TOSS_URL: TOSS_URL,
    STORE_KEY: STORE_KEY,
    CODE_HASHES: CODE_HASHES,
    normalizeCode: normalizeCode,
    sha256: sha256,
    checkCode: checkCode,
    codeFromSearch: codeFromSearch,
    stripCodeFromUrl: stripCodeFromUrl,
    isUnlocked: isUnlocked,
    unlock: unlock,
    lock: lock,
    render: render
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = global.DivReport;

})(typeof window !== 'undefined' ? window : globalThis);
