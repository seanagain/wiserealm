// Mr. C's Maze in 3D: a first-person view of the maze on each iPad (the teacher picks
// "3D view" in the lobby). ▲ walks, ▼ backs up, ◀ ▶ turn a quarter turn.
//
// To keep Supabase messages low, each iPad walks its own hero and tells the projector which tile
// it is on (a few times a second at most, only when it changes). The projector still decides
// everything else: gates, gems, bolts, Mr. C battles and the exit. It sends the maze once (mzmap)
// and one small update a second with where Mr. C, the gems and the other heroes are (mzs).
import { heroTag } from './terview.js';

const VW = 320, VH = 200, FOV = 0.66, WALK = 3, BACK = 2, TURN = 9, REPORT_MS = 350;
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]]; // east, south, west, north
const key = (x, y) => x + ',' + y;

// Small canvases used as textures and sprites.
function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
function brick(base, mortar, hi) {
  return canvas(32, 32, (g) => {
    g.fillStyle = mortar; g.fillRect(0, 0, 32, 32);
    for (let r = 0; r < 4; r++) for (let i = -1; i < 3; i++) {
      const x = i * 16 + (r % 2 ? 8 : 0);
      g.fillStyle = base; g.fillRect(x + 1, r * 8 + 1, 14, 6);
      g.fillStyle = hi; g.fillRect(x + 1, r * 8 + 1, 14, 1);
      if ((r * 7 + i * 3) % 5 === 0) { g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x + 4, r * 8 + 3, 3, 2); }
    }
  });
}
const door = canvas(32, 32, (g) => {
  g.fillStyle = '#5c3a1a'; g.fillRect(0, 0, 32, 32);
  g.fillStyle = '#8b5a2b'; for (let i = 0; i < 4; i++) g.fillRect(2 + i * 7, 2, 6, 28);
  g.fillStyle = '#c08a4a'; for (let i = 0; i < 4; i++) g.fillRect(2 + i * 7, 2, 1, 28);
  g.fillStyle = '#3b2412'; g.fillRect(0, 7, 32, 3); g.fillRect(0, 22, 32, 3);
  g.fillStyle = '#ffd23f'; g.fillRect(12, 12, 8, 8); g.fillStyle = '#c9961a'; g.fillRect(13, 10, 6, 3); g.fillStyle = '#3b2412'; g.fillRect(15, 15, 2, 3);
});
const gem = canvas(32, 32, (g) => {
  g.fillStyle = '#4cc9f0'; g.beginPath(); g.moveTo(16, 6); g.lineTo(26, 16); g.lineTo(16, 28); g.lineTo(6, 16); g.closePath(); g.fill();
  g.fillStyle = '#b8f0ff'; g.beginPath(); g.moveTo(16, 6); g.lineTo(21, 16); g.lineTo(16, 16); g.lineTo(11, 16); g.closePath(); g.fill();
});
const emoji = (ch) => canvas(64, 64, (g) => { g.font = '52px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, 32, 36); });

export function createMazePad({ root, getCode, pid, avatarSVG, mrcSVG, toHost }) {
  root.innerHTML = `
    <div class="kp-view mzp-view">
      <canvas width="${VW}" height="${VH}"></canvas>
      <div class="mzp-msg" hidden></div>
      <button class="kp-btn mzp-l" aria-label="Turn left">↶</button>
      <button class="kp-btn mzp-r" aria-label="Turn right">↷</button>
      <button class="kp-btn mzp-f" aria-label="Walk forward">▲</button>
      <button class="kp-btn mzp-b" aria-label="Walk back">▼</button>
    </div>`;
  const cv = root.querySelector('canvas'), ctx = cv.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const $r = s => root.querySelector(s);

  // ---------------- state ----------------
  let M = null, ver = null, unlocked = new Set(), seen = new Set();
  let px = 1.5, py = 1.5, hd = 0, ang = 0, fwd = 0, frozen = false, done = false, running = false, raf = 0, last = 0;
  let synced = false, lastTile = '', sentTile = '', sentAt = 0, bumpAt = 0;
  let mrcs = [], gems = new Set(), bolts = new Set(), others = [];
  const imgs = { trophy: emoji('🏆'), bolt: emoji('⚡'), mrc: null, av: new Map() };
  const tex = { wall: brick('#4a4466', '#262234', '#5f5885'), edison: brick('#5b3fa8', '#2a1a4a', '#a77bff') };
  const zbuf = new Float32Array(VW);

  function rasterize(svg, w, h, done) {
    const im = new Image();
    im.onload = () => done(canvas(w, h, g => g.drawImage(im, 0, 0, w, h)));
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }
  rasterize(mrcSVG, 64, 56, c => (imgs.mrc = c));

  const gateAt = (x, y) => M && M.gates.get(key(x, y));
  function solid(x, y) {
    if (!M || y < 0 || x < 0 || y >= M.H || x >= M.W) return 1;
    if (M.g[y][x] === 1) return 1;
    const gt = gateAt(x, y);
    return gt !== undefined && !unlocked.has(gt) ? 2 : 0;
  }

  let flashT = 0;
  function flash(text, cls = '') {
    const el = $r('.mzp-msg'); el.textContent = text; el.className = 'mzp-msg ' + cls; el.hidden = false;
    clearTimeout(flashT); flashT = setTimeout(() => (el.hidden = true), 1800);
  }

  function setTile(x, y) { px = x + 0.5; py = y + 0.5; markSeen(); }
  function markSeen() {
    const tx = Math.floor(px), ty = Math.floor(py);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) seen.add(key(tx + dx, ty + dy));
    // look a little way down the corridor you are facing
    const [ddx, ddy] = DIRS[hd];
    for (let i = 1; i < 6; i++) { const x = tx + ddx * i, y = ty + ddy * i; seen.add(key(x, y)); if (solid(x, y)) break; }
  }

  // ---------------- moving ----------------
  function turn(by) { if (frozen || done || !M) return; hd = (hd + by + 4) % 4; }
  function update(dt, now) {
    // ease the view toward the heading
    const target = hd * Math.PI / 2;
    let diff = ((target - ang) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI;
    ang += Math.sign(diff) * Math.min(Math.abs(diff), TURN * dt);
    if (!M || frozen || done) return;
    const turning = Math.abs(diff) > 0.35;
    const [dx, dy] = DIRS[hd];
    if (fwd && !turning) {
      const sp = (fwd > 0 ? WALK : BACK) * fwd * dt, s = Math.sign(fwd);
      const tx = Math.floor(px), ty = Math.floor(py);
      // the tile in the direction we are walking
      const ax = tx + dx * s, ay = ty + dy * s, hit = solid(ax, ay);
      let nx = px + dx * sp, ny = py + dy * sp;
      if (hit) {
        // stop 0.3 of a tile from the wall
        if (dx) nx = s * dx > 0 ? Math.min(nx, tx + 0.7) : Math.max(nx, tx + 0.3);
        if (dy) ny = s * dy > 0 ? Math.min(ny, ty + 0.7) : Math.max(ny, ty + 0.3);
        if (hit === 2 && s > 0 && now - bumpAt > 1500) {
          bumpAt = now;
          toHost({ t: 'mgate', id: pid, g: gateAt(ax, ay), x: tx, y: ty });
          flash('🔒 Locked gate! Answer to open it…');
        }
      }
      px = nx; py = ny;
    }
    // slide to the middle of the corridor
    if (dx) py += Math.sign(Math.floor(py) + 0.5 - py) * Math.min(Math.abs(Math.floor(py) + 0.5 - py), 4 * dt);
    else px += Math.sign(Math.floor(px) + 0.5 - px) * Math.min(Math.abs(Math.floor(px) + 0.5 - px), 4 * dt);
    const tx = Math.floor(px), ty = Math.floor(py), t = key(tx, ty);
    if (t !== lastTile) {
      lastTile = t; markSeen();
      if (gems.has(t)) { gems.delete(t); flash('◆ Gem! +50', 'good'); }
      if (bolts.has(t)) { bolts.delete(t); }
    }
    const special = M.exit[0] === tx && M.exit[1] === ty;
    if (t !== sentTile && (now - sentAt > REPORT_MS || special)) { sentTile = t; sentAt = now; toHost({ t: 'mpos', id: pid, x: tx, y: ty }); }
  }

  // ---------------- drawing ----------------
  function draw(now) {
    const ed = M && M.ed;
    const sky = ctx.createLinearGradient(0, 0, 0, VH / 2);
    sky.addColorStop(0, ed ? '#0d0620' : '#0e0c16'); sky.addColorStop(1, ed ? '#3a1f6e' : '#2a2540');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, VW, VH / 2);
    const fl = ctx.createLinearGradient(0, VH / 2, 0, VH);
    fl.addColorStop(0, ed ? '#1a0f2e' : '#15121f'); fl.addColorStop(1, ed ? '#4a2d80' : '#4a4460');
    ctx.fillStyle = fl; ctx.fillRect(0, VH / 2, VW, VH / 2);
    if (!M) { ctx.fillStyle = '#fff'; ctx.font = '12px monospace'; ctx.textAlign = 'center'; ctx.fillText('Loading the maze…', VW / 2, VH / 2); return; }

    const dirX = Math.cos(ang), dirY = Math.sin(ang), plX = -dirY * FOV, plY = dirX * FOV;
    const wallTex = ed ? tex.edison : tex.wall;
    for (let x = 0; x < VW; x++) {
      const cam = 2 * x / VW - 1, rx = dirX + plX * cam, ry = dirY + plY * cam;
      let mx = Math.floor(px), my = Math.floor(py);
      const ddx = Math.abs(1 / rx), ddy = Math.abs(1 / ry);
      const sx = rx < 0 ? -1 : 1, sy = ry < 0 ? -1 : 1;
      let sdx = rx < 0 ? (px - mx) * ddx : (mx + 1 - px) * ddx, sdy = ry < 0 ? (py - my) * ddy : (my + 1 - py) * ddy;
      let side = 0, hit = 0, n = 0;
      while (!hit && n++ < 64) {
        if (sdx < sdy) { sdx += ddx; mx += sx; side = 0; } else { sdy += ddy; my += sy; side = 1; }
        hit = solid(mx, my);
      }
      const dist = Math.max(0.05, side ? sdy - ddy : sdx - ddx);
      zbuf[x] = dist;
      const h = VH / dist, top = (VH - h) / 2;
      let wx = side ? px + dist * rx : py + dist * ry; wx -= Math.floor(wx);
      let tc = Math.floor(wx * 32); if ((!side && rx > 0) || (side && ry < 0)) tc = 31 - tc;
      ctx.drawImage(hit === 2 ? door : wallTex, tc, 0, 1, 32, x, top, 1, h);
      const shade = Math.min(0.88, dist / 10 + (side ? 0.18 : 0));
      if (shade > 0.02) { ctx.fillStyle = `rgba(8,6,16,${shade.toFixed(2)})`; ctx.fillRect(x, top, 1, h); }
    }

    // sprites, far ones first
    const list = [];
    if (M) list.push({ x: M.exit[0] + 0.5, y: M.exit[1] + 0.5, img: imgs.trophy, s: 0.55, up: 0.1 + Math.sin(now / 300) * 0.04 });
    for (const k of gems) { const [x, y] = k.split(',').map(Number); list.push({ x: x + 0.5, y: y + 0.5, img: gem, s: 0.32, up: 0.08 + Math.sin(now / 250 + x) * 0.04 }); }
    for (const k of bolts) { const [x, y] = k.split(',').map(Number); list.push({ x: x + 0.5, y: y + 0.5, img: imgs.bolt, s: 0.38, up: 0.06 }); }
    for (const o of others) { const im = imgs.av.get(o.tag); if (im) list.push({ x: o.dx + 0.5, y: o.dy + 0.5, img: im, s: 0.6, up: 0 }); }
    for (const m of mrcs) if (imgs.mrc) list.push({ x: m.dx + 0.5, y: m.dy + 0.5, img: imgs.mrc, s: 0.95, up: 0, dim: m.st });
    const inv = 1 / (plX * dirY - dirX * plY);
    for (const sp of list) sp.d = (sp.x - px) ** 2 + (sp.y - py) ** 2;
    list.sort((a, b) => b.d - a.d);
    for (const sp of list) {
      const rx = sp.x - px, ry = sp.y - py;
      const tX = inv * (dirY * rx - dirX * ry), tY = inv * (-plY * rx + plX * ry);
      if (tY < 0.45) continue;
      const cx = (VW / 2) * (1 + tX / tY), h = (VH / tY) * sp.s, w = h * (sp.img.width / sp.img.height);
      const floor = VH / 2 + VH / tY / 2, top = floor - h - (VH / tY) * sp.up;
      const x0 = Math.max(0, Math.floor(cx - w / 2)), x1 = Math.min(VW - 1, Math.floor(cx + w / 2));
      if (sp.dim) ctx.globalAlpha = 0.55;
      for (let x = x0; x <= x1; x++) {
        if (tY >= zbuf[x]) continue;
        const sx = Math.floor(((x - (cx - w / 2)) / w) * sp.img.width);
        ctx.drawImage(sp.img, sx, 0, 1, sp.img.height, x, top, 1, h);
      }
      ctx.globalAlpha = 1;
    }

    // Mr. C is close: red glow at the edges
    const near = mrcs.reduce((b, m) => Math.min(b, Math.abs(m.dx - px + 0.5) + Math.abs(m.dy - py + 0.5)), 99);
    if (near < 4) { ctx.fillStyle = `rgba(230,40,60,${(0.28 * (1 - near / 4)).toFixed(2)})`; ctx.fillRect(0, 0, 6, VH); ctx.fillRect(VW - 6, 0, 6, VH); ctx.fillRect(0, 0, VW, 4); ctx.fillRect(0, VH - 4, VW, 4); }

    drawMap();
    drawCompass();
  }

  // a small map of the tiles you have seen, top right
  function drawMap() {
    const t = Math.max(2, Math.floor(70 / M.W)), w = M.W * t, h = M.H * t, ox = VW - w - 4, oy = 4;
    ctx.fillStyle = 'rgba(10,8,20,.65)'; ctx.fillRect(ox - 2, oy - 2, w + 4, h + 4);
    for (let y = 0; y < M.H; y++) for (let x = 0; x < M.W; x++) {
      if (!seen.has(key(x, y))) continue;
      const s = solid(x, y);
      ctx.fillStyle = s === 2 ? '#c08a4a' : s ? (M.ed ? '#7a5ad0' : '#6e6890') : '#1c1829';
      ctx.fillRect(ox + x * t, oy + y * t, t, t);
    }
    if (seen.has(key(M.exit[0], M.exit[1]))) { ctx.fillStyle = '#ffd23f'; ctx.fillRect(ox + M.exit[0] * t, oy + M.exit[1] * t, t, t); }
    for (const m of mrcs) if (seen.has(key(Math.round(m.dx), Math.round(m.dy)))) { ctx.fillStyle = '#ff4d5e'; ctx.fillRect(ox + Math.round(m.dx) * t, oy + Math.round(m.dy) * t, t, t); }
    ctx.fillStyle = '#7dff9a'; ctx.fillRect(ox + px * t - 1, oy + py * t - 1, 3, 3);
    const [dx, dy] = DIRS[hd]; ctx.fillRect(ox + px * t + dx * 3 - 0.5, oy + py * t + dy * 3 - 0.5, 1.5, 1.5);
  }

  // which way the exit is, top middle
  function drawCompass() {
    const a = Math.atan2(M.exit[1] + 0.5 - py, M.exit[0] + 0.5 - px) - ang, cx = VW / 2, cy = 14;
    ctx.fillStyle = 'rgba(10,8,20,.6)'; ctx.fillRect(cx - 26, 3, 52, 22);
    ctx.save(); ctx.translate(cx + 8, cy); ctx.rotate(a);
    ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-5, -5); ctx.lineTo(-2, 0); ctx.lineTo(-5, 5); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.drawImage(imgs.trophy, cx - 22, 5, 18, 18);
  }

  function loop(t) {
    if (!running) return;
    const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
    update(dt, t);
    // slide Mr. C and the other heroes toward where the projector says they are
    for (const m of [...mrcs, ...others]) { m.dx += Math.sign(m.x - m.dx) * Math.min(Math.abs(m.x - m.dx), 3 * dt); m.dy += Math.sign(m.y - m.dy) * Math.min(Math.abs(m.y - m.dy), 3 * dt); }
    draw(t);
    raf = requestAnimationFrame(loop);
  }

  // ---------------- controls ----------------
  const hold = (sel, down, up) => {
    const b = $r(sel);
    b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); b.classList.add('held'); down(); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => b.addEventListener(ev, () => { b.classList.remove('held'); up && up(); }));
    b.addEventListener('contextmenu', e => e.preventDefault());
  };
  let turnRep = 0;
  const turnHold = by => { turn(by); clearInterval(turnRep); turnRep = setInterval(() => turn(by), 450); };
  hold('.mzp-l', () => turnHold(-1), () => clearInterval(turnRep));
  hold('.mzp-r', () => turnHold(1), () => clearInterval(turnRep));
  hold('.mzp-f', () => (fwd = 1), () => (fwd = 0));
  hold('.mzp-b', () => (fwd = -1), () => (fwd = 0));
  const visible = () => running && root.offsetParent !== null;
  document.addEventListener('keydown', e => {
    if (!visible() || e.repeat && (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'a' || e.key === 'd')) return;
    if (e.key === 'ArrowUp' || e.key === 'w') { e.preventDefault(); fwd = 1; }
    else if (e.key === 'ArrowDown' || e.key === 's') { e.preventDefault(); fwd = -1; }
    else if (e.key === 'ArrowLeft' || e.key === 'a') { e.preventDefault(); turn(-1); }
    else if (e.key === 'ArrowRight' || e.key === 'd') { e.preventDefault(); turn(1); }
  });
  document.addEventListener('keyup', e => { if (['ArrowUp', 'ArrowDown', 'w', 's'].includes(e.key)) fwd = 0; });

  return {
    start() {
      if (!running) { running = true; last = 0; raf = requestAnimationFrame(loop); }
      if (!M) toHost({ t: 'mzneed', id: pid });
    },
    stop() { running = false; cancelAnimationFrame(raf); fwd = 0; },
    reset() { M = null; ver = null; unlocked = new Set(); seen = new Set(); done = false; frozen = false; synced = false; sentTile = ''; lastTile = ''; mrcs = []; others = []; },
    setFrozen(b) { frozen = b; if (b) fwd = 0; },
    onMsg(m) {
      if (m.t === 'mzmap' && Array.isArray(m.rows)) {
        if (m.v === ver) return;
        const fresh = ver !== null; ver = m.v;
        M = { W: m.W, H: m.H, g: m.rows.map(r => [...r].map(Number)), gates: new Map((m.gates || []).map(([id, x, y]) => [key(x, y), id])), exit: m.exit, ed: !!m.ed };
        if (fresh || !synced) { const s = m.start || [1, 1]; setTile(s[0], s[1]); hd = solid(s[0] + 1, s[1]) ? 1 : 0; ang = hd * Math.PI / 2; }
        if (fresh) { unlocked = new Set(); seen = new Set(); done = false; synced = false; }
        for (const [tag, av] of m.pl || []) if (av && !imgs.av.has(tag)) rasterize(avatarSVG(av), 52, 48, c => imgs.av.set(tag, c));
        markSeen();
      } else if (m.t === 'mzs') {
        if (!M && m.v !== undefined) { toHost({ t: 'mzneed', id: pid }); return; }
        const keep = (old, list, map) => list.map((e, i) => { const o = map(e); const p = old[i]; return p ? Object.assign(p, o) : { ...o, dx: o.x, dy: o.y }; });
        mrcs = keep(mrcs, m.m || [], e => ({ x: e[0], y: e[1], st: !!e[2] }));
        gems = new Set(m.g || []); bolts = new Set(m.b || []);
        const me = heroTag(getCode(), pid);
        const byTag = new Map(others.map(o => [o.tag, o]));
        others = (m.p || []).filter(e => e[0] !== me).map(e => { const o = byTag.get(e[0]); return o ? Object.assign(o, { x: e[1], y: e[2] }) : { tag: e[0], x: e[1], y: e[2], dx: e[1], dy: e[2] }; });
        const mine = (m.p || []).find(e => e[0] === me);
        if (mine && !synced) {
          synced = true;
          if (Math.abs(mine[1] - Math.floor(px)) + Math.abs(mine[2] - Math.floor(py)) > 3) setTile(mine[1], mine[2]);
        }
      } else if (m.t === 'mzfix' && m.to === pid) {
        setTile(m.x, m.y); sentTile = key(m.x, m.y);
      }
    },
    // the answer to a question came back (gates, Mr. C battles, bolts, the exit)
    onRes(m) {
      if (Number.isInteger(m.gate)) unlocked.add(m.gate);
      if (Number.isInteger(m.x) && Number.isInteger(m.y) && (Math.floor(px) !== m.x || Math.floor(py) !== m.y)) { setTile(m.x, m.y); sentTile = key(m.x, m.y); }
      if (m.done) { done = true; fwd = 0; }
    },
    debug: {
      get pos() { return [px, py, hd]; }, set fwd(v) { fwd = v; }, turn, get M() { return M; }, get unlocked() { return unlocked; },
      tp(x, y) { setTile(x, y); }, get frozen() { return frozen; }, get mrcs() { return mrcs; }, get gems() { return gems; },
    },
  };
}
