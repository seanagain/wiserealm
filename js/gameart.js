// Little pixel pictures for each game (game picker on the projector and the vote on iPads).
import { makeGrid, gridRects, avatarSVG } from './avatar.js';
import { bossSVG } from './boss.js';
import { fillRect, fillEllipse, fillPoly, px } from './village-art.js';

const K = '#1b1430';
const svg = g => `<svg viewBox="0 0 ${g[0].length} ${g.length}" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg">${gridRects(g)}</svg>`;
const W = 48, H = 30;

function corners() {
  const g = makeGrid(W, H);
  const zones = [[0, 0, '#7b5ea7'], [25, 0, '#2a9d8f'], [0, 16, '#e07a2f'], [25, 16, '#c0283f']];
  for (const [x, y, c] of zones) fillRect(g, x, y, x + 22, y + 13, c);
  for (const [x, y] of [[25, 0], [0, 16]]) fillRect(g, x, y, x + 22, y + 13, (xx, yy) => ((xx + yy) % 6 < 3 ? '#ff7b00' : '#ffd23f')); // lava
  fillRect(g, 0, 14, 47, 15, '#2b2546'); fillRect(g, 23, 0, 24, 29, '#2b2546');
  fillRect(g, 22, 12, 25, 17, '#f4f1de');
  return g;
}
function treasure() {
  const g = makeGrid(W, H);
  fillRect(g, 0, 0, W - 1, H - 1, (x, y) => ((x * 3 + y * 5) % 11 === 0 ? '#7fc0ee' : '#3778b8'));
  fillEllipse(g, 24, 18, 20, 10, (x, y, dx, dy) => (dx * dx + dy * dy > 0.8 ? '#e9d08a' : '#d8b96a'));
  fillRect(g, 13, 7, 14, 17, '#6b4527'); fillEllipse(g, 13, 7, 6, 2.5, '#3f8a35'); fillEllipse(g, 16, 6, 4, 2, '#58a845');
  fillRect(g, 22, 15, 33, 22, '#8b5a2b'); fillRect(g, 22, 15, 33, 16, '#6b4226'); fillRect(g, 22, 18, 33, 18, '#ffd23f'); fillRect(g, 27, 17, 28, 19, '#ffd23f');
  for (const [x, y] of [[36, 20], [38, 19], [37, 22], [19, 22]]) fillRect(g, x, y, x + 1, y + 1, '#ffd23f');
  fillRect(g, 9, 21, 11, 21, '#e63946'); fillRect(g, 10, 20, 10, 22, '#e63946'); // X marks the spot
  return g;
}
function maze() {
  const g = makeGrid(W, H);
  fillRect(g, 0, 0, W - 1, H - 1, '#1c1829');
  const walls = [[0, 0, 47, 1], [0, 28, 47, 29], [0, 0, 1, 29], [46, 0, 47, 29], [8, 0, 9, 20], [16, 8, 17, 29], [24, 0, 25, 14], [24, 20, 33, 21],
    [32, 6, 33, 21], [40, 0, 41, 12], [40, 18, 41, 29], [8, 20, 13, 21], [32, 6, 38, 7]];
  for (const [a, b, c, d] of walls) fillRect(g, a, b, c, d, (x, y) => ((x + y) % 4 === 0 ? '#4a4560' : '#6b6585'));
  fillRect(g, 42, 22, 44, 25, '#ffd23f'); // the exit
  fillRect(g, 3, 23, 6, 26, '#3ddc84'); // hero
  fillRect(g, 19, 3, 22, 6, '#e63946'); // Mr. C
  return g;
}
function territory() {
  const g = makeGrid(W, H);
  fillRect(g, 0, 0, W - 1, H - 1, (x, y) => ((x >> 2) + (y >> 2)) % 2 ? '#71b552' : '#7bbf5a');
  fillRect(g, 0, 0, 17, H - 1, (x, y) => ((x + y) % 7 === 0 ? '#c0283f' : '#e0465f'));
  fillRect(g, 30, 0, W - 1, H - 1, (x, y) => ((x + y) % 7 === 0 ? '#2d6cd6' : '#3b82f6'));
  fillRect(g, 22, 0, 25, H - 1, (x, y) => (y % 5 === 0 ? '#5fd3e8' : '#173a6b'));
  fillRect(g, 21, 12, 26, 16, '#a0703f');
  fillRect(g, 4, 2, 4, 10, '#5a3a24'); fillRect(g, 5, 2, 9, 5, '#ffd23f');
  fillRect(g, 43, 2, 43, 10, '#5a3a24'); fillRect(g, 38, 2, 42, 5, '#f4f1de');
  for (const [x, y] of [[12, 20], [36, 18]]) fillPoly(g, [[x, y + 6], [x + 3, y], [x + 6, y + 6]], '#4a4560');
  return g;
}

