/**
 * 手機相機擷取與 Gemini Vision 麻將牌辨識模組
 *
 * 支援：
 * 1. 即時後鏡頭取景 (getUserMedia, facingMode: environment)
 * 2. 原生相機 / 相簿檔案選取備援 (<input type="file" accept="image/*" capture="environment">)
 * 3. Canvas 影像壓縮與最佳化 (max 1600px, JPEG 0.86)
 * 4. 透過後端共享代理 (/api/recognize) 或個人 Gemini API Key 辨識台灣十六張麻將牌面
 */
import { isPlayableTile, isFlowerTile, sortTiles } from './mahjong-engine.js';

export const DEFAULT_GEMINI_MODEL = 'gemini-helium';
export const ALLOWED_GEMINI_MODELS = new Set([
  'gemini-helium',
  'gemini-3.6-flash',
  'gemini-3.5-flash-lite',
  'gemini-3.8-flash',
  'gemini-2.5-flash',
]);

export const MODEL_FALLBACK_CHAIN = [
  'gemini-helium',
  'gemini-3.6-flash',
  'gemini-3.5-flash-lite',
  'gemini-3.8-flash',
];

export function normalizeApiKey(raw) {
  return String(raw || '')
    .trim()
    .replace(/^['"`]+|['"`]+$/g, '')
    .trim();
}

export function isLikelyGeminiKeyFormat(raw) {
  const key = normalizeApiKey(raw);
  return /^(AQ\.|AIza)[A-Za-z0-9._-]{20,}$/.test(key);
}

export const SYSTEM_PROMPT = `台灣十六張麻將牌面辨識器。從左到右辨識照片所有牌面並輸出 JSON。
代碼：萬 1m-9m、筒 1p-9p、條 1s-9s(1s常為鳥)、風 E(東)S(南)W(西)N(北)、三元 Z(中)F(發)B(白)、花 f1-f4(春夏秋冬) f5-f8(梅蘭竹菊)。
規則：
1. 台灣麻將胡牌共17張（不含花與槓第4張）。
2. 有明顯吃/碰/槓區分時放 exposed(chow/pong/kong/ankong)，其餘一般牌放 concealed；不確定全放 concealed。
3. 最右側若有隔開的胡牌張，同時放進 concealed 並填入 winningTile，否則 null。
4. 花牌放 flowers，勿放 concealed。
5. 牌面清楚時 notes 填 ""，有模糊才簡短標註（15字內）。`;

export const RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    concealed: { type: 'ARRAY', items: { type: 'STRING' } },
    exposed: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          type: { type: 'STRING', enum: ['chow', 'pong', 'kong', 'ankong'] },
          tiles: { type: 'ARRAY', items: { type: 'STRING' } },
        },
        required: ['type', 'tiles'],
      },
    },
    flowers: { type: 'ARRAY', items: { type: 'STRING' } },
    winningTile: { type: 'STRING', nullable: true },
    confidence: { type: 'STRING', enum: ['high', 'medium', 'low'] },
    notes: { type: 'STRING' },
  },
  required: ['concealed', 'exposed', 'flowers', 'confidence', 'notes'],
};

/**
 * 將 video 或 Image/File 壓縮轉換為 Base64 JPEG (不含 data URI 前綴)
 */
export function compressImageSource(source, maxDim = 1600, quality = 0.86) {
  const srcW = source.videoWidth || source.naturalWidth || source.width;
  const srcH = source.videoHeight || source.naturalHeight || source.height;
  if (!srcW || !srcH) {
    throw new Error('無法讀取影像尺寸，請重新拍攝或選擇照片。');
  }

  let targetW = srcW;
  let targetH = srcH;
  if (Math.max(srcW, srcH) > maxDim) {
    const scale = maxDim / Math.max(srcW, srcH);
    targetW = Math.round(srcW * scale);
    targetH = Math.round(srcH * scale);
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(source, 0, 0, targetW, targetH);

  const dataUrl = canvas.toDataURL('image/jpeg', quality);
  const base64 = dataUrl.split(',')[1];
  return { dataUrl, base64, mimeType: 'image/jpeg', width: targetW, height: targetH };
}

/**
 * 將 File 物件載入成 Image 再壓縮
 */
export function compressImageFile(file, maxDim = 1600, quality = 0.86) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const result = compressImageSource(img, maxDim, quality);
        URL.revokeObjectURL(url);
        resolve(result);
      } catch (err) {
        URL.revokeObjectURL(url);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('圖片讀取失敗，請確認檔案為常見圖片格式 (JPG/PNG/WEBP)。'));
    };
    img.src = url;
  });
}

/**
 * 清理並標準化 AI 回傳的牌面資料
 */
