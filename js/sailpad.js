// Treasure Sail on the iPad: sail your own boat across a 3D sea (the flat sea drawn in perspective,
// row by row, like Kart Rally). Sail up to an island to dig for its treasure: answer the question
// right to get the gold. The wind matters: sailing across it is fastest, straight into it is slow.
//
// Messages are kept low: the questions arrive ONCE (sq) and each iPad checks its own answers.
// Each iPad reports its boat and gold about once a second (sp); the projector sends one update
// every 1.5 seconds with everyone's boats (ss).
import { buildSea, windFactor, SEA } from './seaworld.js';
import { heroTag } from './terview.js';

const VW = 320, VH = 200, HORIZON = 74, CAM_H = 20, FOCAL = 160, CAM_BACK = 34;
const MAX = 70, TURN = 1.6, DOCK = 16, REFILL_MS = 60000, LOCK_MS = 15000, BOTTLE_MS = 40000, SEND_MS = 1200;
export const SAIL_COLORS = ['#e63946', '#4361ee', '#3ddc84', '#ffd23f', '#c77dff', '#ff7b00', '#2ec4b6', '#ff8fab'];

export function createSailPad({ root, getCode, pid, avatarSVG, toHost, choiceStyle, esc }) {
  root.innerHTML = `
    <div class="kp-view sl-view">
      <canvas width="${VW}" height="${VH}"></canvas>
      <div class="kp-hud"><span class="sl-gold">💰 0</span><span class="sl-rank"></span><span class="kp-time"></span></div>
      <div class="kp-msg" hidden></div>
      <div class="kp-q" hidden><div class="kp-kind"></div><div class="kp-prompt"></div><div class="kp-choices p-choices"></div></div>
      <button class="kp-btn kp-left" aria-label="Steer left">◀</button>
      <button class="kp-btn kp-right" aria-label="Steer right">▶</button>
      <button class="kp-btn sl-anchor" aria-label="Drop anchor (slow down)">⚓</button>
    </div>`;
  const cv = root.querySelector('canvas'), ctx = cv.getContext('2d');
  const img = ctx.createImageData(VW, VH), buf = new Uint32Array(img.data.buffer);
  const $r = s => root.querySelector(s);

  // ---------------- state ----------------
  let W = null, seed = 0, wind = -Math.PI / 2, windShown = wind;
  const me = { x: 512, y: 940, a: -Math.PI / 2, s: 0 };
  let gold = 0, qs = [], ver = null, order = [], open = null, pending = [], correct = 0, answered = 0;
  let racing = false, running = false, raf = 0, last = 0, endAt = 0, rank = 0, of = 0, lastSend = 0, askedAt = 0, placed = false;
  const looted = new Map(), locked = new Map(), taken = new Map(), keys = { l: false, r: false, anchor: false };
  let others = [], myColor = 0, heroImg = null, myAv = null;
  const seedOf = code => [...String(code)].reduce((a, c) => a + c.charCodeAt(0), 0) % 11;

  function rgb(r, g, b) { return (255 << 24 | (b & 255) << 16 | (g & 255) << 8 | (r & 255)) >>> 0; }
  // moving water: small tiles that drift over time
  const tile = (base, hi) => { const t = new Uint32Array(64 * 64); for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const w = Math.sin((x + y * 0.5) / 5) + Math.sin((x * 0.4 - y) / 7); t[y * 64 + x] = w > 1.35 ? hi : base; } return t; };
  const DEEP = tile(rgb(35, 102, 176), rgb(80, 150, 215)), SHALLOW = tile(rgb(61, 154, 209), rgb(130, 200, 235));
  const sky = []; for (let y = 0; y < HORIZON; y++) { const t = y / HORIZON; sky.push(rgb(110 + 90 * t, 180 + 50 * t, 250)); }

  function useSea(s) {
    if (W && seed === s) return;
    seed = s; W = buildSea(s); looted.clear(); locked.clear(); taken.clear(); placed = false;
  }
  function place(slot) {
    if (!W || placed) return;
    const p = W.startSpot(slot < 0 ? 0 : slot); Object.assign(me, { x: p.x, y: p.y, a: p.a, s: 0 }); placed = true;
  }

  let flashT = 0;
  function flash(t, ms = 2200) { const m = $r('.kp-msg'); m.textContent = t; m.hidden = false; clearTimeout(flashT); flashT = setTimeout(() => (m.hidden = true), ms); }

  // ---------------- drawing ----------------
  function render(now) {
    const dirx = Math.cos(me.a), diry = Math.sin(me.a), rx = -diry, ry = dirx;
    const camx = me.x - dirx * CAM_BACK, camy = me.y - diry * CAM_BACK;
    for (let y = 0; y < HORIZON; y++) buf.fill(sky[y], y * VW, y * VW + VW);
    // a faint line of far-away hills on the horizon
    for (let x = 0; x < VW; x++) {
      const ang = me.a + Math.atan((x - VW / 2) / FOCAL), h = Math.max(0, 4 * Math.sin(ang * 3) + 3 * Math.sin(ang * 7 + 1));
      for (let y = HORIZON - Math.round(h); y < HORIZON; y++) buf[y * VW + x] = rgb(96, 140, 150);
    }
    const off = (now / 90) | 0, tex = W ? W.tex : null, mask = W ? W.mask : null;
    for (let y = HORIZON; y < VH; y++) {
      const dist = (CAM_H * FOCAL) / (y - HORIZON + 0.5), step = dist / FOCAL;
      let wx = camx + dirx * dist - rx * (VW / 2) * step, wy = camy + diry * dist - ry * (VW / 2) * step;
      const sx = rx * step, sy = ry * step, row = y * VW;
      for (let x = 0; x < VW; x++) {
        const xi = wx | 0, yi = wy | 0, t = ((yi + off) & 63) * 64 + ((xi + (off >> 1)) & 63);
        if (tex && xi >= 0 && yi >= 0 && xi < SEA && yi < SEA) { const k = yi * SEA + xi, m = mask[k]; buf[row + x] = m === 0 ? DEEP[t] : m === 1 ? SHALLOW[t] : tex[k]; }
        else buf[row + x] = DEEP[t];
        wx += sx; wy += sy;
      }
    }
    ctx.putImageData(img, 0, 0);
    if (!W) return;
    // things standing up, far to near
    const things = [];
    const project = (x, y) => { const px = x - camx, py = y - camy, z = px * dirx + py * diry; if (z < 6 || z > 520) return null; const lx = px * rx + py * ry; return { z, sx: VW / 2 + (lx * FOCAL) / z, sy: HORIZON + (CAM_H * FOCAL) / z, k: FOCAL / z }; };
    for (const o of W.islands) {
      for (const p of o.palms) { const q = project(p.x, p.y); if (q) things.push({ ...q, draw: () => palm(q) }); }
      const q = project(o.chest.x, o.chest.y); if (q) things.push({ ...q, draw: () => chest(q, o, now) });
    }
    for (const b of W.bottles) { if ((taken.get(b.id) || 0) > now) continue; const q = project(b.x, b.y); if (q) things.push({ ...q, draw: () => bottle(q, now) }); }
    for (const o of others) { const q = project(o.dx, o.dy); if (q) things.push({ ...q, draw: () => boat(q.sx, q.sy, q.k * 0.5, SAIL_COLORS[o.c % 8], o.a - me.a, null) }); }
    things.sort((a, b) => b.z - a.z).forEach(t => t.draw());
    // my boat
    const bob = Math.sin(now / 300) * 1.5;
    boat(VW / 2, VH - 4 + bob, 2.2, SAIL_COLORS[myColor % 8], 0, heroImg);
    compass(now);
  }
  function palm(p) {
    const h = 30 * p.k, w = 20 * p.k; if (w < 1) return;
    ctx.fillStyle = '#7a4d22'; ctx.fillRect(p.sx - w * 0.06, p.sy - h, w * 0.12, h);
    ctx.fillStyle = '#3f8a35';
    for (const a of [-2.6, -1.9, -1.2, -0.5, 0.2]) { ctx.beginPath(); ctx.ellipse(p.sx + Math.cos(a) * w * 0.32, p.sy - h + Math.sin(a) * w * 0.12 + w * 0.08, w * 0.34, w * 0.09, a + Math.PI / 2 * 0, 0, 7); ctx.fill(); }
  }
  function chest(p, o, now) {
    const s = 9 * p.k; if (s < 1) return;
    const full = (looted.get(o.id) || 0) <= now - REFILL_MS || !looted.has(o.id), lock = (locked.get(o.id) || 0) > now;
    const x = p.sx - s / 2, y = p.sy - s * 0.8;
    ctx.fillStyle = '#8b5a2b'; ctx.fillRect(x, y, s, s * 0.8);
    ctx.fillStyle = '#5c3a1a'; ctx.fillRect(x, y + s * 0.3, s, s * 0.08);
    ctx.fillStyle = full ? '#ffd23f' : '#6b6b6b'; ctx.fillRect(p.sx - s * 0.08, y + s * 0.25, s * 0.16, s * 0.2);
    if (full && !lock) {
      ctx.fillStyle = '#ffd23f'; ctx.fillRect(x + s * 0.1, y - s * 0.18, s * 0.8, s * 0.2);
      if (s > 5) { ctx.font = `bold ${Math.max(7, Math.min(13, s * 0.6))}px sans-serif`; ctx.textAlign = 'center'; ctx.fillStyle = '#1b1430'; const t = `💰${o.val}`; const tw = ctx.measureText(t).width + 4; ctx.fillRect(p.sx - tw / 2, y - s * 0.3 - 12, tw, 11); ctx.fillStyle = '#ffd23f'; ctx.fillText(t, p.sx, y - s * 0.3 - 3); }
    } else if (lock && s > 5) { ctx.font = `${Math.max(8, s * 0.7)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('🦜', p.sx, y - s * 0.2); }
  }
  function bottle(p, now) {
    const s = 5 * p.k; if (s < 1) return;
    const y = p.sy - s * 0.4 + Math.sin(now / 250 + p.sx) * s * 0.15;
    ctx.fillStyle = '#3ddc84'; ctx.fillRect(p.sx - s * 0.3, y - s, s * 0.6, s);
    ctx.fillStyle = '#e9e4c9'; ctx.fillRect(p.sx - s * 0.15, y - s * 1.3, s * 0.3, s * 0.3);
  }
  // a little sailboat seen from behind; `rel` turns the sail with the boat's heading
  function boat(cx, by, k, color, rel, face) {
    const w = 26 * k; if (w < 3) return;
    ctx.save(); ctx.translate(cx, by);
    const sail = Math.sin(rel || 0) * 0.5 + Math.sin(wind - me.a) * 0.25;
    ctx.fillStyle = '#7a4d22'; ctx.beginPath(); ctx.moveTo(-w / 2, -w * 0.32); ctx.lineTo(w / 2, -w * 0.32); ctx.lineTo(w * 0.36, 0); ctx.lineTo(-w * 0.36, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#5c3a1a'; ctx.fillRect(-w / 2, -w * 0.34, w, w * 0.06);
    if (face && face.complete) ctx.drawImage(face, -w * 0.2, -w * 0.62, w * 0.4, w * 0.37);
    ctx.fillStyle = '#3b2412'; ctx.fillRect(-w * 0.03, -w * 1.25, w * 0.06, w * 0.95);
    ctx.fillStyle = '#f4f1de'; ctx.beginPath(); ctx.moveTo(0, -w * 1.22); ctx.quadraticCurveTo(w * (0.25 + sail), -w * 0.8, 0, -w * 0.42); ctx.lineTo(w * 0.05, -w * 0.42); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, -w * 1.22); ctx.quadraticCurveTo(-w * (0.25 - sail), -w * 0.8, 0, -w * 0.42); ctx.closePath(); ctx.fill();
    ctx.fillStyle = color; ctx.fillRect(-w * 0.02, -w * 1.32, w * 0.22, w * 0.1);
    ctx.restore();
  }
  // wind arrow (top middle): which way the wind blows compared with your boat
  function compass() {
    const cx = VW / 2, cy = 30, f = windFactor(me.a, windShown);
    ctx.fillStyle = 'rgba(27,20,48,.7)'; ctx.fillRect(cx - 40, 14, 80, 32);
    ctx.save(); ctx.translate(cx - 22, cy); ctx.rotate(windShown - me.a + Math.PI); // the arrow is drawn pointing down; forward is up
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(0, 11); ctx.lineTo(-6, -1); ctx.lineTo(-2, -1); ctx.lineTo(-2, -10); ctx.lineTo(2, -10); ctx.lineTo(2, -1); ctx.lineTo(6, -1); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.font = '9px sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.fillText('WIND', cx - 8, 26);
    ctx.fillStyle = f > 0.85 ? '#3ddc84' : f > 0.5 ? '#ffd23f' : '#ff5d73'; ctx.fillText(f > 0.85 ? 'Fast ⛵' : f > 0.5 ? 'OK' : 'Slow!', cx - 8, 39);
  }

  // ---------------- sailing ----------------
  function step(dt, now) {
    let d = ((wind - windShown) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI;
    windShown += d * Math.min(1, dt * 1.5);
    if (!W || !racing || open) { me.s *= Math.max(0, 1 - dt * 3); return; }
    const steer = (keys.r ? 1 : 0) - (keys.l ? 1 : 0);
    me.a += steer * TURN * dt * (0.55 + 0.45 * Math.min(1, me.s / 40));
    const target = keys.anchor ? 0 : MAX * windFactor(me.a, wind);
    me.s += (target - me.s) * Math.min(1, dt * (target < me.s ? 2.5 : 0.8));
    const nx = me.x + Math.cos(me.a) * me.s * dt, ny = me.y + Math.sin(me.a) * me.s * dt;
    if (W.land(nx, ny)) { me.s = 0; } else { me.x = nx; me.y = ny; }
    // reached an island with treasure?
    for (const o of W.islands) {
      if (Math.hypot(me.x - o.x, me.y - o.y) - o.r > DOCK) continue;
      if ((looted.has(o.id) && looted.get(o.id) > now - REFILL_MS) || (locked.get(o.id) || 0) > now) continue;
      ask(o); break;
    }
    for (const b of W.bottles) {
      if ((taken.get(b.id) || 0) > now || Math.hypot(me.x - b.x, me.y - b.y) > 12) continue;
      taken.set(b.id, now + BOTTLE_MS); gold += 10; flash('🍾 A message in a bottle: +10 gold!', 1400);
    }
    if (now - lastSend > SEND_MS) send(now);
  }
  function send(now) {
    lastSend = now;
    toHost({ t: 'sp', id: pid, x: Math.round(me.x), y: Math.round(me.y), a: Math.round(me.a * 100) / 100, g: gold, c: correct, n: answered, r: pending.splice(0, 40) });
  }

  function ask(o) {
    if (!qs.length) return;
    if (!order.length) { order = qs.map((_, i) => i); for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } }
    const qi = order.pop(), [prompt, choices] = qs[qi];
    open = { o, qi };
    keys.l = keys.r = false;
    $r('.kp-kind').textContent = `🏝️ TREASURE ISLAND · answer right to dig up 💰 ${o.val} gold`;
    $r('.kp-prompt').textContent = prompt;
    $r('.kp-choices').innerHTML = choices.map((c, i) => `<button class="choice ${choiceStyle[i].cls}" data-c="${i}"><span class="ico">${choiceStyle[i].icon}</span><span>${esc(c)}</span></button>`).join('');
    $r('.kp-q').hidden = false;
  }
  $r('.kp-choices').addEventListener('click', e => {
    const b = e.target.closest('.choice'); if (!b || !open) return;
    const { o, qi } = open, q = qs[qi], now = performance.now();
    const right = ((q[2] - 3 - qi * 7 - seedOf(getCode())) % 11 + 11) % 11, ok = +b.dataset.c === right;
    answered++; pending.push([qi, ok ? 1 : 0]);
    open = null; $r('.kp-q').hidden = true;
    if (ok) { correct++; gold += o.val; looted.set(o.id, now); flash(`💰 Treasure! +${o.val} gold. New treasure washes up here in a minute.`); }
    else {
      locked.set(o.id, now + LOCK_MS);
      flash(`✗ It was ${choiceStyle[right].icon} ${q[1][right]}. A parrot chases you off! Try again in 15 seconds.`, 3200);
    }
    // push away from the island so you don't get stuck on the beach
    const a = Math.atan2(me.y - o.y, me.x - o.x); me.a = a;
    send(now);
  });

  function hud(now) {
    $r('.sl-gold').textContent = `💰 ${gold}`;
    $r('.sl-rank').textContent = rank ? `${rank}${['st', 'nd', 'rd'][rank - 1] || 'th'} of ${of}` : '';
    if (endAt) { const left = Math.max(0, endAt - now); $r('.kp-time').textContent = `⏱ ${Math.floor(left / 60000)}:${String(Math.floor((left % 60000) / 1000)).padStart(2, '0')}`; }
  }
  function loop(t) {
    const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
    step(dt, t);
    for (const o of others) { o.dx += (o.x - o.dx) * Math.min(1, dt * 1.5); o.dy += (o.y - o.dy) * Math.min(1, dt * 1.5); }
    render(t); hud(t);
    if (!qs.length && t - askedAt > 3000) { askedAt = t; toHost({ t: 'sneed', id: pid }); }
    raf = running ? requestAnimationFrame(loop) : 0;
  }

  // ---------------- controls ----------------
  for (const [sel, k] of [['.kp-left', 'l'], ['.kp-right', 'r'], ['.sl-anchor', 'anchor']]) {
    const b = $r(sel);
    b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); keys[k] = true; b.classList.add('held'); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => b.addEventListener(ev, () => { keys[k] = false; b.classList.remove('held'); }));
    b.addEventListener('contextmenu', e => e.preventDefault());
  }
  const KEYS = { ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r', ArrowDown: 'anchor', s: 'anchor', ' ': 'anchor' };
  addEventListener('keydown', e => { if (running && KEYS[e.key] && !e.target.matches('input, textarea')) { e.preventDefault(); keys[KEYS[e.key]] = true; } });
  addEventListener('keyup', e => { if (KEYS[e.key]) keys[KEYS[e.key]] = false; });

  return {
    state(s, av) {
      if (av && av !== myAv) { myAv = av; heroImg = new Image(); heroImg.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(avatarSVG(av)); }
      if (s.sea) useSea(s.sea);
      if (typeof s.wind === 'number') { if (racing && Math.abs(s.wind - wind) > 0.3) flash('🌬️ The wind changed direction!', 1800); wind = s.wind; }
      if (s.slot !== undefined) place(s.slot);
      if (s.left !== undefined) endAt = performance.now() + s.left;
      if (s.phase === 'play' && !racing) { racing = true; flash('⛵ Set sail! Find islands with 💰 treasure.'); }
      if (s.phase === 'intro') racing = false;
      if (!running) { running = true; raf = requestAnimationFrame(loop); }
    },
    onMsg(m) {
      if (m.t === 'sq' && Array.isArray(m.qs)) {
        if (m.v === ver) return;
        ver = m.v; qs = m.qs.filter(q => Array.isArray(q) && Array.isArray(q[1]) && q[1].length >= 2);
        // optional order to ask in (Practice at home sends the weakest cards first)
        order = Array.isArray(m.seq) ? m.seq.filter(i => Number.isInteger(i) && i >= 0 && i < qs.length).reverse() : [];
      } else if (m.t === 'ss' && Array.isArray(m.p)) {
        const tag = heroTag(getCode(), pid), byTag = new Map(others.map(o => [o.tag, o]));
        const mine = m.p.findIndex(e => e[0] === tag);
        if (mine >= 0) { rank = mine + 1; myColor = m.p[mine][4] || 0; if (!placed && W) place(m.p[mine][5] || 0); }
        of = m.p.length;
        others = m.p.filter(e => e[0] !== tag).map(e => { const o = byTag.get(e[0]); return o ? Object.assign(o, { x: e[1], y: e[2], a: e[3], c: e[4] }) : { tag: e[0], x: e[1], y: e[2], a: e[3], c: e[4], dx: e[1], dy: e[2] }; });
      }
    },
    reset() { racing = false; gold = 0; correct = 0; answered = 0; pending = []; open = null; others = []; rank = 0; placed = false; looted.clear(); locked.clear(); taken.clear(); $r('.kp-q').hidden = true; },
    stop() { if (running) send(performance.now()); running = false; racing = false; },
    debug: { me, keys, get gold() { return gold; }, get W() { return W; }, get open() { return open; }, get wind() { return wind; }, get qs() { return qs; } },
  };
}
