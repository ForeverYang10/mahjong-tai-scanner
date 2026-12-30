/**
 * 台灣十六張麻將算台引擎 (Taiwan 16-Tile Mahjong Scoring Engine)
 *
 * 牌面代碼規範 (Tile Codes):
 * - 萬子: 1m .. 9m
 * - 筒子: 1p .. 9p
 * - 條子: 1s .. 9s
 * - 風牌: E(東), S(南), W(西), N(北)
 * - 三元: Z(中), F(發), B(白)
 * - 花牌: f1(春), f2(夏), f3(秋), f4(冬), f5(梅), f6(蘭), f7(竹), f8(菊)
 */

export const SUIT_TILES = [
  '1m', '2m', '3m', '4m', '5m', '6m', '7m', '8m', '9m',
  '1p', '2p', '3p', '4p', '5p', '6p', '7p', '8p', '9p',
  '1s', '2s', '3s', '4s', '5s', '6s', '7s', '8s', '9s',
];

export const WIND_TILES = ['E', 'S', 'W', 'N'];
export const DRAGON_TILES = ['Z', 'F', 'B'];
export const HONOR_TILES = [...WIND_TILES, ...DRAGON_TILES];
export const PLAYABLE_TILES = [...SUIT_TILES, ...HONOR_TILES];
export const FLOWER_TILES = ['f1', 'f2', 'f3', 'f4', 'f5', 'f6', 'f7', 'f8'];
export const ALL_TILES = [...PLAYABLE_TILES, ...FLOWER_TILES];

export const TILE_INDEX = Object.fromEntries(ALL_TILES.map((t, i) => [t, i]));

export const TILE_META = {
  '1m': { name: '一萬', short: '一', suit: 'm', num: 1 },
  '2m': { name: '二萬', short: '二', suit: 'm', num: 2 },
  '3m': { name: '三萬', short: '三', suit: 'm', num: 3 },
  '4m': { name: '四萬', short: '四', suit: 'm', num: 4 },
  '5m': { name: '五萬', short: '五', suit: 'm', num: 5 },
  '6m': { name: '六萬', short: '六', suit: 'm', num: 6 },
  '7m': { name: '七萬', short: '七', suit: 'm', num: 7 },
  '8m': { name: '八萬', short: '八', suit: 'm', num: 8 },
  '9m': { name: '九萬', short: '九', suit: 'm', num: 9 },
  '1p': { name: '一筒', short: '1筒', suit: 'p', num: 1 },
  '2p': { name: '二筒', short: '2筒', suit: 'p', num: 2 },
  '3p': { name: '三筒', short: '3筒', suit: 'p', num: 3 },
  '4p': { name: '四筒', short: '4筒', suit: 'p', num: 4 },
  '5p': { name: '五筒', short: '5筒', suit: 'p', num: 5 },
  '6p': { name: '六筒', short: '6筒', suit: 'p', num: 6 },
  '7p': { name: '七筒', short: '7筒', suit: 'p', num: 7 },
  '8p': { name: '八筒', short: '8筒', suit: 'p', num: 8 },
  '9p': { name: '九筒', short: '9筒', suit: 'p', num: 9 },
  '1s': { name: '一條', short: '1條', suit: 's', num: 1 },
  '2s': { name: '二條', short: '2條', suit: 's', num: 2 },
  '3s': { name: '三條', short: '3條', suit: 's', num: 3 },
  '4s': { name: '四條', short: '4條', suit: 's', num: 4 },
  '5s': { name: '五條', short: '5條', suit: 's', num: 5 },
  '6s': { name: '六條', short: '6條', suit: 's', num: 6 },
  '7s': { name: '七條', short: '7條', suit: 's', num: 7 },
  '8s': { name: '八條', short: '8條', suit: 's', num: 8 },
  '9s': { name: '九條', short: '9條', suit: 's', num: 9 },
  'E': { name: '東風', short: '東', suit: 'w', num: 1 },
  'S': { name: '南風', short: '南', suit: 'w', num: 2 },
  'W': { name: '西風', short: '西', suit: 'w', num: 3 },
  'N': { name: '北風', short: '北', suit: 'w', num: 4 },
  'Z': { name: '紅中', short: '中', suit: 'd', num: 1 },
  'F': { name: '青發', short: '發', suit: 'd', num: 2 },
  'B': { name: '白板', short: '白', suit: 'd', num: 3 },
  'f1': { name: '春', short: '春', suit: 'f', num: 1, seat: 'E', group: 'season' },
  'f2': { name: '夏', short: '夏', suit: 'f', num: 2, seat: 'S', group: 'season' },
  'f3': { name: '秋', short: '秋', suit: 'f', num: 3, seat: 'W', group: 'season' },
  'f4': { name: '冬', short: '冬', suit: 'f', num: 4, seat: 'N', group: 'season' },
  'f5': { name: '梅', short: '梅', suit: 'f', num: 1, seat: 'E', group: 'plant' },
  'f6': { name: '蘭', short: '蘭', suit: 'f', num: 2, seat: 'S', group: 'plant' },
  'f7': { name: '竹', short: '竹', suit: 'f', num: 3, seat: 'W', group: 'plant' },
  'f8': { name: '菊', short: '菊', suit: 'f', num: 4, seat: 'N', group: 'plant' },
};

