// Sky Glider: everyone flies a hang glider on their iPad (js/gliderpad.js). Each question shows up
// as coloured rings ahead, one per answer: fly through the right one for an updraft, a wrong one
// (or missing them all) makes you sink. The projector shows everyone in the sky by height.
//
// Messages: the questions go to the iPads ONCE (answers lightly hidden); each iPad checks its own
// answers and reports its height every ~2.5 s; the projector sends the standings every 2 s.
import { heroTag } from '../terview.js';

const SNAP_MS = 2000, COLS = 14, START_H = 100;
const GAP_SECONDS = { calm: 6.5, normal: 5.5, fast: 4.5 };

function ensure(ctx, p) {
  if (p.m && p.m.slot !== undefined) return;
  const T = ctx.G.extra;
  p.m = { slot: T.nextSlot++, h: START_H, seen: performance.now(), nextRing: 5 + Math.random() * 2 };
}

const seedOf = code => [...String(code)].reduce((a, c) => a + c.charCodeAt(0), 0) % 11;
function sendQuestions(ctx, force) {
  const T = ctx.G.extra, now = performance.now();
  if (!force && now - (T.qAt || 0) < 1500) return;
  T.qAt = now;
  const seed = seedOf(ctx.code);
  ctx.send({ t: 'gq', v: T.ver, qs: ctx.G.qs.map((q, i) => [q.prompt, q.choices, (q.correct + 3 + i * 7 + seed) % 11]) });
}

function record(ctx, p, qi, ok) {
  const q = ctx.G.qs[qi]; if (!q) return;
  if (!p.bot) { const st = ctx.G.qstats[qi] || (ctx.G.qstats[qi] = { p: q.prompt, a: q.choices[q.correct], n: 0, r: 0 }); st.n++; if (ok) st.r++; }
  p.asked = (p.asked || 0) + 1; p.answered = (p.answered || 0) + 1;
  if (ok) { p.correct++; p.streak++; } else { p.streak = 0; (p.missed = p.missed || []).push(qi); }
}

// ---------------- projector ----------------
function draw(ctx) {
  const sky = ctx.$('#glSky'); if (!sky) return;
  const list = ctx.players(), top = Math.max(200, ...list.map(p => p.m.h || 0));
  const lead = Math.max(...list.map(p => p.m.h || 0), 0);
  for (const p of list) {
    let el = ctx.heroEls.get(p.id);
    if (!el) {
      el = document.createElement('div'); el.className = 'gl-flyer';
      el.innerHTML = `<div class="gl-wing"></div><div class="av-wrap">${ctx.avatarSVG(p.av)}</div><div class="nm">${ctx.esc(p.name)}</div>`;
      sky.append(el); ctx.heroEls.set(p.id, el);
    }
    const col = p.m.slot % COLS, row = Math.floor(p.m.slot / COLS) % 3;
    el.style.left = 5 + (col + row * 0.33) * (90 / COLS) + '%';
    el.style.top = 8 + 80 * (1 - Math.min(1, (p.m.h || 0) / top)) + '%';
    el.classList.toggle('lead', lead > START_H && (p.m.h || 0) >= lead);
  }
  ctx.$('#glTop').textContent = `${Math.round(lead)} m`;
}
function renderSide(ctx) {
  const { $, esc } = ctx, el = $('#glSide'); if (!el) return;
  el.innerHTML = `<h3>🪂 Highest flyers</h3>` + ctx.ranked().slice(0, 10).map((p, i) =>
    `<div class="brow"><span>${i + 1}. ${esc(p.name)}</span><b>${Math.round(p.m.h || 0)} m</b></div>`).join('') +
    `<div class="muted" style="font-size:.8rem;line-height:1.6;margin-top:12px">Fly through the ring with the right answer.<br>✓ Right = updraft ⬆ · ✗ Wrong = sink ⬇<br>⭐ Stars: +5 m</div>`;
}
function snapshot(ctx) {
  const T = ctx.G.extra, top = ctx.ranked().map(p => [heroTag(ctx.code, p.id), Math.round(p.m.h || 0)]);
  const sig = JSON.stringify(top), now = performance.now();
  if (sig === T.snapSig && now - (T.snapAt || 0) < 6000) return;
  T.snapSig = sig; T.snapAt = now;
  ctx.send({ t: 'gs', top });
}

