/**
 * 雀神算台 — 主應用程式邏輯 (Camera + Gemini Vision + Tile Editor + Live Scoring)
 */
import {
  TILE_META,
  WIND_LABELS,
  DEMO_HANDS,
  sortTiles,
  calculateTaiwanMahjong,
} from './mahjong-engine.js';
import { createTileButton } from './tile-renderer.js';
import {
  DEFAULT_GEMINI_MODEL,
  compressImageSource,
  compressImageFile,
  fetchServerVisionConfig,
  recognizeMahjongTiles,
  recognizeMahjongTilesViaServer,
  startRearCamera,
  stopCameraStream,
} from './vision-api.js';

const STORAGE_KEY_API = 'mj_tai_gemini_api_key';
const STORAGE_KEY_MODEL = 'mj_tai_gemini_model';

const SUIT_GROUPS = {
  m: ['1m', '2m', '3m', '4m', '5m', '6m', '7m', '8m', '9m'],
  p: ['1p', '2p', '3p', '4p', '5p', '6p', '7p', '8p', '9p'],
  s: ['1s', '2s', '3s', '4s', '5s', '6s', '7s', '8s', '9s'],
  h: ['E', 'S', 'W', 'N', 'Z', 'F', 'B'],
  f: ['f1', 'f2', 'f3', 'f4', 'f5', 'f6', 'f7', 'f8'],
};

const MELD_LABELS = {
  chow: '吃',
  pong: '碰',
  kong: '明槓',
  ankong: '暗槓',
};

const MODE_TIPS = {
  concealed: '點擊下方牌面加入手上暗牌',
  chow: '「吃」模式：點擊順子的第一張牌（例如點 二萬 會自動加入 二三四萬）',
  pong: '「碰」模式：點擊任一張牌自動加入 3 張碰牌副露',
  kong: '「明槓」模式：點擊任一張牌自動加入 4 張明槓副露',
  ankong: '「暗槓」模式：點擊任一張牌自動加入 4 張暗槓（仍計門清與暗刻）',
  flower: '「花牌」模式：點擊春夏秋冬或梅蘭竹菊加入花牌區',
};

// 全域應用狀態
const state = {
  concealedTiles: [],
  exposedMelds: [],
  flowers: [],
  winningTile: null,

  // 局況
  roundWind: 'E',
  seatWind: 'E',
  isSelfDraw: true,
  isDealer: false,
  dealerStreak: 0,
  isKongWin: false,
  isRobKong: false,
  isLastTile: false,
  isHeavenly: false,
  isEarthly: false,
  isSevenStealOne: false,
  baseAmount: 100,
  taiAmount: 20,

  // UI 模式
  tapMode: 'win', // 'win' | 'remove'
  addMode: 'concealed', // 'concealed' | 'chow' | 'pong' | 'kong' | 'ankong' | 'flower'
  activeSuit: 'm',
  pickerExpanded: true,

  // 相機與 API
  cameraStream: null,
  lastCapturedImage: null, // { dataUrl, base64, mimeType }
  apiKey: '',
  model: DEFAULT_GEMINI_MODEL,
  serverVisionReady: false,
  lastResult: null,
};

const $ = (id) => document.getElementById(id);

let toastTimer = null;
function showToast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.hidden = true;
  }, 2600);
}

function getTileUsageMap() {
  const map = {};
  for (const t of state.concealedTiles) map[t] = (map[t] || 0) + 1;
  for (const m of state.exposedMelds) {
    for (const t of m.tiles) map[t] = (map[t] || 0) + 1;
  }
  for (const f of state.flowers) map[f] = (map[f] || 0) + 1;
  return map;
}

function getEffectiveTileCount() {
  return state.exposedMelds.length * 3 + state.concealedTiles.length;
}

function showAiFeedback(message, level = 'info') {
  const box = $('ai-feedback');
  box.textContent = message;
  box.className = 'ai-feedback';
  if (level === 'warn') box.classList.add('is-warn');
  if (level === 'error') box.classList.add('is-error');
  box.hidden = false;
}

function hideAiFeedback() {
  $('ai-feedback').hidden = true;
}

function updateApiStatusUI() {
  const dot = $('api-status-dot');
  const isReady = state.serverVisionReady || Boolean(state.apiKey.trim());
  dot.classList.toggle('is-ready', isReady);
  const label = $('btn-open-settings')?.querySelector('span:last-child');
  if (label) {
    label.textContent = state.serverVisionReady && !state.apiKey.trim() ? 'AI 已就緒' : 'API 設定';
  }
  const serverBanner = $('modal-server-banner');
  if (serverBanner) serverBanner.hidden = !state.serverVisionReady;
  const passField = $('modal-passcode-field');
  if (passField) passField.hidden = !(state.serverVisionReady && state.requirePasscode);
}

