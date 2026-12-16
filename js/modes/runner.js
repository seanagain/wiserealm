// Quiz Runner: everyone runs down their own 3D road on their iPad (js/runnerpad.js). The road is
// split into lanes, one per answer; steer into the right lane before each gate. Right answers give
// a boost, wrong ones make you stumble. The projector shows a live race of everyone's hero.
//
// Messages: the questions go to the iPads ONCE (answers lightly hidden); each iPad checks its own
// answers and reports progress every ~2.5 s; the projector sends the standings every 2 s.
import { heroTag } from '../terview.js';

const SNAP_MS = 2000, ROWS = 6;
const BOT_SPEED = { calm: 7, normal: 9, fast: 11 };

function ensure(ctx, p) {
  if (p.m && p.m.slot !== undefined) return;
  const T = ctx.G.extra;
  p.m = { slot: T.nextSlot++, d: 0, seen: performance.now(), stumble: 0, nextGate: 5 + Math.random() * 2 };
}

const seedOf = code => [...String(code)].reduce((a, c) => a + c.charCodeAt(0), 0) % 11;
function sendQuestions(ctx, force) {
  const T = ctx.G.extra, now = performance.now();
  if (!force && now - (T.qAt || 0) < 1500) return;
  T.qAt = now;
  const seed = seedOf(ctx.code);
  ctx.send({ t: 'rq', v: T.ver, qs: ctx.G.qs.map((q, i) => [q.prompt, q.choices, (q.correct + 3 + i * 7 + seed) % 11]) });
}

function record(ctx, p, qi, ok) {
  const q = ctx.G.qs[qi]; if (!q) return;
  if (!p.bot) { const st = ctx.G.qstats[qi] || (ctx.G.qstats[qi] = { p: q.prompt, a: q.choices[q.correct], n: 0, r: 0 }); st.n++; if (ok) st.r++; }
  p.asked = (p.asked || 0) + 1; p.answered = (p.answered || 0) + 1;
  if (ok) { p.correct++; p.streak++; } else { p.streak = 0; (p.missed = p.missed || []).push(qi); }
}

// ---------------- projector ----------------
function draw(ctx) {
  const T = ctx.G.extra, track = ctx.$('#rnTrack'); if (!track) return;
  const list = ctx.players(), lead = Math.max(150, ...list.map(p => p.m.d || 0));
  for (const p of list) {
    let el = ctx.heroEls.get(p.id);
    if (!el) {
      el = document.createElement('div'); el.className = 'rn-runner';
      el.innerHTML = `<div class="av-wrap">${ctx.avatarSVG(p.av)}</div><div class="nm">${ctx.esc(p.name)}</div>`;
      track.append(el); ctx.heroEls.set(p.id, el);
    }
    el.style.left = 3 + (90 * (p.m.d || 0)) / lead + '%';
    el.style.top = 8 + ((p.m.slot % ROWS) + 0.5) * (84 / ROWS) + '%';
    el.classList.toggle('lead', (p.m.d || 0) >= lead && lead > 150);
  }
  ctx.$('#rnLead').textContent = `${Math.round(lead)} m`;
}
function renderSide(ctx) {
  const { $, esc } = ctx, el = $('#rnSide'); if (!el) return;
  el.innerHTML = `<h3>🏃 Leaders</h3>` + ctx.ranked().slice(0, 10).map((p, i) =>
    `<div class="brow"><span>${i + 1}. ${esc(p.name)}</span><b>${Math.round(p.m.d || 0)} m</b></div>`).join('') +
    `<div class="muted" style="font-size:.8rem;line-height:1.6;margin-top:12px">Steer into the lane with the right answer before each gate.<br>✓ Right = boost · ✗ Wrong = stumble</div>`;
}
function snapshot(ctx) {
  const T = ctx.G.extra, top = ctx.ranked().map(p => [heroTag(ctx.code, p.id), Math.round(p.m.d || 0)]);
  const sig = JSON.stringify(top), now = performance.now();
  if (sig === T.snapSig && now - (T.snapAt || 0) < 6000) return;
  T.snapSig = sig; T.snapAt = now;
  ctx.send({ t: 'rs', top });
}

