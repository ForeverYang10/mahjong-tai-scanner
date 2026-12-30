import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateTaiwanMahjong,
  getWaitingTiles,
  DEMO_HANDS,
} from '../mahjong-engine.js';
import { sanitizeVisionResult } from '../vision-api.js';

test('門清平胡（兩面聽放槍、無字無花）= 門清1 + 平胡2 = 3台', () => {
  const res = calculateTaiwanMahjong({
    concealedTiles: ['1m', '2m', '3m', '4m', '5m', '6m', '2p', '3p', '4p', '5s', '6s', '7s', '3s', '4s', '5s', '8p', '8p'],
    exposedMelds: [],
    flowers: [],
    winningTile: '5s',
    isSelfDraw: false,
    roundWind: 'E',
    seatWind: 'W',
  });
  assert.equal(res.valid, true);
  assert.equal(res.totalTai, 3);
  assert.deepEqual(
    res.items.map((x) => x.name),
    ['門清', '平胡']
  );
});

test('自摸不可算平胡：同樣牌型改自摸 = 門清自摸(3台)', () => {
  const res = calculateTaiwanMahjong({
    concealedTiles: ['1m', '2m', '3m', '4m', '5m', '6m', '2p', '3p', '4p', '5s', '6s', '7s', '3s', '4s', '5s', '8p', '8p'],
    exposedMelds: [],
    flowers: [],
    winningTile: '5s',
    isSelfDraw: true,
    roundWind: 'E',
    seatWind: 'W',
  });
  assert.equal(res.valid, true);
  assert.equal(res.totalTai, 3);
  assert.equal(res.items.some((x) => x.name === '平胡'), false);
  assert.equal(res.items.some((x) => x.name.includes('門清自摸')), true);
});

test('獨聽（崁張）不可算平胡，但有獨聽 1 台', () => {
  // 123m 456m 234p 678s 4[5]6s 88p -> 扣 5s 後僅聽 5s (崁張)
  const res = calculateTaiwanMahjong({
    concealedTiles: ['1m', '2m', '3m', '4m', '5m', '6m', '2p', '3p', '4p', '1s', '2s', '3s', '7s', '8s', '9s', '8p', '8p'],
    exposedMelds: [],
    flowers: [],
    winningTile: '2s',
    isSelfDraw: false,
  });
  assert.equal(res.valid, true);
  assert.deepEqual(res.waitingTiles, ['2s']);
  assert.equal(res.items.some((x) => x.name === '獨聽（崁張）'), true);
  assert.equal(res.items.some((x) => x.name === '平胡'), false);
  assert.equal(res.totalTai, 2); // 門清1 + 獨聽1
});

test('清一色＋門清自摸＋莊家連一拉一＋正花', () => {
  const demo = DEMO_HANDS[0];
  const res = calculateTaiwanMahjong({ ...demo, baseAmount: 100, taiAmount: 20 });
  assert.equal(res.valid, true);
  // 莊家1 + 連1拉1(2) + 門清自摸(3) + 正花春(1) + 清一色(8) = 15 台
  // （檢查是否有獨聽：扣掉一張5m，剩下 123m 234m 567m 789m 999m + 5m -> 單吊5m 或 2/5/8m! 567m+5m = 5567m 聽 5m/8m，甚至 234567m+5m 聽 2m/5m/8m，所以不是獨聽）
  assert.equal(res.totalTai, 15);
  assert.equal(res.payout.singlePayout, 100 + 15 * 20);
  assert.equal(res.payout.totalPayout, (100 + 15 * 20) * 3);
});

test('大三元＋碰碰胡＋兩張正花(夏、蘭)', () => {
  const demo = DEMO_HANDS[1];
  const res = calculateTaiwanMahjong(demo);
  assert.equal(res.valid, true);
  // 兩正花(2) + 大三元(8) + 碰碰胡(4) + 單吊獨聽(1，9p單吊) = 15 台
  assert.equal(res.items.some((x) => x.name === '大三元'), true);
  assert.equal(res.items.some((x) => x.name === '碰碰胡'), true);
  assert.equal(res.items.some((x) => x.name === '紅中刻'), false); // 不重複計單獨三元刻
  assert.equal(res.totalTai, 15);
});

