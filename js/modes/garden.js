// Potion Garden: Red vs Blue in an overgrown garden. Walking into a weed hedge asks you a question.
// Right answer: you brew a bloom potion that bursts in a plus shape, clearing the weeds and
// growing flowers in your team's colour (it blooms over the other team's flowers too). Enemies
// caught in the burst doze off for a few seconds. Wrong answer: the hedge stays put and you can
// try again in a moment. Weeds slowly grow back, so the garden never stays finished.
// Most flowers when time runs out wins.
// Maps, movement, team picking and the iPad map are shared with Territory Battle.
import territory, { build, MAPS } from './territory.js';
import { TEAMS, mapSVG, paintCell, encodeMap, encodeOwn, heroTag, isBase } from '../terview.js';

const STEP_MS = 200, TICK_MS = 1000, SLEEP_MS = 3000, SAFE_MS = 2500, WRONG_COOL = 1200;
const DIRS = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] };
const REGROW = { off: 0, slow: 4000, normal: 2200 };
const pct = (T, x, y) => ({ left: ((x + 0.5) / T.W) * 100 + '%', top: ((y + 0.5) / T.H) * 100 + '%' });
const isHedge = (T, x, y) => T.kind[y][x] === 'hedge';

// ---------------- the garden ----------------
// Territory Battle's map, then weed hedges over most of the open ground (mirrored, so it's fair).
export function setup(ctx) {
  const T = build(ctx), { W, H } = T;
  for (let y = 0; y < H; y++) for (let x = 2; x < W / 2; x++) {
    if (T.rock[y][x] || T.deco[y][x] === 'bridge' || Math.random() > 0.62) continue;
    for (const xx of [x, W - 1 - x]) { T.kind[y][xx] = 'hedge'; T.rock[y][xx] = true; }
  }
  for (let y = 0; y < H; y++) for (let x = 1; x < W - 1; x++) T.own[y][x] = 0;
  T.radius = 2;
  return T;
}
function spawn(T, team) {
  const x = team === 1 ? 0 : T.W - 1;
  return { x, y: Math.floor(Math.random() * T.H) };
}
function teamSizes(ctx) { const s = [0, 0, 0]; for (const p of ctx.players()) if (p.m && p.m.team) s[p.m.team]++; return s; }
function ensure(ctx, p, team) {
  if (p.m && p.m.team) return;
  const T = ctx.G.extra, s = teamSizes(ctx);
  const chosen = ctx.S.terTeams && ctx.S.terTeams !== 'random' && (p.team === 1 || p.team === 2) ? p.team : 0;
  const t = team || chosen || (s[1] <= s[2] ? 1 : 2), at = spawn(T, t);
  p.m = { team: t, x: at.x, y: at.y, dir: null, dirAt: 0, last: 0, busy: null, sleep: 0, safe: 0, cool: 0, qorder: [], potions: 0, blooms: 0, naps: 0 };
  p.asked = p.asked || 0;
}
export function counts(T) {
  const c = { red: 0, blue: 0, weeds: 0, total: 0 };
  for (let y = 0; y < T.H; y++) for (let x = 1; x < T.W - 1; x++) {
    if (T.rock[y][x] && !isHedge(T, x, y)) continue;
    c.total++;
    if (isHedge(T, x, y)) c.weeds++;
    else if (T.own[y][x] === 1) c.red++;
    else if (T.own[y][x] === 2) c.blue++;
  }
  c.total = Math.max(1, c.total);
  return c;
}

