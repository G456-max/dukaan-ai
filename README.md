# DukaanVoice

Voice-first mobile web assistant for small shopkeepers in South India (`te-IN`, `ta-IN`, `kn-IN`, `ml-IN`, `en-IN`).

## Deploy to Netlify

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/G456-max/dukaan-ai#GEMINI_API_KEY=)

Or in Netlify UI:
1. **Add new site → Import an existing project** and select `G456-max/dukaan-ai`.
2. Publish directory is `public` and Functions directory is `netlify/functions` (configured in `netlify.toml`).
3. Add environment variable `GEMINI_API_KEY` (with **Functions** scope) and redeploy.

## Run Locally

```bash
npm install
GEMINI_API_KEY="your_key" npm start
```

Run tests:

```bash
npm test
```