test('大四喜＋字一色＋碰碰胡＋全明刻', () => {
  const res = calculateTaiwanMahjong({
    concealedTiles: ['Z', 'Z'],
    exposedMelds: [
      { type: 'pong', tiles: ['E', 'E', 'E'] },
      { type: 'pong', tiles: ['S', 'S', 'S'] },
      { type: 'pong', tiles: ['W', 'W', 'W'] },
      { type: 'pong', tiles: ['N', 'N', 'N'] },
      { type: 'pong', tiles: ['F', 'F', 'F'] },
    ],
    flowers: [],
    winningTile: 'Z',
    isSelfDraw: false,
    roundWind: 'E',
    seatWind: 'E',
  });
  assert.equal(res.valid, true);
  // 全求人(2) + 字一色(16) + 青發刻(1) + 大四喜(16) + 碰碰胡(4) = 39 台
  assert.equal(res.totalTai, 39);
  assert.equal(res.items.some((x) => x.name.includes('圈風')), false); // 大四喜不重複計圈門風
});

test('嚦咕嚦咕＋門清自摸＋花槓(春夏秋冬)＋紅中刻', () => {
  const demo = DEMO_HANDS[3];
  const res = calculateTaiwanMahjong(demo);
  assert.equal(res.valid, true);
  assert.equal(res.decomposition.kind, 'nigu');
  // 門清自摸(3) + 花槓春夏秋冬(2，不重複計春正花) + 嚦咕嚦咕(8) + 紅中刻(1) = 14 台
  assert.equal(res.totalTai, 14);
});

test('暗槓仍算門清與暗刻：五暗刻＋碰碰胡＋門清自摸', () => {
  const res = calculateTaiwanMahjong({
    concealedTiles: ['1m', '1m', '1m', '5m', '5m', '5m', '9p', '9p', '9p', '3s', '3s', '3s', '7s', '7s'],
    exposedMelds: [{ type: 'ankong', tiles: ['2p', '2p', '2p', '2p'] }],
    flowers: [],
    winningTile: '7s',
    isSelfDraw: true,
    roundWind: 'E',
    seatWind: 'S',
  });
  assert.equal(res.valid, true);
  // 門清自摸(3) + 獨聽單吊(1) + 碰碰胡(4) + 五暗刻(8) = 16 台
  assert.equal(res.totalTai, 16);
  assert.equal(res.items.some((x) => x.name === '五暗刻'), true);
});

test('16 張聽牌自動偵測（getWaitingTiles：34567條三面聽 2/5/8條）', () => {
  const waits = getWaitingTiles(
    ['1m', '2m', '3m', '4m', '5m', '6m', '2p', '3p', '4p', '5s', '6s', '7s', '3s', '4s', '8p', '8p'],
    []
  );
  assert.deepEqual(waits, ['2s', '5s', '8s']);
});

test('超過 4 張相同牌應回傳驗證錯誤', () => {
  const res = calculateTaiwanMahjong({
    concealedTiles: ['1m', '1m', '1m', '1m', '1m', '2m', '3m', '4m', '5m', '6m', '7m', '8m', '9m', '2p', '3p', '4p', '5p'],
    exposedMelds: [],
    flowers: [],
  });
  assert.equal(res.valid, false);
  assert.match(res.error, /超過 4 張/);
});

test('八仙過海 = 8 台（不重複計花槓或正花）', () => {
  const res = calculateTaiwanMahjong({
    concealedTiles: ['1m', '2m', '3m', '4m', '5m', '6m', '2p', '3p', '4p', '5s', '6s', '7s', '3s', '4s', '5s', '8p', '8p'],
    exposedMelds: [],
    flowers: ['f1', 'f2', 'f3', 'f4', 'f5', 'f6', 'f7', 'f8'],
    winningTile: '5s',
    isSelfDraw: false,
    seatWind: 'E',
  });
  assert.equal(res.valid, true);
  // 門清(1) + 八仙過海(8) = 9 台（有花牌故無平胡）
  assert.equal(res.totalTai, 9);
  assert.equal(res.items.some((x) => x.name === '八仙過海'), true);
});