export const WIND_LABELS = { E: '東', S: '南', W: '西', N: '北' };

export function isValidTile(code) {
  return Object.prototype.hasOwnProperty.call(TILE_META, code);
}

export function isPlayableTile(code) {
  const m = TILE_META[code];
  return Boolean(m && m.suit !== 'f');
}

export function isFlowerTile(code) {
  const m = TILE_META[code];
  return Boolean(m && m.suit === 'f');
}

export function isHonorTile(code) {
  const m = TILE_META[code];
  return Boolean(m && (m.suit === 'w' || m.suit === 'd'));
}

export function isSuitTile(code) {
  const m = TILE_META[code];
  return Boolean(m && (m.suit === 'm' || m.suit === 'p' || m.suit === 's'));
}

export function sortTiles(tiles) {
  return [...tiles].sort((a, b) => (TILE_INDEX[a] ?? 999) - (TILE_INDEX[b] ?? 999));
}

function nextTile(code, step = 1) {
  const m = TILE_META[code];
  if (!m || (m.suit !== 'm' && m.suit !== 'p' && m.suit !== 's')) return null;
  const nextNum = m.num + step;
  if (nextNum < 1 || nextNum > 9) return null;
  return `${nextNum}${m.suit}`;
}

function buildCountMap(tiles) {
  const counts = {};
  for (const t of tiles) {
    counts[t] = (counts[t] || 0) + 1;
  }
  return counts;
}

/**
 * 找出手牌所有合法的「k 組面子 + 1 對眼」拆法
 * @param {string[]} concealedTiles 含胡牌進張的所有暗牌
 * @param {number} meldsNeeded 需湊齊的面子數量 (5 - 明副露組數)
 * @returns {Array<{ pair: string, melds: Array<{ type: 'chow'|'pong', tiles: string[], concealed: true }> }>}
 */
export function findStandardDecompositions(concealedTiles, meldsNeeded) {
  if (concealedTiles.length !== meldsNeeded * 3 + 2) return [];
  const counts = buildCountMap(concealedTiles);
  const results = [];
  const seenKeys = new Set();

  function searchMelds(remainingCounts, needed, accMelds, pairTile) {
    if (needed === 0) {
      const key =
        pairTile +
        '|' +
        accMelds
          .map((m) => `${m.type}:${m.tiles.join(',')}`)
          .sort()
          .join(';');
      if (!seenKeys.has(key)) {
        seenKeys.add(key);
        results.push({
          kind: 'standard',
          pair: pairTile,
          melds: accMelds.map((m) => ({ ...m })),
        });
      }
      return;
    }

    // 找牌序最前面且張數 > 0 的牌，避免重複排列組合
    let first = null;
    for (const t of PLAYABLE_TILES) {
      if ((remainingCounts[t] || 0) > 0) {
        first = t;
        break;
      }
    }
    if (!first) return;

    // 嘗試組成刻子
    if (remainingCounts[first] >= 3) {
      remainingCounts[first] -= 3;
      accMelds.push({ type: 'pong', tiles: [first, first, first], concealed: true });
      searchMelds(remainingCounts, needed - 1, accMelds, pairTile);
      accMelds.pop();
      remainingCounts[first] += 3;
    }

    // 嘗試組成順子
    if (isSuitTile(first)) {
      const second = nextTile(first, 1);
      const third = nextTile(first, 2);
      if (
        second &&
        third &&
        (remainingCounts[second] || 0) >= 1 &&
        (remainingCounts[third] || 0) >= 1
      ) {
        remainingCounts[first] -= 1;
        remainingCounts[second] -= 1;
        remainingCounts[third] -= 1;
        accMelds.push({ type: 'chow', tiles: [first, second, third], concealed: true });
        searchMelds(remainingCounts, needed - 1, accMelds, pairTile);
        accMelds.pop();
        remainingCounts[first] += 1;
        remainingCounts[second] += 1;
        remainingCounts[third] += 1;
      }
    }
  }

  for (const t of PLAYABLE_TILES) {
    if ((counts[t] || 0) >= 2) {
      counts[t] -= 2;
      searchMelds(counts, meldsNeeded, [], t);
      counts[t] += 2;
    }
  }

  return results;
}

