// Treasure Sail: everyone sails their own boat across a 3D sea on their iPad (js/sailpad.js).
// Sail up to an island and answer its question to dig up the treasure; bigger, further islands
// hold more gold. The wind changes now and then: sailing across it is fastest. Each island refills
// a minute after you loot it. The projector shows the whole sea from above with every boat.
//
// Messages: the questions go to the iPads ONCE (answers lightly hidden); each iPad reports its
// boat and gold about once a second; the projector sends one update every 1.5 s.
import { buildSea, paintSea, windFactor, SEA } from '../seaworld.js';
import { SAIL_COLORS } from '../sailpad.js';
import { heroTag } from '../terview.js';

const SNAP_MS = 1500, MAX = 70;

function ensure(ctx, p) {
  if (p.m && p.m.slot !== undefined) return;
  const T = ctx.G.extra, slot = T.nextSlot++, s = T.sea.startSpot(slot);
  p.m = { slot, x: s.x, y: s.y, a: s.a, g: 0, seen: performance.now(), target: null, wait: 0, looted: new Map(), locked: new Map() };
}

const seedOf = code => [...String(code)].reduce((a, c) => a + c.charCodeAt(0), 0) % 11;
function sendQuestions(ctx, force) {
  const T = ctx.G.extra, now = performance.now();
  if (!force && now - (T.qAt || 0) < 1500) return;
  T.qAt = now;
  const seed = seedOf(ctx.code);
  ctx.send({ t: 'sq', v: T.ver, qs: ctx.G.qs.map((q, i) => [q.prompt, q.choices, (q.correct + 3 + i * 7 + seed) % 11]) });
}
function record(ctx, p, qi, ok) {
  const q = ctx.G.qs[qi]; if (!q) return;
  if (!p.bot) { const st = ctx.G.qstats[qi] || (ctx.G.qstats[qi] = { p: q.prompt, a: q.choices[q.correct], n: 0, r: 0 }); st.n++; if (ok) st.r++; }
  p.asked = (p.asked || 0) + 1; p.answered = (p.answered || 0) + 1;
  if (ok) { p.correct++; p.streak++; } else { p.streak = 0; (p.missed = p.missed || []).push(qi); }
}

// ---------------- projector ----------------
const pct = v => (v / SEA) * 100 + '%';
function draw(ctx) {
  const layer = ctx.$('#slLayer'); if (!layer) return;
  for (const p of ctx.players()) {
    let el = ctx.heroEls.get(p.id);
    if (!el) {
      el = document.createElement('div'); el.className = 'sl-boat';
      el.innerHTML = `<div class="sl-sail" style="--c:${SAIL_COLORS[p.m.slot % 8]}"></div><div class="av-wrap">${ctx.avatarSVG(p.av)}</div><div class="nm">${ctx.esc(p.name)}</div>`;
      layer.append(el); ctx.heroEls.set(p.id, el);
    }
    el.style.left = pct(p.m.x); el.style.top = pct(p.m.y);
  }
}
function renderSide(ctx) {
  const { $, esc } = ctx, el = $('#slSide'); if (!el) return;
  el.innerHTML = `<h3>🏴‍☠️ Most treasure</h3>` + ctx.ranked().slice(0, 10).map((p, i) =>
    `<div class="brow"><span>${i + 1}. ${esc(p.name)}</span><b>💰 ${p.m.g || 0}</b></div>`).join('') +
    `<div class="muted" style="font-size:.8rem;line-height:1.6;margin-top:12px">Sail to an island and answer right to dig up its treasure.<br>Bigger, further islands hold more gold.<br>🍾 Bottles: +10 · Islands refill after a minute.</div>`;
}
function renderWind(ctx) {
  const el = ctx.$('#slWind'); if (el) el.style.transform = `rotate(${ctx.G.extra.wind}rad)`;
}
function snapshot(ctx) {
  ctx.send({ t: 'ss', p: ctx.ranked().slice(0, 60).map(p => [heroTag(ctx.code, p.id), Math.round(p.m.x), Math.round(p.m.y), Math.round(p.m.a * 100) / 100, p.m.slot % 8, p.m.slot]) });
}

