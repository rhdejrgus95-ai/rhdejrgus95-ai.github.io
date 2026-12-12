/* ============================================================
   readings.js — 만세력 엔진 기반 맞춤 풀이
   계산된 사주(일간·오행·십신·대운·세운)를 조합해 리포트를 만든다.
   ============================================================ */
(function (global) {
  'use strict';

  var E = global.SajuEngine;
  var EL_HANJA = E.EL_HANJA, EL_COLOR = E.EL_COLOR;
  var EL_GENERATES = E.EL_GENERATES, EL_CONTROLS = E.EL_CONTROLS, EL_PARENT = E.EL_PARENT;

  var DAY_MASTER = {
    '甲': {
      image: '땅을 뚫고 곧게 하늘로 오르는 큰 나무',
      core: '한번 세운 뜻을 굽히지 않는 곧음이 이 사람의 뼈대입니다. 앞을 내다보고 먼저 길을 내는 사람이라, 남들이 아직 이야기하지 않은 일을 먼저 시작하는 자리에서 힘을 냅니다.',
      shadow: '곧은 만큼 휘어질 때 크게 상하고, 도움을 청하기보다 혼자 버티는 쪽을 택합니다.',
      work: '기준을 세우고 판을 키우는 일, 새로 시작하는 프로젝트의 첫 삽을 뜨는 역할이 어울립니다.',
      love: '표현이 투박해도 책임은 확실히 지는 사람입니다. 상대에게는 그 무뚝뚝함이 오히려 안정으로 읽힙니다.'
    },
    '乙': {
      image: '담장을 타고 유연하게 뻗는 덩굴과 풀',
      core: '부드러운 방식으로 결국 원하는 자리에 도달하는 사람입니다. 강하게 밀지 않고 상대의 결을 타고 들어가며, 눈에 띄지 않는 곳에서 판을 정리합니다.',
      shadow: '관계의 눈치를 오래 살피다 정작 자기 몫을 미루고, 결정을 남에게 넘기는 순간이 있습니다.',
      work: '기획·조율·디자인처럼 사람과 흐름 사이를 잇는 일, 판을 부드럽게 다듬는 역할이 맞습니다.',
      love: '상대의 기분을 먼저 읽고 맞춰 주는 편이라 함께 있으면 편안합니다. 다만 서운함을 오래 쌓아 두는 습관은 조심할 지점입니다.'
    },
    '丙': {
      image: '가림 없이 세상을 비추는 한낮의 태양',
      core: '속이 환하고 열정이 겉으로 드러나는 사람입니다. 좋다 싫다가 분명해 사람들이 이 사람을 통해 분위기를 읽고, 존재 자체가 판의 온도를 올립니다.',
      shadow: '빠르게 타오르는 만큼 열이 식는 것도 빠릅니다. 시작한 일의 마무리에서 힘이 빠지기 쉽습니다.',
      work: '사람 앞에 서는 일, 알리고 설득하는 일, 무대가 있는 자리에서 성과가 납니다.',
      love: '감정이 얼굴에 그대로 쓰여 오해가 적고, 좋아하면 숨기지 못합니다. 관계의 온도를 높이는 쪽이 늘 이 사람입니다.'
    },
    '丁': {
      image: '어둠 속에서 오래 타는 등잔의 불꽃',
      core: '겉은 조용한데 안에서는 꺼지지 않는 온도가 도는 사람입니다. 마음에 든 사람과 일에는 유난히 오래 정성을 쏟고, 섬세한 감각으로 남이 놓친 것을 잡아냅니다.',
      shadow: '생각이 많아 혼자 앓고, 표현하지 않은 채 서운함을 쌓는 날이 있습니다.',
      work: '전문성이 쌓일수록 빛나는 일, 하나를 깊게 파는 연구·콘텐츠·돌봄의 영역이 어울립니다.',
      love: '한 사람에게 마음을 오래 두는 편입니다. 다만 상대가 그 온기를 알아채지 못하면 혼자 식어 버릴 수 있습니다.'
    },
    '戊': {
      image: '쉽게 흔들리지 않는 큰 산',
      core: '무게 중심이 잡힌 사람입니다. 급한 말에 흔들리지 않고 제자리를 지키며, 사람들이 기댈 곳이 필요할 때 이 사람 곁으로 옵니다.',
      shadow: '한번 정한 방향을 바꾸기 어려워, 상황이 달라졌는데도 익숙한 방식을 고집할 때가 있습니다.',
      work: '조직을 안정시키는 일, 오래 가는 기반을 쌓는 일, 신뢰가 자산이 되는 영역이 맞습니다.',
      love: '표현보다 행동으로 마음을 보입니다. 말이 적어 상대가 확인하고 싶어 할 수 있으니 가끔은 입 밖으로 꺼내 주세요.'
    },
    '己': {
      image: '곡식을 기르는 기름진 밭',
      core: '사람과 일을 실제로 자라게 하는 사람입니다. 화려한 말보다 손에 잡히는 결과로 증명하고, 주변을 챙기느라 정작 자기 몫을 뒤로 미룹니다.',
      shadow: '속으로 계산이 많고, 거절하지 못해 일을 떠안는 패턴이 반복될 수 있습니다.',
      work: '기획을 실행으로 옮기는 일, 살림과 운영을 맡는 자리, 사람을 키우는 역할이 어울립니다.',
      love: '챙기고 맞춰 주는 방식이 사랑의 언어입니다. 다만 상대가 당연하게 여기면 서운함이 오래 남습니다.'
    },
    '庚': {
      image: '불순물을 쳐내는 단단한 쇠와 칼',
      core: '결단이 빠르고 선이 분명한 사람입니다. 애매한 것을 오래 두지 못해 정리하고 끊어내는 데 능하고, 그 결단력이 위기에서 힘이 됩니다.',
      shadow: '말이 칼처럼 날카로워질 때가 있어, 옳은 말인데도 상처로 남습니다.',
      work: '문제를 정리하고 구조를 세우는 일, 원칙이 중요한 자리, 결단이 필요한 역할이 맞습니다.',
      love: '좋아하면 직진하고 아니면 선을 긋습니다. 상대에게는 그 분명함이 신뢰로 다가갑니다.'
    },
    '辛': {
      image: '다듬어질수록 빛나는 보석',
      core: '감각이 정교하고 기준이 높은 사람입니다. 완성도를 좀처럼 타협하지 않아 결과물의 밀도가 남다르고, 사람과 일을 가리는 눈이 정확합니다.',
      shadow: '스스로에게 엄격한 나머지 시작 전에 지치거나, 사소한 결점에 오래 머뭅니다.',
      work: '완성도가 곧 경쟁력인 일 — 디자인·편집·브랜딩·전문직에서 강합니다.',
      love: '마음에 드는 사람에게는 다정하고 섬세합니다. 다만 기대치가 높아 실망도 쉽게 쌓입니다.'
    },
    '壬': {
      image: '막힘없이 흐르는 큰 강과 바다',
      core: '생각이 넓고 흐름을 읽는 사람입니다. 국소에 머물지 않고 큰 그림을 그리며, 여러 사람과 정보를 연결해 판을 만듭니다.',
      shadow: '폭이 넓은 만큼 깊이가 얕아질 수 있고, 벌여 놓은 일이 많아 마무리가 밀립니다.',
      work: '사람과 자원을 잇는 일, 기획·영업·네트워킹, 물류처럼 흐름을 다루는 영역이 어울립니다.',
      love: '자유를 존중하는 관계를 원합니다. 구속이 심해지면 마음이 먼저 멀어집니다.'
    },
    '癸': {
      image: '조용히 스며들어 만물을 적시는 이슬비',
      core: '섬세하게 감지하고 조용히 파고드는 사람입니다. 겉으로 크게 나서지 않지만 상대의 마음과 판의 이면을 일찍 알아챕니다.',
      shadow: '생각이 많고 예민해, 확인되지 않은 걱정에 에너지를 쓰는 날이 있습니다.',
      work: '깊이 파고드는 분석·연구·글쓰기, 사람의 마음을 다루는 상담·교육이 맞습니다.',
      love: '천천히 마음을 열고, 한번 열면 오래 갑니다. 상대의 작은 신호를 놓치지 않는 사람입니다.'
    }
  };

  var ELEMENT_FLAVOR = {
    목: { strong: '시작하는 힘', color: '성장' },
    화: { strong: '드러내는 힘', color: '열정' },
    토: { strong: '붙잡아 두는 힘', color: '안정' },
    금: { strong: '정리하는 힘', color: '결단' },
    수: { strong: '흘려보내는 힘', color: '지혜' }
  };

  var ELEMENT_LACK = {
    목: '목(木)은 시작과 계획의 기운입니다. 이 기운이 비어 있으면 벌어진 일을 붙잡고 새로 여는 타이밍이 늦어지기 쉽습니다. 작은 계획을 종이에 적어 첫 단계를 오늘 안에 떼는 습관이 이 빈자리를 채웁니다.',
    화: '화(火)는 드러냄과 열기의 기운입니다. 이 기운이 비어 있으면 실력에 비해 바깥으로 알려지는 폭이 좁습니다. 만든 것을 세상에 한 번 더 노출하는 자리를 일부러 만드는 편이 좋습니다.',
    토: '토(土)는 중심과 축적의 기운입니다. 이 기운이 비어 있으면 일이 벌어지고도 남는 것이 적습니다. 성과를 기록으로 남기고, 익숙한 생활 리듬을 하나 정해 두는 것이 중심을 잡아 줍니다.',
    금: '금(金)은 정리와 결단의 기운입니다. 이 기운이 비어 있으면 정작 끊어야 할 것을 오래 붙잡습니다. 보류 중인 일을 하나 골라 끝내거나 접는 연습이 운의 흐름을 트어 줍니다.',
    수: '수(水)는 흐름과 쉼의 기운입니다. 이 기운이 비어 있으면 밀어붙이다 지치기 쉽습니다. 비우는 시간, 즉 아무것도 하지 않는 저녁을 일정에 먼저 넣는 것이 보약이 됩니다.'
  };

  var SIPSIN_TEXT = {
    비겁: {
      name: '비겁(比劫)',
      line: '내 힘으로 밀고 나가는 자립의 기운',
      body: '비겁이 많다는 것은 곧 내 힘으로 판을 버티는 사람이라는 뜻입니다. 남에게 기대기보다 직접 부딪혀 길을 만들고, 동업이나 팀에서는 주도권을 쥐려는 성향이 강합니다. 다만 사람과 돈이 함께 나가는 자리(보증·동업·지인 투자)에서는 경계선을 미리 정해 두는 편이 안전합니다.'
    },
    식상: {
      name: '식상(食傷)',
      line: '안에 있는 것을 꺼내 세상에 내놓는 기운',
      body: '식상이 많다는 것은 표현과 생산의 힘이 살아 있다는 뜻입니다. 만들고 쓰고 말하는 일에서 성취가 나고, 내가 낸 아이디어가 수익으로 이어지는 구조에 강합니다. 다만 말과 결과가 앞서면 주변과 마찰이 생기니, 내놓은 뒤의 정리 단계를 함께 챙기면 좋습니다.'
    },
    재성: {
      name: '재성(財星)',
      line: '현실의 결실과 소유를 다루는 기운',
      body: '재성이 많다는 것은 돈과 사람을 현실적으로 다루는 감각이 있다는 뜻입니다. 숫자에 대한 감이 빠르고 기회를 현금화하는 타이밍을 압니다. 다만 벌기만 하고 남기는 구조가 약해지기 쉬우니, 들어온 것의 일정 비율을 자동으로 묶어 두는 장치가 필요합니다.'
    },
    관성: {
      name: '관성(官星)',
      line: '책임과 질서, 사회적 자리를 만드는 기운',
      body: '관성이 많다는 것은 조직과 규칙 안에서 자리를 잡는 힘이 있다는 뜻입니다. 맡은 일을 끝까지 책임지고, 직함과 평판이 실제 성과로 이어집니다. 다만 스스로에게 거는 기준이 지나치면 압박으로 돌아오니, 완벽하지 않아도 내보내는 연습이 필요합니다.'
    },
    인성: {
      name: '인성(印星)',
      line: '받아들이고 배워 나를 채우는 기운',
      body: '인성이 많다는 것은 배움과 흡수가 빠르다는 뜻입니다. 문서·자격·전문성이 곧 자산이 되고, 누군가의 도움과 후원이 흐름을 여는 열쇠가 됩니다. 다만 생각이 길어져 실행이 늦어지기 쉬우니, 배운 것을 바로 한 번 써 보는 습관이 균형을 만듭니다.'
    }
  };

  var TOPIC_EXTRA = {
    overall: {
      title: '삶의 축 — 이 사람이 오래 갈 자리',
      build: function (c) {
        var strongest = c.el.strongest[0];
        return [
          '사주에서 가장 무거운 기운은 ' + elLabel(strongest) + '입니다. ' + ELEMENT_FLAVOR[strongest].strong +
          '이 이 사람의 기본 엔진이고, 잘 풀릴 때는 이 힘이 그대로 성과가 됩니다.',
          '일간 ' + c.dm.hanja + '(' + c.dm.ko + ')의 힘이 ' + c.str.label + ' 쪽으로 잡혀 있어, ' +
          (c.str.label.indexOf('신강') > -1 || c.str.label === '태강'
            ? '일에 몰입하면 주변이 따라오지 못할 만큼 밀어붙입니다. 그래서 중간에 한 번씩 판을 정리하는 사람을 곁에 두는 것이 중요합니다.'
            : '혼자 밀어붙이기보다 판을 만들어 주는 환경과 사람을 만날 때 힘이 배가됩니다. 내가 약한 것이 아니라, 힘을 실을 곳을 고르는 것이 관건입니다.'),
          '용신으로 잡힌 ' + elLabel(c.ys.primary) + ' 기운을 생활에 자주 들이는 것이 이 사주의 균형점입니다. ' +
          yongsinAction(c.ys.primary)
        ];
      }
    },
    wealth: {
      title: '돈의 구조 — 들어오는 길과 새는 곳',
      build: function (c) {
        var w = c.sipCounts.재성, s = c.sipCounts.식상, g = c.sipCounts.관성;
        var out = [];
        out.push('버는 길을 세 갈래로 나눠 보겠습니다. 첫째는 실력을 값이 붙는 형태로 바꾸는 길 — 지금 가진 것 중 누군가 돈을 내고 사 갈 만한 하나를 골라 이번 달 안에 형태를 만들어 두세요. 둘째는 사람을 통해 들어오는 길 — 이 사주는 인연이 수익의 통로가 되는 자리가 있으니, 최근 만난 사람 중 한 명에게 이유를 붙여 연락해 보는 것이 좋습니다. 셋째는 남기는 길 — 들어온 돈의 20%를 손대지 않는 계좌로 먼저 보내는 장치입니다.');
        if (c.sipCounts.비겁 >= 2) {
          out.push('새는 곳은 사람과 관련된 자리입니다. 지인의 부탁, 동업, 보증처럼 ‘돈과 사람이 함께 움직이는 일’에서 새기 쉬우니, 금액이 오가는 관계에는 미리 선을 정해 두세요.');
        } else if (s >= 2) {
          out.push('새는 곳은 표현과 취향을 따라가는 자리입니다. 만들고 내놓는 과정에서 재료·구독·장비 같은 고정 지출이 늘기 쉬우니, 고정비 목록을 한 번 정리하고 줄일 수 있는 것을 하나 줄이세요.');
        } else {
          out.push('새는 곳은 습관적인 자리입니다. 큰 지출보다 매달 반복되는 작은 결제가 이 사주의 재물을 가장 많이 흘립니다. 구독 목록을 한 번 열어 보세요.');
        }
        out.push(
          g >= 2
            ? '관성이 함께 강해 조직·자격의 울타리 안에서 쌓는 방식도 잘 맞습니다. 다만 규칙이 많은 곳에 오래 있으면 답답해지니, 자율성이 남아 있는 자리를 고르세요.'
            : '혼자 판을 여는 쪽이 편한 사주라, 큰 판보다 회수 속도가 빠른 작은 판을 여러 번 여는 편이 재물의 흐름에 맞습니다.'
        );
        out.push(
          '올해 ' + c.age.korean + '세, ' + c.dwNowText + '을 지나는 중입니다.' +
          (c.nextDw ? ' 다음 ' + c.nextDw.ganZhi + ' 대운(' + c.nextDw.startYear + '–' + c.nextDw.endYear + ')까지 ' +
            (c.nextDw.startYear - c.age.nowYear) + '년 남았으니, 지금 벌이는 이 대운 안에 구조로 만들어 두어야 다음 구간이 가벼워집니다.' : '')
        );
        return out;
      }
    },
    love: {
      title: '인연의 결 — 배우자궁이 말하는 것',
      build: function (c) {
        var spouse = c.pillars.day;
        var out = [];
        out.push('일지 ' + spouse.zhi + '(' + spouse.zhiKo + ')가 배우자궁입니다. 여기에 ' + spouse.zhiSipsin + '의 기운이 앉아 있어, 인연이 ' + sipsinLove(spouse.zhiSipsin) + ' 쪽으로 맺어집니다.');
        if (c.sipCounts.관성 >= 2) out.push('관성이 많아 관계에서 책임과 형식을 중요하게 여깁니다. 애매한 사이를 오래 두기보다 관계의 이름을 분명히 하는 쪽이 마음이 편한 사람입니다.');
        else if (c.sipCounts.비겁 >= 3) out.push('비겁이 강해 친구처럼 편한 사이에서 연인이 되는 경우가 많습니다. 다만 서로의 영역을 지나치게 공유하면 주도권 다툼이 생길 수 있습니다.');
        else if (c.sipCounts.식상 >= 2) out.push('식상이 살아 있어 표현과 분위기로 마음을 여는 편입니다. 재미와 대화가 관계의 유지 동력이 됩니다.');
        else out.push('관계에서 속도를 재는 편입니다. 급하게 확신을 요구하기보다 상대가 스스로 가까워지게 두는 방식이 잘 맞습니다.');
        out.push('부족한 ' + elLabel(c.el.weakest[0]) + ' 기운을 가진 사람에게 끌리는 경향이 있습니다. ' +
          '그 사람의 결이 나에게 없는 것을 채워 주기 때문입니다. 다만 그 끌림만으로 관계를 시작하면 시간이 지나 서로의 속도 차이가 드러나니, 생활 리듬이 맞는지를 함께 보세요.');
        if (c.seun[2026]) out.push('2026년 ' + c.seun[2026].ganZhi + '년은 ' + c.seunLove + '.');
        return out;
      }
    },
    newyear: {
      title: '2026–2027 — 두 해를 어떻게 쓸 것인가',
      build: function (c) {
        var s26 = c.seun[2026], s27 = c.seun[2027];
        var out = [];
        out.push('2026년은 병오(丙午)년, 2027년은 정미(丁未)년입니다. 두 해 모두 화(火)의 기운이 강하게 들어오는 구간이라, 이 사주의 화 기운이 어디에 쓰이느냐가 두 해의 성패를 가릅니다.');
        out.push('내 일간 ' + c.dm.hanja + ' 기준으로 2026년은 ' + s26.ganSipsin + ', 2027년은 ' + s27.ganSipsin + '의 자리입니다. ' +
          seunAdvice(s26.ganSipsin) + ' ' + seunAdvice(s27.ganSipsin));
        out.push('두 해에 걸친 실행 원칙은 하나입니다 — ' + (c.ys.primary === '수' || c.ys.primary === '금'
          ? '속도를 올리기보다 판을 정리하고 실속을 챙기는 쪽으로 움직이세요. 화한 기운이 강한 해에 차분한 기운을 의식적으로 보태면, 벌어진 일이 온전히 내 것이 됩니다.'
          : '기회가 보이면 한 번 더 밀어붙이세요. 다만 몸과 일정에 여백을 남겨 두어야 그 힘이 두 해 내내 이어집니다.'));
        return out;
      }
    }
  };

  var ELEMENT_SHORT = {
    목: '시작과 계획의 기운', 화: '드러냄과 열기의 기운', 토: '중심과 축적의 기운',
    금: '정리와 결단의 기운', 수: '흐름과 쉼의 기운'
  };

  var DW_ADVICE = {
    비견: '내 힘으로 판을 버티는', 겁재: '경쟁과 속도가 붙는',
    식신: '만들고 내놓는 일이 결실이 되는', 상관: '표현이 강해지고 이름이 드러나는',
    편재: '기회가 자주 지나가는', 정재: '현실의 결실이 차곡차곡 쌓이는',
    편관: '압박과 책임이 함께 오는', 정관: '자리와 평판이 만들어지는',
    편인: '생각이 깊어지고 정리하는', 정인: '도움과 배움이 들어오는'
  };

  function elLabel(el) {
    return el + '(' + EL_HANJA[el] + ')';
  }

  function yongsinAction(el) {
    var map = {
      목: '새로운 것을 배우고 시작하는 일, 아침 시간의 산책, 초록이 있는 공간이 도움이 됩니다.',
      화: '사람을 만나고 밝은 곳에 나서는 일, 햇빛을 오래 쬐는 시간이 보약이 됩니다.',
      토: '생활의 리듬을 정하고 기록을 남기는 일, 익숙한 것을 오래 이어 가는 것이 힘이 됩니다.',
      금: '정리하고 끊어내는 일, 미뤄 둔 결정을 오늘 끝내는 것이 흐름을 엽니다.',
      수: '쉬는 시간을 먼저 확보하고, 이동과 여행, 물가의 시간이 머리를 맑게 합니다.'
    };
    return map[el];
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

  function seunAdvice(s) {
    var map = {
      비견: '내 힘으로 밀어붙이기 좋은 자리이니, 동업이나 보증처럼 사람과 돈이 엮이는 일은 선을 그으세요.',
      겁재: '경쟁이 붙는 해입니다. 이길 자신이 있는 판에만 힘을 쓰고, 지출 구멍을 먼저 막으세요.',
      식신: '만들고 내놓기에 가장 좋은 자리입니다. 새 콘텐츠·새 상품의 첫 출시를 이 해에 두세요.',
      상관: '표현이 강해지는 해입니다. 다만 말이 앞서 마찰이 생기기 쉬우니, 실력으로 증명하는 쪽을 택하세요.',
      편재: '기회가 눈앞에 지나가는 해입니다. 큰 한 방보다 회수 속도가 빠른 자리를 고르세요.',
      정재: '현실적인 결실이 쌓이는 해입니다. 저축과 계약, 안정적인 수익 구조를 다지기에 맞습니다.',
      편관: '압박과 책임이 함께 오는 해입니다. 버티기보다 우선순위를 정해 절반만 해내는 용기가 필요합니다.',
      정관: '자리와 평판이 만들어지는 해입니다. 직함·자격·공식적인 절차를 이 해에 확정하세요.',
      편인: '생각이 많아지는 해입니다. 벌이기보다 정리하고 배우는 쪽으로 쓰면 다음 해의 자산이 됩니다.',
      정인: '도움과 후원이 들어오는 해입니다. 혼자 하려 하지 말고 배움과 조언에 투자하세요.'
    };
    return map[s] || '흐름을 읽으며 움직이세요.';
  }

  function strongestSipsin(sipCounts) {
    var best = '비겁', n = -1;
    ['재성', '식상', '관성', '인성', '비겁'].forEach(function (k) {
      if (sipCounts[k] > n) { n = sipCounts[k]; best = k; }
    });
    return { key: best, n: n };
  }

  function nowDaewoon(saju) {
    if (!saju.daewoon || !saju.daewoon.list) return null;
    var y = saju.age.nowYear;
    var list = saju.daewoon.list;
    for (var i = 0; i < list.length; i++) {
      var d = list[i];
      if (y >= d.startYear && y <= d.endYear) return d;
    }
    return null;
  }

  /* ---------- 한눈에 보기 (핵심 요약) ---------- */
  var SIPSIN_SHORT = {
    비겁: '내 힘으로 밀고 나가는 자립이 강점',
    식상: '만들어 내놓는 표현력이 강점',
    재성: '현실의 결실을 다루는 감각이 강점',
    관성: '맡은 일을 끝까지 해내는 책임이 강점',
    인성: '배우고 채우는 힘이 강점'
  };

  var SEUN_SHORT = {
    비견: '내 힘으로 밀어붙이기 좋은 해',
    겁재: '경쟁이 붙으니 지출 구멍부터 막을 해',
    식신: '새것을 만들어 내놓기 좋은 해',
    상관: '말보다 실력으로 증명해야 하는 해',
    편재: '기회가 지나가니 회수 빠른 자리를 고를 해',
    정재: '저축과 계약으로 결실을 다질 해',
    편관: '압박이 오니 우선순위부터 정할 해',
    정관: '자리와 평판을 확정하기 좋은 해',
    편인: '벌이기보다 정리하고 배울 해',
    정인: '도움과 후원이 들어오는 해'
  };

  var YONGSIN_SHORT = {
    목: '새로 배우고 시작하는 일, 아침 산책',
    화: '사람을 만나고 햇빛을 오래 쬐는 시간',
    토: '생활 리듬을 정하고 기록을 남기기',
    금: '미뤄 둔 결정을 오늘 끝내기',
    수: '쉬는 시간을 먼저 확보하고 물가를 걷기'
  };

  function koGanZhi(gz) {
    if (!gz || gz.length < 2) return '';
    var gi = E.STEMS.indexOf(gz.charAt(0));
    var zi = E.BRANCHES.indexOf(gz.charAt(1));
    return (gi > -1 ? E.STEM_KO[gi] : gz.charAt(0)) + (zi > -1 ? E.BRANCH_KO[zi] : gz.charAt(1));
  }

  function buildHighlights(saju) {
    var dm = DAY_MASTER[saju.dayMaster.gan];
    var top = strongestSipsin(saju.sipsin.counts);
    var s26 = saju.seun[2026];
    var strongEl = saju.elements.strongest[0];
    var strongN = saju.elements.counts[strongEl];
    var missing = saju.elements.missing || [];

    var caution = '';
    if (strongN >= 4) {
      caution = strongEl + ' 기운이 ' + strongN + '개로 과한 편 — 열이 오르면 쉬어 가기';
    } else if (missing.length) {
      caution = '비어 있는 ' + missing.join('·') + ' 기운은 의식적으로 채우기';
    } else if (saju.strength.score >= 62) {
      caution = '밀어붙이는 힘이 세니, 중간에 판을 정리하는 습관';
    }

    var items = [
      {
        key: 'trait', label: '타고난 기질', hanja: '命',
        text: saju.dayMaster.ko + saju.dayMaster.el + '(' + saju.dayMaster.hanja + ') · ' + dm.image,
        note: ''
      },
      {
        key: 'strength', label: '강점', hanja: '才',
        text: SIPSIN_TEXT[top.key].name + ' ' + top.n + '개 — ' + SIPSIN_SHORT[top.key],
        note: ''
      },
      {
        key: 'year', label: '2026 흐름', hanja: '歲',
        text: s26
          ? '2026년 ' + koGanZhi(s26.ganZhi) + ' · ' + s26.ganSipsin + ' — ' + (SEUN_SHORT[s26.ganSipsin] || '흐름을 읽으며 움직일 해')
          : '2026년 흐름을 계산하지 못했습니다',
        note: ''
      },
      {
        key: 'fortune', label: '행운 포인트', hanja: '運',
        text: '용신 ' + saju.yongsin.primary + '(' + EL_HANJA[saju.yongsin.primary] + ') — ' +
          (YONGSIN_SHORT[saju.yongsin.primary] || '균형을 되찾는 일'),
        note: caution
      }
    ];
    return items;
  }

  function buildReading(saju, topic) {
    topic = topic || 'overall';
    var ctx = {
      pillars: saju.pillars, el: saju.elements, str: saju.strength, ys: saju.yongsin,
      sipCounts: saju.sipsin.counts, dm: saju.dayMaster, seun: saju.seun, age: saju.age,
      gender: saju.input.gender, hourKnown: saju.input.hourKnown
    };
    var dm = DAY_MASTER[saju.dayMaster.gan];
    var dw = nowDaewoon(saju);
    ctx.dwNowText = dw ? (dw.isBefore ? '대운이 열리기 전 구간' : dw.ganZhi + ' 대운(' + dw.startAge + '–' + dw.endAge + '세, ' + dw.startYear + '–' + dw.endYear + ')') : '대운 정보 없음';
    var dwSip = (dw && !dw.isBefore && dw.ganZhi) ? E.sipsin(saju.dayMaster.gan, dw.ganZhi[0]) : null;
    var ndw = null;
    if (dw && saju.daewoon && saju.daewoon.list) {
      var seen = false;
      saju.daewoon.list.forEach(function (d) {
        if (seen && !d.isBefore && !ndw) ndw = d;
        if (d === dw) seen = true;
      });
    }
    ctx.nextDw = ndw;
    ctx.dwNowAdvice = dwSip
      ? '기운으로 보면 천간 ' + dw.ganZhi[0] + '이 일간 기준 ' + dwSip + '의 자리에 있어, 이 10년은 ' +
        (DW_ADVICE[dwSip] || '자기 결을 다듬는') + ' 결로 흐릅니다. 그 결에 힘을 실어 주는 선택이 오래 남습니다.'
      : '아직 첫 대운이 무르익기 전이라, 기반을 다지는 데 쓰면 좋습니다.';

    var s26 = saju.seun[2026];
    ctx.seunLove = s26 ? (s26.ganSipsin + '의 기운이 들어오는 해라 ' + sipsinLove(s26.ganSipsin) + '가 인연의 주제가 됩니다') : '';

    var top = strongestSipsin(ctx.sipCounts);
    var strongestEl = saju.elements.strongest[0];
    var weakestEl = saju.elements.weakest[0];

    // ---------- 1. 타고난 기질 ----------
    var temper = [];
    temper.push(
      '일간은 ' + saju.dayMaster.hanja + '(' + saju.dayMaster.ko + ') — ' + dm.image + '입니다. ' + dm.core
    );
    temper.push(
      '태어난 달의 기운은 ' + elLabel(saju.pillars.month.zhiEl) + ', 사주에서는 ' + ctx.str.season +
      '에 놓였습니다. ' + (saju.strength.label === '중화'
        ? '강하지도 약하지도 않은 균형형이라, 어떤 환경에 놓이든 자기 색을 잃지 않고 적응하는 힘이 있습니다.'
        : '일간의 힘이 ' + saju.strength.score + '점(' + saju.strength.label + ')으로 잡혀, ' +
          (saju.strength.score >= 62
            ? '스스로 밀고 나가는 힘이 강점입니다. 다만 그 힘을 쓸 곳을 고르지 않으면 주변이 지칩니다.'
            : '주어진 것을 받아들이고 쌓아 올리는 데 강점이 있습니다. 다만 결정을 미루면 기회가 남의 것이 됩니다.'))
    );
    temper.push(
      '오행은 ' + saju.elements.total + '글자 중 ' +
      ['목', '화', '토', '금', '수'].map(function (el) { return el + ' ' + saju.elements.counts[el]; }).join(' · ') +
      '로 들어와 있습니다. ' + elLabel(strongestEl) + '의 결이 가장 두텁고, ' + elLabel(weakestEl) + '의 결이 가장 얇습니다. ' +
      (saju.elements.hasAll
        ? '다섯 기운이 모두 갖춰진 사주라 어느 한쪽으로 치우쳐 무너지는 일은 적습니다.'
        : '완전히 비어 있는 기운이 있어, 그 자리는 평생 의식적으로 채워야 하는 과제로 남습니다.')
    );
    temper.push(dm.shadow + ' 이 점을 알면, 같은 성향도 훨씬 다루기 쉬워집니다.');
    temper.push(
      '십신 분포를 보면 ' + SIPSIN_TEXT[top.key].name + '이 ' + top.n + '개로 가장 많습니다 — ' + SIPSIN_TEXT[top.key].line + '. ' +
      SIPSIN_TEXT[top.key].body
    );

    // ---------- 2. 재물·커리어 ----------
    var wealth = [];
    var wc = ctx.sipCounts;
    wealth.push(
      '재물의 그릇은 재성(' + wc.재성 + ')과 식상(' + wc.식상 + ')의 조합에서 먼저 읽습니다. ' +
      (wc.재성 === 0
        ? '재성이 겉으로 드러나지 않았습니다. 이런 사주는 돈을 직접 좇기보다 실력을 쌓아 두면 뒤따라오는 구조가 강합니다. 단기 수익보다 대체 불가능한 전문성이 결국 큰 금액이 됩니다.'
        : wc.재성 >= 3
          ? '재성이 두텁게 들어와 돈의 흐름을 읽는 감각이 좋습니다. 다만 벌어들이는 힘에 비해 남기는 힘이 약해, 수익의 일부를 자동으로 떼어 두는 장치가 반드시 필요합니다.'
          : '재성이 한두 자리에 자리해, 한 우물에서 안정적으로 결실을 내는 구조입니다. 크게 벌기보다 오래 벌기에 맞습니다.')
    );
    wealth.push(
      '커리어는 ' + SIPSIN_TEXT[top.key].name + '의 성향을 따라가는 것이 자연스럽습니다. ' + dm.work +
      (wc.관성 >= 2 ? ' 관성이 강해 조직이나 자격의 울타리 안에서도 안정적으로 성과를 낼 수 있습니다.' : '')
    );
    wealth.push(
      '용신 ' + elLabel(saju.yongsin.primary) + ' — ' + saju.yongsin.reason + ' ' + yongsinAction(saju.yongsin.primary)
    );
    wealth.push('지금 어깨에 걸린 대운은 ' + ctx.dwNowText + '. ' + ctx.dwNowAdvice);
    // ---------- 3. 인연·연애 ----------
    var love = [];
    var spouse = saju.pillars.day;
    love.push(
      '배우자궁인 일지에 ' + spouse.zhi + '(' + spouse.zhiKo + ') ' + spouse.zhiSipsin + '이 앉아 있습니다. ' +
      '인연은 ' + sipsinLove(spouse.zhiSipsin) + ' 쪽에서 맺어지고, 그 사람과의 관계가 오래 갈지 여부는 서로의 생활 리듬이 맞는지에 달려 있습니다.'
    );
    love.push(
      (saju.input.gender === 'F'
        ? '여성 사주에서는 관성(' + wc.관성 + ')이 인연의 그릇을 봅니다. '
        : '남성 사주에서는 재성(' + wc.재성 + ')이 인연의 그릇을 봅니다. ') +
      (saju.input.gender === 'F'
        ? (wc.관성 === 0 ? '관성이 비어 있어 관계의 형식보다 감정의 실질을 더 중시하는 편입니다. 스스로 관계의 이름을 정해 주는 사람을 만나면 마음이 놓입니다.'
          : wc.관성 >= 3 ? '관성이 많아 좋은 사람을 만나도 스스로 압박을 만들어 내기 쉽습니다. 상대의 기준에 나를 맞추느라 지치지 않도록, 내 속도를 먼저 지키세요.'
          : '관성이 적당히 자리해 관계의 균형을 잡는 힘이 있습니다. 신뢰를 쌓는 데 시간이 걸리지만 한번 맺으면 오래 갑니다.')
        : (wc.재성 === 0 ? '재성이 비어 있어 연애에서 계산이 앞서지 않습니다. 그만큼 마음이 가는 쪽으로 움직이니, 현실 조건을 함께 보는 사람이 곁에 있으면 좋습니다.'
          : wc.재성 >= 3 ? '재성이 많아 인연의 폭이 넓은 대신 선택에 시간이 걸립니다. 여러 사람을 동시에 저울질하기보다 한 사람에게 집중할 때 관계가 깊어집니다.'
          : '재성이 안정적으로 자리해 관계를 현실적으로 꾸려 가는 힘이 있습니다.'))
    );
    love.push(dm.love);
    love.push(
      '부족한 ' + elLabel(weakestEl) + ' — ' + ELEMENT_SHORT[weakestEl] + '. ' +
      '이 기운을 가진 사람에게 끌리는 것은 자연스러운 일입니다. 다만 그 끌림이 곧 궁합은 아니니, 대화의 속도와 생활 시간대가 맞는지를 함께 보세요.'
    );

    // ---------- 4. 2026~2027 ----------
    var year = [];
    var s27 = saju.seun[2027];
    year.push(
      '2026년 병오(丙午)년, 2027년 정미(丁未)년. 두 해 모두 화(火) 기운이 강하게 들어오는 구간입니다. ' +
      '내 사주의 화 기운이 ' + saju.elements.counts['화'] + '개인 상태에서 이 흐름을 만나면, ' +
      (saju.elements.counts['화'] >= 3
        ? '열기가 과해지기 쉽습니다. 벌이는 일보다 마무리하는 일에 힘을 쓰고, 몸의 휴식을 일정에 먼저 넣으세요.'
        : '부족했던 열기가 채워지는 해입니다. 미뤄 두었던 것을 세상에 내놓기에 좋습니다.')
    );
    year.push(
      '2026년은 일간 ' + saju.dayMaster.hanja + ' 기준 ' + s26.ganSipsin + '의 자리입니다. ' + seunAdvice(s26.ganSipsin)
    );
    if (s27) year.push('2027년은 ' + s27.ganSipsin + '의 자리입니다. ' + seunAdvice(s27.ganSipsin));
    year.push(
      '두 해를 관통하는 핵심 조언은 이것입니다 — ' + saju.yongsin.reason + ' ' +
      yongsinAction(saju.yongsin.primary) + ' 이 한 가지를 두 해 내내 반복하면, 화한 기운이 재능이 아니라 결과로 남습니다.'
    );

    var sections = [
      { key: 'temper', title: '타고난 기질', kicker: '본성 · 성정', paras: temper },
      { key: 'wealth', title: '재물과 커리어', kicker: '그릇 · 방향', paras: wealth },
      { key: 'love', title: '인연과 연애', kicker: '배우자궁 · 관계', paras: love },
      { key: 'year', title: '2026–2027 핵심 조언', kicker: '세운 · 흐름', paras: year }
    ];

    var extra = TOPIC_EXTRA[topic] || null;
    var extraSection = extra ? { key: 'topic', title: extra.title, kicker: '선택 주제 심화', paras: extra.build(ctx) } : null;

    var headline = dm.image + ' — ' +
      (saju.strength.label === '중화' ? '균형 있게' : saju.strength.score >= 62 ? '힘 있게 밀어붙이는' : '섬세하게 쌓아 올리는') +
      ' ' + elLabel(saju.dayMaster.el) + '의 사람';

    var keywords = [
      DAY_MASTER[saju.dayMaster.gan].image.split(' ').slice(-1)[0],
      SIPSIN_TEXT[top.key].name,
      elLabel(strongestEl) + ' 우세',
      saju.yongsin.primary + ' 용신',
      saju.strength.label
    ];

    return {
      mode: 'local',
      headline: headline,
      keywords: keywords,
      highlights: buildHighlights(saju),
      sections: sections,
      extra: extraSection,
      order: topic === 'overall' ? ['temper', 'wealth', 'love', 'year'] :
        topic === 'wealth' ? ['wealth', 'temper', 'year', 'love'] :
        topic === 'love' ? ['love', 'temper', 'wealth', 'year'] :
        ['year', 'temper', 'wealth', 'love']
    };
  }

  /* 요약 텍스트(복사/공유용) */
  function summaryText(saju, reading) {
    var L = [];
    L.push('🔮 ' + (saju.input.name ? saju.input.name + '님의 ' : '') + '사주 리포트');
    L.push(saju.solar.year + '.' + pad(saju.solar.month) + '.' + pad(saju.solar.day) + ' (' +
      (saju.input.calendar === 'lunar' ? '음력 ' + saju.lunar.month + '월 ' + saju.lunar.day + '일' : '양력') +
      (saju.input.hourKnown ? ' · ' + saju.input.hourLabel : ' · 시간 모름') + ')');
    L.push('');
    L.push('사주팔자: ' + ['year', 'month', 'day', 'hour'].filter(function (k) { return saju.pillars[k]; })
      .map(function (k) { return saju.pillars[k].text; }).join(' ') +
      ' (' + ['year', 'month', 'day', 'hour'].filter(function (k) { return saju.pillars[k]; })
        .map(function (k) { return saju.pillars[k].ganKo + saju.pillars[k].zhiKo; }).join(' ') + ')');
    L.push('일간: ' + saju.dayMaster.hanja + '(' + saju.dayMaster.ko + ') · ' + saju.dayMaster.el);
    L.push('오행: ' + ['목', '화', '토', '금', '수'].map(function (el) { return el + ' ' + saju.elements.counts[el]; }).join(' / '));
    L.push('용신: ' + saju.yongsin.primary + ' · 강약: ' + saju.strength.label + '(' + saju.strength.score + ')');
    L.push('');
    L.push('— ' + reading.headline);
    L.push('');
    reading.sections.forEach(function (s) {
      L.push('[' + s.title + ']');
      L.push(s.paras[0]);
      L.push('');
    });
    L.push('만세력 엔진 계산 · AI 사주 리포트');
    return L.join('\n');
  }

  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  global.SajuReading = { build: buildReading, summary: summaryText, highlights: buildHighlights, DAY_MASTER: DAY_MASTER };
})(typeof window !== 'undefined' ? window : this);
