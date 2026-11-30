import { parseTranscriptWithGemini } from '../../lib/geminiParser.js';

export default async (req) => {
  let body;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: 'Invalid JSON body', code: 'BAD_REQUEST' }, { status: 400 });
  }

  const apiKey =
    (typeof Netlify !== 'undefined' && Netlify.env?.get?.('GEMINI_API_KEY')) ||
    process.env.GEMINI_API_KEY;
  const model =
    (typeof Netlify !== 'undefined' && Netlify.env?.get?.('GEMINI_MODEL')) ||
    process.env.GEMINI_MODEL;

  try {
    const result = await parseTranscriptWithGemini(body, { apiKey, model });
    return Response.json(result, { status: 200 });
  } catch (error) {
    if (error?.code === 'BAD_REQUEST') {
      return Response.json({ error: error.message, code: 'BAD_REQUEST' }, { status: 400 });
    }
    if (error?.code === 'MISSING_API_KEY') {
      return Response.json(
        { error: 'Service is busy: GEMINI_API_KEY is missing on server.', code: 'MISSING_API_KEY' },
        { status: 503 }
      );
    }
    console.error('Error in Netlify /api/parse:', error?.message || error);
    return Response.json({ error: 'Service is busy', code: 'PARSE_FAILED' }, { status: 502 });
  }
};

export const config = {
  path: '/api/parse',
  method: ['POST'],
};