/**
 * 檢查是否符合台灣麻將「嚦咕嚦咕」(八對半：門清 17 張，7 對 + 1 暗刻)
 * 註：4 張相同牌可視為 2 對
 */
export function findNiguDecomposition(concealedTiles, exposedMelds) {
  if (exposedMelds.length > 0 || concealedTiles.length !== 17) return null;
  const counts = buildCountMap(concealedTiles);
  let tripletTile = null;
  const pairs = [];

  for (const t of PLAYABLE_TILES) {
    const c = counts[t] || 0;
    if (c === 0) continue;
    if (c === 1) return null;
    if (c === 2) {
      pairs.push(t);
    } else if (c === 3) {
      if (tripletTile !== null) return null;
      tripletTile = t;
    } else if (c === 4) {
      // 四張可視為兩對
      pairs.push(t, t);
    } else {
      return null;
    }
  }

  if (tripletTile !== null && pairs.length === 7) {
    return {
      kind: 'nigu',
      triplet: tripletTile,
      pairs,
    };
  }
  return null;
}

/**
 * 檢查 16 張牌（扣掉胡牌進張後）正在聽哪些牌
 */
export function getWaitingTiles(concealedWithoutWin, exposedMelds) {
  const meldsNeeded = 5 - exposedMelds.length;
  if (concealedWithoutWin.length !== meldsNeeded * 3 + 1) return [];

  // 統計已使用牌數（避免聽已經超過 4 張的牌）
  const used = buildCountMap(concealedWithoutWin);
  for (const m of exposedMelds) {
    for (const t of m.tiles) {
      used[t] = (used[t] || 0) + 1;
    }
  }

  const waits = [];
  for (const candidate of PLAYABLE_TILES) {
    if ((used[candidate] || 0) >= 4) continue;
    const trial = [...concealedWithoutWin, candidate];
    const hasStandard = findStandardDecompositions(trial, meldsNeeded).length > 0;
    const hasNigu = findNiguDecomposition(trial, exposedMelds) !== null;
    if (hasStandard || hasNigu) {
      waits.push(candidate);
    }
  }
  return waits;
}

/**
 * 判斷某種拆法下，胡牌張屬於何種獨聽型態（邊張 / 崁張 / 單吊）
 */
function detectSingleWaitType(decomp, winningTile) {
  if (!winningTile) return null;
  if (decomp.kind === 'nigu') {
    return '單吊';
  }
  if (decomp.pair === winningTile) {
    return '單吊';
  }
  for (const m of decomp.melds) {
    if (m.type === 'chow' && m.tiles.includes(winningTile)) {
      const nums = m.tiles.map((t) => TILE_META[t].num);
      const winNum = TILE_META[winningTile].num;
      if (winNum === nums[1]) return '崁張';
      if (nums[0] === 1 && winNum === 3) return '邊張';
      if (nums[2] === 9 && winNum === 7) return '邊張';
    }
  }
  return '獨聽';
}

/**
 * 計算花牌台數（正花 / 花槓 / 八仙過海）
 */
function scoreFlowers(flowers, seatWind, sevenStealOne = false) {
  const items = [];
  const uniqueFlowers = [...new Set(flowers.filter(isFlowerTile))];

  if (sevenStealOne && uniqueFlowers.length >= 7) {
    items.push({ name: '七搶一', tai: 8, desc: '摸齊七張花牌搶胡' });
    return items;
  }

  if (uniqueFlowers.length === 8) {
    items.push({ name: '八仙過海', tai: 8, desc: '湊齊春夏秋冬與梅蘭竹菊全八花' });
    return items;
  }

  const seasons = ['f1', 'f2', 'f3', 'f4'];
  const plants = ['f5', 'f6', 'f7', 'f8'];
  const hasAllSeasons = seasons.every((f) => uniqueFlowers.includes(f));
  const hasAllPlants = plants.every((f) => uniqueFlowers.includes(f));

  if (hasAllSeasons) {
    items.push({ name: '花槓（春夏秋冬）', tai: 2, desc: '集滿春夏秋冬四張花牌（含正花）' });
  } else {
    for (const f of seasons) {
      if (uniqueFlowers.includes(f) && TILE_META[f].seat === seatWind) {
        items.push({
          name: `正花（${TILE_META[f].name}）`,
          tai: 1,
          desc: `對應門風${WIND_LABELS[seatWind]}的正花`,
        });
      }
    }
  }

  if (hasAllPlants) {
    items.push({ name: '花槓（梅蘭竹菊）', tai: 2, desc: '集滿梅蘭竹菊四張花牌（含正花）' });
  } else {
    for (const f of plants) {
      if (uniqueFlowers.includes(f) && TILE_META[f].seat === seatWind) {
        items.push({
          name: `正花（${TILE_META[f].name}）`,
          tai: 1,
          desc: `對應門風${WIND_LABELS[seatWind]}的正花`,
        });
      }
    }
  }

  return items;
}

