import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseTranscriptWithGemini, sanitizeStrictParseResult } from '../lib/geminiParser.js';
import { createApp } from '../server.js';
import netlifyParseHandler, { config as netlifyParseConfig } from '../netlify/functions/parse.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

test('sanitizeStrictParseResult converts lump-sum price_scope in server code and strips internal field', () => {
  const result = sanitizeStrictParseResult({
    intent: 'sale',
    items: [{ name: 'sugar', qty: 2, unit: 'kilo', price: 100, price_scope: 'total' }],
    customer: 'Ramesh',
    amount_paid: 60,
  });

  assert.deepEqual(result, {
    intent: 'sale',
    items: [{ name: 'sugar', qty: 2, unit: 'kg', price: 50 }],
    customer: 'Ramesh',
    amount_paid: 60,
  });
});

test('parseTranscriptWithGemini throws MISSING_API_KEY when GEMINI_API_KEY is absent', async () => {
  await assert.rejects(
    () => parseTranscriptWithGemini({ transcript: '2 kg sugar' }, { apiKey: '' }),
    (err) => err.code === 'MISSING_API_KEY'
  );
});

test('parseTranscriptWithGemini calls interactions.create with strict schema and returns clean JSON', async () => {
  let capturedParams = null;
  const mockClient = {
    interactions: {
      create: async (params) => {
        capturedParams = params;
        return {
          output_text: JSON.stringify({
            intent: 'sale',
            items: [{ name: 'sugar', qty: 2, unit: 'kg', price: 100, price_scope: 'total' }],
            customer: 'Ramesh',
            amount_paid: 60,
          }),
        };
      },
    },
  };

  const result = await parseTranscriptWithGemini(
    {
      transcript: '2 kg sugar to Ramesh 100 rupees 60 received',
      language: 'te-IN',
      items: [{ name: 'sugar', aliases: ['panchadara'], unit: 'kg' }],
      customers: [{ name: 'Ramesh', aliases: [] }],
    },
    { apiKey: 'test-key-not-real', client: mockClient }
  );

  assert.equal(capturedParams.store, false);
  assert.equal(capturedParams.response_format.mime_type, 'application/json');
  assert.deepEqual(result, {
    intent: 'sale',
    items: [{ name: 'sugar', qty: 2, unit: 'kg', price: 50 }],
    customer: 'Ramesh',
    amount_paid: 60,
  });
});

test('HTTP server serves frontend and handles /api/parse errors without leaking secrets', async () => {
  const prevKey = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;

  const app = createApp();
  const server = app.listen(0);
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const htmlRes = await fetch(`${baseUrl}/`);
    assert.equal(htmlRes.status, 200);
    const html = await htmlRes.text();
    assert.ok(html.includes('DukaanVoice'));
    assert.ok(html.includes('Saved on this phone'));

    const missingKeyRes = await fetch(`${baseUrl}/api/parse`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transcript: '2 kg sugar' }),
    });
    assert.equal(missingKeyRes.status, 503);

    const emptyRes = await fetch(`${baseUrl}/api/parse`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transcript: '' }),
    });
    assert.equal(emptyRes.status, 400);
  } finally {
    server.close();
    if (prevKey !== undefined) {
      process.env.GEMINI_API_KEY = prevKey;
    }
  }
});

test('HTTP server returns strict JSON from /api/parse and 502 on upstream failure', async () => {
  const okApp = createApp({
    parseTranscript: async () => ({
      intent: 'credit_payment',
      items: [],
      customer: 'Ramesh',
      amount_paid: 40,
    }),
  });
  const okServer = okApp.listen(0);
  const { port: okPort } = okServer.address();

  try {
    const res = await fetch(`http://127.0.0.1:${okPort}/api/parse`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transcript: 'Ramesh paid 40' }),
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.deepEqual(data, {
      intent: 'credit_payment',
      items: [],
      customer: 'Ramesh',
      amount_paid: 40,
    });
  } finally {
    okServer.close();
  }

  const failApp = createApp({
    parseTranscript: async () => {
      throw new Error('Upstream Gemini timeout');
    },
  });
  const failServer = failApp.listen(0);
  const { port: failPort } = failServer.address();

  try {
    const res = await fetch(`http://127.0.0.1:${failPort}/api/parse`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transcript: '2 kg rice' }),
    });
    assert.equal(res.status, 502);
  } finally {
    failServer.close();
  }
});

test('Frontend code never contains GEMINI_API_KEY or Synced string', async () => {
  const publicDir = path.join(rootDir, 'public');
  const files = [
    path.join(publicDir, 'index.html'),
    path.join(publicDir, 'styles.css'),
    path.join(publicDir, 'js', 'app.js'),
    path.join(publicDir, 'js', 'db.js'),
    path.join(publicDir, 'js', 'i18n.js'),
    path.join(publicDir, 'js', 'keypad.js'),
    path.join(publicDir, 'js', 'matching.js'),
    path.join(publicDir, 'js', 'speech.js'),
  ];

  for (const file of files) {
    const content = await fs.readFile(file, 'utf8');
    assert.equal(content.includes('GEMINI_API_KEY'), false, `Found GEMINI_API_KEY in ${file}`);
    assert.equal(/\bSynced\b/i.test(content), false, `Found Synced in ${file}`);
  }
});

test('Netlify parse function routes /api/parse POST and handles missing key / bad JSON', async () => {
  assert.deepEqual(netlifyParseConfig, { path: '/api/parse', method: ['POST'] });

  const badJsonReq = new Request('https://example.netlify.app/api/parse', {
    method: 'POST',
    body: '{bad',
  });
  const badRes = await netlifyParseHandler(badJsonReq);
  assert.equal(badRes.status, 400);

  const prevKey = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  try {
    const missingKeyReq = new Request('https://example.netlify.app/api/parse', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transcript: '2 kg sugar' }),
    });
    const missingRes = await netlifyParseHandler(missingKeyReq);
    assert.equal(missingRes.status, 503);
  } finally {
    if (prevKey !== undefined) process.env.GEMINI_API_KEY = prevKey;
  }
});