test('sanitizeVisionResult 清理異常代碼與補齊漏放的 winningTile', () => {
  const cleaned = sanitizeVisionResult({
    concealed: ['1m', '2m', '3m', '4m', '5m', '6m', '2p', '3p', '4p', '5s', '6s', '7s', '3s', '4s', '8p', '8p', 'INVALID'],
    exposed: [],
    flowers: ['f1', 'f1', 'bad'],
    winningTile: '5s',
    confidence: 'high',
    notes: '光線良好',
  });
  assert.equal(cleaned.concealed.length, 17);
  assert.equal(cleaned.winningTile, '5s');
  assert.deepEqual(cleaned.flowers, ['f1']);
});

test('Vercel /api/config 與 /api/recognize 正確回報狀態與通關密碼驗證', async () => {
  const { default: configHandler } = await import('../api/config.js');
  const { default: recognizeHandler } = await import('../api/recognize.js');

  const mockRes = () => {
    const out = { statusCode: 200, headers: {}, body: null };
    return {
      setHeader(k, v) { out.headers[k] = v; },
      status(code) { out.statusCode = code; return this; },
      json(data) { out.body = data; return out; },
      out,
    };
  };

  const prevKey = process.env.GEMINI_API_KEY;
  const prevPass = process.env.APP_PASSCODE;
  try {
    process.env.GEMINI_API_KEY = '"AQ.test_key_for_unit_test_1234567890"';
    process.env.APP_PASSCODE = '8888';

    const r1 = mockRes();
    configHandler({ method: 'GET' }, r1);
    assert.equal(r1.out.statusCode, 200);
    assert.equal(r1.out.body.serverVisionReady, true);
    assert.equal(r1.out.body.keyFormatOk, true);
    assert.equal(r1.out.body.requirePasscode, true);

    const r2 = mockRes();
    await recognizeHandler({ method: 'POST', headers: {}, body: { base64: 'x'.repeat(200), passcode: 'wrong' } }, r2);
    assert.equal(r2.out.statusCode, 401);
    assert.equal(r2.out.body.code, 'PASSCODE_REQUIRED');
  } finally {
    if (prevKey === undefined) delete process.env.GEMINI_API_KEY; else process.env.GEMINI_API_KEY = prevKey;
    if (prevPass === undefined) delete process.env.APP_PASSCODE; else process.env.APP_PASSCODE = prevPass;
  }
});

test('Cloudflare Pages functions /api/config 正確回報環境狀態', async () => {
  const { onRequestGet } = await import('../functions/api/config.js');
  const resp = await onRequestGet({ env: { GEMINI_API_KEY: 'cf-key', APP_PASSCODE: '' } });
  assert.equal(resp.status, 200);
  const json = await resp.json();
  assert.equal(json.serverVisionReady, true);
  assert.equal(json.requirePasscode, false);
});

test('主模型遇 HTTP 503 高負載時自動切換備援模型成功回傳', async () => {
  const { recognizeMahjongTiles } = await import('../vision-api.js');
  const originalFetch = globalThis.fetch;
  const calledUrls = [];

  globalThis.fetch = async (url) => {
    calledUrls.push(String(url));
    if (String(url).includes('gemini-helium')) {
      return new Response(
        JSON.stringify({ error: { message: 'This model is currently experiencing high demand.' } }),
        { status: 503 }
      );
    }
    return new Response(
      JSON.stringify({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    concealed: ['1m', '2m', '3m', '4m', '5m', '6m', '2p', '3p', '4p', '5s', '6s', '7s', '3s', '4s', '5s', '8p', '8p'],
                    exposed: [],
                    flowers: [],
                    winningTile: '5s',
                    confidence: 'high',
                    notes: '',
                  }),
                },
              ],
            },
          },
        ],
      }),
      { status: 200 }
    );
  };

  try {
    const res = await recognizeMahjongTiles({
      base64: 'AAAA',
      mimeType: 'image/jpeg',
      apiKey: 'AQ.test_key_for_unit_test_1234567890',
      model: 'gemini-helium',
    });
    assert.equal(calledUrls.length, 2);
    assert.match(calledUrls[0], /gemini-helium/);
    assert.match(calledUrls[1], /gemini-3\.6-flash/);
    assert.equal(res.usedModel, 'gemini-3.6-flash');
    assert.equal(res.concealed.length, 17);
  } finally {
    globalThis.fetch = originalFetch;
  }
});