/**
 * 評估單一胡牌拆法的完整台數明細
 */
function evaluateDecomposition(decomp, ctx) {
  const {
    exposedMelds,
    flowers,
    winningTile,
    isSelfDraw,
    roundWind,
    seatWind,
    isDealer,
    dealerStreak,
    isKongWin,
    isRobKong,
    isLastTile,
    isHeavenly,
    isEarthly,
    isSevenStealOne,
    waitingTiles,
  } = ctx;

  const items = [];

  // 1. 天胡 / 地胡
  if (isHeavenly) {
    items.push({ name: '天胡', tai: 16, desc: '莊家起手即胡牌' });
  } else if (isEarthly) {
    items.push({ name: '地胡', tai: 16, desc: '閒家第一巡即胡牌' });
  }

  // 2. 莊家 & 連莊拉莊
  if (isDealer) {
    items.push({ name: '莊家', tai: 1, desc: '莊家胡牌或放槍固定加 1 台' });
    if (dealerStreak > 0) {
      items.push({
        name: `連 ${dealerStreak} 拉 ${dealerStreak}`,
        tai: dealerStreak * 2,
        desc: `連莊 ${dealerStreak} 次（2 × ${dealerStreak} 台）`,
      });
    }
  }

  // 判斷門清：沒有吃、碰、明槓（暗槓仍屬門清）
  const openMelds = exposedMelds.filter((m) => m.type !== 'ankong');
  const isConcealedHand = openMelds.length === 0;
  const isAllExposed = openMelds.length === 5;

  // 3. 門清 / 自摸 / 不求人 / 全求人
  if (isAllExposed && !isSelfDraw) {
    items.push({ name: '全求人', tai: 2, desc: '五組皆吃碰明槓，單吊胡別人放槍' });
  } else if (isConcealedHand && isSelfDraw) {
    items.push({ name: '門清自摸（不求人）', tai: 3, desc: '門清 1 台 + 自摸 1 台 + 不求人 1 台' });
  } else {
    if (isConcealedHand) {
      items.push({ name: '門清', tai: 1, desc: '無吃、碰、明槓' });
    }
    if (isSelfDraw) {
      items.push({ name: '自摸', tai: 1, desc: '自己摸進胡牌張' });
    }
  }

  // 4. 特殊進張
  if (isKongWin && isSelfDraw) {
    items.push({ name: '槓上開花', tai: 1, desc: '槓牌後補張自摸' });
  }
  if (isRobKong && !isSelfDraw) {
    items.push({ name: '搶槓', tai: 1, desc: '搶胡他人加槓之牌' });
  }
  if (isLastTile) {
    items.push({
      name: isSelfDraw ? '海底撈月' : '河底撈魚',
      tai: 1,
      desc: isSelfDraw ? '摸進最後一張牌自摸' : '胡最後一張打出的牌',
    });
  }

  // 5. 花牌
  items.push(...scoreFlowers(flowers, seatWind, isSevenStealOne));

  // 蒐集所有手牌（不含花牌）判斷花色
  let allHandTiles = [];
  if (decomp.kind === 'nigu') {
    allHandTiles = [
      decomp.triplet,
      decomp.triplet,
      decomp.triplet,
      ...decomp.pairs.flatMap((p) => [p, p]),
    ];
  } else {
    allHandTiles = [
      decomp.pair,
      decomp.pair,
      ...decomp.melds.flatMap((m) => m.tiles),
      ...exposedMelds.flatMap((m) => m.tiles),
    ];
  }

  const suitsUsed = new Set();
  let hasHonors = false;
  for (const t of allHandTiles) {
    const meta = TILE_META[t];
    if (meta.suit === 'm' || meta.suit === 'p' || meta.suit === 's') {
      suitsUsed.add(meta.suit);
    } else if (meta.suit === 'w' || meta.suit === 'd') {
      hasHonors = true;
    }
  }

  // 6. 一色系（字一色 / 清一色 / 混一色）
  if (suitsUsed.size === 0 && hasHonors) {
    items.push({ name: '字一色', tai: 16, desc: '全手皆由風牌與三元牌組成' });
  } else if (suitsUsed.size === 1 && !hasHonors) {
    items.push({ name: '清一色', tai: 8, desc: '全手為單一花色且無字牌' });
  } else if (suitsUsed.size === 1 && hasHonors) {
    items.push({ name: '混一色', tai: 4, desc: '單一花色搭配字牌' });
  }

  // 7. 嚦咕嚦咕分支
  if (decomp.kind === 'nigu') {
    items.push({ name: '嚦咕嚦咕', tai: 8, desc: '門清七對加一暗刻（八對半）' });

    // 若暗刻剛好是字牌（三元 / 圈風 / 門風）
    const tri = decomp.triplet;
    if (DRAGON_TILES.includes(tri)) {
      items.push({ name: `${TILE_META[tri].name}刻`, tai: 1, desc: '三元牌刻子' });
    }
    if (tri === roundWind) {
      items.push({ name: `圈風（${WIND_LABELS[roundWind]}風）`, tai: 1, desc: '符合當圈風位刻子' });
    }
    if (tri === seatWind) {
      items.push({ name: `門風（${WIND_LABELS[seatWind]}風）`, tai: 1, desc: '符合自己門風刻子' });
    }

    // 獨聽判斷（若只聽單一張）
    if (waitingTiles && waitingTiles.length === 1) {
      items.push({ name: '獨聽（單吊）', tai: 1, desc: '僅聽單一張牌' });
    }

    const totalTai = items.reduce((s, x) => s + x.tai, 0);
    return { decomp, items, totalTai };
  }

  // 8. 標準牌型（5 面子 + 1 眼）
  const allMelds = [
    ...exposedMelds.map((m) => ({ ...m, concealed: m.type === 'ankong' })),
    ...decomp.melds.map((m) => ({ ...m, concealed: true })),
  ];

  const isTripletMeld = (m) => m.type === 'pong' || m.type === 'kong' || m.type === 'ankong';
  const tripletMelds = allMelds.filter(isTripletMeld);
  const chowMelds = allMelds.filter((m) => m.type === 'chow');

  // 計算暗刻數：
  // 暗槓必定算暗刻；手牌中的刻子若為放槍胡且該牌正是胡牌張（且胡牌張未用於順子或眼），則該組刻子視為明刻
  let concealedTripletCount = exposedMelds.filter((m) => m.type === 'ankong').length;
  const concealedPongMelds = decomp.melds.filter((m) => m.type === 'pong');
  const winTileUsedInChowOrPair =
    winningTile &&
    (decomp.pair === winningTile ||
      decomp.melds.some((m) => m.type === 'chow' && m.tiles.includes(winningTile)));

  let deductedDiscardPong = false;
  for (const m of concealedPongMelds) {
    if (
      !isSelfDraw &&
      winningTile &&
      m.tiles[0] === winningTile &&
      !winTileUsedInChowOrPair &&
      !deductedDiscardPong
    ) {
      deductedDiscardPong = true;
    } else {
      concealedTripletCount += 1;
    }
  }

  // 獨聽判斷（全求人已涵蓋單吊不重複計）
  const isSingleWait = waitingTiles && waitingTiles.length === 1;
  if (isSingleWait && !(isAllExposed && !isSelfDraw)) {
    const waitLabel = detectSingleWaitType(decomp, winningTile);
    items.push({
      name: waitLabel && waitLabel !== '獨聽' ? `獨聽（${waitLabel}）` : '獨聽',
      tai: 1,
      desc: '聽牌僅此一張（邊張、崁張或單吊）',
    });
  }

  // 三元牌（大三元 / 小三元 / 單獨三元刻）
  const dragonTriplets = tripletMelds
    .map((m) => m.tiles[0])
    .filter((t) => DRAGON_TILES.includes(t));
  const dragonPair = DRAGON_TILES.includes(decomp.pair);

  if (dragonTriplets.length === 3) {
    items.push({ name: '大三元', tai: 8, desc: '集滿中、發、白三組刻子或槓子' });
  } else if (dragonTriplets.length === 2 && dragonPair) {
    items.push({ name: '小三元', tai: 4, desc: '中、發、白兩組刻子加一對眼' });
  } else {
    for (const dt of dragonTriplets) {
      items.push({ name: `${TILE_META[dt].name}刻`, tai: 1, desc: '三元牌刻子或槓子' });
    }
  }

  // 風牌（大四喜 / 小四喜 / 圈風 / 門風）
  const windTriplets = tripletMelds
    .map((m) => m.tiles[0])
    .filter((t) => WIND_TILES.includes(t));
  const windPair = WIND_TILES.includes(decomp.pair);

  if (windTriplets.length === 4) {
    items.push({ name: '大四喜', tai: 16, desc: '集滿東、南、西、北四組刻子或槓子' });
  } else if (windTriplets.length === 3 && windPair) {
    items.push({ name: '小四喜', tai: 8, desc: '東、南、西、北三組刻子加一對眼' });
  } else {
    if (windTriplets.includes(roundWind)) {
      items.push({
        name: `圈風（${WIND_LABELS[roundWind]}風）`,
        tai: 1,
        desc: `符合當圈${WIND_LABELS[roundWind]}風刻子`,
      });
    }
    if (windTriplets.includes(seatWind)) {
      items.push({
        name: `門風（${WIND_LABELS[seatWind]}風）`,
        tai: 1,
        desc: `符合本家${WIND_LABELS[seatWind]}風刻子`,
      });
    }
  }

  // 碰碰胡 (4 台)
  if (tripletMelds.length === 5) {
    items.push({ name: '碰碰胡', tai: 4, desc: '五組皆為刻子或槓子' });
  }

  // 暗刻（五暗刻 / 四暗刻 / 三暗刻）
  if (concealedTripletCount >= 5) {
    items.push({ name: '五暗刻', tai: 8, desc: '五組暗刻或暗槓' });
  } else if (concealedTripletCount === 4) {
    items.push({ name: '四暗刻', tai: 5, desc: '四組暗刻或暗槓' });
  } else if (concealedTripletCount === 3) {
    items.push({ name: '三暗刻', tai: 2, desc: '三組暗刻或暗槓' });
  }

  // 平胡 (2 台)：全順子 + 無字牌 + 無花牌 + 非自摸 + 非獨聽
  const hasAnyFlowers = flowers.filter(isFlowerTile).length > 0;
  if (
    chowMelds.length === 5 &&
    !hasHonors &&
    !hasAnyFlowers &&
    !isSelfDraw &&
    !isSingleWait &&
    !isAllExposed
  ) {
    items.push({
      name: '平胡',
      tai: 2,
      desc: '五組全順子、無字無花、非自摸且兩面以上聽牌',
    });
  }

  const totalTai = items.reduce((s, x) => s + x.tai, 0);
  return { decomp, items, totalTai };
}

