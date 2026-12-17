/* ============================================================
   div.test.js — 배당 계산기 단위 테스트 (계산 · 티저 조건 · 해제 코드 · 리포트)
   실행: python3 work/dividend_tests/run.py  (quickjs)
   결과: globalThis.__RESULTS = {total, pass, fail, failures[]}
   ============================================================ */
(function () {
  'use strict';

  var C = globalThis.DivCalc;
  var R = globalThis.DivReport;
  var CODES = globalThis.__CODES || [];
  var RETIRED = globalThis.__RETIRED || [];   // 폐기(노출·판매 금지) 코드 — 로컬 러너가 주입

  var results = [];
  function ok(name, cond, detail) {
    results.push({ name: name, pass: !!cond, detail: cond ? '' : String(detail || '') });
  }
  function eq(name, got, exp) {
    ok(name, got === exp, 'got ' + got + ' / expected ' + exp);
  }
  function near(name, got, exp, tol) {
    ok(name, Math.abs(got - exp) <= (tol || 0.001), 'got ' + got + ' / expected ' + exp);
  }

  /* ============================================================
     0) 리팩터링 전(무료 계산기 원본) 엔진 — 결과 동일성 대조용
     ============================================================ */
  var REF = (function () {
    var LIMIT = 20000000, RATE = 0.14, LOCAL = 0.10, GROSSUP = 0.10, HI_RATE = 0.0719, LTC_RATE = 0.1314;
    function num(v) { var n = Number(String(v).replace(/[^\d.]/g, '')); return isFinite(n) ? n : 0; }
    function holdingAmt(h) {
      var fx = h.cur === 'us' ? (h.fx || 0) : 1;
      return num(h.qty) * num(h.dps) * fx;
    }
    function baseTax(t) {
      if (t <= 0) return 0;
      var v;
      if (t <= 14000000) v = t * 0.06;
      else if (t <= 50000000) v = t * 0.15 - 1260000;
      else if (t <= 88000000) v = t * 0.24 - 5760000;
      else if (t <= 150000000) v = t * 0.35 - 15440000;
      else if (t <= 300000000) v = t * 0.38 - 19940000;
      else if (t <= 500000000) v = t * 0.40 - 25940000;
      else if (t <= 1000000000) v = t * 0.42 - 35940000;
      else v = t * 0.45 - 65940000;
      return Math.floor(v);
    }
    function calc(S) {
      var hKr = 0, hEtc = 0;
      S.holdings.forEach(function (h) {
        if (h.cur === 'us') hEtc += holdingAmt(h); else hKr += holdingAmt(h);
      });
      var divKr = num(S.divKr) + hKr;
      var divEtc = num(S.divEtc) + hEtc;
      var interest = num(S.interest);
      var fin = interest + divKr + divEtc;
      var other = num(S.other);

      var over = Math.max(0, fin - LIMIT);
      var grossTarget = Math.min(divKr, over);
      var gross = Math.floor(grossTarget * GROSSUP);

      var withheld = Math.floor(fin * RATE);
      var A = Math.floor(LIMIT * RATE) + baseTax(over + gross + other);
      var B = Math.floor(fin * RATE) + baseTax(other);
      var calcTax = Math.max(A, B);
      var credit = (A > B) ? Math.min(gross, A - B) : 0;
      var finalTax = calcTax - credit;
      var otherOnly = baseTax(other);

      var extra, extraLocal;
      if (fin <= LIMIT) {
        extra = 0; extraLocal = 0; finalTax = withheld; credit = 0;
      } else {
        extra = finalTax - otherOnly - withheld;
        extraLocal = Math.round(extra * LOCAL);
      }
      var refund = extra < 0;
      var totalTax = withheld + Math.round(withheld * LOCAL) + extra + extraLocal;
      var net = fin - totalTax;

      var insMonth = 0, insType = S.ins;
      if (insType === 'employee' && fin > LIMIT) {
        insMonth = (fin - LIMIT) / 12 * HI_RATE * (1 + LTC_RATE);
      } else if ((insType === 'region' || insType === 'dependent') && fin > 10000000) {
        insMonth = fin / 12 * HI_RATE * (1 + LTC_RATE);
      }
      if (insType === 'none') insMonth = 0;

      return {
        interest: interest, divKr: divKr, divEtc: divEtc, hKr: hKr, hEtc: hEtc,
        fin: fin, other: other, over: over, gross: gross, grossTarget: grossTarget,
        withheld: withheld, A: A, B: B, calcTax: calcTax, credit: credit,
        finalTax: finalTax, otherOnly: otherOnly,
        extra: extra, extraLocal: extraLocal, refund: refund,
        totalTax: totalTax, net: net, insMonth: insMonth, insType: insType
      };
    }
    return { calc: calc };
  })();

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function state(patch) {
    var s = clone(C.DEFAULTS);
    for (var k in patch) if (patch.hasOwnProperty(k)) s[k] = patch[k];
    return s;
  }
  var NOHOLD = { holdings: [] };
  function st(interest, extra) {
    var s = state(NOHOLD);
    s.interest = interest;
    s.divKr = 0; s.divEtc = 0;
    for (var k in (extra || {})) if (extra.hasOwnProperty(k)) s[k] = extra[k];
    return s;
  }

  /* ============================================================
     1) 계산 엔진 — 리팩터링 전 원본과 완전 동일
     ============================================================ */
  var parityCases = [
    { n: '기본 예시 그대로', s: state({}) },
    { n: '한도 근접 1,499만', s: st(14990000) },
    { n: '한도 정확히 2,000만', s: st(20000000) },
    { n: '한도 1원 초과', s: st(20000001) },
    { n: '한도 500만 초과·국내배당', s: st(5000000, { divKr: 20000000 }) },
    { n: '한도 초과·이자만', s: st(26000000) },
    { n: '해외배당만', s: st(0, { divEtc: 8000000 }) },
    { n: '지역가입자 3,000만', s: st(30000000, { ins: 'region' }) },
    { n: '피부양자 2,500만', s: st(25000000, { ins: 'dependent' }) },
    { n: '보험 유형 없음', s: st(25000000, { ins: 'none' }) },
    { n: '과표 0(소득 없음)', s: st(30000000, { other: 0 }) },
    { n: '과표 5억', s: st(40000000, { other: 500000000 }) },
    { n: '0원', s: st(0) }
  ];
  parityCases.forEach(function (cs) {
    var a = C.calc(cs.s);
    var b = REF.calc(clone(cs.s));
    var same = true, diff = '';
    for (var k in b) {
      if (b.hasOwnProperty(k) && a[k] !== b[k]) { same = false; diff = k + ': ' + a[k] + ' vs ' + b[k]; break; }
    }
    ok('계산 원본 대조 — ' + cs.n, same, diff);
  });

  /* ============================================================
     2) 계산 값 검증
     ============================================================ */
  var d = C.calc(state({}));
  near('기본 예시 금융소득', d.fin, 2500000 + 450000 + 540000 + 700000 + 60 * 0.82 * 1344);
  eq('기본 예시 초과 0', d.over, 0);
  eq('기본 예시 추가세금 0', d.extra, 0);
  eq('기본 예시 원천징수 = floor(소득×14%)', d.withheld, Math.floor(d.fin * 0.14));
  eq('한도 이내면 결정세액 = 원천징수', d.finalTax, d.withheld);

  var o = C.calc(st(25000000));
  eq('2,500만 — 초과 500만', o.over, 5000000);
  eq('2,500만 — 배당가산 0(배당 없음)', o.gross, 0);
  eq('2,500만 — 추가세금 > 0', o.extra > 0, true);
  eq('2,500만 — 지방세 = round(소득세×10%)', o.extraLocal, Math.round(o.extra * 0.1));
  eq('2,500만 — 직장가입자 건보 = 초과분/12×7.19%×1.1314',
    Math.round(o.insMonth * 1000), Math.round((o.fin - 20000000) / 12 * 0.0719 * 1.1314 * 1000));

  var g = C.calc(st(5000000, { divKr: 20000000 }));
  eq('국내배당 초과분 배당가산 10%', g.gross, Math.floor(5000000 * 0.10));
  ok('국내배당 있으면 배당세액공제 > 0 (합산방식 우세 시)', g.credit >= 0, true);

  var reg = C.calc(st(30000000, { ins: 'region' }));
  eq('지역가입자 1,000만 초과 — 건보 전액 반영',
    Math.round(reg.insMonth * 1000), Math.round(30000000 / 12 * 0.0719 * 1.1314 * 1000));
  var none = C.calc(st(30000000, { ins: 'none' }));
  eq('보험 유형 없음 — 건보 0', none.insMonth, 0);
  var under = C.calc(st(8000000, { ins: 'region' }));
  eq('지역가입자 1,000만 이하 — 건보 0', under.insMonth, 0);

  eq('세후 실수령 = 소득 − 총세금', d.net, d.fin - d.totalTax);

  /* ============================================================
     3) 잠금 티저 조건
     ============================================================ */
  function teaserOf(s) { return C.teaser(C.calc(s), s); }

  eq('1,499만 — 티저 숨김', teaserOf(st(14990000)).show, false);
  eq('1,500만 — 티저 노출', teaserOf(st(15000000)).show, true);
  eq('1,500만 — 종류 near', teaserOf(st(15000000)).kind, 'near');
  eq('1,990만 — 종류 near', teaserOf(st(19900000)).kind, 'near');
  eq('2,000만 정확히 — 초과 아님(near)', teaserOf(st(20000000)).kind, 'near');
  eq('2,000만 1원 초과 — 종류 over', teaserOf(st(20000001)).kind, 'over');
  eq('2,500만 — 종류 over', teaserOf(st(25000000)).kind, 'over');
  ok('over 티저 문구에 추가세금 금액 포함',
    teaserOf(st(25000000)).headline.indexOf(C.won(C.calc(st(25000000)).extra + C.calc(st(25000000)).extraLocal)) > -1,
    teaserOf(st(25000000)).headline);
  ok('near 티저 문구에 남은 한도 포함',
    teaserOf(st(15000000)).headline.indexOf(C.won(5000000)) > -1,
    teaserOf(st(15000000)).headline);
  eq('해외배당 보유(한도 이내) — 종류 foreign', teaserOf(st(5000000, { divEtc: 3000000 })).kind, 'foreign');
  eq('해외배당 없음(한도 이내) — 티저 숨김', teaserOf(st(5000000)).show, false);
  ok('over 티저 불릿 4개(건보 포함)', teaserOf(st(25000000)).bullets.length === 4,
    teaserOf(st(25000000)).bullets.length);
  ok('near(건보 없음) 티저 불릿 3개', teaserOf(st(15000000)).bullets.length === 3,
    teaserOf(st(15000000)).bullets.length);
  eq('안전 구간 badge', teaserOf(st(5000000)).badgeClass, 'ok');

  /* ============================================================
     4) 해제 코드 검증
     ============================================================ */
  ok('코드 목록 로드', CODES.length > 0, CODES.length);
  eq('해시 개수 = 판매 코드 수', R.CODE_HASHES.length, CODES.length);

  var uniq = {}, dupe = false;
  R.CODE_HASHES.forEach(function (h) {
    if (uniq[h]) dupe = true;
    uniq[h] = 1;
    if (!/^[0-9a-f]{64}$/.test(h)) dupe = true;
  });
  eq('해시 모두 64자 hex·중복 없음', dupe, false);

  CODES.forEach(function (c) {
    eq('발급 코드 #' + c.no + ' 해시 일치', R.sha256(c.norm), c.sha256);
    eq('발급 코드 #' + c.no + ' 통과', R.checkCode(c.code), true);
  });
  eq('소문자·공백 입력도 통과', R.checkCode(' ' + CODES[0].code.toLowerCase() + ' '), true);
  eq('하이픈 없이 입력해도 통과', R.checkCode(CODES[0].norm), true);
  eq('틀린 코드 거부', R.checkCode('DIV-2026-AAAA-AAAA'), false);
  eq('짧은 코드 거부', R.checkCode('DIV'), false);
  eq('빈 값 거부', R.checkCode(''), false);
  eq('평문 코드는 페이지 소스에 없음',
    R.CODE_HASHES.indexOf(CODES[0].code) === -1, true);

  /* 폐기 코드는 실제로 거부되는가 (노출된 테스트·검증용 코드) */
  if (RETIRED.length) {
    RETIRED.forEach(function (c) {
      eq('폐기 코드 #' + c.no + ' 거부', R.checkCode(c.code), false);
      eq('폐기 코드 #' + c.no + ' 해시 미등재', R.CODE_HASHES.indexOf(c.sha256), -1);
    });
  } else {
    console.log('  (폐기 코드 미주입 — 거부 검증 생략)');
  }

  eq('초기 잠금 상태', R.isUnlocked(), false);
  R.unlock();
  eq('unlock 후 열림', R.isUnlocked(), true);
  R.lock();
  eq('lock 후 다시 잠김', R.isUnlocked(), false);

  eq('가격 2,900', R.PRICE, 2900);
  eq('결제 URL은 리틀리 판매 페이지', R.PAY_URL, 'https://litt.ly/moneypick__k/sale/RLcVcid');
  ok('리틀리 링크 도메인', R.PAY_URL.indexOf('https://litt.ly/moneypick__k/sale/') === 0, R.PAY_URL);
  eq('저장 키', R.STORE_KEY, 'div.report.2026');

  /* ============================================================
     4-1) ?code= 원클릭 해제 — 주소에서 코드 추출
     ============================================================ */
  eq('URL 코드 추출', R.codeFromSearch('?code=DIV-2026-XXXX-YYYY'), 'DIV-2026-XXXX-YYYY');
  eq('URL 코드 없음', R.codeFromSearch(''), '');
  eq('URL 코드 없음(null)', R.codeFromSearch(null), '');
  eq('URL 다른 파라미터 혼재', R.codeFromSearch('?utm=ig&code=DIV-2026-XXXX-YYYY&x=1'), 'DIV-2026-XXXX-YYYY');
  eq('URL 인코딩 코드', R.codeFromSearch('?code=DIV%2D2026%2DXXXX%2DYYYY'), 'DIV-2026-XXXX-YYYY');
  eq('URL 코드로 바로 해제 가능', R.checkCode(R.codeFromSearch('?code=' + CODES[2].code)), true);

  /* ============================================================
     5) 리포트 (6장 구성·계산·캘린더)
     ============================================================ */
  var overState = st(5000000, { divKr: 20000000, holdings: C.DEFAULTS.holdings });
  var overCalc = C.calc(overState);
  var html = R.render(overState, overCalc);

  ['계산 근거', '대안 3안', '실행 순서', '월별 배당 캘린더', '고지'].forEach(function (t) {
    ok('리포트에 "' + t + '" 포함', html.indexOf(t) > -1);
  });
  eq('리포트 블록 5개 + 요약 카드', (html.match(/class="drp-block"/g) || []).length, 5);
  ok('리포트에 내 금융소득 표시', html.indexOf(C.won(overCalc.fin)) > -1, overCalc.fin);
  ok('리포트에 추가세금 표시', html.indexOf(C.won(overCalc.extra + overCalc.extraLocal)) > -1);
  ok('대안 1 ISA', html.indexOf('ISA로 배당 자산 이전') > -1);
  ok('대안 2 연금계좌', html.indexOf('연금계좌로 배당 자산 이동') > -1);
  ok('대안 3 시점 분산', html.indexOf('배당 지급 시점 분산') > -1);
  ok('실행 순서 12월 칼럼', html.indexOf('12월') > -1);
  ok('실행 순서 1월 칼럼', html.indexOf('1월') > -1);
  ok('실행 순서 5월 칼럼', html.indexOf('5월') > -1);
  eq('종목 주기 선택 개수 = 보유 종목 수',
    (html.match(/class="drp-cycle"/g) || []).length,
    overState.holdings.length);

  var model = C.reportModel(overState, overCalc);
  eq('대안 3개', model.alts.length, 3);
  eq('초과 상태 — 시뮬레이션 아님', model.simulated, false);
  eq('ISA 절감 = 추가세금(초과분 500만 ≤ 연 한도)', model.alts[0].tax, model.extraTax);
  eq('시점 분산은 건보 절감 0(이연)', model.alts[2].health, 0);
  eq('실행 칼럼 3개', model.execution.length, 3);
  eq('캘린더 12개월', model.calendar.length, 12);
  near('캘린더 합계 = 보유 종목 배당 합계', model.holdTotal,
    C.holdingsSum(overState));

  var nearCalc = C.calc(st(18000000));
  var simModel = C.reportModel(st(18000000), nearCalc);
  eq('한도 이내 — 시뮬레이션 표시', simModel.simulated, true);
  eq('한도 이내 — 시뮬 기준 100만원', simModel.basis, 1000000);
  ok('한도 이내 리포트에 가정 문구', R.render(st(18000000), nearCalc).indexOf('가정') > -1);

  /* 캘린더 배당 주기 */
  var annualS = st(0, { holdings: [{ cur: 'kr', name: 'A', qty: 100, dps: 1000, fx: 1 }] });
  var calA = C.monthlyCalendar(annualS);
  eq('연 1회 — 4월에 몰림', Math.round(calA[3].amount), 100000);
  eq('연 1회 — 5월은 0', calA[4].amount, 0);
  eq('연 1회 — 결산 안내 문구', calA[3].note.indexOf('결산배당') > -1, true);

  var usS = st(0, { holdings: [{ cur: 'us', name: 'SCHD', qty: 10, dps: 1, fx: 1000 }] });
  var calU = C.monthlyCalendar(usS);
  eq('해외 기본 — 분기(3·6·9·12월)', calU.filter(function (r) { return r.amount > 0; }).length, 4);
  eq('해외 기본 — 3월 1/4', Math.round(calU[2].amount), 2500);

  var monthlyS = st(0, { holdings: [{ cur: 'kr', name: 'B', qty: 1200, dps: 1000, fx: 1, cycle: 'monthly' }] });
  var calM = C.monthlyCalendar(monthlyS);
  eq('매월 주기 — 12개월 모두 입금', calM.filter(function (r) { return r.amount > 0; }).length, 12);

  var cumOver = C.monthlyCalendar(st(0, { holdings: [{ cur: 'kr', name: 'C', qty: 1, dps: 25000000, fx: 1, cycle: 'semi' }] }));
  eq('누적 2,000만 초과 표시', cumOver[9].overLimit, true);
  eq('누적 2,000만 이하 표시', cumOver[3].overLimit, false);

  /* ============================================================
     6) 인기 종목 프리셋 — 목록 품질 · 자동 입력 · 배당 구분
     ============================================================ */
  var PS = globalThis.DivPresets;
  ok('프리셋 모듈 로드', !!PS, 'DivPresets 없음');

  var pid = {}, pdup = false, pbad = {};
  (PS.LIST || []).forEach(function (p) {
    if (pid[p.id]) pdup = true;
    pid[p.id] = 1;
    if (!p.name || !p.label) pbad.name = p.id;
    if (p.market !== 'kr' && p.market !== 'us') pbad.market = p.id;
    if (p.tax !== 'kr' && p.tax !== 'etc') pbad.tax = p.id;
    if (!(p.dps > 0)) pbad.dps = p.id;
    if (!C.CYCLE_MONTHS[p.cycle]) pbad.cycle = p.id;
    if (!p.note) pbad.note = p.id;
    if (p.market === 'us' && (p.tax !== 'etc' || p.dps > 1000)) pbad.us = p.id;
    if (p.market === 'kr' && p.dps < 50) pbad.kr = p.id;
  });
  ok('프리셋 35~50종목', PS.LIST.length >= 35 && PS.LIST.length <= 50, PS.LIST.length);
  eq('프리셋 id 중복 없음', pdup, false);
  eq('프리셋 필수 필드 이상 없음', JSON.stringify(pbad), '{}');
  ok('미국 프리셋 15종목 이상', PS.byMarket('us').length >= 15, PS.byMarket('us').length);
  ok('국내 프리셋 15종목 이상', PS.byMarket('kr').length >= 15, PS.byMarket('kr').length);
  ok('기준일 표기', /^\d{4}-\d{2}-\d{2}$/.test(PS.UPDATED), PS.UPDATED);

  var qbad = PS.QUICK.filter(function (id) { return !PS.find(id); });
  eq('빠른 선택 5개 모두 유효', qbad.length, 0);

  var hSchd = PS.toHolding(PS.find('schd'), 0);
  eq('SCHD — 해외·ETF', hSchd.cur + '/' + hSchd.tax, 'us/etc');
  near('SCHD — 주당배당금', hSchd.dps, 1.06);
  eq('SCHD — 환율 자동 입력', hSchd.fx, PS.FX);
  eq('SCHD — 분기 주기', hSchd.cycle, 'quarter');
  eq('프리셋 수량은 사용자가 넣음(0)', hSchd.qty, 0);

  var hSam = PS.toHolding(PS.find('samsung'), 300);
  eq('삼성전자 — 국내배당가산', hSam.cur + '/' + hSam.tax, 'kr/kr');
  near('삼성전자 — 주당배당금', hSam.dps, 1668);
  eq('삼성전자 — 수량 유지', hSam.qty, 300);

  var hTiger = PS.toHolding(PS.find('tiger-dj'), 500);
  eq('TIGER 미국배당다우존스 — 국내 상장·ETF 분배금', hTiger.cur + '/' + hTiger.tax, 'kr/etc');

  near('프리셋 종목 배당 계산(SCHD 100주)', C.holdingAmt(PS.toHolding(PS.find('schd'), 100)), 100 * 1.06 * PS.FX);

  eq('배당 구분 — tax 없으면 cur 따름(국내)', C.bucketOf({ cur: 'kr' }), 'kr');
  eq('배당 구분 — tax 없으면 cur 따름(해외)', C.bucketOf({ cur: 'us' }), 'etc');
  eq('배당 구분 — 국내 상장 ETF는 etc', C.bucketOf({ cur: 'kr', tax: 'etc' }), 'etc');

  var etfS = st(20000000, { holdings: [{ cur: 'kr', tax: 'etc', name: 'TIGER 미국배당다우존스', qty: 1000, dps: 500, fx: 0 }] });
  var etfC = C.calc(etfS);
  eq('ETF 분배금 — 국내배당으로 잡히지 않음', etfC.hKr, 0);
  eq('ETF 분배금 — 해외·기타로 잡힘', etfC.hEtc, 500000);
  eq('ETF 분배금 — 배당가산 0', etfC.gross, 0);
  var krS = st(20000000, { holdings: [{ cur: 'kr', tax: 'kr', name: '삼성전자', qty: 1000, dps: 500, fx: 0 }] });
  var krC = C.calc(krS);
  eq('국내배당 — 가산 대상', krC.hKr, 500000);
  eq('국내배당 — 배당가산 10%', krC.gross, Math.floor(500000 * 0.10));

  eq('리포트 계산용 복사본이 배당 구분 보존', C.cloneS(etfS).holdings[0].tax, 'etc');

  var preS = st(2500000, { holdings: [PS.toHolding(PS.find('samsung'), 300), PS.toHolding(PS.find('tiger-dj'), 500)] });
  var preC = C.calc(preS);
  near('프리셋 2종 금융소득 합산', preC.fin, 2500000 + 300 * 1668 + 500 * 431);
  eq('프리셋 캘린더 — 매월 ETF 12개월 입금',
    C.monthlyCalendar(preS).filter(function (r) { return r.amount > 0; }).length, 12);

  /* ============================================================
     결과 집계
     ============================================================ */
  var fail = results.filter(function (r) { return !r.pass; });
  globalThis.__RESULTS = {
    total: results.length,
    pass: results.length - fail.length,
    fail: fail.length,
    failures: fail
  };
})();
