// Quiz Runner on the iPad: run down a 3D road split into lanes, one lane per answer choice.
// Steer into the right lane before the gate (◀ ▶, swipe, or arrow keys).
//
// To keep Supabase messages low, the questions arrive ONCE at the start (rq), each iPad runs and
// checks its own answers, and it reports progress to the projector every few seconds (rp). The
// projector sends everyone the standings every 2 seconds (rs).
import { heroTag } from './terview.js';

const VW = 320, VH = 200, H0 = 72, CAM_H = 1.7, FOCAL = 165, LANE_W = 2.3;
const LANE_COLORS = ['#8e5bf0', '#16a394', '#f0862a', '#e2436f'];
const SPEEDS = { calm: 7, normal: 9, fast: 11 };
const REPORT_MS = 2500;

export function createRunnerPad({ root, getCode, pid, avatarSVG, toHost, choiceStyle, esc }) {
  root.innerHTML = `
    <div class="rn-view">
      <canvas width="${VW}" height="${VH}"></canvas>
      <div class="rn-q"><div class="rn-prompt">Get ready…</div><div class="rn-choices"></div></div>
      <div class="rn-hud"><span class="rn-dist">0 m</span><span class="rn-rank"></span><span class="rn-time"></span></div>
      <div class="rn-msg" hidden></div>
      <button class="kp-btn rn-left" aria-label="Move left">◀</button>
      <button class="kp-btn rn-right" aria-label="Move right">▶</button>
    </div>`;
  const cv = root.querySelector('canvas'), ctx = cv.getContext('2d');
  const $r = s => root.querySelector(s);

  // ---------------- state ----------------
  let qs = [], ver = null, order = [], qi = -1, running = false, racing = false, raf = 0, last = 0;
  let dist = 0, lane = 0, laneX = 0, speed = 0, base = SPEEDS.normal, streak = 0, boostUntil = 0, stumbleUntil = 0;
  let gateZ = 40, correct = 0, answered = 0, pending = [], lastReport = 0, endAt = 0, rank = 0, of = 0, askedAt = 0;
  let coins = [], bonus = 0, heroImg = null, myAv = null;
  const seedOf = code => [...String(code)].reduce((a, c) => a + c.charCodeAt(0), 0) % 11;
  const lanes = () => (qs[qi] ? qs[qi][1].length : 4);
  const xOf = i => (i - (lanes() - 1) / 2) * LANE_W;

  function nextQuestion() {
    if (!qs.length) return;
    if (!order.length) { order = qs.map((_, i) => i); for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } }
    qi = order.pop();
    const [prompt, choices] = qs[qi];
    lane = Math.min(lane, choices.length - 1);
    $r('.rn-prompt').textContent = prompt;
    $r('.rn-choices').innerHTML = choices.map((c, i) => `<span class="rn-ch ${choiceStyle[i].cls}"><b>${choiceStyle[i].icon}</b>${esc(c)}</span>`).join('');
    gateZ = dist + Math.max(38, (base + Math.min(streak, 8) * 0.7) * 5.5);
    // a few coins on the way to the gate
    coins = [];
    for (let z = dist + 10; z < gateZ - 8; z += 7 + Math.random() * 6) coins.push({ z, lane: Math.floor(Math.random() * choices.length) });
  }

  function passGate(now) {
    const q = qs[qi]; if (!q) return;
    const right = ((q[2] - 3 - qi * 7 - seedOf(getCode())) % 11 + 11) % 11; // the answer, lightly hidden
    const ok = lane === right;
    answered++; pending.push([qi, ok ? 1 : 0]);
    if (ok) { correct++; streak++; boostUntil = now + 1200; dist += 6; flash(`✓ Correct!${streak >= 3 ? ` ${streak} in a row!` : ''} Boost!`, true); }
    else { streak = 0; stumbleUntil = now + 1300; flash(`✗ It was ${choiceStyle[right].icon} ${q[1][right]}`, false); }
    nextQuestion();
  }

  let flashT = 0;
  function flash(text, good) { const m = $r('.rn-msg'); m.textContent = text; m.className = 'rn-msg ' + (good ? 'good' : 'bad'); m.hidden = false; clearTimeout(flashT); flashT = setTimeout(() => (m.hidden = true), 1600); }

  // ---------------- drawing ----------------
  function render(now) {
    // sky and hills
    const g = ctx.createLinearGradient(0, 0, 0, H0);
    g.addColorStop(0, '#79b8ff'); g.addColorStop(1, '#cfe8ff');
    ctx.fillStyle = g; ctx.fillRect(0, 0, VW, H0);
    ctx.fillStyle = '#6e81a3';
    for (let x = 0; x < VW; x += 4) { const h = 10 + 6 * Math.sin((x + dist * 0.15) / 37) + 4 * Math.sin((x + dist * 0.15) / 13); ctx.fillRect(x, H0 - h, 4, h); }
    ctx.fillStyle = '#4f8f3f';
    for (let x = 0; x < VW; x += 4) { const h = 5 + 3 * Math.sin((x + dist * 0.4) / 23); ctx.fillRect(x, H0 - h, 4, h); }
    // the ground, row by row
    const n = lanes(), half = (n * LANE_W) / 2;
    for (let y = H0 + 1; y < VH; y++) {
      const z = (CAM_H * FOCAL) / (y - H0), wz = dist + z, k = FOCAL / z;
      const cx = VW / 2 - laneX * k, hw = half * k;
      ctx.fillStyle = Math.floor(wz / 3) % 2 ? '#5aa245' : '#529a3e'; ctx.fillRect(0, y, VW, 1);
      ctx.fillStyle = Math.floor(wz / 2) % 2 ? '#d63c3c' : '#f4f1de';
      ctx.fillRect(cx - hw - 0.35 * k, y, 0.35 * k, 1); ctx.fillRect(cx + hw, y, 0.35 * k, 1);
      // lane colours near the gate, plain road elsewhere
      const nearGate = wz > gateZ - 6 && wz < gateZ;
      for (let i = 0; i < n; i++) {
        const lx = cx + (i * LANE_W - half) * k;
        ctx.fillStyle = nearGate ? LANE_COLORS[i] : (Math.floor(wz / 4) % 2 ? '#5d5a66' : '#59566a');
        ctx.fillRect(lx, y, LANE_W * k + 1, 1);
      }
      if (Math.floor(wz / 3) % 2 === 0) {
        ctx.fillStyle = '#e9e4c9';
        for (let i = 1; i < n; i++) ctx.fillRect(cx + (i * LANE_W - half) * k - Math.max(0.5, 0.06 * k), y, Math.max(1, 0.12 * k), 1);
      }
    }
    // things on the road, far to near: trees at the sides, coins, the gate
    const things = [];
    const project = (x, wz) => { const z = wz - dist; if (z < 0.8 || z > 140) return null; const k = FOCAL / z; return { z, k, sx: VW / 2 + (x - laneX) * k, sy: H0 + CAM_H * k }; };
    const t0 = Math.floor(dist / 9) * 9;
    for (let wz = t0; wz < dist + 140; wz += 9) for (const side of [-1, 1]) {
      const p = project(side * (half + 2.5 + ((wz * 7) % 5) * 0.3), wz); if (p) things.push({ ...p, draw: () => tree(p, (wz / 9) % 2) });
    }
    for (const c of coins) { const p = project(xOf(c.lane), c.z); if (p) things.push({ ...p, draw: () => coin(p, now) }); }
    const gp = project(0, gateZ); if (gp) things.push({ ...gp, draw: () => gate(gp, n, half) });
    things.sort((a, b) => b.z - a.z).forEach(t => t.draw());
    // the runner
    const run = speed > 0.5 && now >= stumbleUntil;
    const bob = run ? Math.abs(Math.sin(now / 90)) * 4 : 0, w = 46, h = 42;
    if (heroImg && heroImg.complete) {
      ctx.save(); ctx.translate(VW / 2, VH - 6 - bob);
      if (now < stumbleUntil) ctx.rotate(Math.sin(now / 50) * 0.35);
      ctx.drawImage(heroImg, -w / 2, -h, w, h); ctx.restore();
    }
    if (now < boostUntil) { ctx.fillStyle = (now >> 5) % 2 ? '#ffd23f' : '#ff7b00'; ctx.fillRect(VW / 2 - 20, VH - 8, 6, 3); ctx.fillRect(VW / 2 + 14, VH - 8, 6, 3); }
  }
  function tree(p, kind) {
    const w = 2.2 * p.k, h = 3.4 * p.k; if (w < 1) return;
    ctx.fillStyle = '#5a3a24'; ctx.fillRect(p.sx - w * 0.08, p.sy - h * 0.35, w * 0.16, h * 0.35);
    ctx.fillStyle = kind ? '#2e6b3c' : '#3f8a35';
    ctx.beginPath(); if (kind) { ctx.moveTo(p.sx, p.sy - h); ctx.lineTo(p.sx - w / 2, p.sy - h * 0.3); ctx.lineTo(p.sx + w / 2, p.sy - h * 0.3); } else ctx.ellipse(p.sx, p.sy - h * 0.62, w / 2, h * 0.36, 0, 0, 7); ctx.fill();
  }
  function coin(p, now) {
    const r = 0.35 * p.k; if (r < 0.6) return;
    const squash = Math.abs(Math.cos(now / 200));
    ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#6b4a00'; ctx.lineWidth = Math.max(1, r / 4);
    ctx.beginPath(); ctx.ellipse(p.sx, p.sy - 0.6 * p.k, r * squash + 0.5, r, 0, 0, 7); ctx.fill(); ctx.stroke();
  }
  function gate(p, n, half) {
    const top = p.sy - 3.2 * p.k, panelH = 0.9 * p.k;
    ctx.fillStyle = '#1b1430';
    ctx.fillRect(p.sx - half * p.k - 0.25 * p.k, top, 0.25 * p.k, 3.2 * p.k); ctx.fillRect(p.sx + half * p.k, top, 0.25 * p.k, 3.2 * p.k);
    for (let i = 0; i < n; i++) {
      const x = p.sx + (i * LANE_W - half) * p.k;
      ctx.fillStyle = LANE_COLORS[i]; ctx.fillRect(x, top, LANE_W * p.k, panelH);
      ctx.strokeStyle = '#1b1430'; ctx.lineWidth = Math.max(1, p.k * 0.06); ctx.strokeRect(x, top, LANE_W * p.k, panelH);
      if (panelH > 7) { ctx.fillStyle = '#fff'; ctx.font = `bold ${Math.floor(panelH * 0.8)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText(choiceStyle[i].icon, x + (LANE_W * p.k) / 2, top + panelH * 0.82); }
    }
  }

  // ---------------- running ----------------
  function step(dt, now) {
    laneX += (xOf(lane) - laneX) * Math.min(1, dt * 12);
    if (!racing || !qs.length) { speed = 0; return; }
    const target = now < stumbleUntil ? 0 : (base + Math.min(streak, 8) * 0.7) * (now < boostUntil ? 1.8 : 1);
    speed += (target - speed) * Math.min(1, dt * (target < speed ? 6 : 2.5));
    dist += speed * dt;
    // coins in my lane
    coins = coins.filter(c => { if (c.z <= dist && c.z > dist - 1.5 && c.lane === lane && Math.abs(laneX - xOf(lane)) < 0.8) { bonus += 5; dist += 0; return false; } return c.z > dist - 1.5; });
    if (dist >= gateZ) passGate(now);
    if (now - lastReport > REPORT_MS) report(now);
  }
  function report(now) {
    lastReport = now;
    toHost({ t: 'rp', id: pid, d: Math.round(dist + bonus), c: correct, n: answered, r: pending.splice(0, 40) });
  }
  function hud(now) {
    $r('.rn-dist').textContent = `${Math.round(dist + bonus)} m`;
    $r('.rn-rank').textContent = rank ? `${rank}${['st', 'nd', 'rd'][rank - 1] || 'th'} of ${of}` : '';
    if (endAt) { const left = Math.max(0, endAt - now); $r('.rn-time').textContent = `⏱ ${Math.floor(left / 60000)}:${String(Math.floor((left % 60000) / 1000)).padStart(2, '0')}`; }
  }
  function loop(t) {
    const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
    step(dt, t); render(t); hud(t);
    if (!qs.length && t - askedAt > 3000) { askedAt = t; toHost({ t: 'rneed', id: pid }); }
    raf = running ? requestAnimationFrame(loop) : 0;
  }

  // ---------------- controls ----------------
  const move = d => { lane = Math.max(0, Math.min(lanes() - 1, lane + d)); };
  for (const [sel, d] of [['.rn-left', -1], ['.rn-right', 1]]) {
    const b = $r(sel);
    b.addEventListener('pointerdown', e => { e.preventDefault(); move(d); b.classList.add('held'); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => b.addEventListener(ev, () => b.classList.remove('held')));
  }
  let sx = null;
  cv.addEventListener('pointerdown', e => { sx = e.clientX; });
  cv.addEventListener('pointerup', e => { if (sx === null) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 25) move(dx > 0 ? 1 : -1); });
  // tap a lane chip at the top to jump straight to that lane
  $r('.rn-choices').addEventListener('pointerdown', e => { const c = e.target.closest('.rn-ch'); if (!c) return; lane = [...c.parentNode.children].indexOf(c); });
  addEventListener('keydown', e => {
    if (!running || e.target.matches('input, textarea')) return;
    if (e.key === 'ArrowLeft' || e.key === 'a') { e.preventDefault(); move(-1); }
    else if (e.key === 'ArrowRight' || e.key === 'd') { e.preventDefault(); move(1); }
    else if (e.key >= '1' && e.key <= '4') lane = Math.min(lanes() - 1, +e.key - 1);
  });

  return {
    state(s, av) {
      if (av && av !== myAv) { myAv = av; heroImg = new Image(); heroImg.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(avatarSVG(av)); }
      if (s.speed && SPEEDS[s.speed]) base = SPEEDS[s.speed];
      if (s.left !== undefined) endAt = performance.now() + s.left;
      if (s.phase === 'play' && !racing) { racing = true; if (qi < 0) nextQuestion(); flash('GO! 🏃', true); }
      if (s.phase === 'intro') racing = false;
      if (!running) { running = true; raf = requestAnimationFrame(loop); }
    },
    onMsg(m) {
      if (m.t === 'rq' && Array.isArray(m.qs)) {
        if (m.v === ver) return;
        ver = m.v; qs = m.qs.filter(q => Array.isArray(q) && Array.isArray(q[1]) && q[1].length >= 2);
        // optional order to ask in (Practice at home sends the weakest cards first)
        order = Array.isArray(m.seq) ? m.seq.filter(i => Number.isInteger(i) && i >= 0 && i < qs.length).reverse() : [];
        if (racing && qi < 0) nextQuestion();
      } else if (m.t === 'rs' && Array.isArray(m.top)) {
        const tag = heroTag(getCode(), pid), i = m.top.findIndex(e => e[0] === tag);
        rank = i >= 0 ? i + 1 : 0; of = m.top.length;
      }
    },
    reset() { racing = false; dist = 0; bonus = 0; lane = 0; laneX = 0; speed = 0; streak = 0; correct = 0; answered = 0; pending = []; qi = -1; order = []; rank = 0; },
    stop() { if (running && pending.length) report(performance.now()); running = false; racing = false; },
    debug: { get dist() { return dist; }, set dist(v) { dist = v; }, get gateZ() { return gateZ; }, get qi() { return qi; }, get lane() { return lane; }, set lane(v) { lane = v; }, get correct() { return correct; }, get answered() { return answered; } },
  };
}