// practice bots: sail to an island, "answer", then pick the next one
function botStep(ctx, p, dt, now) {
  const T = ctx.G.extra, S = T.sea, m = p.m;
  if (now < m.wait) return;
  if (!m.target || (m.looted.get(m.target.id) || -1e9) > now - 60000) {
    const opts = S.islands.filter(o => (m.looted.get(o.id) || -1e9) < now - 60000 && (m.locked.get(o.id) || 0) < now);
    opts.sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y));
    m.target = opts[Math.floor(Math.random() * Math.min(3, opts.length))] || null;
    if (!m.target) return;
  }
  const o = m.target, d = Math.hypot(o.x - m.x, o.y - m.y);
  if (d - o.r < 14) {
    const qi = Math.floor(Math.random() * ctx.G.qs.length), ok = Math.random() < (p.skill || 0.7);
    record(ctx, p, qi, ok);
    if (ok) { m.g += o.val; m.looted.set(o.id, now); } else m.locked.set(o.id, now + 15000);
    m.target = null; m.wait = now + 2000 + Math.random() * 2500;
    m.a += Math.PI; m.x += Math.cos(m.a) * 10; m.y += Math.sin(m.a) * 10;
    p.score = m.g;
    return;
  }
  const want = Math.atan2(o.y - m.y, o.x - m.x);
  let da = ((want - m.a) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI;
  m.a += Math.sign(da) * Math.min(Math.abs(da), 1.6 * dt);
  const sp = MAX * 0.8 * windFactor(m.a, T.wind);
  m.x += Math.cos(m.a) * sp * dt; m.y += Math.sin(m.a) * sp * dt;
}

const WIND_EVERY = { often: 40000, sometimes: 90000, never: 0 };

