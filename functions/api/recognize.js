/**
 * Cloudflare Pages Function: POST /api/recognize
 */
import {
  DEFAULT_GEMINI_MODEL,
  ALLOWED_GEMINI_MODELS,
  recognizeMahjongTiles,
} from '../../vision-api.js';

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

export async function onRequestPost({ request, env }) {
  const apiKey = (env?.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    return jsonResponse(
      {
        error: '尚未於 Cloudflare Pages 設定 GEMINI_API_KEY 環境變數，請設定後重新部署，或點右上角「API 設定」暫時使用個人金鑰。',
      },
      503
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: '請求格式錯誤。' }, 400);
  }

  const requiredPasscode = (env?.APP_PASSCODE || '').trim();
  if (requiredPasscode && String(body?.passcode || '').trim() !== requiredPasscode) {
    return jsonResponse(
      {
        error: '牌桌通關密碼不正確，請點右上角輸入正確的通關密碼後再試。',
        code: 'PASSCODE_REQUIRED',
      },
      401
    );
  }

  const { base64, mimeType, model } = body || {};
  if (typeof base64 !== 'string' || base64.length < 100 || base64.length > 6_000_000) {
    return jsonResponse({ error: '照片資料無效或檔案過大，請重新拍攝。' }, 400);
  }

  const safeMime = ['image/jpeg', 'image/png', 'image/webp'].includes(mimeType)
    ? mimeType
    : 'image/jpeg';
  const safeModel = ALLOWED_GEMINI_MODELS.has(model)
    ? model
    : ALLOWED_GEMINI_MODELS.has(env?.GEMINI_MODEL)
      ? env.GEMINI_MODEL
      : DEFAULT_GEMINI_MODEL;

  try {
    const result = await recognizeMahjongTiles({
      base64,
      mimeType: safeMime,
      apiKey,
      model: safeModel,
    });
    return jsonResponse(result, 200);
  } catch (err) {
    const message = err instanceof Error ? err.message : '辨識過程發生錯誤，請稍後再試。';
    const status = message.includes('HTTP 429') ? 429 : 502;
    return jsonResponse({ error: message }, status);
  }
}