// ---------------- questions ----------------
function nextQ(ctx, p) {
  if (!p.m.qorder.length) {
    p.m.qorder = ctx.G.qs.map((_, i) => i);
    for (let i = p.m.qorder.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [p.m.qorder[i], p.m.qorder[j]] = [p.m.qorder[j], p.m.qorder[i]]; }
  }
  return p.m.qorder.pop();
}
function sendQ(ctx, p) {
  const b = p.m.busy; if (!b) return;
  const q = ctx.G.qs[b.qi];
  ctx.send({ t: 'mq', to: p.id, k: b.token, kind: b.kind, vs: '', q: { prompt: q.prompt, choices: q.choices } });
}
function ask(ctx, p, at) {
  const qi = nextQ(ctx, p), token = Math.random().toString(36).slice(2, 9);
  p.m.busy = { kind: 'brew', token, qi, x: at.x, y: at.y };
  p.m.dir = null;
  sendQ(ctx, p); place(ctx, p);
  if (p.bot) { const q = ctx.G.qs[qi]; ctx.later(() => answer(ctx, p, token, Math.random() < p.skill ? q.correct : (q.correct + 1) % q.choices.length), 1200 + Math.random() * 3000); }
}
function track(ctx, p, qi, ok) {
  const q = ctx.G.qs[qi];
  if (!p.bot) { const st = ctx.G.qstats[qi] || (ctx.G.qstats[qi] = { p: q.prompt, a: q.choices[q.correct], n: 0, r: 0 }); st.n++; if (ok) st.r++; }
  p.asked++; p.answered = (p.answered || 0) + 1;
  if (ok) { p.correct++; p.streak++; } else { p.streak = 0; (p.missed = p.missed || []).push(qi); }
}
const teamTag = p => (p.m && p.m.team ? `${TEAMS[p.m.team].emoji} ${TEAMS[p.m.team].name} team${performance.now() < p.m.sleep ? ' · 💤' : ''}` : '');
const res = (ctx, p, ok, line) => ctx.send({ t: 'mres', to: p.id, ok, line, score: p.score, tag: teamTag(p) });
const event = (ctx, html) => ctx.setRoundMsg(html);

export function answer(ctx, p, token, c) {
  const b = p.m.busy;
  if (!b || b.token !== token) return;
  const q = ctx.G.qs[b.qi], ok = Number(c) === q.correct, now = performance.now();
  track(ctx, p, b.qi, ok);
  p.m.busy = null;
  if (ok) {
    const r = burst(ctx, p, b.x, b.y);
    const gain = 40 + r.tiles * 5 + r.naps * 25 + (p.streak >= 3 ? 20 : 0);
    p.score += gain; p.m.potions++; p.m.blooms += r.tiles; p.m.naps += r.naps;
    res(ctx, p, true, `Correct! +${gain}. Your potion bloomed ${r.tiles} tile${r.tiles === 1 ? '' : 's'}${r.naps ? ` and put ${r.naps} rival${r.naps === 1 ? '' : 's'} to sleep 💤` : ''}!`);
    ctx.sfx(r.naps ? 'crit' : 'reveal');
  } else {
    p.m.cool = now + WRONG_COOL;
    res(ctx, p, false, `Not quite (Answer: ${q.choices[q.correct]}). The weeds hold. Try again!`);
    ctx.sfx('bad');
  }
  place(ctx, p); renderSide(ctx);
}

// The bloom potion: a plus shape out to T.radius tiles. Weeds go, flowers grow, rivals nap.
// It stops at water, rocks and mountains, but soaks through weeds.
export function burst(ctx, p, cx, cy) {
  const T = ctx.G.extra, t = p.m.team, now = performance.now(), hit = [[cx, cy]];
  for (const [dx, dy] of Object.values(DIRS)) {
    for (let k = 1; k <= T.radius; k++) {
      const x = cx + dx * k, y = cy + dy * k;
      if (x < 0 || y < 0 || x >= T.W || y >= T.H || (T.rock[y][x] && !isHedge(T, x, y))) break;
      hit.push([x, y]);
    }
  }
  let tiles = 0, cleared = 0;
  for (const [x, y] of hit) {
    if (isHedge(T, x, y)) { T.kind[y][x] = ''; T.rock[y][x] = false; cleared++; }
    if (!isBase(T, x) && T.own[y][x] !== t) { T.own[y][x] = t; tiles++; }
  }
  T.fx.push({ x: cx, y: cy, team: t, at: now });
  const naps = [];
  for (const q of ctx.players()) {
    if (!q.m || q.m.team === t || now < q.m.safe || now < q.m.sleep) continue;
    if (!hit.some(([x, y]) => x === q.m.x && y === q.m.y)) continue;
    q.m.sleep = now + SLEEP_MS; q.m.safe = now + SLEEP_MS + SAFE_MS; q.m.dir = null;
    if (q.m.busy) { q.m.busy = null; } // their question is lost in the fizz
    naps.push(q);
    res(ctx, q, false, `💤 ${p.name}’s potion put you to sleep! You wake up in ${SLEEP_MS / 1000} seconds.`);
    place(ctx, q);
  }
  if (naps.length) event(ctx, `<span style="color:${TEAMS[t].css}">💤 ${ctx.esc(p.name)}’s potion put ${naps.map(q => ctx.esc(q.name)).join(', ')} to sleep!</span>`);
  else if (tiles >= 5) event(ctx, `<span style="color:${TEAMS[t].css}">🌸 ${ctx.esc(p.name)} bloomed ${tiles} tiles!</span>`);
  if (cleared) redrawMap(ctx);
  else for (const [x, y] of hit) paintCell(T, x, y, 'gd');
  return { tiles, naps: naps.length };
}

