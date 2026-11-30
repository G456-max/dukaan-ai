import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseTranscriptWithGemini } from './lib/geminiParser.js';

try {
  if (typeof process.loadEnvFile === 'function') {
    process.loadEnvFile();
  }
} catch {
  // .env file is optional; environment variables may be set directly
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp(deps = {}) {
  const app = express();
  const parser = deps.parseTranscript || parseTranscriptWithGemini;

  app.use(express.json({ limit: '256kb' }));
  app.use(express.static(path.join(__dirname, 'public')));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  app.post('/api/parse', async (req, res) => {
    try {
      const result = await parser(req.body);
      res.json(result);
    } catch (error) {
      if (error?.code === 'BAD_REQUEST') {
        res.status(400).json({ error: error.message, code: 'BAD_REQUEST' });
        return;
      }
      if (error?.code === 'MISSING_API_KEY') {
        res.status(503).json({
          error: 'Service is busy: GEMINI_API_KEY is missing on server.',
          code: 'MISSING_API_KEY',
        });
        return;
      }
      console.error('Error in /api/parse:', error?.message || error);
      res.status(502).json({
        error: 'Service is busy',
        code: 'PARSE_FAILED',
      });
    }
  });

  return app;
}

const isMainModule =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isMainModule) {
  const port = Number(process.env.PORT) || 3000;
  const app = createApp();
  app.listen(port, () => {
    console.log(`DukaanVoice listening on http://localhost:${port}`);
    if (!process.env.GEMINI_API_KEY) {
      console.warn('Warning: GEMINI_API_KEY is not set. /api/parse will return 503 until configured.');
    }
  });
}
