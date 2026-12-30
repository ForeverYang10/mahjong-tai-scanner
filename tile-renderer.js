/**
 * 台灣麻將立體牌面 SVG 渲染器 (Authentic Taiwan Mahjong Tile Renderer)
 */
import { TILE_META } from './mahjong-engine.js';

const CHINESE_NUMS = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];

function renderPinDots(num) {
  const red = '#C83228';
  const green = '#1A7B52';
  const blue = '#1C4D7A';

  if (num === 1) {
    return `
      <svg viewBox="0 0 40 54" class="tile-svg" aria-hidden="true">
        <circle cx="20" cy="27" r="14" fill="none" stroke="${green}" stroke-width="2.4"/>
        <circle cx="20" cy="27" r="10.2" fill="none" stroke="${blue}" stroke-width="1.5" stroke-dasharray="3.2 2.2"/>
        <circle cx="20" cy="27" r="6.2" fill="${red}"/>
        <circle cx="20" cy="27" r="2.2" fill="#FAF6EE"/>
      </svg>`;
  }

  const layouts = {
    2: [[20, 15, green], [20, 39, blue]],
    3: [[11, 13, blue], [20, 27, red], [29, 41, green]],
    4: [[12, 15, blue], [28, 15, green], [12, 39, green], [28, 39, blue]],
    5: [[11, 14, blue], [29, 14, green], [20, 27, red], [11, 40, green], [29, 40, blue]],
    6: [[12, 12, green], [28, 12, green], [12, 29, red], [28, 29, red], [12, 43, red], [28, 43, red]],
    7: [[10, 10, green], [20, 14, green], [30, 18, green], [12, 31, red], [28, 31, red], [12, 44, red], [28, 44, red]],
    8: [[12, 9, blue], [28, 9, blue], [12, 21, blue], [28, 21, blue], [12, 33, blue], [28, 33, blue], [12, 45, blue], [28, 45, blue]],
    9: [
      [10, 12, green], [20, 12, green], [30, 12, green],
      [10, 27, red], [20, 27, red], [30, 27, red],
      [10, 42, blue], [20, 42, blue], [30, 42, blue],
    ],
  };

  const r = num >= 8 ? 4.3 : num >= 6 ? 4.7 : 5.4;
  const circles = (layouts[num] || [])
    .map(
      ([cx, cy, color]) =>
        `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${color}"/><circle cx="${cx}" cy="${cy}" r="${(r * 0.36).toFixed(1)}" fill="#FAF6EE"/>`
    )
    .join('');

  return `<svg viewBox="0 0 40 54" class="tile-svg" aria-hidden="true">${circles}</svg>`;
}

function renderBambooSticks(num) {
  const red = '#C83228';
  const green = '#1A7B52';
  const blue = '#1C4D7A';

  if (num === 1) {
    // 經典么雞（簡潔鳥形紋章）
    return `
      <svg viewBox="0 0 40 54" class="tile-svg" aria-hidden="true">
        <circle cx="20" cy="14" r="5" fill="${green}"/>
        <polygon points="24,13 30,15 24,17" fill="${red}"/>
        <circle cx="21.5" cy="13" r="1.2" fill="#FAF6EE"/>
        <path d="M15,19 C11,26 12,35 20,39 C28,35 29,26 25,19 Z" fill="${green}"/>
        <path d="M17,22 C16,28 18,33 20,35 C22,33 24,28 23,22 Z" fill="${red}"/>
        <path d="M15,39 L12,47 M20,39 L20,48 M25,39 L28,47" stroke="${blue}" stroke-width="2.4" stroke-linecap="round"/>
      </svg>`;
  }

  const stick = (x, y, h, color) =>
    `<rect x="${x - 2.2}" y="${y}" width="4.4" height="${h}" rx="2.1" fill="${color}"/><line x1="${x - 1.4}" y1="${y + h / 2}" x2="${x + 1.4}" y2="${y + h / 2}" stroke="#FAF6EE" stroke-width="1"/>`;

  const layouts = {
    2: [[20, 8, 16, blue], [20, 30, 16, green]],
    3: [[20, 8, 16, blue], [12, 30, 16, green], [28, 30, 16, green]],
    4: [[12, 8, 16, blue], [28, 8, 16, green], [12, 30, 16, green], [28, 30, 16, blue]],
    5: [[10, 8, 16, green], [30, 8, 16, blue], [20, 19, 16, red], [10, 30, 16, blue], [30, 30, 16, green]],
    6: [[10, 8, 16, green], [20, 8, 16, green], [30, 8, 16, green], [10, 30, 16, blue], [20, 30, 16, blue], [30, 30, 16, blue]],
    7: [[20, 5, 13, red], [10, 21, 13, green], [20, 21, 13, blue], [30, 21, 13, green], [10, 37, 13, green], [20, 37, 13, blue], [30, 37, 13, green]],
    8: [[10, 7, 16, green], [20, 7, 16, blue], [30, 7, 16, green], [15, 22, 10, green], [25, 22, 10, green], [10, 31, 16, green], [20, 31, 16, blue], [30, 31, 16, green]],
    9: [
      [10, 5, 13, green], [20, 5, 13, red], [30, 5, 13, blue],
      [10, 21, 13, green], [20, 21, 13, red], [30, 21, 13, blue],
      [10, 37, 13, green], [20, 37, 13, red], [30, 37, 13, blue],
    ],
  };

  const items = (layouts[num] || []).map(([x, y, h, c]) => stick(x, y, h, c)).join('');
  return `<svg viewBox="0 0 40 54" class="tile-svg" aria-hidden="true">${items}</svg>`;
}

