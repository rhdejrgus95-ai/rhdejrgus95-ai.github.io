/* ============================================================
   덕케이픽 · 2026 연말 10초 절세·환급 진단기 — calc.js
   2026년 현행 소득세법 기준 계산 엔진 (의존성 0)
   - 연금저축 600만 / 연금계좌 합산 900만 · 16.5%(총급여 5,500만 이하)·13.2%
   - 해외주식 양도소득 250만 기본공제 · 22%(소득세 20% + 지방소득세 2%) · 손익통산
   - 금융소득 2,000만원 종합과세 / 1,000만원 건강보험 반영
   브라우저(window.TaxCalc)와 테스트 러너(module.exports) 양쪽에서 쓴다.
   ============================================================ */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.TaxCalc = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  /* ---------------- 2026년 세법 상수 ---------------- */
  var P = {
    YEAR: 2026,
    PENSION_SAVING_LIMIT: 6000000,   // 연금저축 단독 세액공제 한도
    PENSION_TOTAL_LIMIT: 9000000,    // 연금저축 + IRP 합산 한도 (IRP 단독도 900만 가능)
    ISA_EXTRA_RATE: 0.10,            // ISA 만기 → 연금계좌 전환 추가공제율
    ISA_EXTRA_BASE_LIMIT: 3000000,   // 그 추가공제 대상 한도 (최대 30만원 공제)
    RATE_LOW: 0.165,                 // 총급여 5,500만 이하 (지방소득세 포함)
    RATE_HIGH: 0.132,                // 총급여 5,500만 초과
    RATE_LOW_NATIONAL: 0.15,
    RATE_HIGH_NATIONAL: 0.12,
    SALARY_THRESHOLD: 55000000,      // 공제율 갈리는 총급여
    OVERSEAS_DEDUCTION: 2500000,     // 해외주식 양도소득 기본공제
    OVERSEAS_RATE: 0.22,             // 20% + 지방소득세 2%
    FIN_COMPREHENSIVE: 20000000,     // 금융소득 종합과세 기준
    FIN_WITHHOLD_NATIONAL: 0.14,     // 원천징수 소득세분
    FIN_WITHHOLD_TOTAL: 0.154,       // 원천징수 총액(지방세 포함)
    HEALTH_REGION_THRESHOLD: 10000000, // 지역가입자 건보 반영 기준
    HEALTH_EMPLOYEE_THRESHOLD: 20000000, // 직장가입자 보수외소득 기준
    HEALTH_RATE_LOADED: 0.0813,      // 건보 7.19% × 장기요양 1.1314 ≈ 8.13%
    LOCAL_RATE: 0.10,
    STANDARD_CREDIT: 70000,          // 표준세액공제
    BASIC_DEDUCTION: 1500000,        // 기본공제(본인)
    INSURANCE_RATE: 0.08995,         // 4대보험 근로자부담 근사(국민연금 4.5 + 건보 3.595 + 고용 0.9)
    CREDIT_CAP: [[33000000, 740000], [70000000, 660000], [120000000, 500000], [Infinity, 200000]]
  };

  /* ---------------- 유틸 ---------------- */
  function num(v) {
    var n = Number(v);
    return isFinite(n) ? n : 0;
  }
  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, num(v))); }
  function floorK(v) { return Math.floor(v / 1000) * 1000; }

  /* ---------------- 근로소득공제 (2026) ---------------- */
  function earnedIncomeDeduction(salary) {
    var S = Math.max(0, num(salary));
    if (S <= 5000000) return S * 0.7;
    if (S <= 15000000) return 3500000 + (S - 5000000) * 0.4;
    if (S <= 45000000) return 7500000 + (S - 15000000) * 0.15;
    if (S <= 100000000) return 12000000 + (S - 45000000) * 0.05;
    return 14750000 + (S - 100000000) * 0.02;
  }

  /* ---------------- 종합소득세 기본세율 (2026) ---------------- */
  var BRACKETS = [
    [14000000, 0.06, 0],
    [50000000, 0.15, 1260000],
    [88000000, 0.24, 5760000],
    [150000000, 0.35, 15440000],
    [300000000, 0.38, 19940000],
    [500000000, 0.40, 25940000],
    [1000000000, 0.42, 35940000],
    [Infinity, 0.45, 65940000]
  ];

  function grossIncomeTax(base) {
    var b = Math.max(0, num(base));
    for (var i = 0; i < BRACKETS.length; i++) {
      if (b <= BRACKETS[i][0]) return Math.max(0, b * BRACKETS[i][1] - BRACKETS[i][2]);
    }
    return 0;
  }

  function marginalRate(base) {
    var b = Math.max(0, num(base));
    for (var i = 0; i < BRACKETS.length; i++) {
      if (b <= BRACKETS[i][0]) return BRACKETS[i][1];
    }
    return 0.45;
  }

  /* ---------------- 근로소득세액공제 (2026) ---------------- */
  function laborTaxCredit(grossTax, salary) {
    var g = Math.max(0, num(grossTax));
    var raw = g <= 1300000 ? g * 0.55 : 715000 + (g - 1300000) * 0.3;
    var cap = 200000;
    for (var i = 0; i < P.CREDIT_CAP.length; i++) {
      if (num(salary) <= P.CREDIT_CAP[i][0]) { cap = P.CREDIT_CAP[i][1]; break; }
    }
    return Math.min(raw, cap, g);
  }

  /* ---------------- 예상 결정세액 (근로소득만, 부양가족 본인 1명 가정) ----------------
     실제 환급액은 부양가족·월세·의료비 등 다른 공제에 따라 달라진다.
     여기서는 "세액공제를 실제로 받아낼 수 있는 세금이 얼마나 남아 있나"를 보기 위한 추정치다. */
  function estimateDeterminedTax(salary, extraIncome) {
    var S = Math.max(0, num(salary));
    var extra = Math.max(0, num(extraIncome));
    var earned = Math.max(0, S - earnedIncomeDeduction(S));
    var deductions = P.BASIC_DEDUCTION + S * P.INSURANCE_RATE;
    var compositeIncome = Math.max(0, earned - deductions) + extra;
    var base = floorK(compositeIncome);
    var gross = grossIncomeTax(base);
    var credit = laborTaxCredit(gross, S);
    return Math.max(0, gross - credit - P.STANDARD_CREDIT);
  }

  function estimatedTaxBase(salary, extraIncome) {
    var S = Math.max(0, num(salary));
    var earned = Math.max(0, S - earnedIncomeDeduction(S));
    var deductions = P.BASIC_DEDUCTION + S * P.INSURANCE_RATE;
    return floorK(Math.max(0, earned - deductions) + Math.max(0, num(extraIncome)));
  }

  /* ---------------- 1. 연금계좌 세액공제 ---------------- */
  function pension(salary, savingPaid, irpPaid) {
    var S = Math.max(0, num(salary));
    var ps = Math.max(0, num(savingPaid));
    var irp = Math.max(0, num(irpPaid));

    var rate = S <= P.SALARY_THRESHOLD ? P.RATE_LOW : P.RATE_HIGH;
    var rateNational = S <= P.SALARY_THRESHOLD ? P.RATE_LOW_NATIONAL : P.RATE_HIGH_NATIONAL;

    var psRecognized = Math.min(ps, P.PENSION_SAVING_LIMIT);
    var recognized = Math.min(psRecognized + irp, P.PENSION_TOTAL_LIMIT);
    var creditPaid = recognized * rate;

    var remaining = Math.max(0, P.PENSION_TOTAL_LIMIT - recognized);
    var psRoom = Math.max(0, P.PENSION_SAVING_LIMIT - psRecognized);
    var toSaving = Math.min(psRoom, remaining);
    var toIrp = Math.max(0, remaining - toSaving);

    // 남아 있는 세금(결정세액) 한도 — 세액공제는 낼 세금을 넘을 수 없다
    var taxLeft = estimateDeterminedTax(S);
    var creditNationalWanted = remaining * rateNational;
    var creditNationalUsable = Math.min(creditNationalWanted, taxLeft);
    var creditUsable = creditNationalUsable * (1 + P.LOCAL_RATE);
    var usableBase = rateNational > 0 ? creditNationalUsable / rateNational : 0;
    var capped = creditNationalWanted > taxLeft + 1;

    // 실제로 넣을 금액 기준 배분 (세액 여력까지 반영)
    var effective = Math.min(remaining, usableBase);
    var planSaving = Math.min(psRoom, effective);
    var planIrp = Math.max(0, effective - planSaving);

    return {
      rate: rate,
      rateNational: rateNational,
      recognized: recognized,
      psRecognized: psRecognized,
      creditPaid: creditPaid,
      remaining: remaining,
      toSaving: toSaving,
      toIrp: toIrp,
      taxLeft: taxLeft,
      additionalCredit: creditUsable,
      usableBase: usableBase,
      additionalBase: Math.min(remaining, usableBase),
      planSaving: planSaving,
      planIrp: planIrp,
      capped: capped,
      overLimit: Math.max(0, ps + irp - recognized)
    };
  }

  /* 시나리오: 납입액별 예상 세액공제 (지방세 포함, 한도 있는 그대로) */
  function pensionScenario(salary, paidBase) {
    var S = Math.max(0, num(salary));
    var rate = S <= P.SALARY_THRESHOLD ? P.RATE_LOW : P.RATE_HIGH;
    var paid = Math.max(0, num(paidBase));
    var out = [];
    for (var i = 1; i <= 3; i++) {
      var add = i * P.ISA_EXTRA_BASE_LIMIT; // 300 / 600 / 900만
      var recognized = Math.min(Math.min(paid + add, P.PENSION_TOTAL_LIMIT), P.PENSION_TOTAL_LIMIT);
      out.push({ paid: paid + add, recognized: recognized, credit: recognized * rate });
    }
    return out;
  }

  /* ---------------- 2. 해외주식 손익통산 ---------------- */
  function overseas(salary, gain, hasLoss, lossAmount) {
    var G = Math.max(0, num(gain));
    var L = hasLoss ? Math.max(0, num(lossAmount)) : 0;

    var taxableNow = Math.max(0, G - P.OVERSEAS_DEDUCTION);
    var taxNow = taxableNow * P.OVERSEAS_RATE;

    var offsettable = Math.min(L, taxableNow);
    var saving = offsettable * P.OVERSEAS_RATE;
    var leftoverLoss = Math.max(0, L - offsettable);
    var taxableAfter = taxableNow - offsettable;

    // 기본공제 250만 미만: 손실을 통산해도 세금이 줄지 않는다
    var belowDeduction = G <= P.OVERSEAS_DEDUCTION;

    return {
      gain: G,
      loss: L,
      taxableNow: taxableNow,
      taxNow: taxNow,
      offsettable: offsettable,
      saving: saving,
      taxableAfter: taxableAfter,
      taxAfter: taxableAfter * P.OVERSEAS_RATE,
      leftoverLoss: leftoverLoss,
      belowDeduction: belowDeduction,
      hasRoom: saving > 0
    };
  }

  /* ---------------- 3. 금융·배당소득 ---------------- */
  function financial(salary, finIncome) {
    var S = Math.max(0, num(salary));
    var F = Math.max(0, num(finIncome));

    var overThreshold = Math.max(0, F - P.FIN_COMPREHENSIVE);
    var toThreshold = Math.max(0, P.FIN_COMPREHENSIVE - F);

    var status = 'safe';
    if (F > P.FIN_COMPREHENSIVE) status = 'danger';
    else if (F > P.HEALTH_REGION_THRESHOLD) status = 'caution';

    // 종합과세로 인한 추가 납부 추정 (원천징수 15.4% 기납부 차감)
    var extraNational = 0;
    if (F > P.FIN_COMPREHENSIVE) {
      var taxWith = estimateDeterminedTax(S, F);
      var taxWithout = estimateDeterminedTax(S, 0);
      extraNational = Math.max(0, (taxWith - taxWithout) - F * P.FIN_WITHHOLD_NATIONAL);
    }
    var extraTax = extraNational * (1 + P.LOCAL_RATE);

    // 건강보험료 추정 (연간, 지방세 포함 아님)
    var healthRegional = F > P.HEALTH_REGION_THRESHOLD ? F * P.HEALTH_RATE_LOADED : 0;
    var healthEmployee = Math.max(0, F - P.HEALTH_EMPLOYEE_THRESHOLD) * P.HEALTH_RATE_LOADED;

    return {
      income: F,
      status: status,
      overThreshold: overThreshold,
      toThreshold: toThreshold,
      extraTax: extraTax,
      extraNational: extraNational,
      withheld: F * P.FIN_WITHHOLD_TOTAL,
      healthRegional: healthRegional,
      healthEmployee: healthEmployee,
      marginalRate: marginalRate(estimatedTaxBase(S, F))
    };
  }

  /* ---------------- 종합 ---------------- */
  function compute(input) {
    var S = Math.max(0, num(input && input.salary));
    var p = pension(S, input.pensionSaving, input.irp);
    var o = overseas(S, input.gain, input.hasLoss, input.loss);
    var f = financial(S, input.finIncome);

    var total = p.additionalCredit + o.saving;

    return {
      salary: S,
      pension: p,
      overseas: o,
      financial: f,
      totalSaving: total,
      taxLeft: p.taxLeft
    };
  }

  return {
    P: P,
    earnedIncomeDeduction: earnedIncomeDeduction,
    grossIncomeTax: grossIncomeTax,
    marginalRate: marginalRate,
    laborTaxCredit: laborTaxCredit,
    estimateDeterminedTax: estimateDeterminedTax,
    estimatedTaxBase: estimatedTaxBase,
    creditRate: function (s) { return num(s) <= P.SALARY_THRESHOLD ? P.RATE_LOW : P.RATE_HIGH; },
    pension: pension,
    pensionScenario: pensionScenario,
    overseas: overseas,
    financial: financial,
    compute: compute
  };
});