/**
 * 主算台函式：驗證手牌合法性並回傳最高台數結果（高點法）
 *
 * @param {object} input
 * @param {string[]} input.concealedTiles 手上暗牌（含胡牌張）
 * @param {Array<{ type: 'chow'|'pong'|'kong'|'ankong', tiles: string[] }>} input.exposedMelds 吃/碰/槓副露
 * @param {string[]} input.flowers 花牌 (f1..f8)
 * @param {string|null} input.winningTile 胡牌進張（必須存在於 concealedTiles 中；未指定則自動取最後一張）
 * @param {boolean} input.isSelfDraw 是否自摸
 * @param {'E'|'S'|'W'|'N'} input.roundWind 圈風
 * @param {'E'|'S'|'W'|'N'} input.seatWind 門風
 * @param {boolean} input.isDealer 是否莊家
 * @param {number} input.dealerStreak 連莊次數 (0, 1, 2...)
 * @param {boolean} [input.isKongWin] 槓上開花
 * @param {boolean} [input.isRobKong] 搶槓
 * @param {boolean} [input.isLastTile] 海底撈月 / 河底撈魚
 * @param {boolean} [input.isHeavenly] 天胡
 * @param {boolean} [input.isEarthly] 地胡
 * @param {boolean} [input.isSevenStealOne] 七搶一
 * @param {number} [input.baseAmount] 底 (預設 100)
 * @param {number} [input.taiAmount] 每台金額 (預設 20)
 */