export function sanitizeVisionResult(raw) {
  const concealed = (Array.isArray(raw?.concealed) ? raw.concealed : []).filter(isPlayableTile);
  const flowers = [...new Set((Array.isArray(raw?.flowers) ? raw.flowers : []).filter(isFlowerTile))];

  const exposed = [];
  if (Array.isArray(raw?.exposed)) {
    for (const m of raw.exposed) {
      if (!m || !Array.isArray(m.tiles)) continue;
      const validTiles = sortTiles(m.tiles.filter(isPlayableTile));
      const type = ['chow', 'pong', 'kong', 'ankong'].includes(m.type) ? m.type : null;
      if (!type) continue;
      if ((type === 'chow' || type === 'pong') && validTiles.length === 3) {
        exposed.push({ type, tiles: validTiles });
      } else if ((type === 'kong' || type === 'ankong') && validTiles.length === 4) {
        exposed.push({ type, tiles: validTiles });
      } else if (validTiles.length > 0) {
        concealed.push(...validTiles);
      }
    }
  }

  let winningTile = isPlayableTile(raw?.winningTile) ? raw.winningTile : null;
  if (winningTile) {
    const effective = exposed.length * 3 + concealed.length;
    const tileCount =
      concealed.filter((t) => t === winningTile).length +
      exposed.reduce((sum, m) => sum + m.tiles.filter((t) => t === winningTile).length, 0);

    if (effective === 16 && tileCount < 4) {
      concealed.push(winningTile);
    } else if (!concealed.includes(winningTile)) {
      winningTile = null;
    }
  }

  return {
    concealed,
    exposed,
    flowers: sortTiles(flowers),
    winningTile,
    confidence: ['high', 'medium', 'low'].includes(raw?.confidence) ? raw.confidence : 'medium',
    notes: typeof raw?.notes === 'string' ? raw.notes.trim() : '',
    usedModel: typeof raw?.usedModel === 'string' ? raw.usedModel : '',
  };
}

/**
 * 查詢後端是否已啟用免填 Key 共享 AI 辨識服務（純靜態環境下自動回傳 false）
 */
export async function fetchServerVisionConfig() {
  try {
    const res = await fetch('./api/config', { cache: 'no-store' });
    if (!res.ok) {
      return { serverVisionReady: false, requirePasscode: false, defaultModel: DEFAULT_GEMINI_MODEL };
    }
    const data = await res.json();
    return {
      serverVisionReady: Boolean(data?.serverVisionReady),
      requirePasscode: Boolean(data?.requirePasscode),
      defaultModel: ALLOWED_GEMINI_MODELS.has(data?.defaultModel)
        ? data.defaultModel
        : DEFAULT_GEMINI_MODEL,
    };
  } catch {
    return { serverVisionReady: false, requirePasscode: false, defaultModel: DEFAULT_GEMINI_MODEL };
  }
}

/**
 * 透過後端共享代理 API 辨識麻將牌（訪客免填 API Key）
 */
export async function recognizeMahjongTilesViaServer({
  base64,
  mimeType = 'image/jpeg',
  model = DEFAULT_GEMINI_MODEL,
  passcode = '',
}) {
  let res;
  try {
    res = await fetch('./api/recognize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ base64, mimeType, model, passcode }),
    });
  } catch (networkErr) {
    throw new Error(`無法連線至辨識服務，請檢查網路連線。（${networkErr.message}）`);
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const err = new Error(data?.error || `辨識失敗（HTTP ${res.status}），請稍後再試。`);
    if (data?.code) err.code = data.code;
    throw err;
  }

  return sanitizeVisionResult(data);
}

function buildGenerationConfig(modelName) {
  const generationConfig = {
    responseMimeType: 'application/json',
    responseSchema: RESPONSE_SCHEMA,
  };

  if (modelName === 'gemini-helium' || modelName === 'gemini-3.6-flash') {
    generationConfig.thinkingConfig = { thinkingLevel: 'MINIMAL' };
  } else if (modelName.startsWith('gemini-3.8-')) {
    generationConfig.thinkingConfig = { thinkingLevel: 'LOW' };
  } else if (modelName.startsWith('gemini-2.5-flash')) {
    generationConfig.temperature = 0.1;
    generationConfig.thinkingConfig = { thinkingBudget: 0 };
  }
  return generationConfig;
}