function loadSettings() {
  try {
    state.apiKey = localStorage.getItem(STORAGE_KEY_API) || '';
    state.model = localStorage.getItem(STORAGE_KEY_MODEL) || DEFAULT_GEMINI_MODEL;
    state.passcode = localStorage.getItem('mj_tai_app_passcode') || '';
  } catch {
    state.apiKey = '';
    state.model = DEFAULT_GEMINI_MODEL;
    state.passcode = '';
  }
  $('input-api-key').value = state.apiKey;
  $('select-model').value = state.model;
  if ($('input-passcode')) $('input-passcode').value = state.passcode;
  updateApiStatusUI();
}

function saveSettings() {
  state.apiKey = $('input-api-key').value.trim();
  state.model = $('select-model').value || DEFAULT_GEMINI_MODEL;
  state.passcode = ($('input-passcode')?.value || '').trim();
  try {
    localStorage.setItem(STORAGE_KEY_API, state.apiKey);
    localStorage.setItem(STORAGE_KEY_MODEL, state.model);
    localStorage.setItem('mj_tai_app_passcode', state.passcode);
  } catch {
    // 忽略隱私模式存儲限制
  }
  updateApiStatusUI();
  $('settings-modal').hidden = true;
  showToast(
    state.apiKey
      ? '已儲存個人 Gemini API 設定'
      : state.serverVisionReady
        ? '已儲存設定（共享 AI 辨識模式）'
        : '已切換為手動選牌模式'
  );
}

// ==========================================
// 相機與 Gemini Vision 辨識流程
// ==========================================
function setScanningOverlay(active, text = '正在透過 Gemini AI 辨識麻將牌…') {
  $('scan-overlay-text').textContent = text;
  $('scan-overlay').hidden = !active;
}

function updateCameraButtons() {
  const primaryBtn = $('btn-camera-primary');
  const primaryLabel = $('btn-camera-primary-label');
  const closeBtn = $('btn-camera-close');
  const reanalyzeBtn = $('btn-reanalyze');

  if (state.cameraStream) {
    primaryBtn.classList.add('is-shutter');
    primaryLabel.textContent = '拍照並辨識';
    closeBtn.hidden = false;
    $('camera-hint').textContent = '對齊牌面後按下拍照';
  } else {
    primaryBtn.classList.remove('is-shutter');
    primaryLabel.textContent = state.lastCapturedImage ? '重開相機' : '開啟相機';
    closeBtn.hidden = true;
    $('camera-hint').textContent = '將牌橫向排齊入鏡';
  }

  reanalyzeBtn.hidden = !state.lastCapturedImage || Boolean(state.cameraStream);
}

async function handleCameraPrimaryClick() {
  const videoEl = $('camera-video');
  const previewEl = $('captured-preview');
  const placeholderEl = $('viewfinder-placeholder');

  // 若鏡頭已開啟 -> 擷取畫面並辨識
  if (state.cameraStream) {
    try {
      const captured = compressImageSource(videoEl, 1024, 0.76);
      state.lastCapturedImage = captured;

      stopCameraStream(state.cameraStream, videoEl);
      state.cameraStream = null;

      videoEl.hidden = true;
      placeholderEl.hidden = true;
      previewEl.src = captured.dataUrl;
      previewEl.hidden = false;
      updateCameraButtons();

      await runVisionAnalysis(captured);
    } catch (err) {
      showAiFeedback(err.message, 'error');
    }
    return;
  }

  // 啟動後鏡頭
  hideAiFeedback();
  try {
    previewEl.hidden = true;
    placeholderEl.hidden = true;
    videoEl.hidden = false;
    state.cameraStream = await startRearCamera(videoEl);
    updateCameraButtons();
  } catch (err) {
    videoEl.hidden = true;
    if (state.lastCapturedImage) {
      previewEl.hidden = false;
    } else {
      placeholderEl.hidden = false;
    }
    updateCameraButtons();
    showAiFeedback(err.message, 'warn');
  }
}

function handleCameraClose() {
  const videoEl = $('camera-video');
  stopCameraStream(state.cameraStream, videoEl);
  state.cameraStream = null;
  videoEl.hidden = true;
  if (state.lastCapturedImage) {
    $('captured-preview').hidden = false;
  } else {
    $('viewfinder-placeholder').hidden = false;
  }
  updateCameraButtons();
}

async function handlePhotoFileSelected(e) {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file) return;

  if (state.cameraStream) {
    stopCameraStream(state.cameraStream, $('camera-video'));
    state.cameraStream = null;
    $('camera-video').hidden = true;
  }

  try {
    setScanningOverlay(true, '正在壓縮與載入照片…');
    const captured = await compressImageFile(file, 1024, 0.76);
    state.lastCapturedImage = captured;
    $('viewfinder-placeholder').hidden = true;
    $('captured-preview').src = captured.dataUrl;
    $('captured-preview').hidden = false;
    updateCameraButtons();

    await runVisionAnalysis(captured);
  } catch (err) {
    setScanningOverlay(false);
    showAiFeedback(err.message, 'error');
  }
}

