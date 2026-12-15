/* ============================================================
   premium.js — 2027 심층 리포트 (₩2,900)
   - 잠금 해제 코드는 SHA-256 해시로만 보관 (평문 없음)
   - 만세력 엔진의 사주(일간·오행·십신·대운·세운)로 2027 정미년
     월별 흐름 · 재물 · 인연 · 개운법을 만든다.
   의존: saju-engine.js (SajuEngine)
   ============================================================ */
(function (global) {
  'use strict';

  var E = global.SajuEngine;

  /* ---------------- 잠금 해제 코드 (SHA-256) ---------------- */
  /* normalize: 영문 대문자 + 숫자만 남긴다. 예) 'saju-2027-a1' → 'SAJU2027A1' */
  var CODE_HASHES = [
    '8ab78692724cb2e7501cf01ceee75a808bab92945184ac6cfcd769a1721190fa',
    '779e15032703c086b0bcc8fcdd436fe50cf6f19104b971343796bddc2154f883',
    'e473cab8403151c1485e748c975e0eed1ec96e8b30201f132cb02cf47a98e2c8',
    '83a51bf64bcb2423a7adef57389718b2e9a0613a759c837b1d33711eb27b1a81',
    '294892ee09463c0133a0bd5d04185c2cc883ab215f9f1a18c806f8c24253505e',
    '60bf012273c36d4a36c6bcc4faf24d496c4f765b646836f4c29ace5df901719a',
    'bda4dd36fe7819891fe8e2bc0d27a9d548b29752ef248b74da4d900ecabed430',
    '6c399c93a57f7fd8db2df6e3985ba261e6c3dd57b77b48219fc85fb574d0827d',
    '93ac4f0bce69ad28023c44ced09155467f60cad768d8c014c188bcce216826ee',
    '86a32ceb044a94dd20d202fcfcdeb851839773453a0180af7172d39b429b29ff',
    /* 리틀리 ₩2,900 판매 블럭 자동발송 코드 (GONG2900) */
    'cecb9a950ba00f333ff141f443383923a1440ff9c362dc5dbd78f71a182075a5'
  ];

  var STORE_KEY = 'saju.premium.2027';

  /* 재미공 리틀리(@jaemigong_magazine) ₩2,900 판매 블럭 — 카드·간편결제 자동결제,
     결제 즉시 해제 코드 안내 PDF 자동 발송. */
  var LITTLY_URL = 'https://litt.ly/jaemigong_magazine/sale/DLuzShd';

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
    try { global.localStorage.setItem(STORE_KEY, '1'); } catch (e) {}
    return true;
  }

  function lock() {
    try { global.localStorage.removeItem(STORE_KEY); } catch (e) {}
    return false;
  }

  /* ---------------- 기본 표 ---------------- */
  var GEN = { 목: '화', 화: '토', 토: '금', 금: '수', 수: '목' };
  var CTRL = { 목: '토', 토: '수', 수: '화', 화: '금', 금: '목' };

  var EL_HANJA = { 목: '木', 화: '火', 토: '土', 금: '金', 수: '水' };
  var EL_STYLE = {
    목: { word: '시작', color: '초록·청록', hex: '#5E8F63', dir: '동쪽', num: '3 · 8', season: '봄', time: '새벽에서 아침', place: '나무가 있는 공원·숲', food: '푸른 잎채소, 신맛 나는 과일', habit: '아침에 10분 걷고 그날 할 일 하나를 종이에 적기' },
    화: { word: '드러냄', color: '붉은빛·주황', hex: '#B6553C', dir: '남쪽', num: '2 · 7', season: '여름', time: '한낮', place: '햇빛이 오래 드는 창가·테라스', food: '따뜻한 차, 매콤한 음식', habit: '만든 것을 하루에 한 번 남에게 보여 주기' },
    토: { word: '중심', color: '황금빛·베이지', hex: '#A9853F', dir: '중앙·남서쪽', num: '5 · 10', season: '환절기', time: '오후 세 시 무렵', place: '흙과 돌이 있는 산·정원', food: '곡물밥, 단맛 나는 뿌리채소', habit: '하루 끝에 오늘 남긴 것을 세 줄로 기록하기' },
    금: { word: '정리', color: '흰색·은빛', hex: '#BFB9AA', dir: '서쪽', num: '4 · 9', season: '가을', time: '해질 무렵', place: '정돈된 책상·조용한 사무실', food: '견과, 흰 살 생선, 매운맛', habit: '미뤄 둔 결정 하나를 그날 안에 끝내기' },
    수: { word: '흐름', color: '검정·남색', hex: '#3F6079', dir: '북쪽', num: '1 · 6', season: '겨울', time: '밤 열 시 이후', place: '강·바다·물가', food: '국물, 검은콩, 해조류', habit: '아무것도 하지 않는 저녁을 일주일에 한 번 먼저 잡아 두기' }
  };

  var JANGSAENG = { 甲: '亥', 乙: '午', 丙: '寅', 丁: '酉', 戊: '寅', 己: '酉', 庚: '巳', 辛: '子', 壬: '申', 癸: '卯' };
  var UNSEONG = ['장생', '목욕', '관대', '임관', '제왕', '쇠', '병', '사', '묘', '절', '태', '양'];
  var BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  var STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  var STEM_EL = ['목', '목', '화', '화', '토', '토', '금', '금', '수', '수'];
  var STEM_YY = ['양', '음', '양', '음', '양', '음', '양', '음', '양', '음'];
  var STEM_KO = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
  var BRANCH_KO = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];
  var BRANCH_EL = ['수', '토', '목', '목', '토', '화', '화', '토', '금', '금', '토', '수'];

  var YUKHAP = { 子: '丑', 丑: '子', 寅: '亥', 亥: '寅', 卯: '戌', 戌: '卯', 辰: '酉', 酉: '辰', 巳: '申', 申: '巳', 午: '未', 未: '午' };
  var CHUNG = { 子: '午', 午: '子', 丑: '未', 未: '丑', 寅: '申', 申: '寅', 卯: '酉', 酉: '卯', 辰: '戌', 戌: '辰', 巳: '亥', 亥: '巳' };
  var PA = { 子: '酉', 酉: '子', 丑: '辰', 辰: '丑', 寅: '亥', 亥: '寅', 卯: '午', 午: '卯', 巳: '申', 申: '巳', 未: '戌', 戌: '未' };
  var HAE = { 子: '未', 未: '子', 丑: '午', 午: '丑', 寅: '巳', 巳: '寅', 卯: '辰', 辰: '卯', 申: '亥', 亥: '申', 酉: '戌', 戌: '酉' };
  var HYEONG = {
    寅: ['巳', '申'], 巳: ['寅', '申'], 申: ['寅', '巳'],
    丑: ['戌', '未'], 戌: ['丑', '未'], 未: ['丑', '戌'],
    子: ['卯'], 卯: ['子'], 辰: ['辰'], 午: ['午'], 酉: ['酉'], 亥: ['亥']
  };
  var SAMHAP = [
    { br: ['申', '子', '辰'], el: '수', name: '수국' },
    { br: ['亥', '卯', '未'], el: '목', name: '목국' },
    { br: ['寅', '午', '戌'], el: '화', name: '화국' },
    { br: ['巳', '酉', '丑'], el: '금', name: '금국' }
  ];

  /* 2027년 절월: 월건과 절입 구간 (정미년, 五虎遁 → 寅월 壬寅) */
  var MONTHS_2027 = [
    { m: 1, gz: '辛丑', from: '1.5 소한', to: '2.4 입춘' },
    { m: 2, gz: '壬寅', from: '2.4 입춘', to: '3.6 경칩' },
    { m: 3, gz: '癸卯', from: '3.6 경칩', to: '4.5 청명' },
    { m: 4, gz: '甲辰', from: '4.5 청명', to: '5.6 입하' },
    { m: 5, gz: '乙巳', from: '5.6 입하', to: '6.6 망종' },
    { m: 6, gz: '丙午', from: '6.6 망종', to: '7.7 소서' },
    { m: 7, gz: '丁未', from: '7.7 소서', to: '8.8 입추' },
    { m: 8, gz: '戊申', from: '8.8 입추', to: '9.8 백로' },
    { m: 9, gz: '己酉', from: '9.8 백로', to: '10.8 한로' },
    { m: 10, gz: '庚戌', from: '10.8 한로', to: '11.7 입동' },
    { m: 11, gz: '辛亥', from: '11.7 입동', to: '12.7 대설' },
    { m: 12, gz: '壬子', from: '12.7 대설', to: '2028.1.6 소한' }
  ];

  var MONTH_SIPSIN = {
    비견: {
      theme: '내 힘으로 밀어붙이는 달',
      body: '내 판단과 추진력이 앞서는 달입니다. 남에게 기대기보다 직접 결정하고 움직일 때 성과가 남습니다. 다만 사람과 돈이 함께 엮이는 자리에서는 선을 먼저 정해 두세요.',
      do: '미뤄 둔 결정을 내가 직접 내리기', avoid: '지인과 돈이 오가는 약속, 감정적인 경쟁'
    },
    겁재: {
      theme: '경쟁과 속도가 붙는 달',
      body: '비슷한 처지의 사람과 나란히 서게 되는 달입니다. 비교가 자극이 되어 속도는 붙지만, 그만큼 지출의 구멍도 함께 벌어집니다. 이길 자신이 있는 판에만 힘을 쓰세요.',
      do: '고정 지출을 먼저 점검하고 새 지출은 하루 미루기', avoid: '충동적인 비교 소비, 동업 제안에 즉답하기'
    },
    식신: {
      theme: '만들어 내놓는 달',
      body: '안에 있던 것을 꺼내 세상에 내놓기 좋은 달입니다. 콘텐츠·상품·제안서처럼 형태가 있는 결과물이 특히 잘 나옵니다. 만든 뒤에 알리는 일까지가 한 세트라고 생각하세요.',
      do: '새로 만들 것을 하나 완성해 공개하기', avoid: '준비만 하다 달을 넘기기'
    },
    상관: {
      theme: '표현이 강해지는 달',
      body: '말과 재주가 앞서는 달입니다. 사람을 웃게 만드는 힘도, 선을 넘는 말도 같은 곳에서 나옵니다. 실력으로 증명하고 말은 반 발짝 늦추면 이 달의 기운이 그대로 내 편이 됩니다.',
      do: '아이디어를 문서로 정리해 남에게 보여 주기', avoid: '윗사람·발주처와의 즉석 논쟁'
    },
    편재: {
      theme: '기회가 자주 지나가는 달',
      body: '크고 작은 기회가 여러 번 스쳐 가는 달입니다. 한 번에 크게 잡으려 하기보다 회수가 빠른 자리를 골라 여러 번 잡는 편이 이 사주에 맞습니다. 들어온 돈을 붙잡아 둘 장치도 함께 만드세요.',
      do: '새 수입원 하나를 실험하고 회수 속도 재 보기', avoid: '한 방을 노린 큰 베팅'
    },
    정재: {
      theme: '결실이 차곡차곡 쌓이는 달',
      body: '현실의 숫자가 남는 달입니다. 계약·급여·정산처럼 문서로 확정되는 일이 잘 풀리고, 저축과 상환에도 힘이 붙습니다. 벌기보다 남기는 쪽에 무게를 두면 다음 달이 가벼워집니다.',
      do: '계약·정산·자동이체를 이 달에 확정하기', avoid: '말로만 하는 약속, 현금으로 흘려보내기'
    },
    편관: {
      theme: '압박과 책임이 함께 오는 달',
      body: '해야 할 일이 한꺼번에 몰리는 달입니다. 버티는 것보다 우선순위를 정해 절반만 확실히 해내는 편이 결과가 좋습니다. 몸의 신호를 일정에 먼저 넣어 두세요.',
      do: '할 일 목록에서 절반을 지우고 남은 것에 집중하기', avoid: '무리한 일정, 잠을 줄여 버티기'
    },
    정관: {
      theme: '자리와 평판이 만들어지는 달',
      body: '공식적인 절차와 이름이 힘이 되는 달입니다. 자격·직함·계약처럼 기록으로 남는 일을 이 달에 확정하면 오래 갑니다. 반대로 규칙을 가볍게 넘기면 그대로 평판에 남습니다.',
      do: '자격·계약·공식 절차를 이 달에 마무리하기', avoid: '편법, 서류의 마감 미루기'
    },
    편인: {
      theme: '생각이 깊어지는 달',
      body: '혼자 정리하고 배우는 데 힘이 붙는 달입니다. 밖으로 벌이기보다 안을 채우면 다음 구간의 자산이 됩니다. 다만 생각이 길어져 실행이 밀리기 쉬우니, 배운 것을 하나씩 써 보세요.',
      do: '공부·정리·자료 조사에 시간을 떼어 두기', avoid: '끝나지 않는 구상, 확인되지 않은 걱정'
    },
    정인: {
      theme: '도움과 배움이 들어오는 달',
      body: '사람과 자료가 나를 받쳐 주는 달입니다. 혼자 하려 하지 말고 조언을 구하고, 배움에 돈과 시간을 쓰면 그대로 돌아옵니다. 소개와 추천이 실제 기회로 이어지기 쉬운 때입니다.',
      do: '도움을 청하고, 소개받은 사람에게 먼저 연락하기', avoid: '혼자 다 해결하려는 고집'
    }
  };

  var EL_MONTH_TEXT = {
    같은: '달의 중심에 내 편이 서는 달',
    생: '내가 쓰고 만들기 좋은 달',
    극: '성과가 숫자로 남는 달',
    피극: '책임이 무거워지는 달',
    인성: '받쳐 주는 힘이 들어오는 달'
  };

  /* ---------------- 유틸 ---------------- */
  function elOfGan(g) { return STEM_EL[STEMS.indexOf(g)]; }
  function elOfZhi(z) { return BRANCH_EL[BRANCHES.indexOf(z)]; }
  function yyOfGan(g) { return STEM_YY[STEMS.indexOf(g)]; }
  function koGan(g) { return STEM_KO[STEMS.indexOf(g)]; }
  function koZhi(z) { return BRANCH_KO[BRANCHES.indexOf(z)]; }
  function p2(n) { return n < 10 ? '0' + n : '' + n; }
  /* 받침에 맞춘 조사 */
  function ro(el) { return (el === '토' || el === '수' || el === '화') ? '로' : '으로'; }
  function eul(el) { return (el === '토' || el === '수' || el === '화') ? '를' : '을'; }

  function groupOf(dayEl, el) {
    if (el === dayEl) return '비겁';
    if (GEN[dayEl] === el) return '식상';
    if (CTRL[dayEl] === el) return '재성';
    if (CTRL[el] === dayEl) return '관성';
    return '인성';
  }

  function unseongOf(dayGan, zhi) {
    var start = BRANCHES.indexOf(JANGSAENG[dayGan]);
    var b = BRANCHES.indexOf(zhi);
    var yang = yyOfGan(dayGan) === '양';
    var step = yang ? (b - start + 12) % 12 : (start - b + 12) % 12;
    return UNSEONG[step];
  }

  function relOf(a, b) {
    if (!a || !b) return null;
    if (YUKHAP[a] === b) return { kind: '육합', score: 7, text: '육합(六合)' };
    if (CHUNG[a] === b) return { kind: '충', score: -10, text: '충(沖)' };
    if (HYEONG[a] && HYEONG[a].indexOf(b) > -1) return { kind: '형', score: -6, text: '형(刑)' };
    if (HAE[a] === b) return { kind: '해', score: -4, text: '해(害)' };
    if (PA[a] === b) return { kind: '파', score: -3, text: '파(破)' };
    return null;
  }

  function samhapOf(monthZhi, natalZhis) {
    for (var i = 0; i < SAMHAP.length; i++) {
      var set = SAMHAP[i].br;
      if (set.indexOf(monthZhi) === -1) continue;
      var found = natalZhis.filter(function (z) { return set.indexOf(z) > -1; });
      var others = found.filter(function (z) { return z !== monthZhi; });
      if (others.length >= 2) return { name: SAMHAP[i].name, el: SAMHAP[i].el, full: true };
      if (others.length === 1) return { name: SAMHAP[i].name, el: SAMHAP[i].el, full: false };
    }
    return null;
  }

  function stars(score) {
    if (score >= 85) return 5;
    if (score >= 74) return 4;
    if (score >= 62) return 3;
    if (score >= 52) return 2;
    return 1;
  }

  function scoreLabel(score) {
    if (score >= 85) return '크게 열리는 달';
    if (score >= 74) return '순조롭게 풀리는 달';
    if (score >= 62) return '무난하게 흐르는 달';
    if (score >= 52) return '점검과 정리가 필요한 달';
    return '조심스럽게 흘려보낼 달';
  }

  function nowDaewoon(saju) {
    if (!saju.daewoon || !saju.daewoon.list) return null;
    var y = 2027;
    var list = saju.daewoon.list;
    for (var i = 0; i < list.length; i++) {
      var d = list[i];
      if (!d.isBefore && y >= d.startYear && y <= d.endYear) return d;
    }
    return null;
  }

  function nextDaewoon(saju, cur) {
    if (!cur || !saju.daewoon || !saju.daewoon.list) return null;
    var list = saju.daewoon.list, seen = false;
    for (var i = 0; i < list.length; i++) {
      var d = list[i];
      if (d === cur) { seen = true; continue; }
      if (seen && !d.isBefore) return d;
    }
    return null;
  }

  function natalZhies(saju) {
    var arr = [];
    ['year', 'month', 'day', 'hour'].forEach(function (k) {
      if (saju.pillars[k]) arr.push({ key: k, zhi: saju.pillars[k].zhi, label: { year: '년주', month: '월주', day: '일주', hour: '시주' }[k] });
    });
    return arr;
  }

  /* ---------------- 2027 월별 계산 ---------------- */
  function buildMonths(saju) {
    var dayGan = saju.dayMaster.gan;
    var dayEl = saju.dayMaster.el;
    var ys = saju.yongsin.primary;
    var hee = saju.yongsin.secondary;
    var strongest = saju.elements.strongest[0];
    var missing = saju.elements.missing || [];
    var nz = natalZhies(saju);
    var dw = nowDaewoon(saju);
    var dwGz = dw ? dw.ganZhi : '';

    return MONTHS_2027.map(function (mk) {
      var mgz = mk.gz;
      var mGan = mgz.charAt(0), mZhi = mgz.charAt(1);
      var mElGan = elOfGan(mGan), mElZhi = elOfZhi(mZhi);
      var sipGan = E.sipsin(dayGan, mGan);
      var sipZhi = groupOf(dayEl, mElZhi);
      var unseong = unseongOf(dayGan, mZhi);
      var score = 58;
      var notes = [];
      var rels = [];

      // 1) 달의 지지 오행과 용신
      if (mElZhi === ys) { score += 12; notes.push({ t: '용신 ' + ys + ' 기운이 달의 중심에 들어옵니다', s: 1 }); }
      else if (mElZhi === hee) { score += 7; notes.push({ t: '희신 ' + hee + ' 기운이 받쳐 줍니다', s: 1 }); }
      if (mElGan === ys) score += 4;
      else if (mElGan === hee) score += 2;
      if (mElZhi === strongest && saju.elements.counts[strongest] >= 3) { score -= 6; notes.push({ t: '이미 두터운 ' + strongest + ' 기운이 한 번 더 겹칩니다', s: -1 }); }
      if (missing.indexOf(mElZhi) > -1) { score += 6; notes.push({ t: '비어 있던 ' + mElZhi + ' 기운이 채워집니다', s: 1 }); }

      // 2) 천간 십신
      if (['정재', '정관', '식신', '정인'].indexOf(sipGan) > -1) score += 4;
      if (['겁재', '상관', '편관'].indexOf(sipGan) > -1) score -= 2;

      // 3) 원국 지지와의 관계
      nz.forEach(function (n) {
        var r = relOf(mZhi, n.zhi);
        if (!r) return;
        score += r.score;
        rels.push({ pos: n.label, text: r.text, kind: r.kind, score: r.score });
      });
      var sh = samhapOf(mZhi, nz.map(function (n) { return n.zhi; }));
      if (sh && sh.full) { score += 9; rels.push({ pos: '원국', text: sh.name + ' 삼합', kind: '삼합', score: 9, whole: true }); }
      else if (sh) { score += 4; rels.push({ pos: '원국', text: sh.name + ' 반합', kind: '반합', score: 4, whole: true }); }

      // 4) 대운과의 관계
      if (dwGz) {
        var dz = dwGz.charAt(1);
        var dr = relOf(mZhi, dz);
        if (dr) { score += Math.round(dr.score * 0.5); rels.push({ pos: '대운', text: dr.text, kind: dr.kind, score: Math.round(dr.score * 0.5) }); }
        var dwEl = elOfZhi(dz);
        if (dwEl === mElZhi) score -= 2;
      }

      // 5) 12운성
      if (['장생', '관대', '임관', '제왕'].indexOf(unseong) > -1) score += 4;
      else if (['쇠', '병', '사', '묘', '절'].indexOf(unseong) > -1) score -= 2;

      // 6) 세운과 같은 달(복음)
      if (mgz === '丁未') { score -= 3; notes.unshift({ t: '세운 丁未와 같은 글자가 겹치는 복음(伏吟)의 달입니다', s: -1 }); }

      score = Math.max(30, Math.min(95, Math.round(score)));

      // ---- 문장 조립 ----
      var dms = MONTH_SIPSIN[sipGan] || MONTH_SIPSIN['비견'];
      var paras = [];

      paras.push(
        mk.m + '월은 ' + mGan + '(' + koGan(mGan) + ')' + mZhi + '(' + koZhi(mZhi) + ')의 달입니다. 절기로는 ' + mk.from +
        '부터 ' + mk.to + '까지이고, 천간 ' + mGan + '은 일간 ' + dayGan + '(' + koGan(dayGan) + ') 기준 ' + sipGan +
        ', 지지는 ' + sipZhi + '의 자리입니다. ' + dms.theme + ' — ' + dms.body
      );

      var relText = '';
      if (rels.length) {
        var parts = rels.map(function (r) { return r.pos + (r.whole ? ' ' : ' 지지 ') + r.text; });
        var good = rels.filter(function (r) { return r.score > 0; });
        var bad = rels.filter(function (r) { return r.score < 0; });
        relText = '내 원국과 맞물리는 지점은 ' + parts.join(', ') + '입니다. ';
        if (good.length && !bad.length) relText += '서로 당기는 관계가 먼저 걸리므로 사람과 일이 자연스럽게 이어지는 달입니다. ';
        else if (bad.length && !good.length) relText += '부딪히는 관계가 걸리니, 같은 일을 두 번 확인하고 말의 속도를 늦추는 편이 좋습니다. ';
        else if (good.length && bad.length) relText += '당기는 힘과 부딪히는 힘이 함께 있습니다. 시작은 좋지만 마무리에서 한 번 정리해야 온전히 남습니다. ';
      } else {
        relText = '원국과 특별히 부딪히거나 얽히는 지지는 없어, 흐름이 담백하게 지나가는 달입니다. ';
      }

      var elText = '';
      if (mElZhi === ys) elText = '달의 지지가 용신인 ' + ys + '(' + EL_HANJA[ys] + ') 기운이라, 미뤄 두었던 일을 꺼내면 힘이 실립니다. ';
      else if (mElZhi === hee) elText = '희신 ' + hee + '(' + EL_HANJA[hee] + ') 기운이 받쳐 주어 사람을 만나고 결정을 내리기에 무리가 없습니다. ';
      else if (mElZhi === strongest && saju.elements.counts[strongest] >= 3) elText = '달의 기운이 이미 두터운 ' + strongest + ' 쪽으로 쏠려, 열이 오르기 쉬운 달입니다. 속도를 반으로 줄이세요. ';
      else elText = '달의 지지는 ' + mElZhi + '(' + EL_HANJA[mElZhi] + ') 기운으로, 이 사주에서는 ' + sipZhi + '의 결로 쓰입니다. ';

      paras.push(relText + elText);

      paras.push(
        '12운성으로는 ' + unseong + ' 자리입니다. ' + unseongText(unseong) + ' ' +
        '이 달의 선택 — ' + dms.do + '. 이 달에 미룰 것 — ' + dms.avoid + '.'
      );

      return {
        m: mk.m,
        gz: mgz,
        gzKo: koGan(mGan) + koZhi(mZhi),
        period: mk.from + ' ~ ' + mk.to,
        ganSipsin: sipGan,
        zhiSipsin: sipZhi,
        unseong: unseong,
        score: score,
        stars: stars(score),
        label: scoreLabel(score),
        title: mk.m + '월 · ' + dms.theme,
        line: scoreLabel(score) + '입니다.' + monthLineNote(notes, score),
        paras: paras,
        todo: dms.do,
        avoid: dms.avoid,
        notes: notes,
        rels: rels
      };
    });
  }

  function monthLineNote(notes, score) {
    if (!notes || !notes.length) return '';
    var want = score >= 62 ? 1 : -1;
    var pick = null;
    for (var i = 0; i < notes.length; i++) {
      if (notes[i].s === want) { pick = notes[i]; break; }
    }
    if (!pick && score < 62) pick = { t: '원국과 맞물리는 자리가 많아, 결정을 서두르지 않는 편이 좋습니다' };
    return pick ? ' ' + pick.t + '.' : '';
  }

  function unseongText(u) {
    var map = {
      장생: '새로 시작하는 기운이 살아 있어 첫걸음을 떼기 좋습니다.',
      목욕: '마음이 흔들리기 쉬운 자리라, 결정을 서두르지 않는 편이 좋습니다.',
      관대: '옷을 갖춰 입고 나서는 자리로, 사람 앞에 서는 일이 잘 맞습니다.',
      임관: '맡은 자리가 단단해지는 자리로, 책임을 지는 일이 성과로 남습니다.',
      제왕: '힘이 가장 크게 솟는 자리라, 밀어붙이면 결과가 나오지만 과하면 부딪힙니다.',
      쇠: '속도보다 정리가 필요한 자리로, 벌이기보다 매듭짓는 쪽이 이롭습니다.',
      병: '몸과 마음이 같이 지치기 쉬운 자리라, 일정에 여백을 두세요.',
      사: '끝맺음의 자리로, 미뤄 둔 마무리를 하기에 맞습니다.',
      묘: '안으로 가라앉는 자리라, 밖으로 벌이기보다 안을 돌보는 편이 좋습니다.',
      절: '끊고 다시 잇는 자리로, 정리와 결단이 어울립니다.',
      태: '잉태의 자리로, 아직 드러내기보다 준비하는 편이 좋습니다.',
      양: '자라나는 자리로, 작게 시작한 것을 이어 가기에 맞습니다.'
    };
    return map[u] || '흐름을 지켜보며 움직이면 좋습니다.';
  }

  /* ---------------- 재물 ---------------- */
  function buildWealth(saju, months) {
    var wc = saju.sipsin.counts;
    var dayEl = saju.dayMaster.el;
    var ys = saju.yongsin.primary;
    var str = saju.strength;
    var dw = nowDaewoon(saju);
    var nxt = nextDaewoon(saju, dw);
    var paras = [];
    var rules = [];

    var yearZhiGroup = groupOf(dayEl, '토'); // 2027 未 = 토
    var yearGanGroup = groupOf(dayEl, '화'); // 2027 丁 = 화

    paras.push(
      '2027년의 재물은 두 글자로 먼저 봅니다. 하늘의 丁(정)은 ' + yearGanGroup + ', 땅의 未(미)는 ' + yearZhiGroup +
      '의 자리입니다. 재성이 어디에 앉는지에 따라 이 해의 돈이 어느 통로로 들어오는지가 갈립니다.'
    );

    // 재성 구조
    if (wc.재성 === 0) {
      paras.push(
        '이 사주는 재성이 겉으로 드러나지 않은 구조입니다. 이런 사주에서 돈은 좇아서 오는 것이 아니라, 실력이 값이 붙는 형태로 바뀔 때 들어옵니다. ' +
        '2027년에는 ‘무엇을 팔 것인가’를 먼저 정하고, 그 하나를 반복해서 파는 구조를 만드는 쪽에 힘을 쓰세요. 단기 수익은 작게 여러 번, 대신 회수는 확실하게.'
      );
      if (yearZhiGroup === '재성') {
        paras.push(
          '다만 2027년의 未(미)가 바로 재성의 자리로 들어옵니다. 원국에 없던 재물의 문이 이 해에 열리는 구조라, ' +
          '평소에 하던 일을 ‘상품·서비스·단가’라는 형태로 한 번만 바꿔 보아도 결과가 눈에 보이는 해입니다.'
        );
      }
    } else if (wc.재성 >= 3) {
      paras.push(
        '재성이 ' + wc.재성 + '개로 두텁게 들어와 있습니다. 돈의 흐름을 읽는 감각이 좋고 기회를 현금화하는 타이밍도 빠릅니다. 다만 벌어들이는 힘에 비해 남기는 힘이 약한 구조라, ' +
        '2027년에는 들어온 돈의 일정 비율을 자동으로 떼어 두는 장치를 반드시 만드세요. 이 해의 성패는 번 금액이 아니라 남은 금액으로 갈립니다.'
      );
    } else {
      paras.push(
        '재성이 ' + wc.재성 + '개로 한두 자리에 자리해, 한 우물에서 안정적으로 결실을 내는 구조입니다. 크게 벌기보다 오래 벌기에 맞으니, ' +
        '2027년에는 새 수입원을 넓히기보다 지금 잘 되는 하나를 다듬어 단가를 올리는 쪽이 남는 장사입니다.'
      );
    }

    // 소비 성향
    if (wc.비겁 >= 3) {
      paras.push(
        '새는 곳은 사람과 관련된 자리입니다. 비겁이 ' + wc.비겁 + '개로 강해 지인의 부탁, 동업, 보증처럼 돈과 사람이 함께 움직이는 일에서 새기 쉽습니다. ' +
        '2027년에는 금액이 오가는 관계에 미리 선을 정해 두세요. “이번 한 번은 된다”는 말이 이 사주에서 가장 비싼 말이 됩니다.'
      );
    } else if (wc.식상 >= 2) {
      paras.push(
        '새는 곳은 취향과 표현을 따라가는 자리입니다. 식상이 살아 있어 만들고 내놓는 과정에서 재료·구독·장비 같은 고정 지출이 늘기 쉽습니다. ' +
        '2027년에는 고정비 목록을 한 번 정리하고, 그중 하나를 끊는 것만으로도 한 달 저축 한 번의 효과가 납니다.'
      );
    } else {
      paras.push(
        '새는 곳은 습관적인 자리입니다. 큰 지출보다 매달 반복되는 작은 결제가 이 사주의 재물을 가장 많이 흘립니다. ' +
        '2027년에는 구독 목록을 열어 쓰지 않는 것을 정리하는 것부터 시작하세요.'
      );
    }

    // 투자 성향
    var styleText;
    if (str.label === '신강' || str.label === '태강') {
      styleText = '일간의 힘이 ' + str.label + '(' + str.score + ')으로 강한 편입니다. 스스로 판단하고 밀어붙이는 힘이 좋지만, 그 힘이 투자에서 ‘확신’으로 둔갑하면 위험합니다. ' +
        '2027년 투자는 판단의 크기를 줄이고 횟수를 늘리는 쪽이 안전합니다. 한 번에 큰 금액을 넣기보다 같은 금액을 나눠 넣으세요.';
    } else if (str.label === '신약' || str.label === '태약') {
      styleText = '일간의 힘이 ' + str.label + '(' + str.score + ')으로 여린 편입니다. 혼자 결정하기보다 검증된 규칙과 기록에 기대는 편이 안전합니다. ' +
        '2027년에는 자동이체·분할매수처럼 ‘내가 개입하지 않는 구조’를 먼저 만들고, 판단은 그 위에서만 하세요.';
    } else {
      styleText = '일간의 힘이 중화(' + str.score + ')로 균형이 잡혀 있습니다. 이 사주는 판단과 규칙을 함께 쓸 수 있는 드문 구조라, ' +
        '2027년에는 계좌를 용도별로 나누고(생활·투자·비상금) 각 계좌의 규칙을 종이에 적어 두는 방식이 잘 맞습니다.';
    }
    paras.push(styleText);

    // 대운
    if (dw) {
      paras.push(
        '지금 지나는 ' + dw.ganZhi + ' 대운(' + dw.startYear + '–' + dw.endYear + ', ' + dw.startAge + '–' + dw.endAge + '세)은 ' +
        '천간 ' + dw.ganZhi.charAt(0) + '이 일간 기준 ' + E.sipsin(saju.dayMaster.gan, dw.ganZhi.charAt(0)) + '의 자리입니다. ' +
        (nxt ? '다음 ' + nxt.ganZhi + ' 대운이 ' + nxt.startYear + '년에 열리니, 2027년에 만든 구조가 그 구간의 출발점이 됩니다.' : '이 대운 안에서 만든 구조가 그대로 다음 구간의 바탕이 됩니다.')
      );
    }

    // 좋은 달 / 주의 달
    var sorted = months.slice().sort(function (a, b) { return b.score - a.score; });
    var good = sorted.slice(0, 3).sort(function (a, b) { return a.m - b.m; });
    var care = sorted.slice(-2).sort(function (a, b) { return a.m - b.m; });

    paras.push(
      '2027년 재물에서 특히 힘이 실리는 달은 ' + good.map(function (g) { return g.m + '월(' + g.ganSipsin + ')'; }).join(', ') +
      '입니다. 계약·정산·새 수입원의 시작은 이 달들에 두세요. 반대로 ' + care.map(function (c) { return c.m + '월(' + c.ganSipsin + ')'; }).join(', ') +
      '은 지출이 새기 쉬운 달이라, 큰 결제는 일주일만 미뤄도 결과가 달라집니다.'
    );

    rules.push('들어온 돈의 ' + (wc.재성 >= 3 ? '30%' : '20%') + '는 손대지 않는 계좌로 옮기기 — 금액보다 자동화가 먼저입니다.');
    rules.push('큰 결제는 24시간 뒤에 다시 보기 — 이 사주는 속도가 빠른 만큼 지출도 빠릅니다.');
    rules.push('사람과 돈이 엮이는 일(보증·동업·지인 투자)은 금액을 정해 두고 그 이상은 정중히 거절하기.');
    rules.push('수입이 늘어난 달에는 늘어난 만큼이 아니라, 늘어나기 전 금액만큼만 생활비로 쓰기.');
    rules.push('2027년 12월에 한 해 정산을 하고, 남은 금액의 쓰임을 미리 정해 두기 — 정하지 않은 돈은 반드시 나갑니다.');

    return {
      title: '돈의 구조 — 2027년 재물운과 소비·투자 전략',
      kicker: '財 · 재물',
      paras: paras,
      rules: rules,
      good: good,
      care: care
    };
  }

  /* ---------------- 인연 ---------------- */
  function buildLove(saju, months) {
    var spouse = saju.pillars.day;
    var dayEl = saju.dayMaster.el;
    var weakEl = saju.elements.weakest[0];
    var ys = saju.yongsin.primary;
    var wc = saju.sipsin.counts;
    var isF = saju.input.gender === 'F';
    var paras = [];

    paras.push(
      '배우자궁은 일지 ' + spouse.zhi + '(' + spouse.zhiKo + ')입니다. 여기에 ' + spouse.zhiSipsin + '의 기운이 앉아 있어, 인연이 ' +
      sipsinLove(spouse.zhiSipsin) + ' 쪽으로 맺어집니다. ' +
      (isF ? '여성 사주에서는 관성(' + wc.관성 + ')이 인연의 그릇을 봅니다. ' : '남성 사주에서는 재성(' + wc.재성 + ')이 인연의 그릇을 봅니다. ')
    );

    // 2027 未와 배우자궁
    var r = relOf('未', spouse.zhi);
    if (r && r.kind === '육합') {
      paras.push(
        '2027년의 未(미)가 배우자궁과 육합(六合)을 이룹니다. 인연의 문이 실제로 열리는 해입니다. 새 사람을 만나거나, 이미 있는 관계의 이름이 바뀌는 일이 이 해에 생기기 쉽습니다. ' +
        '다만 합은 ‘가까워짐’이지 ‘완성’은 아니라서, 관계를 제도나 약속으로 확정하는 절차를 미루면 힘이 흩어집니다.'
      );
    } else if (r && r.kind === '충') {
      paras.push(
        '2027년의 未(미)가 배우자궁과 충(沖)을 이룹니다. 관계에 변화가 생기는 해입니다. 변화는 나쁜 것이 아니라, 오래 미뤄 둔 것을 드러내는 과정입니다. ' +
        '다만 충은 말이 세게 나가기 쉬우니, 중요한 대화는 저녁 늦게 하지 말고 낮에 짧게 나누세요.'
      );
    } else if (r && (r.kind === '형' || r.kind === '해' || r.kind === '파')) {
      paras.push(
        '2027년의 未(미)가 배우자궁과 ' + r.text + '의 관계를 이룹니다. 가까운 사이에서 서운함이 쌓이기 쉬운 해입니다. ' +
        '큰 사건보다 사소한 오해가 오래 남는 쪽이니, 확인하지 않은 것을 짐작으로 넘기지 마세요.'
      );
    } else {
      paras.push(
        '2027년의 未(미)는 배우자궁과 직접 얽히지 않습니다. 관계 자체가 크게 흔들리기보다, 이미 있는 관계의 결을 다듬는 해입니다. ' +
        '새 인연은 배우자궁이 반응하는 달(아래)에서 움직일 때 자연스럽습니다.'
      );
    }

    // 부족 오행이 끄는 상대
    paras.push(
      '이 사주에서 가장 얇은 기운은 ' + weakEl + '(' + EL_HANJA[weakEl] + ')입니다. ' + weakEl + '의 결이 강한 사람에게 끌리는 것은 자연스러운 일입니다. ' +
      '그 사람이 내게 없는 것을 채워 주기 때문입니다. 다만 그 끌림만으로 관계를 시작하면 시간이 지나 생활 리듬의 차이가 드러납니다. ' +
      '끌림 다음에 꼭 확인할 것은 대화의 속도와 하루의 시간대입니다.'
    );

    // 잘 맞는 기운 (내가 생하는 기운 · 나를 생하는 기운 중 더 얇은 쪽)
    var matchText = [];
    var drainEl = GEN[dayEl];
    var parentEl = { 화: '목', 토: '화', 금: '토', 수: '금', 목: '수' }[dayEl];
    var counts = saju.elements.counts;
    if (counts[parentEl] <= counts[drainEl]) matchText = [parentEl, drainEl];
    else matchText = [drainEl, parentEl];

    // 배우자궁 지지와 합이 맞는 지지
    var hapZhi = YUKHAP[spouse.zhi];
    var hapAnimal = { 子: '쥐', 丑: '소', 寅: '호랑이', 卯: '토끼', 辰: '용', 巳: '뱀', 午: '말', 未: '양', 申: '원숭이', 酉: '닭', 戌: '개', 亥: '돼지' }[hapZhi];

    paras.push(
      '잘 맞는 기운은 ' + matchText[0] + '(' + EL_HANJA[matchText[0]] + ')·' + matchText[1] + '(' + EL_HANJA[matchText[1]] + ')입니다. 그중에서도 ' + matchText[0] + '의 결을 가진 사람이 내 사주의 빈자리를 정확히 채워 줍니다. ' +
      '지지로 보면 ' + hapZhi + '(' + hapAnimal + ')띠와 육합이 되어, 말이 통하고 생활 리듬이 크게 어긋나지 않습니다. ' +
      '반대로 나와 같은 기운이 지나치게 겹치는 상대는 편하지만 서로의 부족한 곳을 채우지 못해 오래가기 어렵습니다.'
    );

    // 인연이 들어오는 달 (잠금 카드 티저와 같은 함수를 쓴다)
    var loveMonths = loveMonthList(saju, months).map(function (m) { return m + '월'; });

    if (loveMonths.length) {
      paras.push(
        '2027년에 인연의 반응이 오는 달은 ' + loveMonths.slice(0, 6).join(', ') + '입니다. ' +
        '이 달들에 소개·모임·새 사람과의 대화를 일부러 한 번씩 넣어 보세요. 인연은 준비된 자리에서만 움직입니다.'
      );
    }

    var actions = [];
    if (isF) {
      actions.push('관성 ' + wc.관성 + '개 — ' + (wc.관성 === 0 ? '형식보다 감정의 실질을 봅니다. 관계의 이름을 먼저 정해 주는 사람을 만나면 마음이 놓입니다.' : wc.관성 >= 3 ? '좋은 사람을 만나도 스스로 압박을 만듭니다. 상대의 기준에 나를 맞추느라 지치지 마세요.' : '균형이 잡혀 있습니다. 신뢰를 쌓는 데 시간이 걸리지만 한번 맺으면 오래 갑니다.'));
    } else {
      actions.push('재성 ' + wc.재성 + '개 — ' + (wc.재성 === 0 ? '계산이 앞서지 않습니다. 현실 조건을 함께 보는 사람이 곁에 있으면 오래 갑니다.' : wc.재성 >= 3 ? '인연의 폭이 넓은 대신 선택에 시간이 걸립니다. 한 사람에게 집중할 때 관계가 깊어집니다.' : '관계를 현실적으로 꾸려 가는 힘이 있습니다.'));
    }
    actions.push('확인하지 않은 것을 짐작으로 넘기지 않기 — 이 사주의 서운함은 대부분 ‘말하지 않은 것’에서 시작됩니다.');
    actions.push('관계의 속도를 상대에게 맡기지 말고, 내가 원하는 다음 단계를 한 문장으로 말해 두기.');

    return {
      title: '인연의 결 — 2027년 연애·배우자운',
      kicker: '緣 · 인연',
      paras: paras,
      actions: actions,
      spouseZhi: spouse.zhi,
      spouseHap: hapZhi + '(' + hapAnimal + ')'
    };
  }

  /* ---------------- 인연이 들어오는 달 (티저·본문 공용) ---------------- */
  function loveMonthList(saju, months) {
    var isF = saju.input.gender === 'F';
    var spouseZhi = saju.pillars.day.zhi;
    return months.filter(function (mo) {
      var rr = relOf(mo.gz.charAt(1), spouseZhi);
      if (rr && rr.kind === '육합') return true;
      var sp = mo.ganSipsin;
      return sp === (isF ? '정관' : '정재') || sp === (isF ? '편관' : '편재');
    }).map(function (mo) { return mo.m; });
  }

  /* ---------------- 잠금 카드 티저 ----------------
     잠금 카드에 띄우는 궁금증 훅. 모든 문장은 buildMonths 가 만든
     실제 계산값(용신·희신·십신·합·충·형·해·파·12운성)에서만 나온다.
     계산에 없는 예언이나 겁주는 문장은 넣지 않는다. */
  var SIPSIN_TEASER = {
    비견: '내 힘으로 밀어붙이는 자리',
    겁재: '경쟁과 속도가 붙는 자리',
    식신: '만들어 내놓는 자리',
    상관: '표현이 강해지는 자리',
    편재: '기회가 자주 지나가는 재물 자리',
    정재: '결실이 차곡차곡 쌓이는 재물 자리',
    편관: '책임과 압박이 함께 오는 자리',
    정관: '자리와 평판이 만들어지는 자리',
    편인: '생각이 깊어지는 자리',
    정인: '도움과 배움이 들어오는 자리'
  };

  function byWeight(a, b) { return b.w - a.w; }

  function relWho(positions) {
    var natal = positions.filter(function (p) { return p !== '대운'; });
    var out = natal.length ? '원국 ' + natal.join('·') : '';
    if (positions.indexOf('대운') > -1) out += (out ? '·' : '') + '대운';
    return out;
  }

  /* 받침에 맞춘 ‘와/과’ — relWho 결과(…주·…운)에 붙인다 */
  function wa(word) {
    var c = word.charCodeAt(word.length - 1);
    if (c >= 0xAC00 && c <= 0xD7A3) return (c - 0xAC00) % 28 === 0 ? '와' : '과';
    return '와';
  }

  function relSubject(positions) {
    var who = relWho(positions);
    return who + wa(who);
  }

  /* 한 달의 점수 구성 요소를 문장 조각으로 풀어 둔다. */
  function monthPhrases(mo, saju) {
    var ys = saju.yongsin.primary;
    var hee = saju.yongsin.secondary;
    var strong = saju.elements.strongest[0];
    var strongN = saju.elements.counts[strong];
    var missing = saju.elements.missing || [];
    var mz = mo.gz.charAt(1), mg = mo.gz.charAt(0);
    var mzEl = elOfZhi(mz), mgEl = elOfGan(mg);
    var plus = [], minus = [];

    if (mzEl === ys) plus.push({ w: 7, t: '용신 ' + ys + '(' + EL_HANJA[ys] + ') 기운이 달의 중심에 들어오는 달' });
    else if (mzEl === hee) plus.push({ w: 6, t: '희신 ' + hee + '(' + EL_HANJA[hee] + ') 기운이 받쳐 주는 달' });
    if (mgEl === ys && mzEl !== ys) plus.push({ w: 3, t: '천간까지 용신 ' + ys + ' 기운이 앉는 달' });
    if (missing.indexOf(mzEl) > -1) plus.push({ w: 5, t: '비어 있던 ' + mzEl + '(' + EL_HANJA[mzEl] + ') 기운이 채워지는 달' });

    var hap = [], chung = [], hyeong = [], hae = [], pa = [];
    var samhap = null, banhap = null;
    (mo.rels || []).forEach(function (r) {
      if (r.kind === '육합') hap.push(r.pos);
      else if (r.kind === '삼합') samhap = r;
      else if (r.kind === '반합') banhap = r;
      else if (r.kind === '충') chung.push(r.pos);
      else if (r.kind === '형') hyeong.push(r.pos);
      else if (r.kind === '해') hae.push(r.pos);
      else if (r.kind === '파') pa.push(r.pos);
    });

    if (hap.length) plus.push({ w: 7, t: relSubject(hap) + ' 육합(六合)이 맞물리는 달' });
    if (samhap) plus.push({ w: 8, t: '원국과 ' + samhap.text + '이 완성되는 달' });
    else if (banhap) plus.push({ w: 5, t: '원국과 ' + banhap.text + '이 걸리는 달' });

    if (chung.length) minus.push({ w: 9, t: relSubject(chung) + ' 충(沖)이 ' + (chung.length > 1 ? '겹치는' : '걸리는') + ' 달' });
    if (hyeong.length) minus.push({ w: 6, t: relSubject(hyeong) + ' 형(刑)이 걸리는 달' });
    if (hae.length) minus.push({ w: 5, t: relSubject(hae) + ' 해(害)가 걸리는 달' });
    if (pa.length) minus.push({ w: 4, t: relSubject(pa) + ' 파(破)가 걸리는 달' });
    if (mo.gz === '丁未') minus.push({ w: 5, t: '세운과 같은 글자가 겹치는 복음(伏吟)의 달' });
    if (mzEl === strong && strongN >= 3) minus.push({ w: 4, t: '이미 두터운 ' + strong + ' 기운이 한 번 더 겹치는 달' });

    return { plus: plus.sort(byWeight), minus: minus.sort(byWeight) };
  }

  function buildTeaser(saju) {
    var months = buildMonths(saju);
    var ys = saju.yongsin.primary;
    var hee = saju.yongsin.secondary;
    var style = EL_STYLE[ys] || EL_STYLE['토'];

    var desc = months.slice().sort(function (a, b) { return b.score - a.score || a.m - b.m; });
    var asc = months.slice().sort(function (a, b) { return a.score - b.score || a.m - b.m; });

    /* 1) 가장 힘이 실리는 달 — 최고 점수 달 + 그 점수를 만든 실제 항목 */
    var hi = desc[0];
    var hiPh = monthPhrases(hi, saju).plus;
    var hiWhy = hiPh.length ? hiPh[0].t : '이 사주에서 가장 높은 점수로 잡힌 달';
    var hiSip = '천간 ' + hi.gz.charAt(0) + '(' + koGan(hi.gz.charAt(0)) + ') ' + hi.ganSipsin +
      '(' + (SIPSIN_TEASER[hi.ganSipsin] || '이 달의 결') + ')이 앉아 있어요';

    /* 2) 주의·전환점 달 — 가장 낮은 점수 달(충·형·해·파가 있으면 그중 최저) */
    var lo = asc[0], loPh = [];
    for (var i = 0; i < asc.length && i < 3; i++) {
      var m = monthPhrases(asc[i], saju).minus;
      if (m.length) { lo = asc[i]; loPh = m; break; }
    }
    if (!loPh.length) loPh = monthPhrases(lo, saju).minus;
    var loWhy = loPh.length ? loPh[0].t : '이 해 흐름이 가장 약하게 잡힌 달';

    /* 3) 인연이 반응하는 달 (본문 인연 챕터와 같은 계산) */
    var loveMs = loveMonthList(saju, months);
    var spouseRel = relOf('未', saju.pillars.day.zhi);
    var loveNote = '';
    if (loveMs.length && spouseRel && spouseRel.kind === '육합') {
      loveNote = ' 2027년 未(미)가 배우자궁과 육합을 이루는 해라 더 또렷하게 잡혀요.';
    } else if (loveMs.length && spouseRel && spouseRel.kind === '충') {
      loveNote = ' 2027년 未(미)가 배우자궁과 충(沖)을 이루니 관계의 변화도 함께 봐야 해요.';
    }

    var bars = months.map(function (mo) {
      var h = Math.round(10 + (mo.score - 30) / 65 * 26);
      var cls = 'pm-bar' + (mo.m === hi.m ? ' is-hi' : mo.m === lo.m ? ' is-lo' : '');
      return '<span class="' + cls + '" style="height:' + h + 'px"></span>';
    }).join('');

    var barLabels = months.map(function (mo) {
      var key = mo.m === hi.m ? ' is-hi' : mo.m === lo.m ? ' is-lo' : '';
      return '<span class="' + key.replace(/^ /, '') + '">' + mo.m + '</span>';
    }).join('');

    return {
      best: { m: hi.m, line: hiWhy, sip: hiSip },
      caution: { m: lo.m, line: loWhy, hasRel: !!loPh.length },
      love: { months: loveMs, note: loveNote },
      luck: { el: ys, hanja: EL_HANJA[ys], color: style.color, dir: style.dir },
      bars: bars,
      barLabels: barLabels
    };
  }

  /* ---------------- 개운법 ---------------- */
  function buildLuck(saju) {
    var ys = saju.yongsin.primary;
    var hee = saju.yongsin.secondary;
    var strong = saju.elements.strongest[0];
    var strongN = saju.elements.counts[strong];
    var missing = saju.elements.missing || [];
    var style = EL_STYLE[ys];
    var heeStyle = EL_STYLE[hee];
    var paras = [];
    var items = [];

    paras.push(
      '이 사주의 용신은 ' + ys + '(' + EL_HANJA[ys] + '), 희신은 ' + hee + '(' + EL_HANJA[hee] + ')입니다. ' +
      '용신은 부족해서 채워야 하는 기운이고, 희신은 그 기운을 도와주는 기운입니다. 개운은 거창한 것이 아니라, 이 두 기운을 매일 생활에 조금씩 들이는 일입니다.'
    );

    paras.push(
      '2027년 정미(丁未)년은 화(火)와 토(土)가 함께 들어오는 해입니다. ' +
      (strong === '화' || strong === '토'
        ? (strongN >= 3
          ? '이미 ' + strong + ' 기운이 ' + strongN + '개로 두터운 사주라, 이 해에는 열이 과해지기 쉽습니다. 채우는 개운보다 덜어내는 개운이 먼저입니다.'
          : '이 해에 ' + strong + ' 기운이 한 번 더 들어옵니다. 두텁지는 않지만 같은 기운이 반복해 오니, ' + ys + ' 기운으로 받쳐 균형을 잡는 것이 좋습니다.')
        : '이 사주에는 ' + strong + ' 기운이 상대적으로 두텁고 ' + ys + ' 쪽이 얕아, 이 해의 화 기운을 ' + ys + ro(ys) + ' 흘려보내고 ' + ys + eul(ys) + ' 단단히 채우는 것이 핵심입니다.')
    );

    items.push({ k: '색', v: style.color + ' 계열을 가까이 두기 — 지갑·휴대폰 케이스·속옷처럼 매일 닿는 것부터' });
    items.push({ k: '방위', v: style.dir + ' — 책상과 침대의 머리를 그쪽으로 두거나, 산책 코스를 그 방향으로 잡기' });
    items.push({ k: '숫자', v: style.num + ' — 금액·시간·날짜를 고를 때 이 숫자를 먼저 떠올리기' });
    items.push({ k: '계절·시간', v: style.season + ', ' + style.time + ' — 중요한 결정과 대화는 이 시간대에' });
    items.push({ k: '장소', v: style.place + ' — 막힐 때 20분만 걸어도 판단이 정리됩니다' });
    items.push({ k: '음식', v: style.food + ' — 기분이 가라앉는 날 의식적으로 챙기기' });
    items.push({ k: '습관', v: style.habit });
    items.push({ k: '희신 보조', v: hee + '의 결도 함께 — ' + heeStyle.word + '의 기운을 주 2~3회 의식적으로 넣어 주세요(' + heeStyle.habit + ')' });

    if (missing.length) {
      items.push({
        k: '빈자리',
        v: '완전히 비어 있는 ' + missing.join('·') + ' 기운 — ' + EL_STYLE[missing[0]].color + ' 색과 ' +
          EL_STYLE[missing[0]].dir + ' 방위를 일상에 조금씩 들여 채우기'
      });
    }

    return {
      title: '맞춤 개운법 — 색·방위·습관',
      kicker: '運 · 개운',
      paras: paras,
      items: items,
      primary: ys,
      secondary: hee,
      colorHex: style.hex
    };
  }

  /* ---------------- 전체 ---------------- */
  function build(saju) {
    var months = buildMonths(saju);
    var wealth = buildWealth(saju, months);
    var love = buildLove(saju, months);
    var luck = buildLuck(saju);

    var avg = Math.round(months.reduce(function (s, m) { return s + m.score; }, 0) / months.length);
    var s27 = saju.seun && saju.seun[2027];
    var dw = nowDaewoon(saju);

    var overviewParas = [];
    overviewParas.push(
      '2027년은 정미(丁未)년입니다. 하늘의 丁(정)은 음(陰)의 불, 땅의 未(미)는 여름의 흙입니다. ' +
      '불이 흙을 데우는 구조라 이 해의 기운은 ‘데우고 익히는’ 쪽으로 흐릅니다. 급하게 터지는 한 방보다, 오래 데워 완성되는 결실에 맞는 해입니다.'
    );

    if (s27) {
      overviewParas.push(
        '내 일간 ' + saju.dayMaster.gan + '(' + koGan(saju.dayMaster.gan) + ') 기준으로 세운의 천간 丁은 ' + s27.ganSipsin +
        ', 지지 未는 ' + s27.zhiSipsin + '의 자리입니다. ' + seunLine(s27.ganSipsin) +
        (dw ? ' 여기에 지금 지나는 ' + dw.ganZhi + ' 대운(' + dw.startYear + '–' + dw.endYear + ')이 겹치면서, 2027년의 성격이 조금 더 구체적으로 정해집니다.' : '')
      );
    }

    var yearRel = relOf('未', saju.pillars.day.zhi);
    overviewParas.push(
      '이 해를 한 문장으로 줄이면 이렇습니다 — ' +
      (avg >= 78 ? '흐름이 내 편인 해입니다. 벌여 둔 것을 실제 결과로 바꾸는 데 쓰세요.'
        : avg >= 66 ? '크게 흔들리지 않는 해입니다. 새로 벌이기보다 이미 가진 것을 다듬으면 남는 해입니다.'
          : '속도를 조절해야 하는 해입니다. 벌이기보다 지키고, 결정보다 정리에 힘을 쓰면 손실이 적습니다.') +
      (yearRel && yearRel.kind === '육합' ? ' 특히 세운의 未가 내 일지와 육합을 이루어, 사람과 관계에서 실제 변화가 생기기 쉬운 해입니다.' : '')
    );

    var best = months.slice().sort(function (a, b) { return b.score - a.score; }).slice(0, 3).map(function (m) {
      return { m: m.m, score: m.score, title: m.title, why: m.line };
    });
    var caution = months.slice().sort(function (a, b) { return a.score - b.score; }).slice(0, 3).map(function (m) {
      return { m: m.m, score: m.score, title: m.title, why: m.line };
    });

    return {
      year: 2027,
      name: saju.input.name || '',
      age2027: 2027 - saju.solar.year + 1,
      dayMaster: saju.dayMaster,
      avg: avg,
      stars: stars(avg),
      grade: scoreLabel(avg),
      hasHour: !!saju.input.hourKnown,
      months: months,
      monthsNote: '월별 흐름은 절기(節氣) 기준입니다. 2027년은 2월 4일 입춘(立春)에 정미년이 열리므로, 1월 1~4일은 2026년 병오년의 마지막 월건인 경자(庚子)월에 속합니다.',
      overview: {
        kicker: '總評 · 2027',
        title: '2027 정미년 — 데우고 익히는 해',
        paras: overviewParas
      },
      best: best,
      caution: caution,
      wealth: wealth,
      love: love,
      luck: luck
    };
  }

  function seunLine(s) {
    var map = {
      비견: '내 힘으로 판을 버티는 자리라, 혼자 결정하고 혼자 책임지는 일이 늘어납니다.',
      겁재: '경쟁과 속도가 붙는 자리라, 사람과 돈이 함께 움직이는 일에서 새기 쉽습니다.',
      식신: '만들고 내놓는 자리라, 오래 준비한 것을 세상에 꺼내기 좋습니다.',
      상관: '표현이 강해지는 자리라, 실력으로 증명하면 이름이 남습니다.',
      편재: '기회가 자주 지나가는 자리라, 회수 속도가 빠른 자리를 골라야 합니다.',
      정재: '현실의 결실이 쌓이는 자리라, 계약과 저축에 힘이 붙습니다.',
      편관: '압박과 책임이 함께 오는 자리라, 우선순위를 정해 절반만 해내는 용기가 필요합니다.',
      정관: '자리와 평판이 만들어지는 자리라, 공식적인 절차와 이름을 확정하기 좋습니다.',
      편인: '생각이 깊어지는 자리라, 벌이기보다 정리하고 배우는 쪽이 다음 해의 자산이 됩니다.',
      정인: '도움과 후원이 들어오는 자리라, 혼자 하지 말고 배움과 조언에 투자하세요.'
    };
    return map[s] || '흐름을 읽으며 움직이면 좋습니다.';
  }

  function sipsinLove(s) {
    var map = {
      비견: '친구처럼 대등한 사이', 겁재: '경쟁과 자극이 있는 사이',
      식신: '편안하고 잘 먹고 잘 웃는 사이', 상관: '말이 잘 통하는 사이',
      편재: '설렘이 먼저 오는 사이', 정재: '현실을 함께 계산하는 사이',
      편관: '강하게 끌리지만 긴장이 있는 사이', 정관: '서로의 자리를 존중하는 사이',
      편인: '이해받는 느낌이 중요한 사이', 정인: '보호받고 안정되는 사이'
    };
    return map[s] || '편안한 사이';
  }

  global.SajuPremium = {
    build: build,
    teaser: buildTeaser,
    checkCode: checkCode,
    normalizeCode: normalizeCode,
    isUnlocked: isUnlocked,
    unlock: unlock,
    lock: lock,
    sha256: sha256,
    LITTLY_URL: LITTLY_URL,
    PRICE: '2,900',
    STORE_KEY: STORE_KEY
  };
})(typeof window !== 'undefined' ? window : this);
