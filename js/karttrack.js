// Quiz Kart Rally: the race track, shared by the projector (top-down map) and the iPads (3D-ish view).
// The track is a smooth loop through control points in a 1024 x 1024 world. Everything (road, curbs,
// grass, start line, boost pads) is drawn from code into one texture.
export const WORLD = 1024, ROAD_W = 44;

// The tracks the teacher can pick in the lobby. Each has its own shape, colours, scenery and sky
// (the sky and hills are drawn on the iPads, in js/kartpad.js).
export const TRACKS = {
  meadow: {
    name: '🌳 Green Meadow',
    control: [[512, 880], [260, 872], [150, 760], [160, 570], [290, 480], [280, 340], [185, 240], [255, 130], [455, 135],
      [560, 255], [700, 200], [858, 150], [905, 320], [785, 430], [820, 565], [905, 705], [835, 862], [680, 892]],
    ground: ['#5aa245', '#529a3e'], road: ['#5d5a66', '#575460', '#63606c'], curb: ['#d63c3c', '#f4f1de'], line: '#e9e4c9',
    dots: ['#ffffff', '#ffd23f', '#e85d75', '#6cc26f'], props: ['round', 'pine'],
    sky: [[120, 190, 255], [200, 230, 255]], far: [110, 128, 170], hills: [64, 122, 70], top: ['#2f6b2a', '#3f8a35'],
  },
  snow: {
    name: '❄️ Snowy Peaks',
    control: [[512, 900], [300, 905], [140, 820], [110, 640], [230, 560], [380, 600], [470, 500], [380, 390], [200, 380],
      [120, 250], [220, 110], [420, 100], [520, 220], [640, 120], [840, 110], [920, 260], [800, 380], [690, 460],
      [800, 560], [920, 640], [900, 820], [720, 900]],
    ground: ['#eef4fa', '#e2ebf4'], road: ['#5e6472', '#585e6b', '#646a78'], curb: ['#3a7bd5', '#ffffff'], line: '#ffffff',
    dots: ['#ffffff', '#c6dcf0', '#a9c8e6', '#ffffff'], props: ['snowpine', 'snowpine', 'snowman'],
    sky: [[150, 175, 210], [225, 235, 248]], far: [235, 242, 250], hills: [160, 182, 205], top: ['#2e5e48', '#ffffff'],
  },
  desert: {
    name: '🌵 Desert Canyon',
    control: [[512, 880], [200, 880], [110, 760], [150, 620], [330, 600], [420, 500], [330, 400], [130, 380], [100, 220],
      [200, 110], [380, 130], [460, 320], [580, 320], [650, 140], [800, 100], [920, 200], [900, 380], [720, 440], [640, 560],
      [760, 660], [920, 720], [880, 860], [720, 900]],
    ground: ['#e3b96a', '#dbb062'], road: ['#6e625a', '#685c54', '#746860'], curb: ['#e07a2e', '#fff1d6'], line: '#fff1d6',
    dots: ['#b98a4a', '#c99a58', '#f0d090', '#a8743f'], props: ['cactus', 'cactus', 'rock'],
    sky: [[90, 160, 235], [255, 214, 160]], far: [214, 140, 96], hills: [176, 88, 58], top: ['#4f7a35', '#8a6a4a'],
  },
  castle: {
    name: '🏰 Castle Night',
    control: [[512, 860], [330, 880], [190, 800], [200, 660], [340, 640], [360, 520], [200, 470], [120, 340], [200, 200],
      [350, 160], [430, 280], [560, 330], [600, 200], [720, 110], [880, 150], [900, 300], [780, 370], [700, 480],
      [820, 560], [900, 700], [820, 840], [680, 880]],
    ground: ['#36603a', '#315934'], road: ['#7d7a86', '#716e7a', '#8a8793'], curb: ['#7b4fd0', '#ffd23f'], line: '#ffd23f',
    dots: ['#9be7ff', '#c77dff', '#ffd23f', '#2a4a2e'], props: ['tower', 'pine', 'lamp'],
    sky: [[12, 14, 44], [70, 52, 120]], far: [42, 36, 84], hills: [28, 56, 40], top: ['#5b5866', '#7b4fd0'], stars: true,
  },
};
export const trackId = id => (TRACKS[id] ? id : 'meadow');
// Practice at home: one track per week (Monday to Sunday, local time) for the time trial and its ghosts.
export function weekTrack(d = new Date()) {
  const ids = Object.keys(TRACKS), mon = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
  const weeks = Math.round((Date.UTC(mon.getFullYear(), mon.getMonth(), mon.getDate()) - Date.UTC(1970, 0, 5)) / (7 * 864e5));
  return ids[((weeks % ids.length) + ids.length) % ids.length];
}