async function runVisionAnalysis(captured) {
  const usePersonalKey = Boolean(state.apiKey.trim());
  const useServerProxy = !usePersonalKey && state.serverVisionReady;

  if (!usePersonalKey && !useServerProxy) {
    setScanningOverlay(false);
    showAiFeedback(
      '已載入麻將照片！目前尚未啟用免填 Key 共享 AI 金鑰，請先完成伺服器金鑰設定，或點右上角「API 設定」填入個人金鑰後按「重新 AI 辨識」，也可直接對照照片於下方點選牌面。',
      'warn'
    );
    return;
  }

  const startMs = performance.now();
  let timerId = setInterval(() => {
    const sec = ((performance.now() - startMs) / 1000).toFixed(1);
    $('scan-overlay-text').textContent = `AI 辨識中（${state.model}）… ${sec} 秒`;
  }, 200);
  setScanningOverlay(true, `AI 辨識中（${state.model}）… 0.0 秒`);

  try {
    const result = useServerProxy
      ? await recognizeMahjongTilesViaServer({
          base64: captured.base64,
          mimeType: captured.mimeType,
          model: state.model,
          passcode: state.passcode || '',
        })
      : await recognizeMahjongTiles({
          base64: captured.base64,
          mimeType: captured.mimeType,
          apiKey: state.apiKey,
          model: state.model,
        });

    state.concealedTiles = result.concealed;
    state.exposedMelds = result.exposed;
    state.flowers = result.flowers;
    state.winningTile = result.winningTile || (result.concealed.length ? result.concealed[result.concealed.length - 1] : null);

    const elapsedSec = ((performance.now() - startMs) / 1000).toFixed(1);
    const modelTag = result.usedModel ? `｜${result.usedModel}` : '';
    const confLabel = { high: '高', medium: '中', low: '低' }[result.confidence] || '中';
    const count = getEffectiveTileCount();
    const msg = `AI 辨識完成（${elapsedSec} 秒${modelTag}｜共 ${count} 張 + ${result.flowers.length} 花｜信心度：${confLabel}）${
      result.notes ? ` — ${result.notes}` : '。若有誤差可直接在下方點牌微調。'
    }`;

    showAiFeedback(msg, result.confidence === 'low' || count !== 17 ? 'warn' : 'info');
    renderAll();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } catch (err) {
    showAiFeedback(err.message, 'error');
    if (err.code === 'PASSCODE_REQUIRED') {
      state.requirePasscode = true;
      updateApiStatusUI();
      $('settings-modal').hidden = false;
    }
  } finally {
    clearInterval(timerId);
    setScanningOverlay(false);
  }
}

// ==========================================
// 牌面編輯操作
// ==========================================
function handleAddTileFromPicker(code) {
  const usage = getTileUsageMap();

  if (state.addMode === 'flower' || TILE_META[code]?.suit === 'f') {
    if (state.flowers.includes(code)) {
      state.flowers = state.flowers.filter((f) => f !== code);
    } else {
      state.flowers = sortTiles([...state.flowers, code]);
    }
    renderAll();
    return;
  }

  const effective = getEffectiveTileCount();

  if (state.addMode === 'concealed') {
    if (effective >= 17) {
      showToast('已達 17 張上限，請先刪除多餘牌面');
      return;
    }
    if ((usage[code] || 0) >= 4) {
      showToast(`${TILE_META[code].name}已滿 4 張`);
      return;
    }
    state.concealedTiles.push(code);
    state.winningTile = code;
    renderAll();
    return;
  }

  if (effective + 3 > 17) {
    showToast('剩餘張數不足以加入一組副露（上限 17 張）');
    return;
  }

  if (state.addMode === 'chow') {
    const meta = TILE_META[code];
    if (!meta || !['m', 'p', 's'].includes(meta.suit) || meta.num > 7) {
      showToast('「吃」請點選萬/筒/條的 1～7 作為順子第一張');
      return;
    }
    const seq = [code, `${meta.num + 1}${meta.suit}`, `${meta.num + 2}${meta.suit}`];
    for (const t of seq) {
      if ((usage[t] || 0) + 1 > 4) {
        showToast(`${TILE_META[t].name}超過 4 張限制`);
        return;
      }
    }
    state.exposedMelds.push({ type: 'chow', tiles: seq });
    renderAll();
    return;
  }

  if (state.addMode === 'pong') {
    if ((usage[code] || 0) + 3 > 4) {
      showToast(`${TILE_META[code].name}剩餘張數不足 3 張`);
      return;
    }
    state.exposedMelds.push({ type: 'pong', tiles: [code, code, code] });
    renderAll();
    return;
  }

  if (state.addMode === 'kong' || state.addMode === 'ankong') {
    if ((usage[code] || 0) + 4 > 4) {
      showToast(`${TILE_META[code].name}已有使用紀錄，無法再湊 4 張槓`);
      return;
    }
    state.exposedMelds.push({ type: state.addMode, tiles: [code, code, code, code] });
    renderAll();
  }
}