// Weeds creep back onto open ground that nobody is standing on.
export function regrow(ctx) {
  const T = ctx.G.extra;
  const busy = new Set(ctx.players().filter(p => p.m).map(p => p.m.x + ',' + p.m.y));
  for (let k = 0; k < 40; k++) {
    const x = 1 + Math.floor(Math.random() * (T.W - 2)), y = Math.floor(Math.random() * T.H);
    if (T.rock[y][x] || T.deco[y][x] === 'bridge' || busy.has(x + ',' + y)) continue;
    // (a hero next to weeds is never stuck: walking into them asks a question)
    T.kind[y][x] = 'hedge'; T.rock[y][x] = true; T.own[y][x] = 0;
    redrawMap(ctx);
    return true;
  }
  return false;
}
// ---------------- moving ----------------
export function tryMove(ctx, p, d) {
  const T = ctx.G.extra, [dx, dy] = DIRS[d], nx = p.m.x + dx, ny = p.m.y + dy, now = performance.now();
  if (nx < 0 || ny < 0 || nx >= T.W || ny >= T.H) return;
  if (isHedge(T, nx, ny)) { if (now >= p.m.cool) ask(ctx, p, { x: nx, y: ny }); return; }
  if (T.rock[ny][nx]) return;
  p.m.x = nx; p.m.y = ny;
  place(ctx, p);
}
// Bots: head for the nearest weeds (or the other team's flowers) and bump into them.
function botThink(ctx, p) {
  const T = ctx.G.extra;
  if (Math.random() < 0.12) { p.m.dir = Object.keys(DIRS)[Math.floor(Math.random() * 4)]; p.m.dirAt = performance.now(); return; }
  let goal = null, best = 1e9;
  for (let y = 0; y < T.H; y++) for (let x = 1; x < T.W - 1; x++) {
    if (!isHedge(T, x, y)) continue;
    const dist = Math.abs(x - p.m.x) + Math.abs(y - p.m.y) + Math.random() * 2;
    if (dist < best) { best = dist; goal = { x, y }; }
  }
  if (!goal) goal = { x: Math.floor(Math.random() * T.W), y: Math.floor(Math.random() * T.H) };
  const opts = Object.entries(DIRS).filter(([, [dx, dy]]) => { const x = p.m.x + dx, y = p.m.y + dy; return x >= 0 && y >= 0 && x < T.W && y < T.H && (!T.rock[y][x] || isHedge(T, x, y)); });
  if (!opts.length) return;
  opts.sort((a, b) => (Math.abs(p.m.x + a[1][0] - goal.x) + Math.abs(p.m.y + a[1][1] - goal.y)) - (Math.abs(p.m.x + b[1][0] - goal.x) + Math.abs(p.m.y + b[1][1] - goal.y)));
  p.m.dir = (Math.random() < 0.8 ? opts[0] : opts[Math.floor(Math.random() * opts.length)])[0];
  p.m.dirAt = performance.now();
}