export default {
  id: 'glider',
  name: 'Sky Glider',
  blurb: 'Fly a hang glider on your iPad! Each question appears as coloured rings in the sky. Fly through the right ring to ride an updraft; a wrong ring makes you sink. Highest flyer wins.',
  rating: { learn: 5, fun: 5, why: 'A new question every few seconds for everyone, with instant feedback, and flying through rings is a lot of fun.' },
  scoreName: 'Height',
  scoreShort: 'm',
  selfPaced: true,

  settings(ctx, el, persist) {
    const { S } = ctx;
    S.glMins = S.glMins || 3; S.glGap = S.glGap || 'normal';
    el.innerHTML = `<label>Time limit <select id="glMins">${[2, 3, 4, 5].map(n => `<option value="${n}">${n} min</option>`).join('')}</select></label>
      <label title="Time between rings: calm gives more time to read">Ring speed <select id="glGap"><option value="calm">Calm (more time to read)</option><option value="normal">Normal</option><option value="fast">Fast</option></select></label>
      <p class="muted" style="margin:-6px 0 0;font-size:.82rem">A question every few seconds for everyone. Drag on the picture or use the arrows to fly. Highest flyer wins.</p>`;
    const m = el.querySelector('#glMins'), sp = el.querySelector('#glGap');
    m.value = S.glMins; sp.value = S.glGap;
    m.onchange = () => { S.glMins = +m.value; persist(); };
    sp.onchange = () => { S.glGap = sp.value; persist(); };
  },

  mount(ctx) {
    ctx.stage.innerHTML = `<div class="rn-wrap"><div class="card gl-sky" id="glSky"><div class="rn-lead-flag">🪂 Highest: <b id="glTop">0 m</b></div><div class="gl-cloud c1"></div><div class="gl-cloud c2"></div><div class="gl-cloud c3"></div><div class="gl-hills"></div></div>
      <div class="mz-side"><div class="card mz-timer-card"><div class="muted">TIME LEFT</div><div class="mz-timer" id="mzTimer">--:--</div></div>
      <div class="card cboard" id="glSide"></div></div></div>`;
    ctx.G.extra = { nextSlot: 0, ver: 1 + Math.floor(Math.random() * 1e6) };
    ctx.heroEls.clear();
    for (const p of ctx.players()) { p.m = {}; ensure(ctx, p); }
    draw(ctx); renderSide(ctx);
  },

  async start(ctx) {
    sendQuestions(ctx, true); ctx.broadcast();
    ctx.sfx('warning');
    await ctx.intro(`<span style="color:var(--gold)">🪂 SKY GLIDER</span><br><span style="font-size:.5em" class="muted">Fly through the ring with the right answer to ride an updraft!</span>`, 2800);
    for (const n of ['3', '2', '1']) await ctx.intro(`<span style="font-size:2.4em">${n}</span>`, 650);
  },

  run(ctx) {
    const { G, S } = ctx, T = G.extra;
    T.endAt = performance.now() + (S.glMins || 3) * 60000;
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
          // practice bots: drift down, and fly through a ring every few seconds
          p.m.h = Math.max(0, p.m.h - 0.8 * dt);
          p.m.nextRing -= dt;
          if (p.m.nextRing <= 0) {
            p.m.nextRing = (GAP_SECONDS[S.glGap] || 5.5) * (0.95 + Math.random() * 0.1);
            const qi = Math.floor(Math.random() * G.qs.length), ok = Math.random() < (p.skill || 0.7);
            record(ctx, p, qi, ok);
            if (ok) { p.m.streak = (p.m.streak || 0) + 1; p.m.h += 25 + Math.min(p.m.streak - 1, 6) * 5; } else { p.m.streak = 0; p.m.h = Math.max(0, p.m.h - 20); }
          }
          p.score = Math.round(p.m.h);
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
    if (m.t === 'gneed') return sendQuestions(ctx);
    if (m.t !== 'gp' || ctx.G.phase !== 'play') return;
    const now = performance.now(), h = Math.round(+m.h);
    if (!Number.isFinite(h) || h < 0) return;
    const maxGain = ((now - p.m.seen) / 1000) * 20 + 70; // faster than any glider can climb: ignore
    p.m.h = Math.min(h, p.m.h + maxGain); p.m.seen = now;
    for (const e of Array.isArray(m.r) ? m.r.slice(0, 40) : []) {
      if (!Array.isArray(e) || !Number.isInteger(e[0]) || e[0] < 0 || e[0] >= ctx.G.qs.length) continue;
      record(ctx, p, e[0], e[1] === 1);
    }
    p.score = Math.round(p.m.h);
    draw(ctx);
  },

  renderPlayers(ctx) { if (ctx.G.phase === 'play' || ctx.G.phase === 'intro') { for (const p of ctx.players()) ensure(ctx, p); draw(ctx); renderSide(ctx); } },
  addPlayer(ctx, p) { p.m = {}; ensure(ctx, p); draw(ctx); renderSide(ctx); },
  rejoin(ctx) { sendQuestions(ctx); },

  publicState(ctx) { const T = ctx.G.extra; return { gap: ctx.S.glGap || 'normal', ...(T && T.endAt ? { left: Math.max(0, T.endAt - performance.now()) } : {}) }; },
  tag(ctx, p) { return p.m && p.m.h !== undefined ? `🪂 ${Math.round(p.m.h)} m` : ''; },
  hud() { return ''; },

  endInfo(ctx) {
    const list = ctx.ranked(), w = list[0];
    return { win: null, title: '🪂 Flight results', sub: w ? `${w.name} flew the highest: ${Math.round(w.m.h)} m!` : '' };
  },
};