function handleConcealedTileClick(index, code) {
  if (state.tapMode === 'remove') {
    state.concealedTiles.splice(index, 1);
    if (state.winningTile && !state.concealedTiles.includes(state.winningTile)) {
      state.winningTile = state.concealedTiles[state.concealedTiles.length - 1] || null;
    }
    renderAll();
  } else {
    state.winningTile = code;
    showToast(`已設「${TILE_META[code].name}」為胡牌進張`);
    renderAll();
  }
}

function loadDemoHand(demo) {
  state.concealedTiles = [...demo.concealedTiles];
  state.exposedMelds = demo.exposedMelds.map((m) => ({ type: m.type, tiles: [...m.tiles] }));
  state.flowers = [...demo.flowers];
  state.winningTile = demo.winningTile;
  state.isSelfDraw = demo.isSelfDraw;
  state.roundWind = demo.roundWind;
  state.seatWind = demo.seatWind;
  state.isDealer = demo.isDealer;
  state.dealerStreak = demo.dealerStreak;
  state.isKongWin = false;
  state.isRobKong = false;
  state.isLastTile = false;
  state.isHeavenly = false;
  state.isEarthly = false;
  state.isSevenStealOne = false;

  syncContextInputsFromState();
  showAiFeedback(`已載入範例牌型「${demo.label}」— ${demo.desc}。您可以任意點選牌面或切換局況測試算台！`, 'info');
  renderAll();
}

// ==========================================
// UI 渲染
// ==========================================
function syncContextInputsFromState() {
  document.querySelectorAll('[data-wind-group="roundWind"] .seg-btn').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.val === state.roundWind);
  });
  document.querySelectorAll('[data-wind-group="seatWind"] .seg-btn').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.val === state.seatWind);
  });
  document.querySelectorAll('#win-method-group .seg-btn').forEach((btn) => {
    btn.classList.toggle('is-active', (btn.dataset.selfdraw === 'true') === state.isSelfDraw);
  });

  $('chk-dealer').checked = state.isDealer;
  $('streak-control').hidden = !state.isDealer;
  $('streak-label').textContent = `連 ${state.dealerStreak} 拉 ${state.dealerStreak}`;

  $('chk-kong-win').checked = state.isKongWin;
  $('chk-rob-kong').checked = state.isRobKong;
  $('chk-last-tile').checked = state.isLastTile;
  $('chk-heavenly').checked = state.isHeavenly;
  $('chk-earthly').checked = state.isEarthly;
  $('chk-seven-steal').checked = state.isSevenStealOne;
  $('input-base').value = state.baseAmount;
  $('input-tai').value = state.taiAmount;
}

function renderRack(scoreResult) {
  const effective = getEffectiveTileCount();
  const badge = $('tile-count-badge');
  badge.className = 'count-badge';

  if (effective === 17 && scoreResult?.valid) {
    badge.textContent = '17 / 17 張 · 可胡牌';
    badge.classList.add('is-complete');
  } else if (effective === 16 && scoreResult?.isTenpai) {
    badge.textContent = `16 / 17 張 · 聽 ${scoreResult.waitingTiles.length} 張`;
    badge.classList.add('is-tenpai');
  } else if (effective > 17) {
    badge.textContent = `${effective} / 17 張 · 超出`;
    badge.classList.add('is-over');
  } else {
    badge.textContent = `${effective} / 17 張`;
  }

  // 1. 副露
  const exposedArea = $('exposed-area');
  const exposedList = $('exposed-melds-list');
  exposedList.innerHTML = '';
  if (state.exposedMelds.length > 0) {
    exposedArea.hidden = false;
    state.exposedMelds.forEach((meld, idx) => {
      const groupEl = document.createElement('div');
      groupEl.className = 'meld-group';
      groupEl.title = '點擊移除此組副露';

      const tilesWrap = document.createElement('div');
      tilesWrap.className = 'meld-tiles';
      meld.tiles.forEach((t, ti) => {
        const isBack = meld.type === 'ankong' && (ti === 0 || ti === 3);
        tilesWrap.appendChild(createTileButton(t, { size: 'sm', isConcealedBack: isBack }));
      });

      const tag = document.createElement('span');
      tag.className = 'meld-tag';
      tag.textContent = `${MELD_LABELS[meld.type]} ✕`;

      groupEl.appendChild(tilesWrap);
      groupEl.appendChild(tag);
      groupEl.addEventListener('click', () => {
        state.exposedMelds.splice(idx, 1);
        renderAll();
      });
      exposedList.appendChild(groupEl);
    });
  } else {
    exposedArea.hidden = true;
  }

  // 2. 暗牌 + 胡牌進張（將其中一張胡牌張移到最右側隔開顯示）
  const concealedRow = $('concealed-tiles-row');
  concealedRow.innerHTML = '';
  if (state.concealedTiles.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'rack-empty-hint';
    empty.textContent = '尚未加入手牌 — 請拍照辨識、點選上方範例，或從下方鍵盤點選麻將牌';
    concealedRow.appendChild(empty);
  } else {
    const winIdx = state.winningTile ? state.concealedTiles.lastIndexOf(state.winningTile) : -1;
    state.concealedTiles.forEach((code, idx) => {
      if (idx === winIdx) return;
      const btn = createTileButton(code, {
        size: 'md',
        title: state.tapMode === 'win' ? '點一下設為胡牌張' : '點一下刪除此牌',
        onClick: () => handleConcealedTileClick(idx, code),
      });
      concealedRow.appendChild(btn);
    });

    if (winIdx !== -1) {
      if (state.concealedTiles.length > 1) {
        const sep = document.createElement('span');
        sep.className = 'win-divider';
        concealedRow.appendChild(sep);
      }
      const winCode = state.concealedTiles[winIdx];
      const winBtn = createTileButton(winCode, {
        size: 'md',
        isWinning: true,
        title: state.tapMode === 'win' ? '目前胡牌張' : '點一下刪除此牌',
        onClick: () => handleConcealedTileClick(winIdx, winCode),
      });
      concealedRow.appendChild(winBtn);
    }
  }

  // 3. 花牌
  const flowersArea = $('flowers-area');
  const flowersRow = $('flowers-row');
  flowersRow.innerHTML = '';
  if (state.flowers.length > 0) {
    flowersArea.hidden = false;
    state.flowers.forEach((f) => {
      const btn = createTileButton(f, {
        size: 'sm',
        title: '點擊移除此花牌',
        onClick: () => {
          state.flowers = state.flowers.filter((x) => x !== f);
          renderAll();
        },
      });
      flowersRow.appendChild(btn);
    });
  } else {
    flowersArea.hidden = true;
  }
}