export default {
  id: 'sail',
  name: 'Treasure Sail',
  blurb: 'Sail your own boat across a 3D sea on your iPad! Reach an island and answer its question to dig up the treasure. Watch the wind: sailing across it is fastest. Most gold wins.',
  rating: { learn: 3, fun: 5, why: 'Students choose their route and sail between islands, so there is more sailing than answering, but every island is a question.' },
  scoreName: 'Gold',
  scoreShort: 'gold',
  selfPaced: true,

  settings(ctx, el, persist) {
    const { S } = ctx;
    S.sailMins = S.sailMins || 5; S.sailWind = S.sailWind || 'sometimes';
    el.innerHTML = `<label>Time limit <select id="slMins">${[3, 5, 8, 10].map(n => `<option value="${n}">${n} min</option>`).join('')}</select></label>
      <label>Wind changes <select id="slWindSel"><option value="often">Often (every 40 s)</option><option value="sometimes">Sometimes (every 90 s)</option><option value="never">Never</option></select></label>
      <p class="muted" style="margin:-6px 0 0;font-size:.82rem">Each island is a question. Students steer with ◀ ▶ and slow down with ⚓.</p>`;
    const m = el.querySelector('#slMins'), w = el.querySelector('#slWindSel');
    m.value = S.sailMins; w.value = S.sailWind;
    m.onchange = () => { S.sailMins = +m.value; persist(); };
    w.onchange = () => { S.sailWind = w.value; persist(); };
  },

  mount(ctx) {
    ctx.stage.innerHTML = `<div class="sl-wrap"><div class="sl-map-wrap"><div class="sl-map" id="slMap"><canvas id="slCanvas"></canvas><div id="slIslands"></div><div id="slLayer"></div></div></div>
      <div class="mz-side"><div class="card mz-timer-card"><div class="muted">TIME LEFT</div><div class="mz-timer" id="mzTimer">--:--</div>
      <div class="sl-wind-row"><span class="muted">WIND</span><span class="sl-wind" id="slWind">➜</span></div></div>
      <div class="card cboard" id="slSide"></div></div></div>`;
    const seed = 1 + Math.floor(Math.random() * 1e6);
    const T = ctx.G.extra = { seed, sea: buildSea(seed), nextSlot: 0, ver: 1 + Math.floor(Math.random() * 1e6), wind: Math.random() * Math.PI * 2 };
    paintSea(ctx.$('#slCanvas'), seed);
    ctx.$('#slIslands').innerHTML = T.sea.islands.map(o => `<div class="sl-val" style="left:${pct(o.chest.x)};top:${pct(o.chest.y)}">💰${o.val}</div>`).join('');
    ctx.heroEls.clear();
    for (const p of ctx.players()) { p.m = {}; ensure(ctx, p); }
    draw(ctx); renderSide(ctx); renderWind(ctx);
  },

  async start(ctx) {
    sendQuestions(ctx, true); snapshot(ctx); ctx.broadcast();
    ctx.sfx('warning');
    await ctx.intro(`<span style="color:var(--gold)">🏴‍☠️ TREASURE SAIL</span><br><span style="font-size:.5em" class="muted">Sail to the islands and answer right to dig up the treasure! Watch the wind.</span>`, 3000);
  },

  run(ctx) {
    const { G, S } = ctx, T = G.extra;
    T.endAt = performance.now() + (S.sailMins || 5) * 60000;
    const every = WIND_EVERY[S.sailWind] ?? 90000;
    T.windAt = performance.now() + every;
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
        if (every && now >= T.windAt) {
          T.windAt = now + every;
          T.wind = (T.wind + (Math.random() < 0.5 ? 1 : -1) * (Math.PI / 3 + Math.random() * Math.PI / 2) + Math.PI * 2) % (Math.PI * 2);
          renderWind(ctx); ctx.setRoundMsg('🌬️ The wind changed direction!'); ctx.sfx('reveal'); ctx.broadcast();
        }
        for (const p of ctx.players()) { ensure(ctx, p); if (p.bot) botStep(ctx, p, dt, now); }
        if (now - lastSnap >= SNAP_MS) { lastSnap = now; snapshot(ctx); draw(ctx); }
        if (now - lastSide > 1000) { lastSide = now; renderSide(ctx); }
      }, 100);
      G.timers.push(iv);
    });
  },

  onMessage(ctx, m) {
    if (ctx.G.phase !== 'play' && ctx.G.phase !== 'intro') return;
    const p = ctx.G.players.get(m.id); if (!p) return;
    ensure(ctx, p);
    if (m.t === 'sneed') { sendQuestions(ctx); snapshot(ctx); return; }
    if (m.t !== 'sp' || ctx.G.phase !== 'play') return;
    const now = performance.now(), el = (now - p.m.seen) / 1000;
    const x = +m.x, y = +m.y, a = +m.a, g = Math.round(+m.g);
    if (![x, y, a, g].every(Number.isFinite)) return;
    // a boat can't go faster than the fastest sailing (plus a little for network delay)
    if (Math.hypot(x - p.m.x, y - p.m.y) <= el * MAX * 1.3 + 40) { p.m.x = Math.max(0, Math.min(SEA, x)); p.m.y = Math.max(0, Math.min(SEA, y)); p.m.a = a; }
    if (g > p.m.g) p.m.g = Math.min(g, p.m.g + Math.round(el * 40 + 260)); // more gold than any island holds: ignore
    p.m.seen = now;
    for (const e of Array.isArray(m.r) ? m.r.slice(0, 40) : []) {
      if (!Array.isArray(e) || !Number.isInteger(e[0]) || e[0] < 0 || e[0] >= ctx.G.qs.length) continue;
      record(ctx, p, e[0], e[1] === 1);
    }
    p.score = p.m.g;
  },

  renderPlayers(ctx) { if (ctx.G.phase === 'play' || ctx.G.phase === 'intro') { for (const p of ctx.players()) ensure(ctx, p); draw(ctx); renderSide(ctx); } },
  addPlayer(ctx, p) { p.m = {}; ensure(ctx, p); draw(ctx); renderSide(ctx); snapshot(ctx); },
  rejoin(ctx) { sendQuestions(ctx); snapshot(ctx); },

  publicState(ctx) { const T = ctx.G.extra; return T && T.seed ? { sea: T.seed, wind: Math.round(T.wind * 100) / 100, ...(T.endAt ? { left: Math.max(0, T.endAt - performance.now()) } : {}) } : {}; },
  tag(ctx, p) { return p.m && p.m.g !== undefined ? `💰 ${p.m.g}` : ''; },
  hud() { return ''; },

  endInfo(ctx) {
    const list = ctx.ranked(), w = list[0];
    return { win: null, title: '🏴‍☠️ Voyage results', sub: w ? `${w.name} found the most treasure: ${w.m.g || 0} gold!` : '' };
  },
};
