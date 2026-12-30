/**
 * Vercel Serverless Function: POST /api/recognize
 * 在伺服器端安全使用 GEMINI_API_KEY 辨識麻將照片（訪客免填 Key）
 */
import {
  DEFAULT_GEMINI_MODEL,
  ALLOWED_GEMINI_MODELS,
  normalizeApiKey,
  isLikelyGeminiKeyFormat,
  recognizeMahjongTiles,
} from '../vision-api.js';

const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 25;
const rateBuckets = new Map();

function checkRateLimit(ip) {
  const now = Date.now();
  const list = (rateBuckets.get(ip) || []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (list.length >= RATE_MAX_REQUESTS) {
    rateBuckets.set(ip, list);
    return false;
  }
  list.push(now);
  rateBuckets.set(ip, list);
  return true;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const apiKey = normalizeApiKey(process.env.GEMINI_API_KEY);
  if (!apiKey) {
    return res.status(503).json({
      error: '尚未於部署後台設定 GEMINI_API_KEY 環境變數，請設定後重新部署，或點右上角「API 設定」暫時使用個人金鑰。',
    });
  }
  if (!isLikelyGeminiKeyFormat(apiKey)) {
    return res.status(400).json({
      error: '部署後台的 GEMINI_API_KEY 格式不正確（應為 AQ. 或 AIza 開頭的金鑰，請確認不是複製到 Key 名稱或專案編號），修改後請按 Redeploy。',
    });
  }

  const requiredPasscode = (process.env.APP_PASSCODE || '').trim();
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  if (requiredPasscode && String(body.passcode || '').trim() !== requiredPasscode) {
    return res.status(401).json({
      error: '牌桌通關密碼不正確，請點右上角輸入正確的通關密碼後再試。',
      code: 'PASSCODE_REQUIRED',
    });
  }

  const forwarded = req.headers['x-forwarded-for'];
  const clientIp = (Array.isArray(forwarded) ? forwarded[0] : forwarded || '').split(',')[0].trim()
    || req.socket?.remoteAddress
    || 'unknown';
  if (!checkRateLimit(clientIp)) {
    return res.status(429).json({
      error: '短時間內拍牌辨識次數過多，請稍候幾分鐘再試。',
    });
  }

  const { base64, mimeType, model } = body;
  if (typeof base64 !== 'string' || base64.length < 100 || base64.length > 6_000_000) {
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
    return res.status(200).json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : '辨識過程發生錯誤，請稍後再試。';
    const status = message.includes('HTTP 429') ? 429 : 502;
    return res.status(status).json({ error: message });
  }
}