function renderPicker() {
  const grid = $('picker-grid');
  grid.innerHTML = '';

  const usage = getTileUsageMap();
  const suitKey = state.addMode === 'flower' ? 'f' : state.activeSuit;

  // 同步花色標籤高亮
  document.querySelectorAll('#suit-tabs .suit-tab').forEach((tab) => {
    tab.classList.toggle('is-active', tab.dataset.suit === suitKey);
  });

  $('picker-mode-tip').textContent = MODE_TIPS[state.addMode] || '';

  const tiles = SUIT_GROUPS[suitKey] || [];
  tiles.forEach((code) => {
    const used = usage[code] || 0;
    const isFlower = suitKey === 'f';
    let disabled = false;

    if (isFlower) {
      disabled = false; // 花牌點一下新增、再點移除
    } else if (state.addMode === 'concealed') {
      disabled = used >= 4;
    } else if (state.addMode === 'chow') {
      const meta = TILE_META[code];
      disabled = !['m', 'p', 's'].includes(meta.suit) || meta.num > 7;
    } else if (state.addMode === 'pong') {
      disabled = used > 1;
    } else if (state.addMode === 'kong' || state.addMode === 'ankong') {
      disabled = used > 0;
    }

    const badge = isFlower ? (used ? '✓' : '') : used > 0 ? `${4 - used}` : '';
    const btn = createTileButton(code, {
      size: 'md',
      disabled,
      badge,
      onClick: () => handleAddTileFromPicker(code),
    });
    grid.appendChild(btn);
  });
}

