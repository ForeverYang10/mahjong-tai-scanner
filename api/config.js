/**
 * Vercel Serverless Function: GET /api/config
 * 回報是否已設定後端共享 GEMINI_API_KEY 與金鑰格式檢核結果（不暴露任何金鑰內容）
 */
import {
  DEFAULT_GEMINI_MODEL,
  ALLOWED_GEMINI_MODELS,
  normalizeApiKey,
  isLikelyGeminiKeyFormat,
} from '../vision-api.js';

export default function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const key = normalizeApiKey(process.env.GEMINI_API_KEY);
  const serverVisionReady = Boolean(key);
  const keyFormatOk = isLikelyGeminiKeyFormat(key);
  const requirePasscode = Boolean((process.env.APP_PASSCODE || '').trim());
  const configuredModel = (process.env.GEMINI_MODEL || '').trim();
  const defaultModel = ALLOWED_GEMINI_MODELS.has(configuredModel)
    ? configuredModel
    : DEFAULT_GEMINI_MODEL;

  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json({
    serverVisionReady,
    keyFormatOk,
    requirePasscode,
    defaultModel,
  });
}