// ---------------- projector drawing ----------------
function fitBoard(ctx) {
  const T = ctx.G.extra, wrap = ctx.$('#mzBoardWrap'), board = ctx.$('#mzBoard');
  if (!wrap || !board) return;
  const r = wrap.getBoundingClientRect(), ratio = T.W / T.H, w = Math.max(200, Math.min(r.width, r.height * ratio));
  board.style.width = w + 'px'; board.style.height = w / ratio + 'px';
}
function redrawMap(ctx) {
  const T = ctx.G.extra, board = ctx.$('#mzBoard'); if (!board) return;
  const old = board.querySelector('svg.mz-walls');
  if (old) old.outerHTML = mapSVG(T, 'gd');
  T.mapChanged = true;
}
function drawBoard(ctx) {
  const { $, G, esc, heroEls, avatarSVG, players } = ctx, T = G.extra, board = $('#mzBoard');
  fitBoard(ctx);
  board.innerHTML = mapSVG(T, 'gd') +
    `<div class="ter-base" style="left:${pct(T, 0, -0.1).left};top:3%">🟥 BASE</div><div class="ter-base" style="left:${pct(T, T.W - 1, 0).left};top:3%">🟦 BASE</div>`;
  board.style.setProperty('--tile', (100 / T.W) + '%');
  heroEls.clear();
  for (const p of players()) {
    ensure(ctx, p);
    const el = document.createElement('div');
    el.className = 'mz-hero ter-hero team' + p.m.team; el.dataset.id = p.id;
    el.innerHTML = `<div class="av-wrap">${avatarSVG(p.av)}</div><div class="nm">${esc(p.name)}</div><div class="gd-zz">💤</div>`;
    board.append(el); heroEls.set(p.id, el);
    place(ctx, p);
  }
}
function place(ctx, p) {
  const T = ctx.G.extra, el = ctx.heroEls.get(p.id); if (!el) return;
  const h = [...p.id].reduce((a, c) => a + c.charCodeAt(0), 0);
  const pos = pct(T, p.m.x + ((h % 5) - 2) * 0.08, p.m.y + ((Math.floor(h / 5) % 3) - 1) * 0.06);
  el.style.left = pos.left; el.style.top = pos.top;
  const now = performance.now();
  el.classList.toggle('busy', !!p.m.busy); el.classList.toggle('asleep', now < p.m.sleep);
  el.classList.toggle('inv', now >= p.m.sleep && now < p.m.safe);
}
function drawFx(ctx, now) {
  const T = ctx.G.extra, board = ctx.$('#mzBoard'); if (!board) return;
  T.fx = T.fx.filter(f => now - f.at < 900);
  board.querySelectorAll('.gd-burst').forEach(e => { if (!T.fx.some(f => f.el === e)) e.remove(); });
  for (const f of T.fx) {
    if (f.el) continue;
    const el = document.createElement('div'), a = pct(T, f.x, f.y);
    el.className = 'gd-burst team' + f.team; el.style.left = a.left; el.style.top = a.top;
    el.style.setProperty('--r', T.radius * 2 + 1);
    board.append(el); f.el = el;
  }
}
function renderSide(ctx) {
  const { $, esc, fmt } = ctx, T = ctx.G.extra, side = $('#mzSide'); if (!side) return;
  const c = counts(T), bar = $('#gdScore');
  if (bar) bar.innerHTML = `<span class="r">${TEAMS[1].emoji} Red <b>${Math.round((100 * c.red) / c.total)}%</b></span><span class="vs">🌿 weeds ${Math.round((100 * c.weeds) / c.total)}%</span><span class="b"><b>${Math.round((100 * c.blue) / c.total)}%</b> Blue ${TEAMS[2].emoji}</span>`;
  const now = performance.now();
  const list = team => ctx.ranked().filter(p => p.m && p.m.team === team).slice(0, 6)
    .map(p => `<div class="brow"><span>${now < p.m.sleep ? '💤 ' : ''}${esc(p.name)}</span><b>${fmt(p.score)}</b></div>`).join('') || '<div class="muted">-</div>';
  side.innerHTML = `<h3 style="color:${TEAMS[1].css}">🟥 Red team</h3>${list(1)}<h3 style="color:${TEAMS[2].css};margin-top:12px">🟦 Blue team</h3>${list(2)}
    <div class="muted" style="font-size:.8rem;line-height:1.6;margin-top:12px">🌿 Walk into weeds to get a question.<br>🧪 Right answer: your potion bursts and grows flowers.<br>💤 Rivals in the burst fall asleep.<br>🌸 Most flowers wins!</div>`;
}