export function calculateTaiwanMahjong(input) {
  const concealedTiles = (input.concealedTiles || []).filter(isPlayableTile);
  const exposedMelds = (input.exposedMelds || []).map((m) => ({
    type: m.type,
    tiles: sortTiles((m.tiles || []).filter(isPlayableTile)),
  }));
  const flowers = (input.flowers || []).filter(isFlowerTile);

  // 驗證每種牌總數不可超過 4 張
  const totalCounts = {};
  for (const t of concealedTiles) totalCounts[t] = (totalCounts[t] || 0) + 1;
  for (const m of exposedMelds) {
    for (const t of m.tiles) totalCounts[t] = (totalCounts[t] || 0) + 1;
  }
  const overLimit = Object.entries(totalCounts).filter(([, c]) => c > 4);
  if (overLimit.length > 0) {
    const names = overLimit.map(([t, c]) => `${TILE_META[t].name}(${c}張)`).join('、');
    return {
      valid: false,
      error: `牌張數量異常：${names}超過 4 張，請修正牌面。`,
      tileCount: exposedMelds.length * 3 + concealedTiles.length,
      expectedCount: 17,
    };
  }

  // 驗證副露本身格式
  for (const m of exposedMelds) {
    if (m.type === 'chow') {
      if (m.tiles.length !== 3) {
        return { valid: false, error: '「吃」的副露必須為 3 張連續同花色牌。', tileCount: exposedMelds.length * 3 + concealedTiles.length, expectedCount: 17 };
      }
      const [a, b, c] = m.tiles;
      if (!isSuitTile(a) || nextTile(a, 1) !== b || nextTile(a, 2) !== c) {
        return { valid: false, error: `副露 ${m.tiles.map((t) => TILE_META[t].name).join(' ')} 不是合法順子。`, tileCount: exposedMelds.length * 3 + concealedTiles.length, expectedCount: 17 };
      }
    } else if (m.type === 'pong') {
      if (m.tiles.length !== 3 || m.tiles[0] !== m.tiles[1] || m.tiles[1] !== m.tiles[2]) {
        return { valid: false, error: '「碰」的副露必須為 3 張相同牌。', tileCount: exposedMelds.length * 3 + concealedTiles.length, expectedCount: 17 };
      }
    } else if (m.type === 'kong' || m.type === 'ankong') {
      if (m.tiles.length !== 4 || !m.tiles.every((t) => t === m.tiles[0])) {
        return { valid: false, error: '「槓」的副露必須為 4 張相同牌。', tileCount: exposedMelds.length * 3 + concealedTiles.length, expectedCount: 17 };
      }
    }
  }

  const effectiveCount = exposedMelds.length * 3 + concealedTiles.length;
  if (effectiveCount !== 17) {
    const diff = 17 - effectiveCount;
    // 若剛好 16 張，額外幫忙檢查是否已聽牌！
    let tenpaiWaits = [];
    if (effectiveCount === 16) {
      tenpaiWaits = getWaitingTiles(concealedTiles, exposedMelds);
    }
    return {
      valid: false,
      isTenpai: tenpaiWaits.length > 0,
      waitingTiles: tenpaiWaits,
      tileCount: effectiveCount,
      expectedCount: 17,
      error:
        diff > 0
          ? `目前共 ${effectiveCount} 張（不含花與槓多出的第4張），還差 ${diff} 張才是完整胡牌（17 張）。`
          : `目前共 ${effectiveCount} 張，多了 ${-diff} 張，請刪除多餘牌面。`,
    };
  }

  // 決定胡牌張
  let winningTile = input.winningTile;
  if (!winningTile || !concealedTiles.includes(winningTile)) {
    winningTile = concealedTiles[concealedTiles.length - 1];
  }

  // 計算聽牌張（扣掉一張胡牌張）
  const concealedWithoutWin = [...concealedTiles];
  const winIdx = concealedWithoutWin.lastIndexOf(winningTile);
  if (winIdx !== -1) concealedWithoutWin.splice(winIdx, 1);
  const waitingTiles = getWaitingTiles(concealedWithoutWin, exposedMelds);

  const meldsNeeded = 5 - exposedMelds.length;
  const decompositions = findStandardDecompositions(concealedTiles, meldsNeeded);
  const nigu = findNiguDecomposition(concealedTiles, exposedMelds);
  if (nigu) decompositions.push(nigu);

  if (decompositions.length === 0) {
    return {
      valid: false,
      tileCount: effectiveCount,
      expectedCount: 17,
      error: '這副 17 張牌尚未構成合法胡牌牌型（需為 5 組面子 + 1 對眼，或門清嚦咕嚦咕）。',
    };
  }

  const ctx = {
    exposedMelds,
    flowers,
    winningTile,
    isSelfDraw: Boolean(input.isSelfDraw),
    roundWind: input.roundWind || 'E',
    seatWind: input.seatWind || 'E',
    isDealer: Boolean(input.isDealer),
    dealerStreak: Math.max(0, Number(input.dealerStreak) || 0),
    isKongWin: Boolean(input.isKongWin),
    isRobKong: Boolean(input.isRobKong),
    isLastTile: Boolean(input.isLastTile),
    isHeavenly: Boolean(input.isHeavenly),
    isEarthly: Boolean(input.isEarthly),
    isSevenStealOne: Boolean(input.isSevenStealOne),
    waitingTiles,
  };

  let best = null;
  for (const d of decompositions) {
    const scored = evaluateDecomposition(d, ctx);
    if (!best || scored.totalTai > best.totalTai) {
      best = scored;
    }
  }

  // 若剛好 0 台（例如屁胡：有吃碰、非自摸、無字無花、非平胡且非獨聽）仍為有效胡牌（0 台底）
  const baseAmount = Math.max(0, Number(input.baseAmount ?? 100));
  const taiAmount = Math.max(0, Number(input.taiAmount ?? 20));
  const singlePayout = baseAmount + best.totalTai * taiAmount;
  const totalPayout = ctx.isSelfDraw ? singlePayout * 3 : singlePayout;

  return {
    valid: true,
    tileCount: effectiveCount,
    winningTile,
    waitingTiles,
    totalTai: best.totalTai,
    items: best.items,
    decomposition: best.decomp,
    exposedMelds,
    flowers: sortTiles(flowers),
    payout: {
      baseAmount,
      taiAmount,
      singlePayout,
      totalPayout,
      isSelfDraw: ctx.isSelfDraw,
    },
  };
}