/**
 * 產生單張麻將牌的內部 HTML
 */
export function renderTileFace(code) {
  const meta = TILE_META[code];
  if (!meta) return `<span class="tile-char">?</span>`;

  if (meta.suit === 'm') {
    return `
      <span class="tile-man-num">${CHINESE_NUMS[meta.num]}</span>
      <span class="tile-man-unit">萬</span>
    `;
  }
  if (meta.suit === 'p') {
    return renderPinDots(meta.num);
  }
  if (meta.suit === 's') {
    return renderBambooSticks(meta.num);
  }
  if (meta.suit === 'w') {
    return `<span class="tile-honor tile-wind">${meta.short}</span>`;
  }
  if (meta.suit === 'd') {
    if (code === 'Z') return `<span class="tile-honor tile-zhong">中</span>`;
    if (code === 'F') return `<span class="tile-honor tile-fa">發</span>`;
    return `
      <svg viewBox="0 0 40 54" class="tile-svg" aria-hidden="true">
        <rect x="6" y="7" width="28" height="40" rx="4" fill="none" stroke="#1C4D7A" stroke-width="2.6"/>
        <rect x="10" y="11" width="20" height="32" rx="2" fill="none" stroke="#1C4D7A" stroke-width="1" stroke-dasharray="2.5 1.8"/>
      </svg>`;
  }
  if (meta.suit === 'f') {
    const isSeason = meta.group === 'season';
    return `
      <span class="tile-flower-idx ${isSeason ? 'is-season' : 'is-plant'}">${meta.num}</span>
      <span class="tile-flower-char ${isSeason ? 'is-season' : 'is-plant'}">${meta.short}</span>
    `;
  }
  return '';
}

/**
 * 建立可互動的麻將牌按鈕元件
 */
export function createTileButton(code, options = {}) {
  const {
    size = 'md',
    isWinning = false,
    isConcealedBack = false,
    badge = '',
    title = '',
    onClick = null,
    disabled = false,
  } = options;

  const meta = TILE_META[code];
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = `mj-tile mj-tile--${size}`;
  if (isWinning) btn.classList.add('is-winning');
  if (isConcealedBack) btn.classList.add('is-back');
  if (disabled) btn.disabled = true;

  btn.dataset.tile = code;
  btn.setAttribute('aria-label', meta ? meta.name : code);
  if (title) btn.title = title;

  if (isConcealedBack) {
    btn.innerHTML = `<span class="tile-back-inner"></span>`;
  } else {
    btn.innerHTML = `
      ${isWinning ? '<span class="tile-win-tag">胡</span>' : ''}
      ${badge ? `<span class="tile-badge">${badge}</span>` : ''}
      <span class="tile-face">${renderTileFace(code)}</span>
    `;
  }

  if (onClick) {
    btn.addEventListener('click', (e) => onClick(code, e));
  }
  return btn;
}
