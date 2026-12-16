// Treasure Sail: the sea and its islands, shared by the projector (map from above) and the iPads
// (3D view from the boat). Built from a seed the projector picks, so every screen gets the same sea
// without sending the map. 1024 x 1024 world; the harbour where everyone starts is at the bottom.
export const SEA = 1024;
export const HARBOR = { x: 512, y: 975 };

const rgba = (hex, a = 255) => { const n = parseInt(hex.slice(1), 16); return ((a << 24) | ((n & 255) << 16) | (((n >> 8) & 255) << 8) | (n >> 16)) >>> 0; };
function prng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// Island treasure: bigger and further from the harbour = more gold.
const valueOf = (r, d) => Math.round((40 + r * 0.9 + d * 0.06) / 10) * 10;

const cache = new Map();
export function buildSea(seed = 1) {
  seed = (seed >>> 0) || 1;
  if (cache.has(seed)) return cache.get(seed);
  const r = prng(seed);
  // islands, not too close to each other or to the harbour
  const islands = [];
  for (let k = 0; k < 600 && islands.length < 14; k++) {
    const rad = 24 + r() * 34, x = 70 + r() * (SEA - 140), y = 60 + r() * (SEA - 220);
    if (islands.some(o => Math.hypot(o.x - x, o.y - y) < o.r + rad + 70)) continue;
    if (Math.hypot(x - HARBOR.x, y - HARBOR.y) < rad + 140) continue;
    islands.push({ x, y, r: rad });
  }
  islands.forEach((o, i) => {
    o.id = i; o.val = valueOf(o.r, Math.hypot(o.x - HARBOR.x, o.y - HARBOR.y));
    o.palms = Array.from({ length: 1 + Math.floor(o.r / 16) }, () => { const a = r() * Math.PI * 2, d = o.r * (0.25 + r() * 0.45); return { x: o.x + Math.cos(a) * d, y: o.y + Math.sin(a) * d }; });
    // the treasure chest sits on the beach facing the harbour-ish side
    const a = Math.atan2(HARBOR.y - o.y, HARBOR.x - o.x) + (r() - 0.5);
    o.chest = { x: o.x + Math.cos(a) * o.r * 0.55, y: o.y + Math.sin(a) * o.r * 0.55 };
  });
  // floating bottles: small gold in open water
  const bottles = [];
  for (let k = 0; k < 400 && bottles.length < 22; k++) {
    const x = 40 + r() * (SEA - 80), y = 40 + r() * (SEA - 80);
    if (islands.some(o => Math.hypot(o.x - x, o.y - y) < o.r + 30)) continue;
    bottles.push({ id: bottles.length, x, y });
  }

  // ----- texture: 0 water, 1 shallow, 2 sand, 3 grass -----
  const mask = new Uint8Array(SEA * SEA), tex = new Uint32Array(SEA * SEA);
  const DEEP = [rgba('#1f5fa8'), rgba('#2366b0')];
  for (let y = 0; y < SEA; y++) for (let x = 0; x < SEA; x++) tex[y * SEA + x] = DEEP[((x >> 5) + (y >> 5)) & 1];
  const SH = rgba('#3d9ad1'), SAND = [rgba('#ecd59a'), rgba('#e4cb8c')], GRASS = [rgba('#5aa245'), rgba('#4f973c'), rgba('#63ad4c')];
  for (const o of islands) {
    const R = o.r + 14;
    for (let y = Math.max(0, Math.floor(o.y - R)); y <= Math.min(SEA - 1, o.y + R); y++) for (let x = Math.max(0, Math.floor(o.x - R)); x <= Math.min(SEA - 1, o.x + R); x++) {
      // a slightly lumpy coastline
      const a = Math.atan2(y - o.y, x - o.x), wob = 1 + 0.08 * Math.sin(a * 3 + o.id) + 0.05 * Math.sin(a * 7 + o.id * 2);
      const d = Math.hypot(x - o.x, y - o.y) / wob, k = y * SEA + x;
      if (d <= o.r * 0.72) { mask[k] = 3; tex[k] = GRASS[(r() * 3) | 0]; }
      else if (d <= o.r) { mask[k] = 2; tex[k] = SAND[(r() * 2) | 0]; }
      else if (d <= o.r + 14 && mask[k] === 0) { mask[k] = 1; tex[k] = SH; }
    }
  }
  // the harbour: a wooden dock
  for (let y = SEA - 30; y < SEA; y++) for (let x = HARBOR.x - 60; x < HARBOR.x + 60; x++) if (y > SEA - 14) { mask[y * SEA + x] = 2; tex[y * SEA + x] = (x >> 2) % 2 ? rgba('#8b5a2b') : rgba('#7a4d22'); }

  const S = {
    W: SEA, seed, islands, bottles, mask, tex,
    land: (x, y) => { const xi = x | 0, yi = y | 0; return xi < 0 || yi < 0 || xi >= SEA || yi >= SEA ? 9 : mask[yi * SEA + xi] >= 2 ? mask[yi * SEA + xi] : 0; },
    startSpot: n => ({ x: HARBOR.x + ((n % 8) - 3.5) * 14, y: HARBOR.y - 26 - Math.floor(n / 8) * 18, a: -Math.PI / 2 }),
  };
  cache.set(seed, S);
  return S;
}

// How fast a boat sails for its heading and the wind: fastest across the wind, slowest into it.
// `wind` is the direction the wind blows TOWARD.
export function windFactor(heading, wind) {
  const rel = Math.abs(((heading - wind) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI); // 0 = wind behind you
  return rel <= Math.PI / 2 ? 0.75 + 0.25 * Math.sin(rel) : 0.25 + 0.75 * Math.cos(rel - Math.PI / 2) ** 1.5;
}

// Paint the sea from above onto a canvas (projector map).
export function paintSea(canvas, seed) {
  const S = buildSea(seed);
  canvas.width = SEA; canvas.height = SEA;
  const ctx = canvas.getContext('2d');
  ctx.putImageData(new ImageData(new Uint8ClampedArray(S.tex.buffer.slice(0)), SEA, SEA), 0, 0);
  for (const o of S.islands) for (const p of o.palms) {
    ctx.fillStyle = '#2f6b2a'; ctx.beginPath(); ctx.arc(p.x, p.y, 8, 0, 7); ctx.fill();
    ctx.fillStyle = '#58a845'; ctx.beginPath(); ctx.arc(p.x - 2, p.y - 2, 5, 0, 7); ctx.fill();
  }
  return S;
}
