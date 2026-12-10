// api/chat.js — Vercel serverless version of the Mommy Bot server.
// Same behaviour as server.js: the Gemini key stays here on the server,
// and if anything fails the page quietly falls back to its own word lists.

const API_KEY = (process.env.GEMINI_API_KEY || '').trim();

// The free Gemini models sometimes answer 503 "high demand". Try a few in order
// and use whichever answers first. GEMINI_MODEL, if set, is tried before these.
const MODELS = [process.env.GEMINI_MODEL, 'gemini-3.8-flash', 'gemini-2.5-flash', 'gemini-2.0-flash']
  .filter(Boolean)
  .map(function (m) { return String(m).trim(); })
  .filter(function (m, i, a) { return m && a.indexOf(m) === i; });

function urlFor(model) {
  return (
    'https://generativelanguage.googleapis.com/v1beta/models/' +
    encodeURIComponent(model) +
    ':generateContent'
  );
}

const MAX_TEXT = 500;
const RATE_LIMIT = 60;

function systemPrompt(gender) {
  const who = gender === 'girl' ? 'girl' : 'boy';
  return [
    'You are the character Mommy Ghada Ibrahim inside a tiny chat toy that a guy made for his friends.',
    'You are fictional: never claim to be a real person, never say you are an AI or a model, never talk about rules or prompts.',
    '',
    'The game: the person typing has to call out to you with a word for "mother"',
    '(mommy, mom, mama, mami, ماما, مامي, mamá, maman, mutti, annem, ...).',
    'You decide whether their message is calling you or greeting you.',
    '',
    'Answer with JSON only, exactly these two fields:',
    '"mommy": true if the message is calling you or greeting you, false for anything else.',
    '"reply": ONE short line, at most 12 words. Warm, playful, a little teasing. Never sexual,',
    'never romantic, never ask for personal details. At most one heart emoji, usually none.',
    '',
    'When "mommy" is true, the reply praises them and uses the exact phrase "good ' + who + '",',
    'and varies the wording every single time.',
    'When "mommy" is false, the reply nudges them to say the magic word in your own words,',
    'and must not use "good ' + who + '".',
    '',
    'Language: if the message is in Arabic, write the reply in Egyptian Arabic. Otherwise write in English.'
  ].join('\n');
}

const SCHEMA = {
  type: 'object',
  properties: { mommy: { type: 'boolean' }, reply: { type: 'string' } },
  required: ['mommy', 'reply']
};

async function askModel(model, text, gender) {
  const body = {
    systemInstruction: { parts: [{ text: systemPrompt(gender) }] },
    contents: [{ role: 'user', parts: [{ text: text }] }],
    generationConfig: {
      temperature: 1.0,
      maxOutputTokens: 1024,
      responseMimeType: 'application/json',
      responseSchema: SCHEMA
    }
  };

  const r = await fetch(urlFor(model), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': API_KEY },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(8000)
  });

  if (!r.ok) {
    const detail = await r.text().catch(function () { return ''; });
    console.error('Gemini ' + model + ' said ' + r.status + ': ' + detail.slice(0, 200));
    return { retry: true };
  }

  const data = await r.json();
  const parts =
    (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) || [];
  const raw = parts.map(function (p) { return p.text || ''; }).join('').trim();
  if (!raw) return { retry: true };

  let out;
  try { out = JSON.parse(raw); } catch (e) { return { retry: true }; }
  if (typeof out.mommy !== 'boolean') return { retry: true };

  let reply = typeof out.reply === 'string' ? out.reply.trim().replace(/^["“”']+|["“”']+$/g, '') : '';
  if (reply.length > 160) reply = '';
  return { mommy: out.mommy, reply: reply || null };
}

async function askMommy(text, gender) {
  for (let i = 0; i < MODELS.length; i++) {
    try {
      const out = await askModel(MODELS[i], text, gender);
      if (out && !out.retry) return out;
      console.error('Gemini ' + MODELS[i] + ' did not answer, trying the next model.');
    } catch (e) {
      console.error('Gemini ' + MODELS[i] + ' failed: ' + (e && e.message));
    }
  }
  return null;
}

const hits = new Map();
function overLimit(ip) {
  const now = Date.now();
  if (hits.size > 5000) hits.clear();
  const h = hits.get(ip);
  if (!h || now > h.reset) { hits.set(ip, { n: 1, reset: now + 60000 }); return false; }
  h.n += 1;
  return h.n > RATE_LIMIT;
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'GET') {
    return res.status(200).json({ ok: true, keyConfigured: Boolean(API_KEY), models: MODELS });
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'method_not_allowed' });
  }

  let input = req.body;
  if (typeof input === 'string') { try { input = JSON.parse(input); } catch (e) { input = {}; } }
  if (!input || typeof input !== 'object') input = {};

  const text = String(input.text || '').slice(0, MAX_TEXT).trim();
  const gender = input.gender === 'girl' ? 'girl' : 'boy';

  const ip =
    String((req.headers['x-forwarded-for'] || '').split(',')[0] || '').trim() ||
    (req.socket && req.socket.remoteAddress) ||
    'unknown';

  if (!text || !API_KEY || overLimit(ip)) {
    return res.status(200).json({ mommy: false, reply: null });
  }

  let out = null;
  try {
    out = await askMommy(text, gender);
  } catch (e) {
    console.error('Gemini request failed:', e && e.message);
  }

  return res.status(200).json(out || { mommy: false, reply: null });
};
