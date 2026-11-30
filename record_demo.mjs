/**
 * DukaanVoice – Headless Chrome screencast → MP4
 * Requires: Chrome, Node.js v18+
 * Run: node --use-system-ca record_demo.mjs
 *
 * Output: DukaanVoice-Demo.mp4 (requires ffmpeg)
 * If ffmpeg not available, saves frames as PNG sequence in demo_frames/
 */
import { spawn, execSync } from 'child_process';
import { createServer } from 'http';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import net from 'net';

const __dirname = dirname(fileURLToPath(import.meta.url));
const HTML_FILE = join(__dirname, 'DukaanVoice-Demo.html');
const FRAMES_DIR = join(__dirname, 'demo_frames');
const OUTPUT_MP4 = join(__dirname, 'DukaanVoice-Demo.mp4');

const CHROME_PATHS = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium-browser',
];

const FPS = 10;
const DURATION_S = 60; // total scene duration ~57s, capture 60s
const WIDTH = 1280;
const HEIGHT = 720;

// ── Find Chrome ──────────────────────────────────────────────────────────────
function findChrome() {
  for (const p of CHROME_PATHS) {
    try {
      if (existsSync(p)) return p;
    } catch {}
  }
  try { execSync('which google-chrome 2>/dev/null'); return 'google-chrome'; } catch {}
  try { execSync('which chromium 2>/dev/null'); return 'chromium'; } catch {}
  throw new Error('Chrome not found. Install Chrome or add it to PATH.');
}

// ── Free port ────────────────────────────────────────────────────────────────
function getFreePort() {
  return new Promise(resolve => {
    const s = net.createServer();
    s.listen(0, () => { const p = s.address().port; s.close(() => resolve(p)); });
  });
}

// ── Serve the HTML file ──────────────────────────────────────────────────────
function startServer(port) {
  return new Promise(resolve => {
    const html = readFileSync(HTML_FILE, 'utf8');
    const server = createServer((req, res) => {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(html);
    });
    server.listen(port, () => { console.log(`  Serving on http://localhost:${port}`); resolve(server); });
  });
}

// ── Launch Chrome with remote debugging ─────────────────────────────────────
function launchChrome(chromePath, debugPort, pagePort) {
  const args = [
    `--remote-debugging-port=${debugPort}`,
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu',
    '--disable-dev-shm-usage',
    `--window-size=${WIDTH},${HEIGHT}`,
    '--hide-scrollbars',
    '--mute-audio',
    `http://localhost:${pagePort}`,
  ];
  const proc = spawn(chromePath, args, { detached: false });
  proc.stderr.on('data', d => {}); // suppress
  return proc;
}

// ── Wait for Chrome to be ready ──────────────────────────────────────────────
async function waitForChrome(debugPort, retries = 30) {
  for (let i = 0; i < retries; i++) {
    try {
      const r = await fetch(`http://localhost:${debugPort}/json/list`);
      if (r.ok) {
        const tabs = await r.json();
        if (tabs.length > 0) return tabs[0].webSocketDebuggerUrl;
      }
    } catch {}
    await new Promise(r => setTimeout(r, 500));
  }
  throw new Error('Chrome did not start in time');
}

// ── CDP WebSocket client ─────────────────────────────────────────────────────
async function cdpConnect(wsUrl) {
  const { WebSocket } = await import('ws').catch(() => {
    throw new Error('ws package not found. Run: npm install ws');
  });
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    let id = 0;
    const pending = new Map();

    ws.on('open', () => resolve({
      send: (method, params = {}) => new Promise((res, rej) => {
        const msgId = ++id;
        pending.set(msgId, { res, rej });
        ws.send(JSON.stringify({ id: msgId, method, params }));
      }),
      ws,
      pending,
    }));
    ws.on('message', data => {
      const msg = JSON.parse(data);
      if (msg.id && pending.has(msg.id)) {
        const { res, rej } = pending.get(msg.id);
        pending.delete(msg.id);
        msg.error ? rej(new Error(msg.error.message)) : res(msg.result);
      }
    });
    ws.on('error', reject);
  });
}

// ── Main screencast ──────────────────────────────────────────────────────────
async function main() {
  if (!existsSync(FRAMES_DIR)) mkdirSync(FRAMES_DIR, { recursive: true });

  const pagePort = await getFreePort();
  const debugPort = await getFreePort();
  const chromePath = findChrome();

  console.log('Starting HTTP server...');
  const server = await startServer(pagePort);

  console.log('Launching Chrome...');
  const chrome = launchChrome(chromePath, debugPort, pagePort);
  await new Promise(r => setTimeout(r, 1500));

  console.log('Connecting to Chrome DevTools...');
  const wsUrl = await waitForChrome(debugPort);
  const cdp = await cdpConnect(wsUrl);

  // Set viewport
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false,
  });

  // Start screencast
  const frames = [];
  console.log(`Recording ${DURATION_S}s at ${FPS} fps...`);

  await cdp.send('Page.startScreencast', {
    format: 'png',
    quality: 90,
    maxWidth: WIDTH,
    maxHeight: HEIGHT,
    everyNthFrame: Math.max(1, Math.round(60 / FPS)),
  });

  cdp.ws.on('message', async data => {
    const msg = JSON.parse(data);
    if (msg.method === 'Page.screencastFrame') {
      const { data: imgData, sessionId } = msg.params;
      frames.push(imgData);
      // ACK the frame
      cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
      process.stdout.write(`\r  Captured ${frames.length} frames...`);
    }
  });

  await new Promise(r => setTimeout(r, DURATION_S * 1000));

  await cdp.send('Page.stopScreencast', {});
  cdp.ws.close();
  chrome.kill();
  server.close();

  console.log(`\n  Total frames: ${frames.length}`);

  // Save frames
  console.log('Saving frames...');
  frames.forEach((b64, i) => {
    const buf = Buffer.from(b64, 'base64');
    const fname = join(FRAMES_DIR, `frame_${String(i).padStart(5, '0')}.png`);
    writeFileSync(fname, buf);
  });
  console.log(`  Frames saved to: ${FRAMES_DIR}`);

  // Try ffmpeg
  try {
    execSync('ffmpeg -version', { stdio: 'ignore' });
    console.log('ffmpeg found — assembling MP4...');
    execSync(
      `ffmpeg -y -framerate ${FPS} -i "${join(FRAMES_DIR, 'frame_%05d.png')}" ` +
      `-c:v libx264 -pix_fmt yuv420p -crf 23 -preset fast "${OUTPUT_MP4}"`,
      { stdio: 'inherit' }
    );
    console.log(`\n✅ Demo video saved: ${OUTPUT_MP4}`);
  } catch {
    console.log('\n⚠  ffmpeg not found. Install ffmpeg to convert frames to MP4:');
    console.log('   winget install ffmpeg');
    console.log('   Then run:');
    console.log(`   ffmpeg -framerate ${FPS} -i "${join(FRAMES_DIR,'frame_%05d.png')}" -c:v libx264 -pix_fmt yuv420p "${OUTPUT_MP4}"`);
    console.log(`\n✅ PNG frames saved in: ${FRAMES_DIR} (${frames.length} files)`);
    console.log('   Open DukaanVoice-Demo.html in Chrome and use its built-in screen recorder too.');
  }
}

main().catch(err => { console.error('Error:', err.message); process.exit(1); });