/**
 * 預設台灣麻將測試範例牌型（供使用者一鍵體驗與檢驗）
 */
export const DEMO_HANDS = [
  {
    id: 'qing-yi-se',
    label: '清一色門清自摸',
    desc: '萬子清一色、不求人、花牌',
    concealedTiles: ['1m', '2m', '3m', '2m', '3m', '4m', '5m', '6m', '7m', '7m', '8m', '9m', '9m', '9m', '9m', '5m', '5m'],
    exposedMelds: [],
    flowers: ['f1'],
    winningTile: '5m',
    isSelfDraw: true,
    roundWind: 'E',
    seatWind: 'E',
    isDealer: true,
    dealerStreak: 1,
  },
  {
    id: 'da-san-yuan',
    label: '大三元碰碰胡',
    desc: '中發白全齊＋碰碰胡',
    concealedTiles: ['Z', 'Z', 'Z', '1s', '1s', '1s', '9p', '9p'],
    exposedMelds: [
      { type: 'pong', tiles: ['F', 'F', 'F'] },
      { type: 'pong', tiles: ['B', 'B', 'B'] },
      { type: 'pong', tiles: ['5m', '5m', '5m'] },
    ],
    flowers: ['f2', 'f6'],
    winningTile: '9p',
    isSelfDraw: false,
    roundWind: 'E',
    seatWind: 'S',
    isDealer: false,
    dealerStreak: 0,
  },
  {
    id: 'ping-hu',
    label: '門清平胡',
    desc: '五順子無字無花、兩面聽放槍',
    concealedTiles: ['1m', '2m', '3m', '4m', '5m', '6m', '2p', '3p', '4p', '5s', '6s', '7s', '3s', '4s', '5s', '8p', '8p'],
    exposedMelds: [],
    flowers: [],
    winningTile: '5s',
    isSelfDraw: false,
    roundWind: 'E',
    seatWind: 'W',
    isDealer: false,
    dealerStreak: 0,
  },
  {
    id: 'nigu-nigu',
    label: '嚦咕嚦咕',
    desc: '門清八對半＋自摸',
    concealedTiles: ['1m', '1m', '3m', '3m', '5p', '5p', '7p', '7p', '2s', '2s', '8s', '8s', 'E', 'E', 'Z', 'Z', 'Z'],
    exposedMelds: [],
    flowers: ['f1', 'f2', 'f3', 'f4'],
    winningTile: 'Z',
    isSelfDraw: true,
    roundWind: 'E',
    seatWind: 'E',
    isDealer: false,
    dealerStreak: 0,
  },
  {
    id: 'hun-yi-se-peng',
    label: '混一色四暗刻',
    desc: '筒子混一色＋四暗刻＋東風圈門風',
    concealedTiles: ['2p', '2p', '2p', '5p', '5p', '5p', '8p', '8p', '8p', 'E', 'E', 'E', '7p', '7p'],
    exposedMelds: [
      { type: 'chow', tiles: ['3p', '4p', '5p'] },
    ],
    flowers: ['f5'],
    winningTile: '7p',
    isSelfDraw: true,
    roundWind: 'E',
    seatWind: 'E',
    isDealer: false,
    dealerStreak: 0,
  },
];
