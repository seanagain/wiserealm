// Sky Glider on the iPad: fly a hang glider over fields and a river. Each question shows up as
// coloured rings ahead, one ring per answer. Fly through the right ring: right answers lift you
// up on a warm updraft, wrong ones (or missing every ring) make you sink. Highest flyer wins.
//
// Messages are the same idea as Quiz Runner: the questions arrive ONCE (gq), each iPad checks its
// own answers and reports its height every few seconds (gp), and the projector sends the
// standings every 2 seconds (gs).
import { heroTag } from './terview.js';

const VW = 320, VH = 200, F = 160, CAM_UP = 0.7, CAM_BACK = 4.5, FWD = 10, RING_R = 1.15;
const RING_COLORS = ['#8e5bf0', '#16a394', '#f0862a', '#e2436f'];
const GAP_SECONDS = { calm: 6.5, normal: 5.5, fast: 4.5 };
const REPORT_MS = 2500, START_H = 100, DRIFT = 0.8;
const LAYOUT = {
  2: [[-1.8, 0], [1.8, 0]],
  3: [[-2.7, 0], [0, 0.9], [2.7, 0]],
  4: [[-1.8, 1.3], [1.8, 1.3], [-1.8, -1.3], [1.8, -1.3]],
};

export function createGliderPad({ root, getCode, pid, avatarSVG, toHost, choiceStyle, esc }) {
  root.innerHTML = `
    <div class="kp-view gl-view">
      <canvas width="${VW}" height="${VH}"></canvas>
      <div class="rn-q"><div class="rn-prompt">Get ready…</div><div class="rn-choices"></div></div>
      <div class="gl-meter"><div class="gl-fill"></div></div>
      <div class="rn-hud"><span class="gl-h">100 m</span><span class="rn-rank"></span><span class="rn-time"></span></div>
      <div class="rn-msg" hidden></div>
      <div class="gl-pad">
        <button class="kp-btn gl-u" data-d="u" aria-label="Fly up">▲</button>
        <button class="kp-btn gl-l" data-d="l" aria-label="Fly left">◀</button>
        <button class="kp-btn gl-r" data-d="r" aria-label="Fly right">▶</button>
        <button class="kp-btn gl-d" data-d="d" aria-label="Fly down">▼</button>
      </div>
    </div>`;
  const cv = root.querySelector('canvas'), ctx = cv.getContext('2d');
  const $r = s => root.querySelector(s);

  // ---------------- state ----------------
  let qs = [], ver = null, order = [], qi = -1, running = false, racing = false, raf = 0, last = 0;
  let dist = 0, gx = 0, gy = 0, vx = 0, vy = 0, h = START_H, best = START_H, streak = 0, liftUntil = 0, sinkUntil = 0;
  let ringZ = 40, ringC = [0, 0], correct = 0, answered = 0, pending = [], lastReport = 0, endAt = 0, rank = 0, of = 0, askedAt = 0;
  let gap = GAP_SECONDS.normal, stars = [], clouds = [], heroImg = null, myAv = null, bank = 0;
  const held = { u: false, d: false, l: false, r: false };
  let drag = null; // touch-and-drag steering on the picture
  const seedOf = code => [...String(code)].reduce((a, c) => a + c.charCodeAt(0), 0) % 11;
  const nChoices = () => (qs[qi] ? Math.min(4, qs[qi][1].length) : 4);
  const ringPos = i => { const L = LAYOUT[nChoices()] || LAYOUT[4], o = L[i] || [0, 0]; return [ringC[0] + o[0], ringC[1] + o[1]]; };
  for (let i = 0; i < 14; i++) clouds.push({ x: (Math.random() - 0.5) * 60, y: 3 + Math.random() * 6, z: Math.random() * 150, w: 3 + Math.random() * 4 });

  function nextQuestion() {
    if (!qs.length) return;
    if (!order.length) { order = qs.map((_, i) => i); for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } }
    qi = order.pop();
    const [prompt, choices] = qs[qi];
    $r('.rn-prompt').textContent = prompt;
    $r('.rn-choices').innerHTML = choices.slice(0, 4).map((c, i) => `<span class="rn-ch ${choiceStyle[i].cls}"><b>${choiceStyle[i].icon}</b>${esc(c)}</span>`).join('');
    ringZ = dist + FWD * gap;
    // the next set of rings is near where you are, so it's always reachable
    ringC = [Math.max(-4, Math.min(4, gx + (Math.random() - 0.5) * 3)), Math.max(-1.5, Math.min(1.5, gy + (Math.random() - 0.5) * 1.6))];
    stars = [];
    for (let z = dist + 12; z < ringZ - 10; z += 9 + Math.random() * 8) stars.push({ z, x: ringC[0] + (Math.random() - 0.5) * 6, y: ringC[1] + (Math.random() - 0.5) * 3 });
  }

  function passRings(now) {
    const q = qs[qi]; if (!q) return;
    const right = ((q[2] - 3 - qi * 7 - seedOf(getCode())) % 11 + 11) % 11;
    let pick = -1, bd = Infinity;
    for (let i = 0; i < nChoices(); i++) { const [x, y] = ringPos(i), d = Math.hypot(gx - x, gy - y); if (d < bd) { bd = d; pick = i; } }
    if (bd > RING_R * 1.2) pick = -1;
    const ok = pick === right;
    answered++; pending.push([qi, ok ? 1 : 0]);
    if (ok) {
      correct++; streak++; const up = 25 + Math.min(streak - 1, 6) * 5; h += up; liftUntil = now + 1400;
      flash(`✓ Updraft! +${up} m${streak >= 3 ? ` · ${streak} in a row!` : ''}`, true);
    } else {
      streak = 0; h = Math.max(0, h - 20); sinkUntil = now + 1200;
      flash(pick < 0 ? `✗ You missed the rings! It was ${choiceStyle[right].icon} ${q[1][right]}` : `✗ It was ${choiceStyle[right].icon} ${q[1][right]}`, false);
    }
    best = Math.max(best, h);
    nextQuestion();
  }

  let flashT = 0;
  function flash(text, good) { const m = $r('.rn-msg'); m.textContent = text; m.className = 'rn-msg ' + (good ? 'good' : 'bad'); m.hidden = false; clearTimeout(flashT); flashT = setTimeout(() => (m.hidden = true), 1700); }

  // ---------------- drawing ----------------
  // camera: a little behind and above the glider
  const camY = () => gy + CAM_UP, ground = () => -(3 + h / 18);
  function project(x, y, wz) {
    const z = wz - (dist - CAM_BACK); if (z < 0.6 || z > 170) return null;
    const k = F / z; return { z, k, sx: VW / 2 + (x - gx) * k, sy: VH / 2 - (y - camY()) * k };
  }
  function render(now) {
    const hor = VH / 2; // looking straight ahead: the horizon is the middle of the picture
    const g = ctx.createLinearGradient(0, 0, 0, hor);
    g.addColorStop(0, '#4d8fe8'); g.addColorStop(1, '#bfe0ff');
    ctx.fillStyle = g; ctx.fillRect(0, 0, VW, hor);
    // far hills
    ctx.fillStyle = '#7d93b8';
    for (let x = 0; x < VW; x += 4) { const s = 8 + 5 * Math.sin((x + gx * 4) / 31) + 3 * Math.sin((x + gx * 4) / 11); ctx.fillRect(x, hor - s, 4, s); }
    // the ground far below, row by row: fields and a winding river
    const camH = camY() - ground();
    for (let y = Math.floor(hor) + 1; y < VH; y++) {
      const z = (camH * F) / (y - hor), wz = dist - CAM_BACK + z, per = z / F;
      ctx.fillStyle = Math.floor(wz / 7) % 2 ? '#62a84b' : '#579d42'; ctx.fillRect(0, y, VW, 1);
      // a field strip
      const fx = 6 + 10 * Math.sin(wz / 53);
      const fsx = VW / 2 + (fx - gx) / per;
      ctx.fillStyle = Math.floor(wz / 7) % 2 ? '#d9c36a' : '#cdb75e'; ctx.fillRect(fsx, y, 8 / per, 1);
      const rx = 9 * Math.sin(wz / 41) - 4, rsx = VW / 2 + (rx - gx) / per, rw = 2.6 / per;
      ctx.fillStyle = Math.floor(wz / 3) % 2 ? '#3f8fd6' : '#4a9ae0'; ctx.fillRect(rsx - rw / 2, y, rw, 1);
      ctx.fillStyle = '#e6d9a8'; ctx.fillRect(rsx - rw / 2 - 0.4 / per, y, 0.4 / per, 1); ctx.fillRect(rsx + rw / 2, y, 0.4 / per, 1);
    }
    // things in the air, far to near
    const things = [];
    for (const c of clouds) { const p = project(c.x, c.y + camY(), c.z); if (p) things.push({ ...p, draw: () => cloud(p, c.w) }); }
    for (const s of stars) { const p = project(s.x, s.y, s.z); if (p) things.push({ ...p, draw: () => star(p, now) }); }
    if (qs[qi]) for (let i = 0; i < nChoices(); i++) { const [x, y] = ringPos(i), p = project(x, y, ringZ); if (p) things.push({ ...p, z: p.z + i * 0.001, draw: () => ring(p, i) }); }
    things.sort((a, b) => b.z - a.z).forEach(t => t.draw());
    // my glider
    const gp = project(gx, gy, dist); if (gp) glider(gp, now);
    if (now < liftUntil) { ctx.fillStyle = 'rgba(255,210,63,.18)'; ctx.fillRect(0, 0, VW, VH); }
    if (now < sinkUntil) { ctx.fillStyle = 'rgba(40,40,80,.18)'; ctx.fillRect(0, 0, VW, VH); }
  }
  function cloud(p, w) {
    const s = w * p.k; if (s < 2) return;
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    ctx.beginPath(); ctx.ellipse(p.sx, p.sy, s / 2, s / 5, 0, 0, 7); ctx.ellipse(p.sx - s / 4, p.sy - s / 8, s / 4, s / 6, 0, 0, 7); ctx.ellipse(p.sx + s / 5, p.sy - s / 7, s / 4, s / 5, 0, 0, 7); ctx.fill();
  }
  function star(p, now) {
    const r = 0.3 * p.k; if (r < 0.6) return;
    ctx.save(); ctx.translate(p.sx, p.sy); ctx.rotate(now / 400);
    ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#6b4a00'; ctx.lineWidth = Math.max(1, r / 5);
    ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  function ring(p, i) {
    const r = RING_R * p.k; if (r < 1) return;
    ctx.lineWidth = Math.max(2, r * 0.22);
    ctx.strokeStyle = '#1b1430'; ctx.beginPath(); ctx.arc(p.sx, p.sy, r, 0, 7); ctx.stroke();
    ctx.lineWidth = Math.max(1.5, r * 0.15);
    ctx.strokeStyle = RING_COLORS[i]; ctx.beginPath(); ctx.arc(p.sx, p.sy, r, 0, 7); ctx.stroke();
    if (r > 6) { ctx.fillStyle = '#fff'; ctx.font = `bold ${Math.floor(r * 0.8)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(choiceStyle[i].icon, p.sx, p.sy); ctx.textBaseline = 'alphabetic'; }
  }
  function glider(p, now) {
    const s = p.k * 0.75; // world units → pixels
    ctx.save(); ctx.translate(p.sx, p.sy); ctx.rotate(bank * 0.35);
    // the hero hangs under the wing
    if (heroImg && heroImg.complete) ctx.drawImage(heroImg, -0.45 * s, -0.05 * s, 0.9 * s, 0.83 * s);
    ctx.strokeStyle = '#1b1430'; ctx.lineWidth = Math.max(1, s * 0.03);
    ctx.beginPath(); ctx.moveTo(0, -0.35 * s); ctx.lineTo(0, 0.1 * s); ctx.stroke();
    ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.moveTo(-1.5 * s, -0.25 * s); ctx.lineTo(0, -0.55 * s); ctx.lineTo(1.5 * s, -0.25 * s); ctx.lineTo(0, -0.38 * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.moveTo(-0.6 * s, -0.37 * s); ctx.lineTo(0, -0.55 * s); ctx.lineTo(0.6 * s, -0.37 * s); ctx.lineTo(0, -0.42 * s); ctx.closePath(); ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // ---------------- flying ----------------
  function step(dt, now) {
    let ix = (held.r ? 1 : 0) - (held.l ? 1 : 0), iy = (held.u ? 1 : 0) - (held.d ? 1 : 0);
    if (drag) { ix = Math.max(-1, Math.min(1, drag.dx / 50)); iy = Math.max(-1, Math.min(1, -drag.dy / 50)); }
    vx += (ix * 4.5 - vx) * Math.min(1, dt * 6); vy += (iy * 3.5 - vy) * Math.min(1, dt * 6);
    bank += (ix - bank) * Math.min(1, dt * 5);
    gx = Math.max(-7, Math.min(7, gx + vx * dt)); gy = Math.max(-3.5, Math.min(3.5, gy + vy * dt));
    for (const c of clouds) if (c.z < dist - CAM_BACK) { c.z += 160; c.x = gx + (Math.random() - 0.5) * 60; }
    if (!racing || !qs.length) return;
    dist += FWD * dt;
    h = Math.max(0, h - DRIFT * dt);
    stars = stars.filter(s => { if (s.z <= dist && s.z > dist - 1 && Math.hypot(s.x - gx, s.y - gy) < 0.9) { h += 5; best = Math.max(best, h); return false; } return s.z > dist - 1; });
    if (dist >= ringZ) passRings(now);
    if (now - lastReport > REPORT_MS) report(now);
  }
  function report(now) {
    lastReport = now;
    toHost({ t: 'gp', id: pid, h: Math.round(h), c: correct, n: answered, r: pending.splice(0, 40) });
  }
  function hud(now) {
    $r('.gl-h').textContent = `🪂 ${Math.round(h)} m`;
    $r('.gl-fill').style.height = Math.min(100, (h / Math.max(200, best)) * 100) + '%';
    $r('.gl-meter').classList.toggle('low', h < 30);
    $r('.rn-rank').textContent = rank ? `${rank}${['st', 'nd', 'rd'][rank - 1] || 'th'} of ${of}` : '';
    if (endAt) { const left = Math.max(0, endAt - now); $r('.rn-time').textContent = `⏱ ${Math.floor(left / 60000)}:${String(Math.floor((left % 60000) / 1000)).padStart(2, '0')}`; }
  }
  function loop(t) {
    const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
    step(dt, t); render(t); hud(t);
    if (!qs.length && t - askedAt > 3000) { askedAt = t; toHost({ t: 'gneed', id: pid }); }
    raf = running ? requestAnimationFrame(loop) : 0;
  }

  // ---------------- controls ----------------
  for (const b of root.querySelectorAll('.gl-pad [data-d]')) {
    const d = b.dataset.d;
    b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); held[d] = true; b.classList.add('held'); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => b.addEventListener(ev, () => { held[d] = false; b.classList.remove('held'); }));
    b.addEventListener('contextmenu', e => e.preventDefault());
  }
  cv.addEventListener('pointerdown', e => { e.preventDefault(); cv.setPointerCapture?.(e.pointerId); drag = { x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; });
  cv.addEventListener('pointermove', e => { if (drag) { drag.dx = e.clientX - drag.x; drag.dy = e.clientY - drag.y; } });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => cv.addEventListener(ev, () => (drag = null)));
  const KEYS = { ArrowUp: 'u', ArrowDown: 'd', ArrowLeft: 'l', ArrowRight: 'r', w: 'u', s: 'd', a: 'l', d: 'r' };
  addEventListener('keydown', e => { if (running && KEYS[e.key] && !e.target.matches('input, textarea')) { e.preventDefault(); held[KEYS[e.key]] = true; } });
  addEventListener('keyup', e => { if (KEYS[e.key]) held[KEYS[e.key]] = false; });

  return {
    state(s, av) {
      if (av && av !== myAv) { myAv = av; heroImg = new Image(); heroImg.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(avatarSVG(av)); }
      if (s.gap && GAP_SECONDS[s.gap]) gap = GAP_SECONDS[s.gap];
      if (s.left !== undefined) endAt = performance.now() + s.left;
      if (s.phase === 'play' && !racing) { racing = true; if (qi < 0) nextQuestion(); flash('Fly! 🪂', true); }
      if (s.phase === 'intro') racing = false;
      if (!running) { running = true; raf = requestAnimationFrame(loop); }
    },
    onMsg(m) {
      if (m.t === 'gq' && Array.isArray(m.qs)) {
        if (m.v === ver) return;
        ver = m.v; qs = m.qs.filter(q => Array.isArray(q) && Array.isArray(q[1]) && q[1].length >= 2);
        // optional order to ask in (Practice at home sends the weakest cards first)
        order = Array.isArray(m.seq) ? m.seq.filter(i => Number.isInteger(i) && i >= 0 && i < qs.length).reverse() : [];
        if (racing && qi < 0) nextQuestion();
      } else if (m.t === 'gs' && Array.isArray(m.top)) {
        const tag = heroTag(getCode(), pid), i = m.top.findIndex(e => e[0] === tag);
        rank = i >= 0 ? i + 1 : 0; of = m.top.length;
      }
    },
    reset() { racing = false; dist = 0; gx = 0; gy = 0; vx = 0; vy = 0; h = START_H; best = START_H; streak = 0; correct = 0; answered = 0; pending = []; qi = -1; order = []; rank = 0; },
    stop() { if (running && pending.length) report(performance.now()); running = false; racing = false; },
    debug: {
      get dist() { return dist; }, set dist(v) { dist = v; }, get ringZ() { return ringZ; }, get qi() { return qi; }, get h() { return h; },
      ringPos, aim(i) { [gx, gy] = ringPos(i); }, get correct() { return correct; },
    },
  };
}
