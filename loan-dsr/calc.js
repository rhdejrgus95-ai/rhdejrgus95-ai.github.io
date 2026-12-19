/* ============================================================
   calc.js — 덕케이픽 대출한도 · 대체소득 · DSR 계산 엔진
   기준일: 2026-12-16 (2026년 하반기 스트레스 DSR / 10·15 대책 / 2026.4.1·8.13 대책 반영)
   브라우저: window.LoanCalc / Node: module.exports
   ============================================================ */
(function (root) {
  'use strict';

  var CAP = 50000000;              // 추정소득(인정·신고) 인정 상한 5,000만원
  var CAP_MULTI = 70000000;        // 소득자료 2가지 이상 활용 시 상한 7,000만원
  var HEALTH_RATE = 0.0719;        // 2026 직장가입자 건강보험료율(전체)
  var HEALTH_SELF = HEALTH_RATE / 2; // 본인부담률 3.595%
  var PENSION_RATE = 0.095;        // 2026 국민연금 보험료율(전체)
  var PENSION_SELF = PENSION_RATE / 2; // 직장가입자 본인부담 4.75%
  var CARD_USAGE_RATE = 0.455;     // 신고소득 카드 사용률(금융위 예시 기준)
  var REFLECT_RECOGNIZED = 0.95;   // 인정소득 반영률
  var REFLECT_DECLARED = 0.90;     // 신고소득 반영률

  var REGION_LABEL = { metro_reg: '수도권 규제지역', metro_free: '수도권 비규제', local: '비수도권(지방)' };
  var HOUSE_LABEL = {
    none: '무주택', first: '생애최초', one_dispose: '1주택(처분조건부)',
    one_keep: '1주택(유지)', multi: '다주택(2주택 이상)'
  };
  var INCOME_LABEL = {
    employee: '직장인(증빙소득)', freelancer: '프리랜서·사업자(증빙소득)',
    health: '건강보험료(인정소득)', pension: '국민연금(인정소득)', card: '카드 사용액(신고소득)'
  };
  var TYPE_LABEL = { var: '변동형', mixed: '혼합형', cycle: '주기형' };

  /* ---------- utils ---------- */
  function won(v) { var n = Number(v); return isFinite(n) ? n : 0; }
  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }

  function annuityPayment(principal, annualPct, years) {
    principal = won(principal); years = Math.max(0.5, won(years) || 0.5);
    var i = won(annualPct) / 100 / 12, n = Math.round(years * 12);
    if (principal <= 0) return 0;
    if (i <= 0) return principal / n;
    return principal * i / (1 - Math.pow(1 + i, -n));
  }

  function annuityPV(payment, annualPct, years) {
    payment = won(payment); years = Math.max(0.5, won(years) || 0.5);
    var i = won(annualPct) / 100 / 12, n = Math.round(years * 12);
    if (payment <= 0) return 0;
    if (i <= 0) return payment * n;
    return payment * (1 - Math.pow(1 + i, -n)) / i;
  }

  /* ---------- 소득 환산 ---------- */
  // 건강보험료(인정소득): 최근 3개월 평균 본인부담 보험료 ÷ 3.595% × 12 × 95%, 상한 5,000만
  function incomeFromHealth(monthlyWon) {
    var m = Math.max(0, won(monthlyWon));
    var est = m * 12 / HEALTH_SELF;
    var converted = est * REFLECT_RECOGNIZED;
    var capped = Math.min(converted, CAP);
    return {
      method: 'health', label: INCOME_LABEL.health, raw: m * 12, est: est,
      applied: REFLECT_RECOGNIZED, recognized: capped, capped: converted > CAP,
      capHit: converted > CAP, grade: '인정소득'
    };
  }
  // 국민연금(인정소득): 월 납부액 ÷ 보험료율(9.5% 또는 직장 본인부담 4.75%) × 12 × 95%, 상한 5,000만
  function incomeFromPension(monthlyWon, selfRate) {
    var m = Math.max(0, won(monthlyWon));
    var rate = (selfRate === 'self' || selfRate === PENSION_SELF) ? PENSION_SELF : PENSION_RATE;
    var est = m * 12 / rate;
    var converted = est * REFLECT_RECOGNIZED;
    var capped = Math.min(converted, CAP);
    return {
      method: 'pension', label: INCOME_LABEL.pension, raw: m * 12, est: est, rateUsed: rate,
      applied: REFLECT_RECOGNIZED, recognized: capped, capped: converted > CAP,
      capHit: converted > CAP, grade: '인정소득'
    };
  }
  // 카드 사용액(신고소득): 연간 카드 소득공제 대상 사용액 ÷ 사용률(45.5%) × 90%, 상한 5,000만
  function incomeFromCard(annualSpendWon, usageRatePct) {
    var a = Math.max(0, won(annualSpendWon));
    var ur = (usageRatePct === undefined || usageRatePct === null || usageRatePct === '') ? CARD_USAGE_RATE : won(usageRatePct) / 100;
    if (ur <= 0.05) ur = CARD_USAGE_RATE;
    var est = a / ur;
    var converted = est * REFLECT_DECLARED;
    var capped = Math.min(converted, CAP);
    return {
      method: 'card', label: INCOME_LABEL.card, raw: a, est: est, usageRate: ur,
      applied: REFLECT_DECLARED, recognized: capped, capped: converted > CAP,
      capHit: converted > CAP, grade: '신고소득'
    };
  }

  function incomeEstimates(s) {
    s = s || {};
    var out = {};
    out.health = incomeFromHealth(s.healthMonthly);
    out.pension = incomeFromPension(s.pensionMonthly, s.pensionKind);
    out.card = incomeFromCard(s.cardAnnual, s.cardRate);
    if (s.incomeType === 'employee' || s.incomeType === 'freelancer') {
      out.direct = {
        method: s.incomeType, label: INCOME_LABEL[s.incomeType], raw: Math.max(0, won(s.annualIncome)),
        est: Math.max(0, won(s.annualIncome)), applied: 1, recognized: Math.max(0, won(s.annualIncome)),
        capped: false, capHit: false, grade: '증빙소득'
      };
    }
    return out;
  }

  function resolveIncome(s) {
    var t = s.incomeType || 'employee';
    if (t === 'health') return incomeFromHealth(s.healthMonthly);
    if (t === 'pension') return incomeFromPension(s.pensionMonthly, s.pensionKind);
    if (t === 'card') return incomeFromCard(s.cardAnnual, s.cardRate);
    return {
      method: t, label: INCOME_LABEL[t] || t, raw: Math.max(0, won(s.annualIncome)),
      est: Math.max(0, won(s.annualIncome)), applied: 1,
      recognized: Math.max(0, won(s.annualIncome)), capHit: false, capped: false, grade: '증빙소득'
    };
  }

  /* ---------- 스트레스 DSR ---------- */
  // 금리유형별 적용비율. stage: 3(수도권·규제지역 주담대, 3단계) / 2(지방 주담대, 2단계)
  function typeRatio(rateType, fixedYears, termYears, stage) {
    var rt = rateType || 'var';
    var fy = won(fixedYears), ty = Math.max(0.5, won(termYears));
    if (rt === 'var' || fy < 5) return 1.0;
    var share = fy / ty;
    if (share >= 0.70 - 1e-9) return 0.0;
    var band = share < 0.30 ? 0 : (share < 0.50 ? 1 : 2);
    if (stage === 3) {
      if (rt === 'mixed') return [0.80, 0.60, 0.40][band];
      return [0.40, 0.30, 0.20][band]; // 주기형
    }
    if (rt === 'mixed') return [0.60, 0.40, 0.20][band];
    return [0.30, 0.20, 0.10][band]; // 주기형 2단계
  }

  // 2026.7.1~12.31 스트레스 금리 : 수도권(규제 여부 무관)·규제지역 주담대 3.0%×100%(3단계)
  // 비수도권(지방) 주담대 1.5%×50%(2단계, 2027.6.30까지 유지 계획) / 신용·기타대출 1.5%×100%(3단계)
  function stressFor(s) {
    var region = s.region || 'metro_reg';
    var isLocal = region === 'local';
    var base = isLocal ? 1.5 : 3.0;
    var basic = isLocal ? 0.5 : 1.0;
    var stage = isLocal ? 2 : 3;
    var tr = typeRatio(s.rateType, s.fixedYears, s.termYears, stage);
    var addOn = base * basic * tr;
    return {
      base: base, basic: basic, stage: stage, typeRatio: tr, addOn: addOn,
      dsrRate: won(s.rate) + addOn,
      applied: tr > 0,
      scope: isLocal ? '지방 주담대(2단계)' : '수도권·규제지역 주담대(3단계)',
      period: '2026.7.1~12.31 (2027 상반기 스트레스 금리는 12월 말 은행연합회 고시 예정)'
    };
  }

  /* ---------- 지역·주택 보유별 LTV / 금액 상한 / DTI ---------- */
  function ltvRatioFor(region, house) {
    if (region === 'metro_reg') {
      return { none: 0.40, first: 0.70, one_dispose: 0.40, one_keep: 0, multi: 0 }[house];
    }
    if (region === 'metro_free') {
      return { none: 0.70, first: 0.70, one_dispose: 0.70, one_keep: 0, multi: 0 }[house];
    }
    // 비수도권(지방) 비규제
    return { none: 0.70, first: 0.80, one_dispose: 0.70, one_keep: 0.60, multi: 0.60 }[house];
  }
  function ltvNoteFor(region, house) {
    if (region === 'metro_reg') {
      return { none: '규제지역 무주택 40%', first: '규제지역 생애최초 70%', one_dispose: '규제지역 처분조건부 1주택 40%', one_keep: '수도권·규제지역 1주택 유지 추가구입은 주택구입목적 주담대 금지(0%)', multi: '수도권·규제지역 다주택 추가구입은 주택구입목적 주담대 금지(0%)' }[house];
    }
    if (region === 'metro_free') {
      return { none: '수도권 비규제 무주택 70%', first: '수도권 생애최초 70%', one_dispose: '수도권 처분조건부 1주택 70%', one_keep: '수도권 비규제 유주택 추가구입은 주택구입목적 주담대 금지(0%)', multi: '수도권 비규제 다주택 추가구입은 주택구입목적 주담대 금지(0%)' }[house];
    }
    return { none: '지방 비규제 무주택 70%', first: '지방 비규제 생애최초 80% (대출 6억원 이내)', one_dispose: '지방 처분조건부 1주택 70%', one_keep: '지방 비규제 1주택 추가구입 60%', multi: '지방 비규제 다주택 60%' }[house];
  }
  // 수도권·규제지역 주택가격별 금액 상한(주택구입목적 주담대): 15억 이하 6억 / 15억~25억 4억 / 25억 초과 2억
  function priceCapFor(region, house, price) {
    price = won(price);
    if (region !== 'local') {
      if (price <= 0) return { amount: 600000000, band: '15억원 이하 → 6억원' };
      if (price <= 1500000000) return { amount: 600000000, band: '15억원 이하 → 6억원' };
      if (price <= 2500000000) return { amount: 400000000, band: '15억원 초과~25억원 이하 → 4억원' };
      return { amount: 200000000, band: '25억원 초과 → 2억원' };
    }
    if (house === 'first') return { amount: 600000000, band: '지방 비규제 생애최초 → 대출 6억원 이내' };
    return null;
  }
  function dtiRatioFor(region) {
    if (region === 'metro_reg') return 0.40;   // 투기과열지구 기준(조정대상지역은 50%)
    if (region === 'metro_free') return 0.60;  // 그 밖의 수도권 60%
    return null;                               // 지방 비규제 DTI 미적용
  }

  /* ---------- 기존 대출 연간 원리금(DSR 부채산정) ---------- */
  function existingDebt(s, dsrRate) {
    var region = s.region || 'metro_reg';
    var house = s.house || 'none';
    var mb = Math.max(0, won(s.mortgageBal));
    var mr = won(s.mortgageRate);
    var my = Math.max(0.5, won(s.mortgageRemainYears) || won(s.termYears) || 30);
    var cb = Math.max(0, won(s.creditBal));
    var cr = won(s.creditRate);
    var jb = Math.max(0, won(s.jeonseBal));
    var jr = won(s.jeonseRate);

    var mortgageMonthly = annuityPayment(mb, mr, my);
    var mortgageAnnual = mortgageMonthly * 12;

    // 신용대출: 원금 5년 분할 간주 + 이자. 신용대출 총잔액 1억원 초과 시 스트레스 금리 1.5%p 가산
    var creditStress = cb > 100000000 ? 1.5 : 0;
    var creditAnnual = cb > 0 ? cb / 5 + cb * (cr + creditStress) / 100 : 0;
    var creditMonthly = cb > 0 ? cb / 60 + cb * cr / 100 / 12 : 0;

    // 전세대출: 유주택자가 수도권·규제지역에서 받은 전세대출은 이자상환분만 DSR 반영(무주택자는 미반영)
    var jeonseInDsr = jb > 0 && house !== 'none' && region !== 'local';
    var jeonseAnnual = jeonseInDsr ? jb * (jr + 1.5) / 100 : 0; // 기타대출 스트레스 1.5%p
    var jeonseMonthly = jb > 0 ? jb * jr / 100 / 12 : 0;

    var totalAnnual = mortgageAnnual + creditAnnual + jeonseAnnual;
    var displayMonthly = mortgageMonthly + creditMonthly + jeonseMonthly;

    return {
      mortgageAnnual: mortgageAnnual, creditAnnual: creditAnnual, jeonseAnnual: jeonseAnnual,
      totalAnnual: totalAnnual, displayMonthly: displayMonthly, mortgageMonthly: mortgageMonthly,
      creditMonthly: creditMonthly, jeonseMonthly: jeonseMonthly,
      creditStressApplied: creditStress > 0, jeonseInDsr: jeonseInDsr,
      balances: mb + cb + jb, mortgageBal: mb, creditBal: cb, jeonseBal: jb
    };
  }

  /* ---------- 메인 계산 ---------- */
  function compute(s, incomeOverride) {
    s = s || {};
    var region = s.region || 'metro_reg';
    var house = s.house || 'none';
    var inc = incomeOverride || resolveIncome(s);
    var income = Math.max(0, won(inc.recognized));
    var rate = won(s.rate);
    var term = Math.max(1, won(s.termYears) || 30);
    var lender = s.lender === 'nonbank' ? 'nonbank' : 'bank';
    var dsrCap = lender === 'nonbank' ? 0.50 : 0.40;

    var stress = stressFor(s);
    var debt = existingDebt(s, stress.dsrRate);
    var ltvRatio = ltvRatioFor(region, house);
    var ltvNote = ltvNoteFor(region, house);
    var price = Math.max(0, won(s.price));
    var cap = priceCapFor(region, house, price);
    var dtiRatio = dtiRatioFor(region);

    // DSR 한도
    var dsrCapacityAnnual = income * dsrCap;
    var dsrAvailableAnnual = Math.max(0, dsrCapacityAnnual - debt.totalAnnual);
    var dsrLimit = income > 0 ? annuityPV(dsrAvailableAnnual / 12, stress.dsrRate, term) : 0;

    // LTV 한도 (선순위 기존 주담대 차감)
    var ltvLimit = ltvRatio > 0 ? Math.max(0, price * ltvRatio - debt.mortgageBal) : 0;

    // DTI 한도 (기존 주담대 원리금 + 기타대출 이자 차감, 약정금리 기준)
    var dtiLimit = null, dtiOtherAnnual = 0;
    if (dtiRatio !== null && income > 0) {
      dtiOtherAnnual = debt.mortgageAnnual
        + Math.max(0, won(s.creditBal)) * won(s.creditRate) / 100
        + (debt.jeonseInDsr ? Math.max(0, won(s.jeonseBal)) * won(s.jeonseRate) / 100 : 0);
      var dtiAvail = Math.max(0, income * dtiRatio - dtiOtherAnnual);
      dtiLimit = annuityPV(dtiAvail / 12, rate, term);
    }

    var candidates = [
      { key: 'dsr', label: 'DSR 한도', amount: dsrLimit },
      { key: 'ltv', label: 'LTV 한도', amount: ltvLimit }
    ];
    if (cap) candidates.push({ key: 'cap', label: '금액 상한', amount: cap.amount });
    if (dtiLimit !== null) candidates.push({ key: 'dti', label: 'DTI 한도', amount: dtiLimit });

    var banned = ltvRatio === 0;
    var finalLimit = 0, binding = 'none';
    if (!banned && income > 0) {
      finalLimit = candidates[0].amount;
      binding = candidates[0].key;
      for (var k = 1; k < candidates.length; k++) {
        if (candidates[k].amount < finalLimit) { finalLimit = candidates[k].amount; binding = candidates[k].key; }
      }
    } else if (banned) {
      binding = 'banned';
    } else if (income <= 0) {
      binding = 'noincome';
    }

    var newMonthly = annuityPayment(finalLimit, rate, term);
    var newMonthlyStress = annuityPayment(finalLimit, stress.dsrRate, term);
    var newAnnualStress = newMonthlyStress * 12;
    var dsrUsedPct = income > 0 ? (debt.totalAnnual + newAnnualStress) / income : 0;
    var dsrNowPct = income > 0 ? debt.totalAnnual / income : 0;

    var totalMonthly = debt.displayMonthly + newMonthly;
    var totalAnnualActual = debt.mortgageAnnual + debt.creditAnnual + debt.jeonseAnnual + newMonthly * 12;

    // 총대출 한도(기존 주담대 + 기존 신용대출 + 신규 주담대)
    var totalLoanLimit = debt.mortgageBal + debt.creditBal + finalLimit;

    // 스트레스 미적용(약정금리 기준) 시 DSR 한도 — 비교용
    var dsrLimitNoStress = income > 0 ? annuityPV(dsrAvailableAnnual / 12, rate, term) : 0;

    // 금리 +1.0%p 스트레스 테스트(신규 주담대 기준)
    var rateUp = rate + 1.0;
    var newMonthlyUp = annuityPayment(finalLimit, rateUp, term);
    var dsrRateUp = stress.dsrRate + 1.0;
    var dsrLimitUp = income > 0 ? annuityPV(dsrAvailableAnnual / 12, dsrRateUp, term) : 0;

    // LTV 실현 비율
    var ltvUsed = price > 0 ? (debt.mortgageBal + finalLimit) / price : 0;

    var bindingLabel = {
      dsr: 'DSR 한도에서 결정', ltv: 'LTV 한도에서 결정', cap: '지역 금액 상한(6·4·2억)에서 결정',
      dti: 'DTI 한도에서 결정', banned: '주택구입목적 주담대 제한(0%)', noincome: '소득이 인정되지 않음', none: '-'
    }[binding];

    return {
      input: s,
      income: inc, incomeWon: income,
      region: region, regionLabel: REGION_LABEL[region], house: house, houseLabel: HOUSE_LABEL[house],
      lender: lender, dsrCap: dsrCap, rate: rate, term: term, rateType: s.rateType || 'var',
      rateTypeLabel: TYPE_LABEL[s.rateType || 'var'],
      stress: stress,
      debt: debt,
      ltvRatio: ltvRatio, ltvNote: ltvNote, ltvLimit: ltvLimit, ltvUsed: ltvUsed,
      priceCap: cap, priceCapAmount: cap ? cap.amount : null, priceCapBand: cap ? cap.band : null,
      dtiRatio: dtiRatio, dtiLimit: dtiLimit, dsrLimit: dsrLimit,
      candidates: candidates,
      finalLimit: finalLimit, binding: binding, bindingLabel: bindingLabel, banned: banned,
      newMonthly: newMonthly, newMonthlyStress: newMonthlyStress, newAnnualStress: newAnnualStress,
      totalMonthly: totalMonthly, totalAnnualActual: totalAnnualActual,
      dsrUsedPct: dsrUsedPct, dsrNowPct: dsrNowPct,
      dsrCapacityAnnual: dsrCapacityAnnual, dsrAvailableAnnual: dsrAvailableAnnual,
      totalLoanLimit: totalLoanLimit, dsrLimitNoStress: dsrLimitNoStress,
      rateUp: rateUp, newMonthlyUp: newMonthlyUp, newMonthlyUpDelta: newMonthlyUp - newMonthly,
      dsrLimitUp: dsrLimitUp,
      dsrRateUp: dsrRateUp
    };
  }

  /* ---------- 2027 다주택자·고위험 주담대 진단 ---------- */
  function riskDiagnosis(r) {
    var s = r.input, region = r.region, house = r.house;
    var price = Math.max(0, won(s.price));
    var newLoan = r.finalLimit;
    var totalMortgage = r.debt.mortgageBal + newLoan;
    var ltv = price > 0 ? totalMortgage / price : 0;
    var dsr = r.dsrUsedPct;

    // 만기연장 제한: 다주택자(2채 이상)의 수도권·규제지역 아파트 주담대는 원칙 불허(2026.4.17~)
    var renewalBan = house === 'multi' && region !== 'local';

    // 고위험 주담대 자본규제(2027년 1분기~): 위험가중치(RW) 배수
    var rw = 0, rwReasons = [];
    if (house === 'multi') { rw = Math.max(rw, 2.5); rwReasons.push('3주택 이상 보유자 주담대 2.5배'); }
    if (newLoan > 400000000 && dsr > 0.35) { rw = Math.max(rw, 3); rwReasons.push('대출액 4억원 초과 + DSR 35% 초과 → 3배'); }
    if (price > 2500000000 && ltv > 0.40) { rw = Math.max(rw, 4); rwReasons.push('주택가격 25억원 초과 + LTV 40% 초과 → 4배'); }
    else if (price > 1500000000 && ltv > 0.40) { rw = Math.max(rw, 3); rwReasons.push('주택가격 15억원 초과 + LTV 40% 초과 → 3배'); }
    else if (price > 0 && price <= 1500000000 && ltv > 0.60) { rw = Math.max(rw, 2); rwReasons.push('주택가격 15억원 이하 + LTV 60% 초과 → 2배'); }

    // 금리 +1.0%p 상승 시 DSR (신규 대출이자 상승분 반영)
    var extraAnnual = (r.newMonthlyUp - r.newMonthly) * 12;
    var dsrUp = r.incomeWon > 0 ? (r.debt.totalAnnual + r.newAnnualStress + extraAnnual) / r.incomeWon : 0;

    var level = 'low', levelLabel = '안정';
    if (renewalBan || rw >= 3 || dsr >= 0.40) { level = 'high'; levelLabel = '주의 깊게 관리'; }
    else if (house !== 'none' || rw >= 2 || dsr >= 0.30) { level = 'mid'; levelLabel = '점검 필요'; }

    return {
      renewalBan: renewalBan, rw: rw, rwReasons: rwReasons,
      ltv: ltv, dsr: dsr, dsrUp: dsrUp, level: level, levelLabel: levelLabel,
      extraAnnual: extraAnnual, totalMortgage: totalMortgage
    };
  }

  /* ---------- 대체소득 최적 비교 (유료 리포트 ①) ---------- */
  function compareIncomes(s) {
    var est = incomeEstimates(s);
    var keys = ['health', 'pension', 'card'];
    var rows = keys.map(function (k) {
      var e = est[k];
      var res = compute(s, e);
      return { key: k, label: e.label, grade: e.grade, est: e.est, recognized: e.recognized,
        capped: e.capHit, recognizedIncome: e.recognized, finalLimit: res.finalLimit,
        binding: res.binding, bindingLabel: res.bindingLabel };
    });
    var curKey = s.incomeType;
    var best = null;
    rows.forEach(function (row) { if (row.recognized > 0 && (!best || row.finalLimit > best.finalLimit)) best = row; });
    var current = null;
    if (curKey === 'health' || curKey === 'pension' || curKey === 'card') {
      rows.forEach(function (row) { if (row.key === curKey) current = row; });
    }
    return {
      rows: rows, best: best, current: current,
      currentKey: curKey,
      isAltType: curKey === 'health' || curKey === 'pension' || curKey === 'card',
      multiCap: CAP_MULTI
    };
  }

  var api = {
    CAP: CAP, CAP_MULTI: CAP_MULTI, HEALTH_RATE: HEALTH_RATE, HEALTH_SELF: HEALTH_SELF,
    PENSION_RATE: PENSION_RATE, PENSION_SELF: PENSION_SELF, CARD_USAGE_RATE: CARD_USAGE_RATE,
    REFLECT_RECOGNIZED: REFLECT_RECOGNIZED, REFLECT_DECLARED: REFLECT_DECLARED,
    REGION_LABEL: REGION_LABEL, HOUSE_LABEL: HOUSE_LABEL, INCOME_LABEL: INCOME_LABEL, TYPE_LABEL: TYPE_LABEL,
    annuityPayment: annuityPayment, annuityPV: annuityPV,
    incomeFromHealth: incomeFromHealth, incomeFromPension: incomeFromPension, incomeFromCard: incomeFromCard,
    incomeEstimates: incomeEstimates, resolveIncome: resolveIncome,
    typeRatio: typeRatio, stressFor: stressFor,
    ltvRatioFor: ltvRatioFor, ltvNoteFor: ltvNoteFor, priceCapFor: priceCapFor, dtiRatioFor: dtiRatioFor,
    existingDebt: existingDebt, compute: compute, riskDiagnosis: riskDiagnosis, compareIncomes: compareIncomes
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.LoanCalc = api;
})(typeof window !== 'undefined' ? window : globalThis);