function renderResult(res) {
  const container = $('result-container');
  const copyBtn = $('btn-copy-result');
  container.innerHTML = '';

  if (!res.valid) {
    copyBtn.hidden = true;
    const box = document.createElement('div');
    box.className = `result-status ${res.isTenpai ? 'is-tenpai' : ''}`;

    if (res.isTenpai && res.waitingTiles?.length) {
      const waitNames = res.waitingTiles.map((t) => TILE_META[t].name).join('、');
      box.innerHTML = `<strong>已聽牌（共聽 ${res.waitingTiles.length} 種）：</strong>${waitNames}<br><small>點選下方任一張聽牌即可立即模擬胡牌算台：</small>`;
      const waitWrap = document.createElement('div');
      waitWrap.className = 'wait-tiles-inline';
      res.waitingTiles.forEach((wt) => {
        waitWrap.appendChild(
          createTileButton(wt, {
            size: 'sm',
            title: `模擬進張 ${TILE_META[wt].name} 胡牌`,
            onClick: () => {
              state.concealedTiles.push(wt);
              state.winningTile = wt;
              renderAll();
            },
          })
        );
      });
      box.appendChild(waitWrap);
    } else {
      box.textContent = res.error;
    }
    container.appendChild(box);
    return;
  }

  copyBtn.hidden = false;

  // 1. Hero 總台數與新台幣金額
  const { baseAmount, taiAmount, singlePayout, totalPayout, isSelfDraw } = res.payout;
  const hero = document.createElement('div');
  hero.className = 'score-hero';
  hero.innerHTML = `
    <div class="score-tai-block">
      <span class="score-tai-num">${res.totalTai}</span>
      <span class="score-tai-unit">台</span>
    </div>
    <div class="score-money-block">
      <div class="score-money-main">${
        isSelfDraw
          ? `共收 NT$ ${totalPayout.toLocaleString('zh-TW')}`
          : `NT$ ${singlePayout.toLocaleString('zh-TW')}`
      }</div>
      <div class="score-money-sub">${
        isSelfDraw
          ? `每家 NT$ ${singlePayout.toLocaleString('zh-TW')}（底 ${baseAmount} + ${res.totalTai} 台 × ${taiAmount}）`
          : `放槍家付（底 ${baseAmount} + ${res.totalTai} 台 × ${taiAmount}）`
      }</div>
    </div>
  `;
  container.appendChild(hero);

  // 2. 台數明細表
  const list = document.createElement('ul');
  list.className = 'tai-list';
  if (res.items.length === 0) {
    const li = document.createElement('li');
    li.className = 'tai-item';
    li.innerHTML = `
      <div>
        <div class="tai-item-name">屁胡（0 台）</div>
        <div class="tai-item-desc">合法胡牌但無其他加台項目，僅收底錢 NT$ ${baseAmount}</div>
      </div>
      <span class="tai-item-val">0 台</span>
    `;
    list.appendChild(li);
  } else {
    res.items.forEach((item) => {
      const li = document.createElement('li');
      li.className = 'tai-item';
      li.innerHTML = `
        <div>
          <div class="tai-item-name">${item.name}</div>
          <div class="tai-item-desc">${item.desc}</div>
        </div>
        <span class="tai-item-val">+${item.tai} 台</span>
      `;
      list.appendChild(li);
    });
  }
  container.appendChild(list);

  // 若為閒家自摸，提醒莊家另加莊家台
  if (isSelfDraw && !state.isDealer) {
    const note = document.createElement('div');
    note.className = 'dealer-reminder';
    note.textContent = `貼心提醒：閒家自摸時，莊家依台灣規則須另加「莊家 1 台＋連莊拉莊台」（多付 NT$ ${taiAmount} 起）。`;
    container.appendChild(note);
  }

  // 3. 最佳拆牌視覺化（可展開查看，讓上方總台數與明細保持精簡）
  const decompBox = document.createElement('details');
  decompBox.className = 'decomp-box';
  const title = document.createElement('summary');
  title.className = 'decomp-title';
  title.textContent =
    res.decomposition.kind === 'nigu'
      ? '展開胡牌拆解與聽牌（嚦咕嚦咕 · 高點法）'
      : '展開胡牌拆解與聽牌（五面子一對眼 · 高點法）';
  decompBox.appendChild(title);

  const groupsWrap = document.createElement('div');
  groupsWrap.className = 'decomp-groups';

  if (res.decomposition.kind === 'nigu') {
    const triCluster = document.createElement('div');
    triCluster.className = 'decomp-cluster';
    for (let i = 0; i < 3; i++) {
      triCluster.appendChild(createTileButton(res.decomposition.triplet, { size: 'sm' }));
    }
    groupsWrap.appendChild(triCluster);

    res.decomposition.pairs.forEach((p) => {
      const pairCluster = document.createElement('div');
      pairCluster.className = 'decomp-cluster is-pair';
      pairCluster.appendChild(createTileButton(p, { size: 'sm' }));
      pairCluster.appendChild(createTileButton(p, { size: 'sm' }));
      groupsWrap.appendChild(pairCluster);
    });
  } else {
    const allSets = [
      ...res.exposedMelds,
      ...res.decomposition.melds,
    ];
    allSets.forEach((m) => {
      const cluster = document.createElement('div');
      cluster.className = 'decomp-cluster';
      m.tiles.forEach((t) => cluster.appendChild(createTileButton(t, { size: 'sm' })));
      groupsWrap.appendChild(cluster);
    });
    const pairCluster = document.createElement('div');
    pairCluster.className = 'decomp-cluster is-pair';
    pairCluster.appendChild(createTileButton(res.decomposition.pair, { size: 'sm' }));
    pairCluster.appendChild(createTileButton(res.decomposition.pair, { size: 'sm' }));
    groupsWrap.appendChild(pairCluster);
  }
  decompBox.appendChild(groupsWrap);

  const waitMeta = document.createElement('div');
  waitMeta.className = 'wait-meta';
  const waitStr = res.waitingTiles.length
    ? res.waitingTiles.map((t) => TILE_META[t].name).join('、')
    : TILE_META[res.winningTile].name;
  waitMeta.textContent = `胡牌張：${TILE_META[res.winningTile].name} ｜ 原聽牌：${waitStr}（${res.waitingTiles.length || 1} 洞）`;
  decompBox.appendChild(waitMeta);

  container.appendChild(decompBox);
}