async function callSingleGeminiModel({ base64, mimeType, apiKey, modelName }) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    modelName
  )}:generateContent`;

  const payload = {
    systemInstruction: {
      parts: [{ text: SYSTEM_PROMPT }],
    },
    contents: [
      {
        role: 'user',
        parts: [
          {
            text: '請辨識這張照片中的所有台灣麻將牌（含副露、暗牌、胡牌張與花牌），並以指定 JSON 格式回傳。',
          },
          {
            inlineData: {
              mimeType,
              data: base64,
            },
          },
        ],
      },
    ],
    generationConfig: buildGenerationConfig(modelName),
  };

  let res;
  try {
    res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify(payload),
    });
  } catch (networkErr) {
    const err = new Error(`無法連線至 Gemini API，請檢查網路連線或瀏覽器權限。（${networkErr.message}）`);
    err.retryable = true;
    throw err;
  }

  if (!res.ok) {
    let errDetail = '';
    try {
      const errJson = await res.json();
      errDetail = errJson?.error?.message || '';
    } catch {
      errDetail = await res.text();
    }
    if (res.status === 400 || res.status === 401 || res.status === 403) {
      throw new Error(`API 金鑰無效或權限不足（HTTP ${res.status}）：${errDetail}`);
    }
    const err = new Error(
      res.status === 429
        ? 'Gemini API 請求過於頻繁或額度已達上限（HTTP 429），請稍後再試。'
        : `辨識失敗（HTTP ${res.status}）：${errDetail || '模型暫時忙碌'}`
    );
    err.status = res.status;
    err.retryable = [429, 500, 502, 503, 504].includes(res.status);
    throw err;
  }

  const data = await res.json();
  const parts = data?.candidates?.[0]?.content?.parts || [];
  const textPart = (
    parts.find((p) => !p.thought && typeof p.text === 'string') ||
    parts.find((p) => typeof p.text === 'string')
  )?.text;
  if (!textPart) {
    throw new Error('AI 未回傳可解析的牌面結果，請調整角度與光線後重新拍攝。');
  }

  let parsed;
  try {
    parsed = JSON.parse(textPart);
  } catch {
    throw new Error('AI 回傳格式異常，請再試一次。');
  }

  return sanitizeVisionResult({ ...parsed, usedModel: modelName });
}

/**
 * 直接呼叫 Gemini Vision API 辨識麻將牌（遇 503/429 高負載時自動切換備援模型）
 */
export async function recognizeMahjongTiles({
  base64,
  mimeType = 'image/jpeg',
  apiKey,
  model = DEFAULT_GEMINI_MODEL,
}) {
  const trimmedKey = normalizeApiKey(apiKey);
  if (!trimmedKey) {
    throw new Error('尚未設定 Gemini API Key。請先點右上角「API 設定」填入您的金鑰，或直接使用下方手動選牌／範例牌型。');
  }

  const primaryModel = ALLOWED_GEMINI_MODELS.has(model) ? model : DEFAULT_GEMINI_MODEL;
  const candidates = [
    primaryModel,
    ...MODEL_FALLBACK_CHAIN.filter((m) => m !== primaryModel),
  ];

  let lastError = null;
  for (const modelName of candidates) {
    try {
      return await callSingleGeminiModel({
        base64,
        mimeType,
        apiKey: trimmedKey,
        modelName,
      });
    } catch (err) {
      lastError = err;
      if (!err.retryable) throw err;
    }
  }

  throw lastError || new Error('目前 AI 模型皆暫時忙碌，請稍候幾秒再試。');
}

/**
 * 檢查目前瀏覽器環境是否支援即時相機串流
 */
export function isLiveCameraSupported() {
  return Boolean(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
}

/**
 * 開啟手機後置鏡頭串流
 */
export async function startRearCamera(videoEl) {
  if (!isLiveCameraSupported()) {
    throw new Error('此瀏覽器或非 HTTPS 連線不支援即時鏡頭，請改用「拍照 / 選相片」按鈕。');
  }

  const constraints = {
    audio: false,
    video: {
      facingMode: { ideal: 'environment' },
      width: { ideal: 1920 },
      height: { ideal: 1080 },
    },
  };

  try {
    const stream = await navigator.mediaDevices.getUserMedia(constraints);
    videoEl.srcObject = stream;
    await videoEl.play();
    return stream;
  } catch (err) {
    if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
      throw new Error('相機權限被拒絕，請在手機瀏覽器設定允許相機，或改用「拍照 / 選相片」。');
    }
    if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
      throw new Error('找不到可用鏡頭，請改用「拍照 / 選相片」上傳麻將照片。');
    }
    throw new Error(`無法啟動即時鏡頭（${err.message}），可改用「拍照 / 選相片」。`);
  }
}

export function stopCameraStream(stream, videoEl) {
  if (stream) {
    for (const track of stream.getTracks()) {
      track.stop();
    }
  }
  if (videoEl) {
    videoEl.srcObject = null;
  }
}
