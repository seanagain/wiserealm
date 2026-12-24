// Quiz Kart Rally on the iPad: a 3D-ish road view (the flat track drawn in perspective, row by row,
// like old arcade racers), driving, items and quiz gates.
//
// Each iPad drives its own kart and tells the projector where it is about once a second. The
// projector sends everyone ONE update a second with all the karts and banana peels, and each iPad
// fills in the movement in between. Questions arrive as personal messages (mq/mres), like the maze.
import { buildTrack, WORLD, ROAD_W } from './karttrack.js';
import { heroTag } from './terview.js';

const VW = 320, VH = 200, HORIZON = 78, CAM_H = 22, FOCAL = 160, CAM_BACK = 30;
const MAX_ROAD = 122, MAX_CURB = 100, MAX_GRASS = 58, ACCEL = 95, TURN = 2.5, BOOST_SPEED = 200, BOOST_MS = 1500;
// Gas and reverse (the teacher picks "pedals" or "auto-drive" in the lobby) and leaving the track.
const MAX_REVERSE = 42, BRAKE = 230, COAST = 70, OFF_SPIN_AFTER = 1.3, OFF_SPIN_MS = 1100, WRONG_WAY_AFTER = 1.5;
const SEND_MS = 900;

export function createKartPad({ root, getCode, pid, avatarSVG, toHost, choiceStyle, esc }) {
  let T = buildTrack();
  root.innerHTML = `
    <div class="kp-view">
      <canvas width="${VW}" height="${VH}"></canvas>
      <div class="kp-hud"><span class="kp-lap">Lap 1/3</span><span class="kp-pos">-</span><span class="kp-time"></span></div>
      <div class="kp-item" title="Use item"><span>—</span></div>
      <div class="kp-msg" hidden></div>
      <div class="kp-q" hidden><div class="kp-kind"></div><div class="kp-prompt"></div><div class="kp-choices p-choices"></div></div>
      <button class="kp-btn kp-left" aria-label="Steer left">◀</button>
      <button class="kp-btn kp-right" aria-label="Steer right">▶</button>
      <button class="kp-btn kp-gas" aria-label="Gas">▲</button>
      <button class="kp-btn kp-brake" aria-label="Brake and reverse">▼</button>
      <button class="kp-btn kp-use" aria-label="Use item">ITEM</button>
      <div class="kp-hint" hidden></div>
    </div>`;
  const cv = root.querySelector('canvas'), ctx = cv.getContext('2d');
  const img = ctx.createImageData(VW, VH), buf = new Uint32Array(img.data.buffer);
  const $r = s => root.querySelector(s);

  // ---------------- state ----------------
  const me = { x: 0, y: 0, a: T.startAngle, s: 0, lap: 1, idx: 0, half: false, item: null, boostUntil: 0, spinUntil: 0, state: 'grid', waitUntil: 0, steer: 0, fin: false };
  let laps = 3, roster = [], ver = null, mySlot = -1, rivals = new Map(), bananas = [], qToken = null, lastSend = 0, sentLap = 0, askedAt = 0;
  let racing = false, endAt = 0, myRank = 0, running = false, raf = 0, last = 0;
  let drive = 'pedals', offRule = 'spin', offTime = 0, wrongTime = 0, wrongWarnAt = 0;
  const boxCooldown = new Map(); // item boxes are picked up on this iPad only
  const keys = { l: false, r: false, g: false, b: false };
  const sprites = new Map(); // slot → kart sprite canvas

  // ---------------- sky + far hills (drawn into the buffer) ----------------
  let sky = [], FAR = 0, HILL = 0, GRASS_FAR = [];
  const stars = Array.from({ length: 60 }, () => [Math.random() * 512 | 0, Math.random() * (HORIZON - 20) | 0]);
  // the sky, hills and far grass for the track the teacher picked
  function useTrack(id) {
    if (T.id === id && sky.length) return false;
    T = buildTrack(id);
    const th = T.theme, [a, b] = th.sky;
    sky = []; for (let y = 0; y < HORIZON; y++) { const t = y / HORIZON; sky.push(rgb(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t)); }
    FAR = rgb(...th.far); HILL = rgb(...th.hills);
    const hex = h => { const n = parseInt(h.slice(1), 16); return rgb(n >> 16, (n >> 8) & 255, n & 255); };
    GRASS_FAR = th.ground.map(hex);
    boxCooldown.clear();
    return true;
  }
  const hills = new Float32Array(512), far = new Float32Array(512);
  for (let i = 0; i < 512; i++) {
    const a = (i / 512) * Math.PI * 2;
    hills[i] = 8 + 5 * Math.sin(a * 3) + 3 * Math.sin(a * 7 + 1) + 2 * Math.sin(a * 13);
    far[i] = 16 + 8 * Math.sin(a * 2 + 2) + 4 * Math.sin(a * 5) + (Math.sin(a * 11) > 0.6 ? 6 : 0);
  }
  function rgb(r, g, b) { return (255 << 24 | (b & 255) << 16 | (g & 255) << 8 | (r & 255)) >>> 0; }
  useTrack('meadow');

  // ---------------- drawing ----------------
  function render(now) {
    const dirx = Math.cos(me.a), diry = Math.sin(me.a), rx = -diry, ry = dirx;
    const camx = me.x - dirx * CAM_BACK, camy = me.y - diry * CAM_BACK;
    // sky and hills
    for (let x = 0; x < VW; x++) {
      const ang = me.a + Math.atan((x - VW / 2) / FOCAL);
      const k = (((Math.floor((ang / (Math.PI * 2)) * 512) % 512) + 512) % 512);
      const fh = far[k], hh = hills[(k * 2) % 512];
      for (let y = 0; y < HORIZON; y++) {
        let c = sky[y];
        if (y > HORIZON - fh) c = FAR;
        if (y > HORIZON - hh) c = HILL;
        buf[y * VW + x] = c;
      }
    }
    // the ground, row by row
    const tex = T.tex;
    for (let y = HORIZON + 1; y < VH; y++) {
      const dist = (CAM_H * FOCAL) / (y - HORIZON), step = dist / FOCAL;
      let wx = camx + dirx * dist - rx * (VW / 2) * step, wy = camy + diry * dist - ry * (VW / 2) * step;
      const sx = rx * step, sy = ry * step, row = y * VW;
      for (let x = 0; x < VW; x++) {
        const xi = wx | 0, yi = wy | 0;
        buf[row + x] = xi >= 0 && yi >= 0 && xi < WORLD && yi < WORLD ? tex[yi * WORLD + xi] : GRASS_FAR[((xi >> 5) + (yi >> 5)) & 1];
        wx += sx; wy += sy;
      }
    }
    ctx.putImageData(img, 0, 0);
    if (T.theme.stars) {
      ctx.fillStyle = '#fff';
      for (const [sx, sy] of stars) { const x = ((sx - (me.a / (Math.PI * 2)) * 512) % 512 + 512) % 512 * (VW / 256) - VW / 2; if (x >= 0 && x < VW && (sy + (now >> 9)) % 7) ctx.fillRect(x | 0, sy, 1, 1); }
      ctx.fillStyle = '#fff6c8'; const mx = ((300 - (me.a / (Math.PI * 2)) * 512) % 512 + 512) % 512 * (VW / 256) - VW / 2;
      if (mx > -20 && mx < VW + 20) { ctx.beginPath(); ctx.arc(mx, 16, 8, 0, 7); ctx.fill(); }
    }
    // things standing on the track, far to near
    const things = [];
    const project = (x, y) => { const px = x - camx, py = y - camy, z = px * dirx + py * diry; if (z < 6 || z > 420) return null; const lx = px * rx + py * ry; return { z, sx: VW / 2 + (lx * FOCAL) / z, sy: HORIZON + (CAM_H * FOCAL) / z, k: FOCAL / z }; };
    for (const t of T.trees) { const p = project(t.x, t.y); if (p) things.push({ ...p, draw: () => drawTree(p, t.kind) }); }
    T.boxes.forEach((b, i) => { if ((boxCooldown.get(i) || 0) > now) return; const p = project(b.x, b.y); if (p) things.push({ ...p, draw: () => drawBox(p, now) }); });
    for (const b of bananas) { const p = project(b[1], b[2]); if (p) things.push({ ...p, draw: () => drawBanana(p) }); }
    for (const [slot, r] of rivals) { const p = project(r.x, r.y); if (p) things.push({ ...p, draw: () => drawKart(p, slot, r.a - me.a) }); }
    things.sort((a, b) => b.z - a.z).forEach(t => t.draw());
    // my kart
    const bob = me.s > 5 && T.surface(me.x, me.y) === 0 ? (now >> 6) % 2 : 0;
    const spin = now < me.spinUntil ? Math.sin(now / 60) * 1.2 : 0;
    drawKartAt(VW / 2 + me.steer * 6, VH - 6 - bob, 2.4, mySlot, me.steer * 0.25 + spin);
    if (now < me.boostUntil) { ctx.fillStyle = (now >> 5) % 2 ? '#ffd23f' : '#ff7b00'; ctx.fillRect(VW / 2 - 14, VH - 8, 6, 4); ctx.fillRect(VW / 2 + 8, VH - 8, 6, 4); }
  }

  function drawTree(p, kind) {
    const w = 22 * p.k, h = 34 * p.k, x = p.sx - w / 2, y = p.sy - h;
    if (w < 1) return;
    if (kind === 'snowpine') {
      ctx.fillStyle = '#5a3a24'; ctx.fillRect(p.sx - w * 0.08, p.sy - h * 0.3, w * 0.16, h * 0.3);
      ctx.fillStyle = '#2e5e48'; ctx.beginPath(); ctx.moveTo(p.sx, y); ctx.lineTo(x, p.sy - h * 0.25); ctx.lineTo(x + w, p.sy - h * 0.25); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(p.sx, y); ctx.lineTo(p.sx - w * 0.22, y + h * 0.28); ctx.lineTo(p.sx + w * 0.22, y + h * 0.28); ctx.fill();
      ctx.fillRect(x + w * 0.1, p.sy - h * 0.3, w * 0.8, h * 0.05);
      return;
    }
    if (kind === 'snowman') {
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(p.sx, p.sy - h * 0.18, w * 0.32, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(p.sx, p.sy - h * 0.48, w * 0.22, 0, 7); ctx.fill();
      ctx.fillStyle = '#1b1430'; ctx.fillRect(p.sx - w * 0.16, p.sy - h * 0.78, w * 0.32, h * 0.12); ctx.fillRect(p.sx - w * 0.24, p.sy - h * 0.67, w * 0.48, h * 0.03);
      ctx.fillStyle = '#ff7b00'; ctx.fillRect(p.sx, p.sy - h * 0.5, w * 0.16, h * 0.04);
      return;
    }
    if (kind === 'cactus') {
      ctx.fillStyle = '#3f8a35';
      ctx.fillRect(p.sx - w * 0.1, y + h * 0.1, w * 0.2, h * 0.9);
      ctx.fillRect(p.sx - w * 0.38, p.sy - h * 0.6, w * 0.12, h * 0.3); ctx.fillRect(p.sx - w * 0.38, p.sy - h * 0.38, w * 0.3, h * 0.08);
      ctx.fillRect(p.sx + w * 0.26, p.sy - h * 0.75, w * 0.12, h * 0.35); ctx.fillRect(p.sx + w * 0.08, p.sy - h * 0.48, w * 0.3, h * 0.08);
      ctx.fillStyle = '#58a845'; ctx.fillRect(p.sx - w * 0.1, y + h * 0.1, w * 0.06, h * 0.9);
      return;
    }
    if (kind === 'rock') {
      ctx.fillStyle = '#8a6a4a'; ctx.beginPath(); ctx.ellipse(p.sx, p.sy - h * 0.15, w * 0.5, h * 0.22, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#a8845e'; ctx.beginPath(); ctx.ellipse(p.sx - w * 0.1, p.sy - h * 0.2, w * 0.25, h * 0.12, 0, Math.PI, 0); ctx.fill();
      return;
    }
    if (kind === 'tower') {
      const tw = w * 0.7, th = h * 1.5, tx = p.sx - tw / 2, ty = p.sy - th;
      ctx.fillStyle = '#5b5866'; ctx.fillRect(tx, ty, tw, th);
      ctx.fillStyle = '#4a4754'; for (let i = 0; i < 3; i++) ctx.fillRect(tx + i * tw * 0.4, ty - th * 0.08, tw * 0.22, th * 0.08);
      ctx.fillStyle = '#ffd23f'; ctx.fillRect(p.sx - tw * 0.1, ty + th * 0.25, tw * 0.2, th * 0.14);
      ctx.fillStyle = '#7b4fd0'; ctx.fillRect(p.sx, ty - th * 0.35, Math.max(1, tw * 0.04), th * 0.28); ctx.fillRect(p.sx, ty - th * 0.35, tw * 0.3, th * 0.1);
      return;
    }
    if (kind === 'lamp') {
      ctx.fillStyle = '#2a2632'; ctx.fillRect(p.sx - w * 0.04, p.sy - h * 0.9, w * 0.08, h * 0.9);
      ctx.fillStyle = 'rgba(255,210,63,.35)'; ctx.beginPath(); ctx.arc(p.sx, p.sy - h * 0.95, w * 0.35, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffd23f'; ctx.fillRect(p.sx - w * 0.1, p.sy - h, w * 0.2, h * 0.12);
      return;
    }
    kind = kind === 'pine' || kind === 1 ? 1 : 0;
    ctx.fillStyle = '#5a3a24'; ctx.fillRect(p.sx - w * 0.08, p.sy - h * 0.35, w * 0.16, h * 0.35);
    ctx.fillStyle = kind ? '#2e6b3c' : '#3f8a35';
    if (kind) { ctx.beginPath(); ctx.moveTo(p.sx, y); ctx.lineTo(x, p.sy - h * 0.3); ctx.lineTo(x + w, p.sy - h * 0.3); ctx.fill(); }
    else { ctx.beginPath(); ctx.ellipse(p.sx, p.sy - h * 0.62, w / 2, h * 0.36, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#58a845'; ctx.beginPath(); ctx.ellipse(p.sx - w * 0.12, p.sy - h * 0.72, w * 0.22, h * 0.16, 0, 0, 7); ctx.fill(); }
  }
  function drawBox(p, now) {
    const s = 9 * p.k, x = p.sx - s / 2, y = p.sy - s - 3 * p.k - Math.sin(now / 200) * 2 * p.k;
    if (s < 1) return;
    ctx.fillStyle = `hsl(${(now / 6) % 360},80%,60%)`; ctx.fillRect(x, y, s, s);
    ctx.strokeStyle = '#1b1430'; ctx.lineWidth = Math.max(1, s / 10); ctx.strokeRect(x, y, s, s);
    ctx.fillStyle = '#fff'; ctx.font = `bold ${Math.max(6, s * 0.8)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('?', p.sx, y + s * 0.82);
  }
  function drawBanana(p) {
    const s = 7 * p.k; if (s < 1) return;
    ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#6b4a00'; ctx.lineWidth = Math.max(1, s / 6);
    ctx.beginPath(); ctx.ellipse(p.sx, p.sy - s * 0.4, s * 0.6, s * 0.35, 0.3, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(p.sx - s * 0.35, p.sy - s * 0.2, s * 0.35, s * 0.2, -0.6, 0, 7); ctx.fill(); ctx.stroke();
  }
  function drawKart(p, slot, rel) { drawKartAt(p.sx, p.sy, p.k * 0.42, slot, 0); }
  function drawKartAt(cx, by, k, slot, tilt) {
    const spr = sprites.get(slot); if (!spr) return;
    const w = spr.width * k, h = spr.height * k;
    if (w < 2) return;
    ctx.save(); ctx.translate(cx, by); ctx.rotate(tilt * 0.15);
    if (roster[slot] && roster[slot].ghost) ctx.globalAlpha = 0.5; // Practice at home: a saved run
    ctx.drawImage(spr, -w / 2, -h, w, h);
    ctx.restore();
    if (slot !== mySlot && k > 0.35 && roster[slot]) {
      ctx.font = `${Math.max(7, Math.min(11, 9 * k))}px sans-serif`; ctx.textAlign = 'center'; ctx.fillStyle = '#1b1430'; ctx.fillRect(cx - 24, by - h - 11, 48, 10);
      ctx.fillStyle = '#fff'; ctx.fillText(roster[slot].name.slice(0, 10), cx, by - h - 3);
    }
  }

  // Kart sprites: a little kart from behind, with the hero's head on top.
  const COLORS = ['#e63946', '#4361ee', '#3ddc84', '#ffd23f', '#c77dff', '#ff7b00', '#2ec4b6', '#ff8fab'];
  function makeSprite(slot, av) {
    const c = document.createElement('canvas'); c.width = 34; c.height = 30;
    const g = c.getContext('2d'), col = COLORS[slot % COLORS.length];
    const body = () => {
      g.fillStyle = '#1b1430'; g.fillRect(2, 20, 8, 9); g.fillRect(24, 20, 8, 9); // wheels
      g.fillStyle = '#1b1430'; g.fillRect(5, 15, 24, 11);
      g.fillStyle = col; g.fillRect(6, 16, 22, 9);
      g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(7, 17, 20, 2);
      g.fillStyle = '#1b1430'; g.fillRect(9, 21, 16, 2); g.fillStyle = '#ffd23f'; g.fillRect(7, 22, 3, 2); g.fillRect(24, 22, 3, 2);
    };
    body();
    sprites.set(slot, c);
    const im = new Image();
    im.onload = () => { g.clearRect(0, 0, 34, 30); g.drawImage(im, 4, -2, 26, 24); body(); };
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(avatarSVG(av || {}));
  }

  // ---------------- driving ----------------
  function step(dt, now) {
    if (!racing || me.fin) { me.s = me.s > 0 ? Math.max(0, me.s - ACCEL * 2 * dt) : Math.min(0, me.s + ACCEL * 2 * dt); hint(''); return; }
    const stopped = me.state === 'gate' || me.state === 'hit' || now < me.waitUntil;
    const surf = T.surface(me.x, me.y);
    let max = surf === 1 ? MAX_ROAD : surf === 2 ? MAX_CURB : MAX_GRASS;
    if (now < me.boostUntil) max = BOOST_SPEED;
    const gas = drive === 'auto' || keys.g;
    if (stopped || now < me.spinUntil) me.s = me.s > 0 ? Math.max(0, me.s - 260 * dt) : Math.min(0, me.s + 260 * dt);
    else if (keys.b) me.s = Math.max(-MAX_REVERSE, me.s - (me.s > 0 ? BRAKE : 60) * dt); // brake, then back up slowly
    else if (gas && me.s < 0) me.s = Math.min(0, me.s + BRAKE * dt);
    else if (gas && me.s < max) me.s = Math.min(max, me.s + (now < me.boostUntil ? 400 : ACCEL) * dt);
    else if (gas) me.s = Math.max(max, me.s - 120 * dt);
    else me.s = me.s > 0 ? Math.max(0, me.s - COAST * dt) : Math.min(0, me.s + COAST * dt); // no pedal: roll to a stop
    if (me.s > max) me.s = Math.max(max, me.s - 120 * dt);
    const steer = (keys.l ? -1 : 0) + (keys.r ? 1 : 0);
    me.steer += (steer - me.steer) * Math.min(1, dt * 10);
    // Backing up turns the other way, like a real car.
    if (!stopped && now >= me.spinUntil) me.a += steer * TURN * dt * Math.min(1, Math.abs(me.s) / 50 + 0.2) * (me.s < -1 ? -1 : 1);
    if (now < me.spinUntil) me.a += dt * 7;
    me.x = Math.max(8, Math.min(WORLD - 8, me.x + Math.cos(me.a) * me.s * dt));
    me.y = Math.max(8, Math.min(WORLD - 8, me.y + Math.sin(me.a) * me.s * dt));
    offTrack(dt, now, surf, stopped);
    // where am I on the track? (laps)
    const idx = T.nearest(me.x, me.y, me.idx);
    if (idx > T.N * 0.4 && idx < T.N * 0.6) me.half = true;
    if (me.half && me.idx > T.N * 0.85 && idx < T.N * 0.15) crossLine(now);
    else if (me.idx < T.N * 0.15 && idx > T.N * 0.85) me.half = false; // backed over the line: no free lap
    me.idx = idx;
    // boost pads
    for (const p of T.pads) if ((p.x - me.x) ** 2 + (p.y - me.y) ** 2 < 13 * 13) me.boostUntil = Math.max(me.boostUntil, now + 900);
    // item boxes
    T.boxes.forEach((b, i) => {
      if ((boxCooldown.get(i) || 0) > now || (b.x - me.x) ** 2 + (b.y - me.y) ** 2 > 8 * 8) return;
      boxCooldown.set(i, now + 6000);
      if (!me.item) { me.item = Math.random() < 0.55 ? 'turbo' : 'banana'; showItem(); flash(me.item === 'turbo' ? '⚡ Got a Turbo! Tap ITEM to use it.' : '🍌 Got a banana peel! Tap ITEM to drop it behind you.'); }
    });
    // banana peels
    if (now >= me.spinUntil && me.state === 'race') for (const b of bananas) {
      if ((b[1] - me.x) ** 2 + (b[2] - me.y) ** 2 > 7 * 7 || (b[3] === mySlot && now - (b[4] || 0) < 1500)) continue;
      bananas = bananas.filter(x => x !== b);
      me.spinUntil = now + 1000; me.state = 'hit'; me.hitKind = 'banana'; askedAt = now;
      toHost({ t: 'khit', id: pid, b: b[0] });
      flash('🍌 You slipped on a banana peel! Answer to get going…');
      break;
    }
    if (me.state === 'hit' && !qToken && now - askedAt > 5000) { askedAt = now; toHost({ t: 'khit', id: pid, b: -1, kind: me.hitKind }); }
    if (me.state === 'gate' && !qToken && now - askedAt > 5000) { askedAt = now; sendLap(); }
  }
  // Off the road: a few seconds on the grass spins you out (lobby setting), and a hint points back
  // to the road. Driving the wrong way round shows a warning.
  function offTrack(dt, now, surf, stopped) {
    if (stopped || me.state !== 'race' || now < me.spinUntil) { offTime = Math.min(offTime, 0); hint(''); return; }
    if (surf === 0 && Math.abs(me.s) > 8) offTime += dt; else if (surf !== 0) offTime = Math.min(0, offTime + dt);
    if (surf === 0 && offTime > 0.35) {
      const [cx, cy] = T.pts[T.nearest(me.x, me.y, me.idx)];
      let rel = Math.atan2(cy - me.y, cx - me.x) - me.a;
      rel = Math.atan2(Math.sin(rel), Math.cos(rel));
      hint(Math.abs(rel) < 0.5 ? '⬆ Road ahead' : Math.abs(rel) > 2.6 ? '⬇ Road behind you' : rel < 0 ? '⬅ Road this way' : 'Road this way ➡');
    } else hint('');
    if (offRule === 'spin' && offTime > OFF_SPIN_AFTER) {
      // Spun out: stop and answer a question to drive on (then you're put back on the road).
      me.spinUntil = now + OFF_SPIN_MS; me.s = 0; offTime = -1.5;
      me.state = 'hit'; me.hitKind = 'spin'; askedAt = now;
      toHost({ t: 'khit', id: pid, b: -1, kind: 'spin' });
      flash('💫 Spun out on the grass! Answer a question to get back on the road.');
    }
    const [dx, dy] = T.dirs[me.idx] || [1, 0];
    if (me.s > 20 && Math.cos(me.a) * dx + Math.sin(me.a) * dy < -0.4) wrongTime += dt; else wrongTime = 0;
    if (wrongTime > WRONG_WAY_AFTER && now - wrongWarnAt > 4000) { wrongWarnAt = now; flash('↩ Wrong way! Turn around.'); }
  }
  let hintShown = '';
  function hint(text) { if (text === hintShown) return; hintShown = text; const h = $r('.kp-hint'); h.textContent = text; h.hidden = !text; }

  function crossLine(now) {
    me.half = false;
    if (me.lap >= laps) { me.fin = true; me.state = 'done'; sentLap = me.lap; toHost({ t: 'klap', id: pid, lap: me.lap }); flash('🏁 FINISH!'); return; }
    me.state = 'gate'; askedAt = now; sentLap = me.lap; sendLap();
    flash('🚦 Quiz gate! Answer to start the next lap.');
  }
  const sendLap = () => toHost({ t: 'klap', id: pid, lap: sentLap });

  function useItem() {
    if (!me.item || !racing || me.fin) return;
    const now = performance.now();
    if (me.item === 'turbo') { me.boostUntil = now + BOOST_MS; flash('⚡ TURBO!'); }
    else { const x = me.x - Math.cos(me.a) * 12, y = me.y - Math.sin(me.a) * 12; toHost({ t: 'kdrop', id: pid, x: Math.round(x), y: Math.round(y) }); bananas.push([-1, x, y, mySlot, now]); flash('🍌 Banana peel dropped!'); }
    me.item = null; showItem();
  }
  function showItem() { $r('.kp-item span').textContent = me.item === 'turbo' ? '⚡' : me.item === 'banana' ? '🍌' : '—'; $r('.kp-use').classList.toggle('ready', !!me.item); }
  let flashT = 0;
  function flash(text) { const m = $r('.kp-msg'); m.textContent = text; m.hidden = false; clearTimeout(flashT); flashT = setTimeout(() => (m.hidden = true), 2600); }

  // rivals move between updates
  function stepRivals(dt) {
    for (const r of rivals.values()) {
      r.x += Math.cos(r.a) * r.s * dt; r.y += Math.sin(r.a) * r.s * dt;
      r.x += (r.tx - r.x) * Math.min(1, dt * 2); r.y += (r.ty - r.y) * Math.min(1, dt * 2);
    }
  }

  function hud(now) {
    $r('.kp-lap').textContent = me.fin ? '🏁 Finished' : `Lap ${Math.min(me.lap, laps)}/${laps}`;
    $r('.kp-pos').textContent = myRank ? `${myRank}${['st', 'nd', 'rd'][myRank - 1] || 'th'}` : '';
    if (endAt) { const left = Math.max(0, endAt - now); $r('.kp-time').textContent = `⏱ ${Math.floor(left / 60000)}:${String(Math.floor((left % 60000) / 1000)).padStart(2, '0')}`; }
  }

  function loop(t) {
    const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
    step(dt, t); stepRivals(dt); render(t); hud(t);
    if (racing && t - lastSend > SEND_MS && mySlot >= 0) {
      lastSend = t;
      toHost({ t: 'kp', id: pid, x: Math.round(me.x * 10) / 10, y: Math.round(me.y * 10) / 10, a: Math.round(me.a * 100) / 100, s: Math.round(me.s), lap: me.lap, i: me.idx });
    }
    raf = running ? requestAnimationFrame(loop) : 0;
  }

  // ---------------- controls ----------------
  const hold = (sel, key) => {
    const b = $r(sel);
    b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); keys[key] = true; b.classList.add('held'); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => b.addEventListener(ev, () => { keys[key] = false; b.classList.remove('held'); }));
    b.addEventListener('contextmenu', e => e.preventDefault());
  };
  hold('.kp-left', 'l'); hold('.kp-right', 'r'); hold('.kp-gas', 'g'); hold('.kp-brake', 'b');
  $r('.kp-use').addEventListener('pointerdown', e => { e.preventDefault(); useItem(); });
  $r('.kp-item').addEventListener('pointerdown', e => { e.preventDefault(); useItem(); });
  addEventListener('keydown', e => {
    if (!running || e.target.matches('input, textarea')) return;
    if (e.key === 'ArrowLeft' || e.key === 'a') { keys.l = true; e.preventDefault(); }
    else if (e.key === 'ArrowRight' || e.key === 'd') { keys.r = true; e.preventDefault(); }
    else if (e.key === 'ArrowUp' || e.key === 'w') { keys.g = true; e.preventDefault(); }
    else if (e.key === 'ArrowDown' || e.key === 's') { keys.b = true; e.preventDefault(); }
    else if (e.key === ' ' || e.key === 'e') { e.preventDefault(); useItem(); }
  });
  addEventListener('keyup', e => {
    if (e.key === 'ArrowLeft' || e.key === 'a') keys.l = false; if (e.key === 'ArrowRight' || e.key === 'd') keys.r = false;
    if (e.key === 'ArrowUp' || e.key === 'w') keys.g = false; if (e.key === 'ArrowDown' || e.key === 's') keys.b = false;
  });
  $r('.kp-choices').addEventListener('click', e => {
    const b = e.target.closest('.choice'); if (!b || !qToken) return;
    toHost({ t: 'mans', id: pid, k: qToken, c: +b.dataset.c });
    root.querySelectorAll('.kp-choices .choice').forEach(x => (x.disabled = true)); b.classList.add('picked');
  });

  function place() {
    if (mySlot < 0) return;
    const g = T.gridSpot(mySlot);
    Object.assign(me, { x: g.x, y: g.y, a: g.a, s: 0, lap: 1, idx: T.nearest(g.x, g.y), half: false, fin: false, state: 'grid', item: null, boostUntil: 0, spinUntil: 0, waitUntil: 0 });
    showItem(); offTime = 0; wrongTime = 0; hint('');
  }
  function setDrive(d) { drive = d === 'auto' ? 'auto' : 'pedals'; root.querySelector('.kp-view').classList.toggle('auto', drive === 'auto'); }
  setDrive(drive);

  return {
    // state from the projector (phase intro/play)
    state(s) {
      if (s.track && useTrack(s.track)) place();
      laps = s.laps || laps;
      if (s.drive) setDrive(s.drive);
      if (s.off) offRule = s.off === 'slow' ? 'slow' : 'spin';
      if (s.left !== undefined) endAt = performance.now() + s.left;
      if (s.phase === 'play' && !racing) { racing = true; if (me.state === 'grid') me.state = 'race'; flash('GO! 🏁'); }
      if (s.phase === 'intro') { racing = false; }
      if (!running) { running = true; raf = requestAnimationFrame(loop); }
    },
    onMsg(m) {
      if (m.t === 'kr') {
        roster = Array.isArray(m.r) ? m.r.map(e => ({ tag: e[0], name: String(e[1] || ''), av: e[2], ghost: e[3] === 'ghost' })) : [];
        if (m.laps) laps = m.laps;
        if (m.track && useTrack(m.track)) place();
        const tag = heroTag(getCode(), pid), slot = roster.findIndex(r => r.tag === tag);
        if (slot !== mySlot || ver !== m.v) { roster.forEach((r, i) => makeSprite(i, r.av)); }
        if (slot !== mySlot) { mySlot = slot; place(); }
        ver = m.v;
      } else if (m.t === 'ks') {
        if (m.v !== ver) { toHost({ t: 'kneed', id: pid }); return; }
        bananas = (m.b || []).map(b => [b[0], b[1], b[2], b[3], 0]);
        const seen = new Set();
        for (const e of m.p || []) {
          const [slot, x, y, a, s, , rank] = e;
          if (slot === mySlot) { myRank = rank || 0; continue; }
          seen.add(slot);
          const r = rivals.get(slot) || { x, y };
          if (Math.hypot(r.x - x, r.y - y) > 60) { r.x = x; r.y = y; }
          Object.assign(r, { tx: x, ty: y, a, s: s || 0 });
          rivals.set(slot, r);
        }
        for (const k of [...rivals.keys()]) if (!seen.has(k)) rivals.delete(k);
      } else if (m.t === 'mq') {
        qToken = m.k;
        const q = $r('.kp-q'); q.hidden = false;
        $r('.kp-kind').textContent = m.kind === 'banana' ? '🍌 Banana slip! Answer to drive on' : m.kind === 'spin' ? '💫 Spun out! Answer to get back on the road' : `🚦 Quiz gate: lap ${Math.min(sentLap + 1, laps)} of ${laps}`;
        $r('.kp-prompt').textContent = m.q.prompt;
        $r('.kp-choices').innerHTML = m.q.choices.map((c, i) => `<button class="choice ${choiceStyle[i].cls}" data-c="${i}"><span class="ico">${choiceStyle[i].icon}</span><span>${esc(c)}</span></button>`).join('');
      } else if (m.t === 'kmsg') {
        if (!me.fin) flash(String(m.line || '').slice(0, 120));
      } else if (m.t === 'mres') {
        qToken = null; $r('.kp-q').hidden = true;
        const now = performance.now();
        if (m.lap) me.lap = m.lap;
        if (me.state === 'hit' && me.hitKind === 'spin') { // back onto the road, facing the right way
          const i = T.nearest(me.x, me.y, me.idx), [px, py] = T.pts[i], [dx, dy] = T.dirs[i];
          Object.assign(me, { x: px, y: py, a: Math.atan2(dy, dx), s: 0, idx: i });
        }
        me.state = me.fin ? 'done' : 'race';
        if (m.ok) { if (m.boost) me.boostUntil = now + BOOST_MS; }
        else me.waitUntil = now + (m.wait || 3000);
        flash(m.line || '');
      }
    },
    reset() { racing = false; rivals.clear(); bananas = []; qToken = null; me.fin = false; myRank = 0; place(); $r('.kp-q').hidden = true; },
    stop() { running = false; racing = false; },
    debug: { me, T, keys, step, get bananas() { return bananas; } }, // for automated tests (?debug)
  };
}