function renderAll() {
  const result = calculateTaiwanMahjong({
    concealedTiles: state.concealedTiles,
    exposedMelds: state.exposedMelds,
    flowers: state.flowers,
    winningTile: state.winningTile,
    isSelfDraw: state.isSelfDraw,
    roundWind: state.roundWind,
    seatWind: state.seatWind,
    isDealer: state.isDealer,
    dealerStreak: state.dealerStreak,
    isKongWin: state.isKongWin,
    isRobKong: state.isRobKong,
    isLastTile: state.isLastTile,
    isHeavenly: state.isHeavenly,
    isEarthly: state.isEarthly,
    isSevenStealOne: state.isSevenStealOne,
    baseAmount: state.baseAmount,
    taiAmount: state.taiAmount,
  });

  state.lastResult = result;
  renderRack(result);
  renderPicker();
  renderResult(result);
}

async function copyResultText() {
  const res = state.lastResult;
  if (!res || !res.valid) return;

  const lines = [
    `🀄 台灣麻將算台結果：共 ${res.totalTai} 台`,
    `風位：${WIND_LABELS[state.roundWind]}圈 ${WIND_LABELS[state.seatWind]}風｜${state.isSelfDraw ? '自摸' : '放槍胡'}`,
    '--------------------',
    ...(res.items.length
      ? res.items.map((x) => `• ${x.name}：+${x.tai} 台`)
      : ['• 屁胡：0 台']),
    '--------------------',
    res.payout.isSelfDraw
      ? `金額（${res.payout.baseAmount}/${res.payout.taiAmount}）：每家 NT$ ${res.payout.singlePayout}｜三家共收 NT$ ${res.payout.totalPayout}`
      : `金額（${res.payout.baseAmount}/${res.payout.taiAmount}）：NT$ ${res.payout.singlePayout}`,
  ];

  const text = lines.join('\n');
  try {
    await navigator.clipboard.writeText(text);
    showToast('已複製算台明細，可直接貼到 LINE！');
  } catch {
    showToast('無法存取剪貼簿，請手動截圖分享');
  }
}

// ==========================================
// 事件初始化
// ==========================================
function initDemoChips() {
  const wrap = $('demo-chips');
  DEMO_HANDS.forEach((demo) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'demo-chip';
    btn.textContent = demo.label;
    btn.addEventListener('click', () => loadDemoHand(demo));
    wrap.appendChild(btn);
  });
}

