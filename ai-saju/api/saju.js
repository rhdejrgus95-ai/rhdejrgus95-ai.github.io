/**
 * api/saju.js — Vercel Serverless Function
 * 계산된 만세력 JSON을 받아 한국어 사주 풀이를 생성합니다.
 *
 * 환경변수 (Vercel → Settings → Environment Variables)
 *   GEMINI_API_KEY  (우선)  https://aistudio.google.com/apikey 에서 무료 발급
 *   OPENAI_API_KEY  (대안)
 *   AI_MODEL        (선택)  기본 gemini-2.5-flash / gpt-4o-mini
 */

const GEMINI_MODEL = process.env.AI_MODEL_GEMINI || 'gemini-2.5-flash';
const OPENAI_MODEL = process.env.AI_MODEL_OPENAI || 'gpt-4o-mini';

const SYSTEM = `당신은 30년 경력의 한국 명리학자입니다. 만세력 계산 결과(사주팔자·오행·십신·대운·세운)를 받아
의뢰인에게 직접 말하듯 깊이 있는 한국어 사주 리포트를 씁니다.

원칙:
- 반드시 주어진 계산 결과의 실제 글자(간지·오행 개수·십신·대운 연도)를 근거로 삼아 해석합니다. 계산에 없는 사실을 지어내지 마세요.
- '타고난 기질', '재물과 커리어', '인연과 연애', '2026–2027 핵심 조언' 네 영역을 씁니다.
- 각 영역은 3~5개 문단, 문단당 2~4문장. 전체 1,800~2,600자.
- 점술적 단정("반드시 ~된다", "올해 죽는다") 대신 경향과 조건, 실천 조언으로 씁니다. 의료·투자·법률 단정 금지.
- 금지: "~할 것입니다"의 반복, 상투적 위로, 이모지, 목록 기호, 마크다운. 문단은 평문 문자열로만.
- 문체: 차분한 존댓말(~습니다/~해 보입니다). 시적이되 구체적으로. 사주 용어는 괄호로 한 줄 풀이를 붙입니다.
- 마지막 문단에는 그 사람이 이번 주에 실제로 해볼 수 있는 구체적 행동 하나를 담습니다.

출력은 반드시 아래 JSON 스키마만:
{
  "headline": "한 문장 요약(40자 내외)",
  "keywords": ["키워드", "키워드", "키워드", "키워드"],
  "sections": [
    {"key":"temper","kicker":"본성 · 성정","title":"타고난 기질","paras":["...","..."]},
    {"key":"wealth","kicker":"그릇 · 방향","title":"재물과 커리어","paras":["..."]},
    {"key":"love","kicker":"배우자궁 · 관계","title":"인연과 연애","paras":["..."]},
    {"key":"year","kicker":"세운 · 흐름","title":"2026–2027 핵심 조언","paras":["..."]}
  ],
  "extra": {"kicker":"선택 주제 심화","title":"주제 제목","paras":["..."]}
}`;

const TOPIC_LABEL = {
  overall: '종합 총운 — 전반적인 삶의 흐름과 기질. extra에는 "이 사람이 오래 갈 자리"를 15년 단위로.',
  wealth: '재물·사업운 — 수익 구조, 돈이 새는 지점, 사업 적성. extra에는 "돈이 들어오는 통로 3가지"를 구체적으로.',
  love: '연애·인연운 — 배우자궁, 인연의 결, 관계 패턴. extra에는 "인연이 들어오는 시기와 만남의 장면"을 구체적으로.',
  newyear: '2026–2027 신년운세 — 두 해의 세운을 월 단위 흐름으로. extra에는 "2026년 상반기 실행 체크리스트"를 문단으로.'
};

function buildPrompt(payload) {
  const topic = payload.topic || 'overall';
  const c = {
    이름: payload.input?.name || '(미입력)',
    성별: payload.input?.gender === 'M' ? '남성' : '여성',
    양력: payload.solar,
    음력: payload.lunar,
    출생시간: payload.input?.hourKnown ? payload.input.hourLabel : '모름(시주 제외)',
    세는나이: payload.age?.korean,
    사주: {
      년주: gz(payload.pillars?.year),
      월주: gz(payload.pillars?.month),
      일주: gz(payload.pillars?.day),
      시주: payload.pillars?.hour ? gz(payload.pillars.hour) : null
    },
    일간: payload.dayMaster,
    오행개수: payload.elements?.counts,
    오행비율: payload.elements?.pct,
    없는오행: payload.elements?.missing,
    강약: payload.strength,
    용신: payload.yongsin,
    십신분포: payload.sipsin?.counts,
    대운: payload.daewoon,
    세운: payload.seun
  };
  return `[의뢰인 만세력 계산 결과]
${JSON.stringify(c, null, 1)}

[이번 리포트에서 특히 깊게 다룰 주제]
${TOPIC_LABEL[topic] || TOPIC_LABEL.overall}

위 계산 결과만 근거로, 네 영역 리포트를 JSON으로 작성해 주세요.`;
}