export default {
  id: 'runner',
  name: 'Quiz Runner',
  blurb: 'Run down a 3D road on your iPad! The road splits into lanes, one for each answer. Steer into the right lane before the gate: right answers boost you, wrong ones make you stumble.',
  rating: { learn: 5, fun: 4, why: 'A new question every few seconds for every student, with instant feedback. Fast-paced but focused on answering.' },
  scoreName: 'Meters',
  scoreShort: 'm',
  selfPaced: true,

  settings(ctx, el, persist) {
    const { S } = ctx;
    S.runMins = S.runMins || 3; S.runSpeed = S.runSpeed || 'normal';
    el.innerHTML = `<label>Time limit <select id="rnMins">${[2, 3, 4, 5].map(n => `<option value="${n}">${n} min</option>`).join('')}</select></label>
      <label title="How fast everyone runs: slower gives more time to read">Running speed <select id="rnSpeed"><option value="calm">Calm (more time to read)</option><option value="normal">Normal</option><option value="fast">Fast</option></select></label>
      <p class="muted" style="margin:-6px 0 0;font-size:.82rem">A question every few seconds for everyone. Furthest runner wins.</p>`;
    const m = el.querySelector('#rnMins'), sp = el.querySelector('#rnSpeed');
    m.value = S.runMins; sp.value = S.runSpeed;
    m.onchange = () => { S.runMins = +m.value; persist(); };
    sp.onchange = () => { S.runSpeed = sp.value; persist(); };
  },

  mount(ctx) {
    ctx.stage.innerHTML = `<div class="rn-wrap"><div class="card rn-track" id="rnTrack"><div class="rn-lead-flag">🏁 Leader: <b id="rnLead">0 m</b></div></div>
      <div class="mz-side"><div class="card mz-timer-card"><div class="muted">TIME LEFT</div><div class="mz-timer" id="mzTimer">--:--</div></div>
      <div class="card cboard" id="rnSide"></div></div></div>`;
    ctx.G.extra = { nextSlot: 0, ver: 1 + Math.floor(Math.random() * 1e6) };
    ctx.heroEls.clear();
    for (const p of ctx.players()) { p.m = {}; ensure(ctx, p); }
    draw(ctx); renderSide(ctx);
  },

  async start(ctx) {
    sendQuestions(ctx, true); ctx.broadcast();
    ctx.sfx('warning');
    await ctx.intro(`<span style="color:var(--gold)">🏃 QUIZ RUNNER</span><br><span style="font-size:.5em" class="muted">Steer into the lane with the right answer before each gate!</span>`, 2800);
    for (const n of ['3', '2', '1']) await ctx.intro(`<span style="font-size:2.4em">${n}</span>`, 650);
  },

  run(ctx) {
    const { G, S } = ctx, T = G.extra;
    T.endAt = performance.now() + (S.runMins || 3) * 60000;
    ctx.broadcast();
    return new Promise(resolve => {
      let lastT = performance.now(), lastSnap = 0, lastSide = 0;
      const iv = setInterval(() => {
        const now = performance.now(), dt = Math.min(0.5, (now - lastT) / 1000); lastT = now;
        const left = Math.max(0, T.endAt - now);
        const clock = `${Math.floor(left / 60000)}:${String(Math.floor((left % 60000) / 1000)).padStart(2, '0')}`;
        const tEl = ctx.$('#mzTimer'); if (tEl) { tEl.textContent = clock; tEl.classList.toggle('urgent', left < 30000); }
        ctx.setStatus(`⏱ ${clock} left`);
        if (left <= 0) { clearInterval(iv); resolve(); return; }
        for (const p of ctx.players()) {
          ensure(ctx, p);
          if (!p.bot) continue;
          // practice bots: run, and answer a gate every few seconds
          const base = BOT_SPEED[S.runSpeed] || 9;
          if (now < p.m.stumble) continue;
          p.m.d += base * (0.85 + (p.skill || 0.7) * 0.3) * dt;
          p.m.nextGate -= dt;
          if (p.m.nextGate <= 0) {
            p.m.nextGate = 5 + Math.random() * 1.5;
            const qi = Math.floor(Math.random() * G.qs.length), ok = Math.random() < (p.skill || 0.7);
            record(ctx, p, qi, ok);
            if (ok) p.m.d += 6; else p.m.stumble = now + 1300;
          }
          p.score = Math.round(p.m.d);
        }
        if (now - lastSnap >= SNAP_MS) { lastSnap = now; snapshot(ctx); }
        if (now - lastSide > 1000) { lastSide = now; renderSide(ctx); draw(ctx); }
      }, 200);
      G.timers.push(iv);
    });
  },

  onMessage(ctx, m) {
    if (ctx.G.phase !== 'play' && ctx.G.phase !== 'intro') return;
    const p = ctx.G.players.get(m.id); if (!p) return;
    ensure(ctx, p);
    if (m.t === 'rneed') return sendQuestions(ctx);
    if (m.t !== 'rp' || ctx.G.phase !== 'play') return;
    const now = performance.now(), d = Math.round(+m.d);
    if (!Number.isFinite(d) || d < p.m.d) return;
    const maxGain = ((now - p.m.seen) / 1000) * 35 + 80; // faster than any runner can go: ignore
    p.m.d = Math.min(d, p.m.d + maxGain); p.m.seen = now;
    for (const e of Array.isArray(m.r) ? m.r.slice(0, 40) : []) {
      if (!Array.isArray(e) || !Number.isInteger(e[0]) || e[0] < 0 || e[0] >= ctx.G.qs.length) continue;
      record(ctx, p, e[0], e[1] === 1);
    }
    p.score = Math.round(p.m.d);
    draw(ctx);
  },

  renderPlayers(ctx) { if (ctx.G.phase === 'play' || ctx.G.phase === 'intro') { for (const p of ctx.players()) ensure(ctx, p); draw(ctx); renderSide(ctx); } },
  addPlayer(ctx, p) { p.m = {}; ensure(ctx, p); draw(ctx); renderSide(ctx); },
  rejoin(ctx) { sendQuestions(ctx); },

  publicState(ctx) { const T = ctx.G.extra; return { speed: ctx.S.runSpeed || 'normal', ...(T && T.endAt ? { left: Math.max(0, T.endAt - performance.now()) } : {}) }; },
  tag(ctx, p) { return p.m && p.m.d ? `${Math.round(p.m.d)} m` : ''; },
  hud() { return ''; },

  endInfo(ctx) {
    const list = ctx.ranked(), w = list[0];
    return { win: null, title: '🏃 Race results', sub: w ? `${w.name} ran the furthest: ${Math.round(w.m.d)} m!` : '' };
  },
};