function bindEvents() {
  // 相機與檔案上傳
  $('btn-camera-primary').addEventListener('click', handleCameraPrimaryClick);
  $('btn-camera-close').addEventListener('click', handleCameraClose);
  $('photo-file-input').addEventListener('change', handlePhotoFileSelected);
  $('btn-reanalyze').addEventListener('click', () => {
    if (state.lastCapturedImage) runVisionAnalysis(state.lastCapturedImage);
  });

  // 理牌 / 清空
  $('btn-sort-hand').addEventListener('click', () => {
    state.concealedTiles = sortTiles(state.concealedTiles);
    renderAll();
    showToast('已依萬・筒・條・字理牌');
  });

  $('btn-clear-hand').addEventListener('click', () => {
    state.concealedTiles = [];
    state.exposedMelds = [];
    state.flowers = [];
    state.winningTile = null;
    hideAiFeedback();
    renderAll();
  });

  // 點暗牌模式切換
  document.querySelectorAll('[data-tap-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.tapMode = btn.dataset.tapMode;
      document.querySelectorAll('[data-tap-mode]').forEach((b) => {
        b.classList.toggle('is-active', b.dataset.tapMode === state.tapMode);
      });
      renderAll();
    });
  });

  // 加牌模式切換
  document.querySelectorAll('[data-add-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.addMode = btn.dataset.addMode;
      if (state.addMode === 'flower') {
        state.activeSuit = 'f';
      } else if (state.activeSuit === 'f') {
        state.activeSuit = 'm';
      }
      document.querySelectorAll('[data-add-mode]').forEach((b) => {
        b.classList.toggle('is-active', b.dataset.addMode === state.addMode);
      });
      renderPicker();
    });
  });

  // 花色切換
  document.querySelectorAll('#suit-tabs .suit-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeSuit = btn.dataset.suit;
      if (state.activeSuit === 'f') {
        state.addMode = 'flower';
      } else if (state.addMode === 'flower') {
        state.addMode = 'concealed';
      }
      document.querySelectorAll('[data-add-mode]').forEach((b) => {
        b.classList.toggle('is-active', b.dataset.addMode === state.addMode);
      });
      renderPicker();
    });
  });

  // 收合/展開選牌鍵盤
  $('btn-toggle-picker').addEventListener('click', () => {
    state.pickerExpanded = !state.pickerExpanded;
    $('picker-body').hidden = !state.pickerExpanded;
    $('btn-toggle-picker').textContent = state.pickerExpanded ? '收合鍵盤' : '展開鍵盤';
    $('btn-toggle-picker').setAttribute('aria-expanded', String(state.pickerExpanded));
  });

  // 圈風 / 門風
  document.querySelectorAll('[data-wind-group]').forEach((group) => {
    const key = group.dataset.windGroup;
    group.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state[key] = btn.dataset.val;
        syncContextInputsFromState();
        renderAll();
      });
    });
  });

  // 自摸 / 放槍
  document.querySelectorAll('#win-method-group .seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.isSelfDraw = btn.dataset.selfdraw === 'true';
      syncContextInputsFromState();
      renderAll();
    });
  });

  // 莊家與連莊
  $('chk-dealer').addEventListener('change', (e) => {
    state.isDealer = e.target.checked;
    if (!state.isDealer) state.dealerStreak = 0;
    syncContextInputsFromState();
    renderAll();
  });

  $('btn-streak-minus').addEventListener('click', () => {
    state.dealerStreak = Math.max(0, state.dealerStreak - 1);
    syncContextInputsFromState();
    renderAll();
  });

  $('btn-streak-plus').addEventListener('click', () => {
    state.dealerStreak = Math.min(20, state.dealerStreak + 1);
    syncContextInputsFromState();
    renderAll();
  });

  // 特殊牌況
  const flagMap = [
    ['chk-kong-win', 'isKongWin'],
    ['chk-rob-kong', 'isRobKong'],
    ['chk-last-tile', 'isLastTile'],
    ['chk-heavenly', 'isHeavenly'],
    ['chk-earthly', 'isEarthly'],
    ['chk-seven-steal', 'isSevenStealOne'],
  ];
  flagMap.forEach(([id, key]) => {
    $(id).addEventListener('change', (e) => {
      state[key] = e.target.checked;
      if (key === 'isHeavenly' && state.isHeavenly) {
        state.isEarthly = false;
        $('chk-earthly').checked = false;
      }
      if (key === 'isEarthly' && state.isEarthly) {
        state.isHeavenly = false;
        $('chk-heavenly').checked = false;
      }
      renderAll();
    });
  });

  // 底/台預設與輸入
  document.querySelectorAll('#stakes-presets .preset-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.baseAmount = Number(btn.dataset.base);
      state.taiAmount = Number(btn.dataset.tai);
      document.querySelectorAll('#stakes-presets .preset-chip').forEach((b) => {
        b.classList.toggle('is-active', b === btn);
      });
      $('input-base').value = state.baseAmount;
      $('input-tai').value = state.taiAmount;
      renderAll();
    });
  });

  const onManualStakeChange = () => {
    state.baseAmount = Math.max(0, Number($('input-base').value) || 0);
    state.taiAmount = Math.max(0, Number($('input-tai').value) || 0);
    document.querySelectorAll('#stakes-presets .preset-chip').forEach((b) => {
      const match = Number(b.dataset.base) === state.baseAmount && Number(b.dataset.tai) === state.taiAmount;
      b.classList.toggle('is-active', match);
    });
    renderAll();
  };
  $('input-base').addEventListener('input', onManualStakeChange);
  $('input-tai').addEventListener('input', onManualStakeChange);

  // 複製結果
  $('btn-copy-result').addEventListener('click', copyResultText);

  // API 設定視窗
  $('btn-open-settings').addEventListener('click', () => {
    $('input-api-key').value = state.apiKey;
    $('select-model').value = state.model;
    if ($('input-passcode')) $('input-passcode').value = state.passcode || '';
    updateApiStatusUI();
    $('settings-modal').hidden = false;
  });
  $('btn-close-settings').addEventListener('click', () => {
    $('settings-modal').hidden = true;
  });
  $('settings-modal').addEventListener('click', (e) => {
    if (e.target === $('settings-modal')) $('settings-modal').hidden = true;
  });
  $('btn-save-api').addEventListener('click', saveSettings);
  $('btn-clear-api').addEventListener('click', () => {
    $('input-api-key').value = '';
    if ($('input-passcode')) $('input-passcode').value = '';
    saveSettings();
  });
}

// 啟動
loadSettings();
initDemoChips();
bindEvents();
// 預設載入一組經典台灣麻將範例，讓畫面一開啟就能看見完整算台效果
loadDemoHand(DEMO_HANDS[0]);

// 偵測後端是否已啟用免填 Key 共享辨識服務
fetchServerVisionConfig().then((cfg) => {
  state.serverVisionReady = cfg.serverVisionReady;
  state.requirePasscode = cfg.requirePasscode;
  if (!localStorage.getItem(STORAGE_KEY_MODEL) && cfg.defaultModel) {
    state.model = cfg.defaultModel;
    $('select-model').value = state.model;
  }
  updateApiStatusUI();
});