// ---------------- the iPad map (Territory Battle's, plus the weeds) ----------------
const padsOn = ctx => ctx.S.terPads !== false;
function syncRoster(ctx) {
  const T = ctx.G.extra, list = ctx.players();
  const key = list.map(p => p.id + ':' + (p.m && p.m.team)).join('|');
  if (key !== T.rosterKey) { T.rosterKey = key; T.roster = list; T.ver = T.ver ? T.ver + 1 : 1 + Math.floor(Math.random() * 1e6); return true; }
  return false;
}
export const encodeWeeds = T => T.kind.map(r => r.map(k => (k === 'hedge' ? 1 : 0)).join('')).join('');
function sendMap(ctx, force) {
  const T = ctx.G.extra, now = performance.now();
  if (!T || !padsOn(ctx) || (!force && now - (T.mapAt || 0) < 1500)) return;
  T.mapAt = now; syncRoster(ctx);
  ctx.send({ t: 'tmap', v: T.ver, free: true, ...encodeMap(T), pl: T.roster.map(p => [heroTag(ctx.code, p.id), p.name, p.m ? p.m.team : 0, p.av]) });
  T.tickSig = '';
}
function tick(ctx, now) {
  const T = ctx.G.extra;
  if (!padsOn(ctx) || !ctx.players().some(p => !p.bot)) return;
  if (syncRoster(ctx)) sendMap(ctx, true);
  const ps = T.roster.map(p => (p.m && p.m.team ? [p.m.x, p.m.y, (p.m.busy || now < p.m.sleep ? 1 : 0) | (now >= p.m.sleep && now < p.m.safe ? 4 : 0), 9] : [-9, -9, 0, 0]));
  const o = encodeOwn(T), g = encodeWeeds(T), sig = JSON.stringify([ps, o, g]);
  if (sig === T.tickSig && now - (T.tickAt || 0) < 5000) return;
  T.tickSig = sig; T.tickAt = now;
  ctx.send({ t: 'tt', v: T.ver, o, g, p: ps });
}

