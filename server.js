// server.js — Mommy Bot
// Serves the page in /public, and answers /api/chat using Gemini.
// The API key lives here on the server (Render environment variable). It is never sent to the browser.

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const PORT = process.env.PORT || 3000;
const API_KEY = (process.env.GEMINI_API_KEY || '').trim();
const MODEL = (process.env.GEMINI_MODEL || 'gemini-3.8-flash').trim();
const GEMINI_URL =
  'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(MODEL) + ':generateContent';

const PUBLIC_DIR = path.join(__dirname, 'public');
const MAX_TEXT = 500;        // longest message we accept
const MAX_BODY = 8 * 1024;   // biggest request body we read
const RATE_LIMIT = 60;       // requests per minute per IP

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

// ---------- static files ----------

function send(res, code, body, type, extra) {
  const headers = Object.assign(
    { 'Content-Type': type || 'text/plain; charset=utf-8', 'X-Content-Type-Options': 'nosniff' },
    extra || {}
  );
  res.writeHead(code, headers);
  res.end(body);
}

function serveStatic(req, res, urlPath) {
  let rel = decodeURIComponent(urlPath);
  if (rel === '/' || rel === '') rel = '/index.html';
  const filePath = path.join(PUBLIC_DIR, path.normalize(rel));
  if (!filePath.startsWith(PUBLIC_DIR + path.sep)) return send(res, 403, 'Forbidden');

  fs.readFile(filePath, function (err, buf) {
    if (err) return send(res, 404, 'Not found');
    const type = TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
    const cache = /\.(jpg|jpeg|png|webp|svg|ico)$/i.test(filePath) ? 'public, max-age=86400' : 'no-cache';
    send(res, 200, buf, type, { 'Cache-Control': cache });
  });
}

// ---------- rate limit (per IP, in memory) ----------

const hits = new Map();

function overLimit(ip) {
  const now = Date.now();
  if (hits.size > 5000) hits.clear();
  const h = hits.get(ip);
  if (!h || now > h.reset) {
    hits.set(ip, { n: 1, reset: now + 60000 });
    return false;
  }
  h.n += 1;
  return h.n > RATE_LIMIT;
}

// ---------- the character ----------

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
  properties: {
    mommy: { type: 'boolean' },
    reply: { type: 'string' }
  },
  required: ['mommy', 'reply']
};

async function askMommy(text, gender) {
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

  const r = await fetch(GEMINI_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': API_KEY },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000)
  });

  if (!r.ok) {
    const detail = await r.text().catch(function () { return ''; });
    console.error('Gemini said ' + r.status + ': ' + detail.slice(0, 300));
    return null;
  }

  const data = await r.json();
  const parts = (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) || [];
  const raw = parts.map(function (p) { return p.text || ''; }).join('').trim();
  if (!raw) return null;

  let out;
  try {
    out = JSON.parse(raw);
  } catch (e) {
    return null;
  }
  if (typeof out.mommy !== 'boolean') return null;

  let reply = typeof out.reply === 'string' ? out.reply.trim().replace(/^["“”']+|["“”']+$/g, '') : '';
  if (reply.length > 160) reply = '';

  return { mommy: out.mommy, reply: reply || null };
}

// ---------- /api/chat ----------

function readBody(req, cb) {
  let size = 0;
  const chunks = [];
  req.on('data', function (c) {
    size += c.length;
    if (size > MAX_BODY) {
      req.destroy();
      return cb(new Error('too big'));
    }
    chunks.push(c);
  });
  req.on('end', function () { cb(null, Buffer.concat(chunks).toString('utf8')); });
  req.on('error', cb);
}

function chat(req, res, ip) {
  readBody(req, async function (err, raw) {
    if (err) return send(res, 413, JSON.stringify({ mommy: false, reply: null }), 'application/json');

    let input = {};
    try { input = JSON.parse(raw || '{}'); } catch (e) {}

    const text = String(input.text || '').slice(0, MAX_TEXT).trim();
    const gender = input.gender === 'girl' ? 'girl' : 'boy';

    // Nothing to answer, no key set, or too many requests: stay quiet and let the
    // page fall back to its own word lists. The page never shows an error for this.
    if (!text || !API_KEY || overLimit(ip)) {
      return send(res, 200, JSON.stringify({ mommy: false, reply: null }), 'application/json');
    }

    let out = null;
    try {
      out = await askMommy(text, gender);
    } catch (e) {
      console.error('Gemini request failed:', e && e.message);
    }

    const payload = out || { mommy: false, reply: null };
    send(res, 200, JSON.stringify(payload), 'application/json', { 'Cache-Control': 'no-store' });
  });
}

// ---------- server ----------

const server = http.createServer(function (req, res) {
  const urlPath = (req.url || '/').split('?')[0];
  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress || 'unknown';

  if (req.method === 'POST' && urlPath === '/api/chat') return chat(req, res, ip);

  if (req.method === 'GET' && urlPath === '/healthz') {
    return send(res, 200, JSON.stringify({
      ok: true,
      keyConfigured: Boolean(API_KEY),
      model: MODEL
    }), 'application/json', { 'Cache-Control': 'no-store' });
  }

  if (req.method === 'GET' || req.method === 'HEAD') return serveStatic(req, res, urlPath);

  send(res, 405, 'Method not allowed');
});

server.listen(PORT, '0.0.0.0', function () {
  console.log('Mommy Bot is running on port ' + PORT);
  console.log('Gemini model: ' + MODEL);
  if (!API_KEY) {
    console.log('WARNING: GEMINI_API_KEY is not set. The page will still open,');
    console.log('but every answer will come from the word lists in public/js/main.js.');
  }
});
