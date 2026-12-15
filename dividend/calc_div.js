/* ============================================================
   calc_div.js — 배당·금융소득종합과세 계산 엔진 (무료 계산기와 동일 로직)
   + 잠금 티저 조건 판정
   + ₩2,900 리셋 리포트용 계산(대안 3안·실행 순서·월별 배당 캘린더)
   의존성 없음. 브라우저에서는 window.DivCalc, 테스트에서는 module.exports.
   ============================================================ */
(function (global) {
  'use strict';

  /* ---------------- 2026년 기준 상수 ---------------- */
  var LIMIT = 20000000;      // 종합과세 기준금액
  var RATE = 0.14;           // 이자·배당 원천징수세율
  var LOCAL = 0.10;          // 개인지방소득세 (소득세의 10%)
  var GROSSUP = 0.10;        // 배당가산율 (2026년 지급분)
  var HI_RATE = 0.0719;      // 2026년 건강보험료율
  var LTC_RATE = 0.1314;     // 장기요양보험료 = 건강보험료의 13.14%

  var DEFAULTS = {
    interest: 2500000,
    divKr: 0,
    divEtc: 0,
    other: 40000000,
    ins: 'employee',
    holdings: [
      { cur: 'kr', tax: 'kr', name: '삼성전자', qty: 300, dps: 1500, fx: 1344 },
      { cur: 'kr', tax: 'kr', name: 'KT&G', qty: 100, dps: 5400, fx: 1344 },
      { cur: 'kr', tax: 'kr', name: '맥쿼리인프라', qty: 1000, dps: 700, fx: 1344 },
      { cur: 'us', tax: 'etc', name: 'SCHD', qty: 60, dps: 0.82, fx: 1344 }
    ]
  };

  /* ---------------- 숫자 유틸 ---------------- */
  function digits(str, dec) {
    var s = String(str == null ? '' : str).replace(/,/g, '');
    s = dec ? s.replace(/[^\d.]/g, '') : s.replace(/[^\d]/g, '');
    if (dec) {
      var parts = s.split('.');
      s = parts.shift() + (parts.length ? '.' + parts.join('').slice(0, 4) : '');
    }
    return s;
  }
  function group(s, dec) {
    if (!s) return '';
    var p = s.split('.');
    var n = p[0] === '' ? '0' : Number(p[0]).toLocaleString('en-US');
    return (dec && p.length > 1) ? n + '.' + p[1] : n;
  }
  function num(v) { var n = Number(String(v).replace(/[^\d.]/g, '')); return isFinite(n) ? n : 0; }
  function won(n) {
    var v = Math.round(n);
    var sign = v < 0 ? '-' : '';
    return sign + Math.abs(v).toLocaleString('ko-KR') + '원';
  }
  function man(n) { return Math.round(n / 10000).toLocaleString('ko-KR'); }

  /* ---------------- 계산 ---------------- */
  function holdingAmt(h) {
    var fx = h.cur === 'us' ? (h.fx || 0) : 1;
    return num(h.qty) * num(h.dps) * fx;
  }
  /* 배당 구분 — 'kr': 국내배당가산 10% 대상 · 'etc': 해외·ETF 분배금
     tax가 없으면 통화 구분(cur)을 그대로 따른다(기존 저장값 호환). */
  function bucketOf(h) {
    if (h.tax === 'kr' || h.tax === 'etc') return h.tax;
    return h.cur === 'us' ? 'etc' : 'kr';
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
    (S.holdings || []).forEach(function (h) {
      if (bucketOf(h) === 'etc') hEtc += holdingAmt(h); else hKr += holdingAmt(h);
    });
    var divKr = num(S.divKr) + hKr;
    var divEtc = num(S.divEtc) + hEtc;
    var interest = num(S.interest);
    var fin = interest + divKr + divEtc;
    var other = num(S.other);

    var over = Math.max(0, fin - LIMIT);
    var grossTarget = Math.min(divKr, over);            // 가산대상 국내배당 중 초과분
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

    /* 건강보험료 */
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

  function holdingsSum(S) {
    return (S.holdings || []).reduce(function (a, h) { return a + holdingAmt(h); }, 0);
  }

  /* ============================================================
     잠금 티저 — 조건별 후킹 문구
     우선순위: 2,000만 초과 → 1,500만 이상(한도 임박) → 해외배당 보유
     ============================================================ */
  var NEAR = 15000000;

  function teaser(c, S) {
    var remain = Math.max(0, LIMIT - c.fin);
    var extraTax = Math.max(0, c.extra + c.extraLocal);
    var bullets = [
      '5월에 낼 세금 vs 지금 바꿨을 때 대안 3안 비교',
      'ISA → 연금 → 일반, 계좌 배치 순서표',
      '내 종목 기준 월별 배당 캘린더'
    ];
    if (c.insMonth > 0) {
      bullets.push('건보료 월 ' + won(c.insMonth) + ' 부담을 줄이는 배치');
    }

    if (c.fin > LIMIT) {
      var headline = extraTax > 0
        ? '올해 <b>' + won(c.over) + '</b> 초과 → 5월에 <b>' + won(extraTax) + '</b> 더 냅니다.'
        : '2,000만원을 <b>' + won(c.over) + '</b> 넘었지만, 비교과세로 추가세금은 0원입니다.';
      return {
        show: true,
        kind: 'over',
        badge: '2,000만원 초과',
        badgeClass: 'over',
        headline: headline,
        sub: '넘는 금액만이 아니라 금융소득 <b>전액</b>이 다른 소득과 다시 합산됩니다. 지금 바꿀 수 있는 건 내년 배치입니다.',
        bullets: bullets
      };
    }
    if (c.fin >= NEAR) {
      return {
        show: true,
        kind: 'near',
        badge: '한도 임박',
        badgeClass: 'warn',
        headline: '2,000만원까지 <b>' + won(remain) + '</b> 남았습니다.',
        sub: '배당 한 종목만 더 담아도 넘어갑니다. 넘는 순간 15.4%로 끝나던 세금이 종합과세로 다시 계산됩니다.',
        bullets: bullets
      };
    }
    if (c.divEtc > 0) {
      return {
        show: true,
        kind: 'foreign',
        badge: '해외배당',
        badgeClass: 'warn',
        headline: '해외배당 <b>' + won(c.divEtc) + '</b> — 원천징수로 끝나지 않습니다.',
        sub: '2,000만원 이하라도 5월 종합소득세 신고 대상입니다. 어느 계좌에 담아 받았는지에 따라 결과가 달라집니다.',
        bullets: bullets
      };
    }
    return {
      show: false,
      kind: 'safe',
      badge: '한도 이내',
      badgeClass: 'ok',
      headline: '',
      sub: '',
      bullets: []
    };
  }

  /* ============================================================
     리포트 계산
     ============================================================ */
  var ISA_LIMIT = 20000000;      // ISA 연 납입한도
  var PENSION_PAY_LIMIT = 18000000; // 연금저축 연 납입한도(IRP 별도)
  var SIM_OVER = 1000000;        // 한도 이내일 때 시뮬레이션 초과액(100만원)

  function cloneS(S) {
    return {
      interest: num(S.interest), divKr: num(S.divKr), divEtc: num(S.divEtc),
      other: num(S.other), ins: S.ins,
      holdings: (S.holdings || []).map(function (h) {
        return { cur: h.cur, tax: h.tax, name: h.name, qty: num(h.qty), dps: num(h.dps), fx: num(h.fx), cycle: h.cycle };
      })
    };
  }
  function withAddedDiv(S, add) {
    var s = cloneS(S);
    s.divKr = s.divKr + add;
    return s;
  }

  var CYCLE_LABEL = { annual: '연 1회(결산)', semi: '반기', quarter: '분기', monthly: '매월' };
  var CYCLE_MONTHS = {
    annual: [4],
    semi: [4, 10],
    quarter: [3, 6, 9, 12],
    monthly: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
  };
  function cycleOf(h) {
    if (h.cycle && CYCLE_MONTHS[h.cycle]) return h.cycle;
    return h.cur === 'us' ? 'quarter' : 'annual';
  }

  function monthlyCalendar(S) {
    var rows = [];
    for (var m = 1; m <= 12; m++) rows.push({ month: m, amount: 0, items: [], note: '' });
    var hasAnnual = false;
    (S.holdings || []).forEach(function (h) {
      var cyc = cycleOf(h);
      if (cyc === 'annual') hasAnnual = true;
      var months = CYCLE_MONTHS[cyc];
      var amt = holdingAmt(h) / months.length;
      months.forEach(function (m) {
        var r = rows[m - 1];
        r.amount += amt;
        if (h.name) r.items.push(h.name);
      });
    });
    rows.forEach(function (r) {
      if (r.month === 4 && hasAnnual) r.note = '결산배당 · 3월 결의분 → 2026년 귀속';
      else if (r.month === 3) r.note = '분기 결의 · 지급';
      else if (r.month === 6 || r.month === 9 || r.month === 12) r.note = '분기 · 지급일 기준';
    });
    var cum = 0;
    rows.forEach(function (r) {
      cum += r.amount;
      r.cum = cum;
      r.overLimit = cum > LIMIT;
    });
    return rows;
  }

  function alternatives(S, c, basis, extraTax, insYear) {
    var b = Math.max(0, basis);
    function share(m) { return b > 0 ? m / b : 0; }
    var isaMove = Math.min(b, ISA_LIMIT);
    var penMove = Math.min(b, PENSION_PAY_LIMIT);
    var out = [];

    out.push({
      no: 1, key: 'isa', name: 'ISA로 배당 자산 이전', move: isaMove,
      tax: Math.round(extraTax * share(isaMove)),
      health: Math.round(insYear * share(isaMove)),
      effort: '중간', effortClass: 'mid',
      how: '배당주·배당 ETF를 ISA 계좌 안에서 보유하면 배당이 금융소득 합산에서 빠집니다. 5월 신고 대상에서도 빠집니다.',
      caveats: [
        '연 납입한도 2,000만원(총 1억원) · 의무가입 3년',
        'ISA 비과세 한도 200만원(서민형 400만원), 넘는 수익은 9.9% 분리과세',
        '매도 후 이전이라 양도차익·거래비용이 먼저 발생합니다'
      ]
    });
    out.push({
      no: 2, key: 'pension', name: '연금계좌로 배당 자산 이동', move: penMove,
      tax: Math.round(extraTax * share(penMove)),
      health: Math.round(insYear * share(penMove)),
      effort: '높음', effortClass: 'high',
      how: '연금저축·IRP 안에서 받는 배당은 과세이연되고 금융소득 합산에서 빠집니다. 배당을 다시 배당주에 굴리는 사람에게 효과가 큽니다.',
      caveats: [
        '연금저축 연 납입한도 1,800만원(IRP 별도) · 납입액은 세액공제 한도 900만원과 별개',
        '55세 전 인출 시 16.5% 기타소득세, IRP는 법정 사유에만 인출',
        '개별주 매수 불가 — ETF·펀드로만 담을 수 있습니다'
      ]
    });
    out.push({
      no: 3, key: 'timing', name: '배당 지급 시점 분산', move: b,
      tax: extraTax,
      health: 0,
      effort: '낮음', effortClass: 'low',
      how: '결산배당의 소득 귀속은 잉여금처분 결의일(3월 주총)입니다. 12월에 담은 종목의 배당은 다음 해 3월 결의라 올해 한도에 잡히지 않습니다.',
      caveats: [
        '이번 해만 유효 — 내년에 같은 초과가 반복되면 다시 발생합니다',
        '중간·분기배당과 ETF 분배금은 결의일·지급일 기준이라 올해 그대로 잡힙니다',
        '건보료는 귀속 연도 기준이라 내년 11월분부터 다시 붙습니다(절감이 아니라 이연)',
        '배당락 전 매수는 주가 변동 위험이 있습니다'
      ]
    });
    return out;
  }

  function execution(S, c, m) {
    var dec = [], jan = [], may = [];
    var extraTax = m.extraTax;

    if (c.insMonth > 0) {
      dec.push('건보료 월 <b>' + won(c.insMonth) + '</b> — 올해 소득이 내년 11월분부터 반영됩니다. 지금 줄일 수 있는 건 12월에 확정되는 소득뿐입니다.');
    }
    dec.push('금융소득 <b>' + won(c.fin) + '</b> 확정 — 증권사 앱의 <b>연간 금융소득 조회</b>로 이자·배당 합계를 다시 확인하세요.');
    dec.push('12월 결산배당은 <b>내년 3월 결의 → 내년 귀속</b>입니다. 올해 한도에 넣으려면 이미 지난 3월 결의분이어야 합니다.');
    if (m.exceeds) {
      dec.push('연말 배당락 전 매도로 올해 초과분을 더 늘리지 않는 선택지도 있습니다. 다만 팔면 배당도 못 받습니다.');
    } else {
      dec.push('아직 한도 안이지만, 남은 <b>' + won(Math.max(0, LIMIT - c.fin)) + '</b>을 넘길 배당이 12월에 들어오는지 확인하세요.');
    }

    jan.push('ISA <b>' + (m.exceeds ? '이전 시작' : '납입 시작') + '</b> — 올해 배당이 한도를 넘겼다면 1월에 옮겨 두는 것이 가장 빠릅니다(연 2,000만원).');
    jan.push('연금저축·IRP 배분 — 세액공제 900만원(연금저축 600 + IRP 300)과 별개로, 배당 자산은 ETF로 담을 수 있습니다.');
    jan.push('보유 종목 <b>배당 지급월</b>을 증권사 배당 일정에서 확인해 리포트 캘린더에 반영하세요.');

    may.push('종합소득세 신고 — ' + (m.exceeds
      ? '금융소득이 2,000만원을 넘어 <b>신고 대상</b>입니다. 추가 납부 추정 <b>' + won(extraTax) + '</b>.'
      : '올해는 2,000만원 이하지만 해외배당이 있으면 <b>신고 대상</b>입니다.'));
    may.push('고배당기업 배당 <b>분리과세(14~30%)</b> 신청 검토 — 자동 적용이 아니라 신고할 때 신청해야 합니다.');
    may.push('건강보험료 정산 확인 — 11월 고지서에서 보수 외 소득 반영액을 확인하세요.');

    return [
      { period: '12월', label: '올해 안에', items: dec },
      { period: '1월', label: '새해 첫 달', items: jan },
      { period: '5월', label: '신고 전에', items: may }
    ];
  }

  function reportModel(S, c) {
    var exceeds = c.fin > LIMIT;
    /* 한도 이내일 때는 '한도를 SIM_OVER만큼 넘겼다면'을 기준으로 시뮬레이션한다 */
    var simAdd = Math.max(SIM_OVER, Math.ceil(LIMIT - c.fin) + SIM_OVER);
    var basisCalc = exceeds ? c : calc(withAddedDiv(S, simAdd));
    var basis = exceeds ? c.over : Math.max(0, basisCalc.fin - LIMIT);
    var extraTax = Math.max(0, basisCalc.extra + basisCalc.extraLocal);
    var insYear = Math.round(basisCalc.insMonth * 12);
    var model = {
      exceeds: exceeds,
      simulated: !exceeds,
      basis: basis,
      extraTax: extraTax,
      insMonth: basisCalc.insMonth,
      insYear: insYear,
      remain: Math.max(0, LIMIT - c.fin)
    };
    model.alts = alternatives(S, c, basis, extraTax, insYear);
    model.execution = execution(S, c, model);
    model.calendar = monthlyCalendar(S);
    model.holdTotal = holdingsSum(S);
    return model;
  }

  var API = {
    LIMIT: LIMIT, RATE: RATE, LOCAL: LOCAL, GROSSUP: GROSSUP,
    HI_RATE: HI_RATE, LTC_RATE: LTC_RATE, DEFAULTS: DEFAULTS,
    NEAR: NEAR, ISA_LIMIT: ISA_LIMIT, PENSION_PAY_LIMIT: PENSION_PAY_LIMIT, SIM_OVER: SIM_OVER,
    CYCLE_LABEL: CYCLE_LABEL, CYCLE_MONTHS: CYCLE_MONTHS,
    digits: digits, group: group, num: num, won: won, man: man,
    holdingAmt: holdingAmt, bucketOf: bucketOf, holdingsSum: holdingsSum, baseTax: baseTax, calc: calc, cloneS: cloneS,
    teaser: teaser, cycleOf: cycleOf, monthlyCalendar: monthlyCalendar,
    alternatives: alternatives, execution: execution, reportModel: reportModel
  };

  global.DivCalc = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;

})(typeof window !== 'undefined' ? window : globalThis);