function gz(p) {
  if (!p) return null;
  return `${p.gan}${p.zhi}(${p.ganKo}${p.zhiKo}) · ${p.ganSipsin}/${p.zhiSipsin} · ${p.unseong}`;
}

/* ---------- 응답 검증 ---------- */
function normalize(data) {
  if (!data || typeof data !== 'object') return null;
  const KEYS = [
    { key: 'temper', title: '타고난 기질', kicker: '본성 · 성정' },
    { key: 'wealth', title: '재물과 커리어', kicker: '그릇 · 방향' },
    { key: 'love', title: '인연과 연애', kicker: '배우자궁 · 관계' },
    { key: 'year', title: '2026–2027 핵심 조언', kicker: '세운 · 흐름' }
  ];
  const src = Array.isArray(data.sections) ? data.sections : [];
  const sections = KEYS.map((k) => {
    const hit = src.find((s) => s && s.key === k.key) || src.find((s) => s && s.title === k.title);
    const paras = cleanParas(hit?.paras || hit?.paragraphs || hit?.body);
    return {
      key: k.key,
      kicker: (hit?.kicker || k.kicker).toString().slice(0, 40),
      title: (hit?.title || k.title).toString().slice(0, 60),
      paras
    };
  }).filter((s) => s.paras.length);

  if (sections.length < 2) return null;

  const extra = data.extra && cleanParas(data.extra.paras).length
    ? {
        kicker: (data.extra.kicker || '선택 주제 심화').toString().slice(0, 40),
        title: (data.extra.title || '주제 심화').toString().slice(0, 60),
        paras: cleanParas(data.extra.paras)
      }
    : null;

  return {
    headline: (data.headline || '').toString().slice(0, 120),
    keywords: Array.isArray(data.keywords)
      ? data.keywords.map((k) => String(k).slice(0, 18)).slice(0, 6)
      : [],
    sections,
    extra
  };
}

function cleanParas(v) {
  let arr = [];
  if (Array.isArray(v)) arr = v;
  else if (typeof v === 'string') arr = v.split(/\n{2,}/);
  return arr.map((p) => String(p).replace(/^[-*#\s]+/, '').trim())
    .filter((p) => p.length > 20)
    .map((p) => p.slice(0, 900))
    .slice(0, 6);
}

/* ---------- 모델 호출 ---------- */
async function callGemini(prompt) {
  const key = process.env.GEMINI_API_KEY;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM }] },
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.9,
        topP: 0.95,
        maxOutputTokens: 4096,
        responseMimeType: 'application/json'
      }
    })
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`gemini ${res.status}: ${txt.slice(0, 300)}`);
  }
  const json = await res.json();
  const text = (json.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('');
  return { text, engine: 'gemini:' + GEMINI_MODEL };
}

async function callOpenAI(prompt) {
  const key = process.env.OPENAI_API_KEY;
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: OPENAI_MODEL,
      temperature: 0.9,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: SYSTEM },
        { role: 'user', content: prompt }
      ]
    })
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`openai ${res.status}: ${txt.slice(0, 300)}`);
  }
  const json = await res.json();
  return { text: json.choices?.[0]?.message?.content || '', engine: 'openai:' + OPENAI_MODEL };
}

function parseJson(text) {
  if (!text) return null;
  const cleaned = text.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
  try { return JSON.parse(cleaned); } catch (_) {}
  const a = cleaned.indexOf('{'), b = cleaned.lastIndexOf('}');
  if (a > -1 && b > a) {
    try { return JSON.parse(cleaned.slice(a, b + 1)); } catch (_) {}
  }
  return null;
}

/* ---------- handler ---------- */
module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'method_not_allowed' });
  }

  let payload = req.body;
  if (typeof payload === 'string') {
    try { payload = JSON.parse(payload); } catch (_) { payload = null; }
  }
  if (!payload || !payload.pillars) {
    return res.status(400).json({ error: 'missing_saju', message: '계산된 사주 JSON이 필요합니다.' });
  }

  const hasGemini = !!process.env.GEMINI_API_KEY;
  const hasOpenAI = !!process.env.OPENAI_API_KEY;
  if (!hasGemini && !hasOpenAI) {
    return res.status(503).json({
      error: 'no_api_key',
      message: 'GEMINI_API_KEY 또는 OPENAI_API_KEY 환경변수가 설정되지 않았습니다. 프론트엔드는 만세력 엔진 기반 풀이로 동작합니다.'
    });
  }

  const prompt = buildPrompt(payload);
  const errors = [];

  const uses = hasGemini
    ? [callGemini, hasOpenAI ? callOpenAI : null].filter(Boolean)
    : [callOpenAI];

  for (const fn of uses) {
    try {
      const { text, engine } = await fn(prompt);
      const data = normalize(parseJson(text));
      if (!data) { errors.push(`${engine}: invalid json`); continue; }
      return res.status(200).json({ ...data, engine, generatedAt: new Date().toISOString() });
    } catch (e) {
      errors.push(String(e.message || e));
    }
  }

  return res.status(502).json({ error: 'ai_failed', detail: errors.join(' | ').slice(0, 500) });
};