function kart() {
  const g = makeGrid(W, H);
  fillRect(g, 0, 0, W - 1, 11, (x, y) => (y < 7 ? '#8fd0ff' : '#6e81a3'));
  fillRect(g, 0, 10, W - 1, H - 1, (x, y) => ((x >> 3) + (y >> 2)) % 2 ? '#5aa245' : '#529a3e');
  fillPoly(g, [[20, 11], [28, 11], [46, 30], [2, 30]], '#5d5a66');
  for (let y = 12; y < 30; y += 4) fillRect(g, 23 + Math.round((y - 12) * 0.05), y, 24, y + 1, '#e9e4c9');
  fillPoly(g, [[19, 11], [20, 11], [2, 30], [0, 30]], (x, y) => (y % 3 ? '#d63c3c' : '#f4f1de'));
  fillPoly(g, [[28, 11], [29, 11], [48, 30], [46, 30]], (x, y) => (y % 3 ? '#d63c3c' : '#f4f1de'));
  fillRect(g, 17, 22, 30, 27, '#e63946'); fillRect(g, 15, 25, 17, 29, K); fillRect(g, 30, 25, 32, 29, K); fillRect(g, 20, 18, 27, 22, '#ffdcb8');
  fillRect(g, 31, 14, 34, 17, '#ffd23f');
  return g;
}

function ctf() {
  const g = makeGrid(W, H);
  fillRect(g, 0, 0, 23, H - 1, (x, y) => ((x >> 2) + (y >> 2)) % 2 ? '#c95a68' : '#d46a77');
  fillRect(g, 24, 0, W - 1, H - 1, (x, y) => ((x >> 2) + (y >> 2)) % 2 ? '#5a86c9' : '#6a95d4');
  fillRect(g, 23, 0, 24, H - 1, '#f4f1de');
  for (const [x, c] of [[4, '#e63946'], [42, '#4361ee']]) { fillRect(g, x, 8, x, 22, '#5a3a24'); fillRect(g, x + (x < 24 ? 1 : -6), 8, x + (x < 24 ? 6 : -1), 13, c); }
  fillRect(g, 0, 0, 7, 6, '#4a4560'); for (let x = 1; x < 7; x += 2) fillRect(g, x, 0, x, 6, '#9a93b5');
  fillRect(g, 40, 0, 47, 6, '#4a4560'); for (let x = 41; x < 47; x += 2) fillRect(g, x, 0, x, 6, '#9a93b5');
  fillRect(g, 18, 18, 21, 22, '#ffdcb8'); fillRect(g, 26, 18, 29, 22, '#ffdcb8');
  return g;
}

