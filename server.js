/**
 * 雀神算台 — Node.js Express 後端伺服器
 * 提供：
 * 1. 前端靜態頁面與資產服務（嚴格白名單，避免洩漏伺服器設定檔）
 * 2. GET /api/config — 回報是否已掛載共享 AI 辨識金鑰
 * 3. POST /api/recognize — 後端代理呼叫 Gemini Vision API（免訪客填 Key，含 IP 頻率限制）
 */
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DEFAULT_GEMINI_MODEL,
  ALLOWED_GEMINI_MODELS,
  recognizeMahjongTiles,
} from './vision-api.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '8mb' }));

// 僅允許對外提供的前端靜態檔案白名單
const PUBLIC_FILES = new Map([
  ['/', 'index.html'],
  ['/index.html', 'index.html'],
  ['/styles.css', 'styles.css'],
  ['/app.js', 'app.js'],
  ['/mahjong-engine.js', 'mahjong-engine.js'],
  ['/tile-renderer.js', 'tile-renderer.js'],
  ['/vision-api.js', 'vision-api.js'],
  ['/manifest.json', 'manifest.json'],
]);

// 簡易記憶體滑動視窗限流：每 IP 每 10 分鐘最多 25 次辨識
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 25;
const rateBuckets = new Map();

function checkRateLimit(ip) {
  const now = Date.now();
  const timestamps = (rateBuckets.get(ip) || []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (timestamps.length >= RATE_MAX_REQUESTS) {
    rateBuckets.set(ip, timestamps);
    return false;
  }
  timestamps.push(now);
  rateBuckets.set(ip, timestamps);
  // 定期清理過舊 key，避免記憶體累積
  if (rateBuckets.size > 2000) {
    for (const [key, list] of rateBuckets.entries()) {
      const fresh = list.filter((ts) => now - ts < RATE_WINDOW_MS);
      if (fresh.length === 0) rateBuckets.delete(key);
      else rateBuckets.set(key, fresh);
    }
  }
  return true;
}

app.get('/healthz', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/config', (_req, res) => {
  const serverVisionReady = Boolean((process.env.GEMINI_API_KEY || '').trim());
  const configuredModel = (process.env.GEMINI_MODEL || '').trim();
  const defaultModel = ALLOWED_GEMINI_MODELS.has(configuredModel)
    ? configuredModel
    : DEFAULT_GEMINI_MODEL;

  res.json({
    serverVisionReady,
    defaultModel,
  });
});

app.post('/api/recognize', async (req, res) => {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    return res.status(503).json({
      error: '共享 AI 辨識金鑰尚未啟用。請先完成管理員金鑰設定，或點右上角「API 設定」暫時使用個人金鑰。',
    });
  }

  const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
  if (!checkRateLimit(clientIp)) {
    return res.status(429).json({
      error: '短時間內拍牌辨識次數過多，請稍候幾分鐘再試。',
    });
  }

  const { base64, mimeType, model } = req.body || {};
  if (typeof base64 !== 'string' || base64.length < 100 || base64.length > 10_000_000) {
    return res.status(400).json({ error: '照片資料無效或檔案過大，請重新拍攝。' });
  }

  const safeMime = ['image/jpeg', 'image/png', 'image/webp'].includes(mimeType)
    ? mimeType
    : 'image/jpeg';
  const safeModel = ALLOWED_GEMINI_MODELS.has(model)
    ? model
    : ALLOWED_GEMINI_MODELS.has(process.env.GEMINI_MODEL)
      ? process.env.GEMINI_MODEL
      : DEFAULT_GEMINI_MODEL;

  try {
    const result = await recognizeMahjongTiles({
      base64,
      mimeType: safeMime,
      apiKey,
      model: safeModel,
    });
    return res.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : '辨識過程發生錯誤，請稍後再試。';
    const status = message.includes('HTTP 429') ? 429 : 502;
    return res.status(status).json({ error: message });
  }
});

// 提供前端靜態檔案
app.get('*', (req, res, next) => {
  const filename = PUBLIC_FILES.get(req.path);
  if (!filename) return next();
  return res.sendFile(path.join(__dirname, filename));
});

app.use((_req, res) => {
  res.status(404).send('Not Found');
});

const port = Number(process.env.PORT) || 8080;
const host = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

app.listen(port, host, () => {
  console.log(`雀神算台伺服器啟動於 http://localhost:${port}`);
});