// Closed Catmull-Rom spline, sampled about every 4 pixels.
function spline(pts) {
  const out = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    const len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), steps = Math.max(4, Math.round(len / 4));
    for (let s = 0; s < steps; s++) {
      const t = s / steps, t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  return out;
}

const rgba = (hex, a = 255) => { const n = parseInt(hex.slice(1), 16); return ((a << 24) | ((n & 255) << 16) | (((n >> 8) & 255) << 8) | (n >> 16)) >>> 0; };
function prng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const cache = new Map();
export function buildTrack(id = 'meadow') {
  id = trackId(id);
  if (cache.has(id)) return cache.get(id);
  const TH = TRACKS[id], pts = spline(TH.control), N = pts.length;
  const dirs = pts.map((p, i) => { const q = pts[(i + 1) % N]; const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[0] - p[0]) / d, (q[1] - p[1]) / d]; });
  const at = f => Math.floor(((f % 1) + 1) % 1 * N);
  const T = {
    W: WORLD, pts, dirs, N, id, theme: TH,
    startAngle: Math.atan2(dirs[0][1], dirs[0][0]),
    // item boxes: three across the road; boost pads: in the middle of the road
    boxes: [0.17, 0.5, 0.83].flatMap(f => { const i = at(f), [x, y] = pts[i], [dx, dy] = dirs[i]; return [-13, 0, 13].map(o => ({ x: x - dy * o, y: y + dx * o })); }),
    pads: [0.32, 0.68, 0.93].map(f => { const i = at(f); return { x: pts[i][0], y: pts[i][1], a: Math.atan2(dirs[i][1], dirs[i][0]) }; }),
  };

  // ----- ground: 0 grass, 1 road, 2 curb -----
  const mask = new Uint8Array(WORLD * WORLD), tex = new Uint32Array(WORLD * WORLD), r = prng(7);
  const G1 = rgba(TH.ground[0]), G2 = rgba(TH.ground[1]), ROAD = TH.road.map(c => rgba(c)), CURB_R = rgba(TH.curb[0]), CURB_W = rgba(TH.curb[1]);
  for (let y = 0; y < WORLD; y++) for (let x = 0; x < WORLD; x++) tex[y * WORLD + x] = ((x >> 5) + (y >> 5)) % 2 ? G1 : G2;
  const stamp = (cx, cy, rad, fn) => {
    for (let y = Math.max(0, Math.floor(cy - rad)); y <= Math.min(WORLD - 1, cy + rad); y++) for (let x = Math.max(0, Math.floor(cx - rad)); x <= Math.min(WORLD - 1, cx + rad); x++) {
      if ((x - cx) ** 2 + (y - cy) ** 2 <= rad * rad) fn(x, y);
    }
  };
  pts.forEach(([cx, cy], i) => stamp(cx, cy, ROAD_W / 2 + 4, (x, y) => { const k = y * WORLD + x; if (mask[k] !== 1) { mask[k] = 2; tex[k] = (i >> 2) % 2 ? CURB_R : CURB_W; } }));
  pts.forEach(([cx, cy]) => stamp(cx, cy, ROAD_W / 2, (x, y) => { const k = y * WORLD + x; mask[k] = 1; tex[k] = ROAD[r() * 3 | 0]; }));
  // dashed centre line
  pts.forEach(([cx, cy], i) => { if (i % 10 < 5) stamp(cx, cy, 1.2, (x, y) => { tex[y * WORLD + x] = rgba(TH.line); }); });
  // checkered start/finish line across the road
  { const [x0, y0] = pts[0], [dx, dy] = dirs[0];
    for (let o = -ROAD_W / 2; o <= ROAD_W / 2; o += 1) for (let a = -3; a < 5; a++) {
      const x = Math.round(x0 - dy * o + dx * a), y = Math.round(y0 + dx * o + dy * a);
      if (x >= 0 && y >= 0 && x < WORLD && y < WORLD) tex[y * WORLD + x] = ((Math.floor(o / 4) + Math.floor((a + 4) / 4)) % 2) ? rgba('#111111') : rgba('#ffffff');
    } }
  // boost pads: yellow chevrons
  for (const p of T.pads) {
    const ca = Math.cos(p.a), sa = Math.sin(p.a);
    for (let u = -9; u <= 9; u++) for (let w = -9; w <= 9; w++) {
      const x = Math.round(p.x + ca * u - sa * w), y = Math.round(p.y + sa * u + ca * w);
      const chev = ((u + Math.abs(w) * 0.8) % 6 + 6) % 6 < 3;
      tex[y * WORLD + x] = chev ? rgba('#ffd23f') : rgba('#ff7b00');
    }
  }
  // scenery off the road: trees and flowers on the grass texture, plus trees standing up in 3D
  const nearRoad = (x, y, d) => { for (let i = 0; i < N; i += 3) if ((pts[i][0] - x) ** 2 + (pts[i][1] - y) ** 2 < d * d) return true; return false; };
  T.trees = [];
  for (let k = 0; k < 260 && T.trees.length < 70; k++) {
    const x = 30 + r() * (WORLD - 60), y = 30 + r() * (WORLD - 60);
    if (!nearRoad(x, y, ROAD_W / 2 + 26)) T.trees.push({ x, y, kind: TH.props[r() * TH.props.length | 0] });
  }
  for (let k = 0; k < 2500; k++) { const x = r() * WORLD | 0, y = r() * WORLD | 0; if (!mask[y * WORLD + x]) tex[y * WORLD + x] = rgba(TH.dots[r() * TH.dots.length | 0]); }

  Object.assign(T, { mask, tex });
  // nearest point on the centre line (search near a hint first: karts don't teleport)
  T.nearest = (x, y, hint = -1) => {
    let best = -1, bd = Infinity;
    const scan = (from, to) => { for (let j = from; j <= to; j++) { const i = ((j % N) + N) % N, d = (pts[i][0] - x) ** 2 + (pts[i][1] - y) ** 2; if (d < bd) { bd = d; best = i; } } };
    if (hint >= 0) scan(hint - 30, hint + 30);
    if (hint < 0 || bd > 60 * 60) scan(0, N - 1);
    return best;
  };
  T.surface = (x, y) => { const xi = x | 0, yi = y | 0; return xi < 0 || yi < 0 || xi >= WORLD || yi >= WORLD ? 0 : mask[yi * WORLD + xi]; };
  // starting grid: two columns behind the line
  T.gridSpot = n => { const row = Math.floor(n / 2), col = n % 2 ? 9 : -9, [x, y] = pts[0], [dx, dy] = dirs[0];
    return { x: x - dx * (14 + row * 16) - dy * col, y: y - dy * (14 + row * 16) + dx * col, a: T.startAngle }; };
  cache.set(id, T);
  return T;
}