function runner() {
  const g = makeGrid(W, H);
  fillRect(g, 0, 0, W - 1, 11, (x, y) => (y < 7 ? '#8fd0ff' : '#6e81a3'));
  fillRect(g, 0, 10, W - 1, H - 1, (x, y) => ((y >> 2) % 2 ? '#5aa245' : '#529a3e'));
  const lanes = ['#8e5bf0', '#16a394', '#f0862a', '#e2436f'];
  for (let y = 11; y < H; y++) {
    const half = 3 + (y - 11) * 1.1, cx = 24;
    for (let i = 0; i < 4; i++) fillRect(g, Math.round(cx - half + (i * half) / 2), y, Math.round(cx - half + ((i + 1) * half) / 2) - 1, y, y > 15 && y < 19 ? lanes[i] : '#5d5a66');
  }
  for (let i = 0; i < 4; i++) fillRect(g, 18 + i * 3, 9, 20 + i * 3, 11, lanes[i]);
  fillRect(g, 17, 8, 17, 14, K); fillRect(g, 30, 8, 30, 14, K);
  fillRect(g, 21, 22, 26, 29, '#e63946'); fillRect(g, 22, 19, 25, 22, '#ffdcb8');
  fillRect(g, 10, 24, 11, 25, '#ffd23f'); fillRect(g, 36, 21, 37, 22, '#ffd23f');
  return g;
}

function glider() {
  const g = makeGrid(W, H);
  fillRect(g, 0, 0, W - 1, H - 1, (x, y) => (y < 10 ? '#5a98ea' : y < 20 ? '#8fc0f5' : '#bfe0ff'));
  fillRect(g, 0, 26, W - 1, H - 1, (x, y) => ((x >> 3) % 2 ? '#62a84b' : '#579d42'));
  fillRect(g, 18, 26, 24, H - 1, '#3f8fd6');
  fillRect(g, 4, 6, 11, 7, '#ffffff'); fillRect(g, 6, 5, 9, 5, '#ffffff'); fillRect(g, 34, 12, 42, 13, '#ffffff');
  const rings = ['#8e5bf0', '#16a394', '#f0862a', '#e2436f'];
  rings.forEach((c, i) => { const x = 27 + (i % 2) * 9, y = 4 + Math.floor(i / 2) * 9; fillRect(g, x, y, x + 5, y, c); fillRect(g, x, y + 5, x + 5, y + 5, c); fillRect(g, x, y, x, y + 5, c); fillRect(g, x + 5, y, x + 5, y + 5, c); });
  fillRect(g, 6, 15, 22, 16, '#e63946'); fillRect(g, 10, 14, 18, 14, '#ffd23f'); fillRect(g, 14, 17, 14, 18, K);
  fillRect(g, 12, 19, 16, 22, '#e63946'); fillRect(g, 13, 18, 15, 19, '#ffdcb8');
  return g;
}

function sail() {
  const g = makeGrid(W, H);
  fillRect(g, 0, 0, W - 1, 12, (x, y) => (y < 6 ? '#6eb6ff' : '#a9d6ff'));
  fillRect(g, 0, 13, W - 1, H - 1, (x, y) => ((x + y * 2) % 9 === 0 ? '#5aa0e0' : y < 20 ? '#2b72bd' : '#2366b0'));
  fillRect(g, 30, 9, 44, 13, '#ecd59a'); fillRect(g, 33, 7, 41, 9, '#5aa245'); fillRect(g, 37, 2, 37, 8, '#7a4d22'); fillRect(g, 34, 1, 40, 3, '#3f8a35');
  fillRect(g, 38, 10, 41, 12, '#8b5a2b'); fillRect(g, 39, 10, 40, 10, '#ffd23f');
  fillRect(g, 8, 24, 24, 26, '#7a4d22'); fillRect(g, 10, 27, 22, 27, '#5c3a1a');
  fillRect(g, 16, 8, 16, 23, '#3b2412'); fillRect(g, 17, 9, 23, 21, '#f4f1de'); fillRect(g, 10, 12, 15, 21, '#f4f1de'); fillRect(g, 16, 6, 20, 7, '#e63946');
  return g;
}

export function gameArt(id) {
  if (id === 'raid') return bossSVG(0);
  if (id === 'maze') return `<div class="ga-maze">${svg(maze())}<div class="ga-mrc">${bossSVG(4)}</div></div>`;
  const f = { corners, treasure, territory, kart, ctf, runner, glider, sail }[id];
  return f ? svg(f()) : '';
}
export { avatarSVG, px };