export default {
  id: 'garden',
  rating: { learn: 4, fun: 4, why: 'Every potion is a question, so everyone keeps answering. Team play with a bit of chaos when potions put rivals to sleep.' },
  name: 'Potion Garden',
  blurb: 'Red vs Blue in an overgrown garden! Walk into the weeds and answer a question to brew a bloom potion. It bursts in a plus shape, clears the weeds and grows flowers in your team’s colour. Rivals caught in the burst fall asleep. Most flowers wins.',
  scoreName: 'Points',
  scoreShort: 'pts',
  selfPaced: true,

  settings(ctx, el, persist) {
    const { S } = ctx;
    S.gdMins = S.gdMins || 5; S.terSize = S.terSize || 'auto'; S.terMap = S.terMap || 'field';
    S.gdRegrow = S.gdRegrow || 'slow'; S.gdRadius = S.gdRadius || 2;
    if (S.terPads === undefined) S.terPads = true;
    S.terTeams = S.terTeams || 'random';
    el.innerHTML = `<label>Time limit <select id="gdMins">${[3, 4, 5, 6, 8, 10].map(m => `<option value="${m}">${m} min</option>`).join('')}</select></label>
      <label>Garden <select id="gdMap">${Object.entries(MAPS).map(([k, m]) => `<option value="${k}">${m.name}</option>`).join('')}<option value="random">Surprise me</option></select></label>
      <label>Garden size <select id="gdSize"><option value="auto">Auto (by players)</option><option value="small">Small</option><option value="medium">Medium</option><option value="large">Large</option></select></label>
      <label>Potion size <select id="gdRadius"><option value="1">Small (reaches 1 tile)</option><option value="2">Medium (reaches 2 tiles)</option><option value="3">Big (reaches 3 tiles)</option></select></label>
      <label>Weeds grow back <select id="gdRegrow"><option value="slow">Slowly</option><option value="normal">Faster</option><option value="off">Never</option></select></label>
      <label>Teams <select id="gdTeams"><option value="random">Random (at start)</option><option value="pick">Students pick</option><option value="teacher">I’ll choose</option></select></label>
      <label title="Each student sees the map and their own hero on their iPad">Map on iPads <input type="checkbox" id="gdPads"></label>`;
    const pick = (id, key, num) => { const s = el.querySelector(id); s.value = S[key]; s.onchange = () => { S[key] = num ? +s.value : s.value; persist(); if (key === 'terTeams') ctx.lobbyChanged(); }; };
    pick('#gdMins', 'gdMins', true); pick('#gdMap', 'terMap'); pick('#gdSize', 'terSize'); pick('#gdRadius', 'gdRadius', true); pick('#gdRegrow', 'gdRegrow'); pick('#gdTeams', 'terTeams');
    const pads = el.querySelector('#gdPads'); pads.checked = S.terPads !== false; pads.onchange = () => { S.terPads = pads.checked; persist(); };
  },

  mount(ctx) {
    ctx.stage.innerHTML = `<div class="mz-wrap"><div style="display:flex;flex-direction:column;gap:10px;min-height:0">
        <div class="cf-score gd-score" id="gdScore"></div>
        <div class="mz-board-wrap" id="mzBoardWrap" style="flex:1"><div class="mz-board ter-board gd-board" id="mzBoard"></div></div></div>
      <div class="mz-side"><div class="card mz-timer-card"><div class="muted">TIME LEFT</div><div class="mz-timer" id="mzTimer">--:--</div></div>
      <div class="card cboard" id="mzSide"></div></div></div>`;
    ctx.G.extra = setup(ctx);
    ctx.G.extra.radius = Math.max(1, Math.min(3, +ctx.S.gdRadius || 2));
    ctx.G.extra.fx = [];
    const list = ctx.players().slice();
    for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
    for (const p of list) p.m = {};
    if ((ctx.S.terTeams || 'random') === 'random') list.forEach((p, i) => ensure(ctx, p, (i % 2) + 1));
    else { for (const p of list) if (p.team === 1 || p.team === 2) ensure(ctx, p, p.team); for (const p of list) ensure(ctx, p); }
    drawBoard(ctx); renderSide(ctx);
  },

  async start(ctx) {
    fitBoard(ctx);
    ctx.broadcast(); sendMap(ctx, true);
    ctx.sfx('warning');
    await ctx.intro(`<span style="color:var(--bad)">🟥 RED</span> vs <span style="color:#4cc9f0">BLUE 🟦</span><br>POTION GARDEN!<br><span style="font-size:.5em" class="muted">Walk into the 🌿 weeds and answer to brew a bloom potion. Most 🌸 flowers wins!</span>`, 3600);
  },

  run(ctx) {
    const { G, S } = ctx, T = G.extra;
    T.endAt = performance.now() + (S.gdMins || 5) * 60000;
    fitBoard(ctx); ctx.broadcast();
    const every = REGROW[S.gdRegrow || 'slow'] || 0;
    let lastSide = 0, lastTick = 0, lastGrow = performance.now();
    return new Promise(resolve => {
      const iv = setInterval(() => {
        const now = performance.now(), left = Math.max(0, T.endAt - now);
        const clock = `${Math.floor(left / 60000)}:${String(Math.floor((left % 60000) / 1000)).padStart(2, '0')}`;
        const c = counts(T);
        ctx.setStatus(`⏱ ${clock} left · 🟥 ${Math.round((100 * c.red) / c.total)}% – ${Math.round((100 * c.blue) / c.total)}% 🟦`);
        const tEl = ctx.$('#mzTimer'); if (tEl) { tEl.textContent = clock; tEl.classList.toggle('urgent', left < 30000); }
        if (left <= 0) { clearInterval(iv); resolve(); return; }
        for (const p of ctx.players()) {
          ensure(ctx, p);
          if (now < p.m.sleep) continue;
          if (p.m.wasAsleep) { p.m.wasAsleep = false; place(ctx, p); res(ctx, p, true, 'You woke up! Back to the garden.'); }
          if (p.m.busy) continue;
          if (p.bot && now - (p.m.think || 0) >= STEP_MS * 2) { p.m.think = now; botThink(ctx, p); }
          if (p.m.dir && now - p.m.last >= STEP_MS && (p.bot || now - p.m.dirAt < 2600)) { p.m.last = now; tryMove(ctx, p, p.m.dir); }
          else if (ctx.heroEls.get(p.id)?.classList.contains('inv') && now >= p.m.safe) place(ctx, p);
        }
        for (const p of ctx.players()) if (p.m && now < p.m.sleep) p.m.wasAsleep = true;
        // weeds grow back faster with more players, so a big class can't clear the garden for good
        const n = ctx.players().length;
        if (every && now - lastGrow >= every / Math.max(1, n / 8)) { lastGrow = now; regrow(ctx); }
        drawFx(ctx, now);
        if (now - lastTick >= TICK_MS) { lastTick = now; tick(ctx, now); }
        if (now - lastSide > 800) { lastSide = now; renderSide(ctx); }
      }, 60);
      G.timers.push(iv);
    });
  },

  lobbyPanel: territory.lobbyPanel,
  lobbyTeam: territory.lobbyTeam,
  onMessage(ctx, m) {
    if (ctx.G.phase === 'lobby') return territory.onMessage(ctx, m);
    if (ctx.G.phase !== 'play') return;
    const p = ctx.G.players.get(m.id); if (!p) return;
    ensure(ctx, p);
    if (m.t === 'dir') { if (performance.now() >= p.m.sleep) { p.m.dir = DIRS[m.d] ? m.d : null; p.m.dirAt = performance.now(); } }
    else if (m.t === 'mans') answer(ctx, p, m.k, m.c);
    else if (m.t === 'tneed') sendMap(ctx);
  },
  renderPlayers(ctx) { if (ctx.G.phase === 'play' || ctx.G.phase === 'intro') { fitBoard(ctx); if (ctx.heroEls.size !== ctx.players().length) drawBoard(ctx); renderSide(ctx); } },
  addPlayer(ctx, p) { p.m = {}; p.asked = 0; ensure(ctx, p); drawBoard(ctx); renderSide(ctx); },
  rejoin(ctx, p) { if (p.m && p.m.busy) sendQ(ctx, p); },
  publicState(ctx) {
    if (ctx.G.phase === 'lobby') return territory.publicState(ctx);
    const T = ctx.G.extra;
    return T && T.endAt ? { left: Math.max(0, T.endAt - performance.now()), pads: padsOn(ctx) } : { pads: padsOn(ctx) };
  },
  tag(ctx, p) { return teamTag(p); },
  hud(ctx) { const T = ctx.G.extra; if (!T || !T.own || !T.kind) return ''; const c = counts(T); return `🟥 ${Math.round((100 * c.red) / c.total)}% · 🟦 ${Math.round((100 * c.blue) / c.total)}%`; },

  endInfo(ctx) {
    const T = ctx.G.extra, c = counts(T);
    const r = Math.round((100 * c.red) / c.total), b = Math.round((100 * c.blue) / c.total);
    const title = c.red === c.blue ? '🤝 It’s a tie!' : c.red > c.blue ? '🟥 Red team’s garden wins!' : '🟦 Blue team’s garden wins!';
    const mvp = ctx.ranked()[0];
    return { win: null, title, sub: `Flowers: Red ${r}% · Blue ${b}% of the garden.${mvp ? ` MVP: ${mvp.name}.` : ''}` };
  },
};