// Paint the whole track onto a canvas (projector map).
export function paintTrack(canvas, scale = 1, id = 'meadow') {
  const T = buildTrack(id);
  canvas.width = WORLD * scale; canvas.height = WORLD * scale;
  const ctx = canvas.getContext('2d');
  const img = new ImageData(new Uint8ClampedArray(T.tex.buffer.slice(0)), WORLD, WORLD);
  if (scale === 1) ctx.putImageData(img, 0, 0);
  else { const c = document.createElement('canvas'); c.width = WORLD; c.height = WORLD; c.getContext('2d').putImageData(img, 0, 0); ctx.imageSmoothingEnabled = false; ctx.drawImage(c, 0, 0, WORLD * scale, WORLD * scale); }
  // trees seen from above
  const [dark, light] = T.theme.top;
  for (const t of T.trees) {
    const big = t.kind === 'tower' ? 12 : t.kind === 'lamp' ? 4 : t.kind === 'rock' ? 8 : 9;
    ctx.fillStyle = t.kind === 'rock' ? '#8a6a4a' : t.kind === 'lamp' ? '#ffd23f' : dark; ctx.beginPath(); ctx.arc(t.x * scale, t.y * scale, big * scale, 0, 7); ctx.fill();
    if (t.kind === 'lamp') continue;
    ctx.fillStyle = t.kind === 'rock' ? '#a8845e' : light; ctx.beginPath(); ctx.arc((t.x - 2) * scale, (t.y - 2) * scale, big * 0.6 * scale, 0, 7); ctx.fill();
  }
  return T;
}
